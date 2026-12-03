import {
  doc,
  setDoc,
  deleteDoc,
  collection,
  getDocs,
  writeBatch,
  query,
  limit,
} from 'firebase/firestore';

export type IncidentSeverity = 'critical' | 'high' | 'medium' | 'low';
export type IncidentCategory =
  | 'runtime'
  | 'promise'
  | 'react_boundary'
  | 'chunk_load'
  | 'firestore'
  | 'performance'
  | 'network';

export interface SentinelIncident {
  id: string;
  fingerprint: string;
  source: 'local' | 'remote';
  category: IncidentCategory;
  severity: IncidentSeverity;
  message: string;
  stack?: string;
  moduleView: string;
  fileHint?: string;
  appId: string;
  churchName: string;
  userRole: string;
  systemVersion: string;
  occurrences: number;
  firstSeen: string;
  lastSeen: string;
  status: 'open' | 'resolved';
  durationMs?: number;
  quickDiagnosis?: string;
  quickActionId?: string;
  aiDiagnosis?: {
    causaRaiz: string;
    arquivosProvaveis: string;
    codigoCorrecao: string;
    validacao: string;
    generatedAt: string;
  };
}

export interface IntegrityFinding {
  id: string;
  title: string;
  area: 'Financeiro' | 'Membros' | 'Backup & Nuvem' | 'Cache Local' | 'Configurações';
  severity: IncidentSeverity;
  count: number;
  description: string;
  recommendation: string;
  autoFixId?:
    | 'normalize_missing_congregacao'
    | 'fix_invalid_financial_values'
    | 'clean_heavy_local_cache';
  autoFixLabel?: string;
}

export interface SystemIntegrityReport {
  scannedAt: string;
  score: number;
  backupEstimatedKb: number;
  localStorageKb: number;
  totalRecords: number;
  findings: IntegrityFinding[];
}

interface SentinelContextState {
  appId: string;
  churchName: string;
  activeView: string;
  userRole: string;
  systemVersion: string;
  dbFirestore: any;
  authReady: boolean;
}

const STORAGE_KEY_INCIDENTS = 'gipp_sentinel_incidents_v1';
const STORAGE_KEY_REMOTE_ENABLED = 'gipp_sentinel_remote_enabled_v1';
const MAX_LOCAL_INCIDENTS = 60;
const REMOTE_COOLDOWN_MS = 5 * 60 * 1000; // 5 min per unique fingerprint
const MAX_REMOTE_WRITES_PER_SESSION = 12;
const LONGTASK_THRESHOLD_MS = 280;
const LONGTASK_COOLDOWN_MS = 15000;

const IGNORED_NOISE_PATTERNS = [
  'ResizeObserver loop',
  'ResizeObserver loop completed',
  'Non-Error promise rejection captured',
  'WebSocket connection',
  'vite',
  'hmr',
  'Script error.',
  'chrome-extension://',
  'moz-extension://',
  'AbortError',
  'The user aborted a request',
];

let initialized = false;
let localIncidents: SentinelIncident[] = [];
const listeners = new Set<() => void>();
const remoteSentTimestamps = new Map<string, number>();
let remoteWritesSessionCount = 0;
let lastLongTaskAt = 0;
let persistTimer: ReturnType<typeof setTimeout> | null = null;

const sentinelCtx: SentinelContextState = {
  appId: 'default',
  churchName: 'Igreja Local',
  activeView: 'dashboard',
  userRole: 'visitante',
  systemVersion: '14.0.0',
  dbFirestore: null,
  authReady: false,
};

const scheduleIdle = (fn: () => void) => {
  if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
    (window as any).requestIdleCallback(fn, { timeout: 2500 });
  } else {
    setTimeout(fn, 120);
  }
};

/** Remove dados sensíveis (LGPD) antes de armazenar ou enviar para o painel multi-cliente */
export const sanitizeDiagnosticText = (raw: string, maxLen = 1400): string => {
  if (!raw) return '';
  let text = String(raw);
  // Mascara e-mails
  text = text.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[email-oculto]');
  // Mascara CPFs (000.000.000-00 ou 11 dígitos isolados)
  text = text.replace(/\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g, '[cpf-oculto]');
  // Mascara query strings de URLs (tokens, keys, ids sensíveis)
  text = text.replace(/([?&](?:token|key|apiKey|password|senha|auth|secret)=)[^&\s]+/gi, '$1[oculto]');
  // Mascara Bearer tokens
  text = text.replace(/Bearer\s+[A-Za-z0-9._\-]+/gi, 'Bearer [oculto]');
  if (text.length > maxLen) {
    text = text.slice(0, maxLen) + '…';
  }
  return text.trim();
};

const simpleHash = (input: string): string => {
  let hash = 5381;
  for (let i = 0; i < input.length; i++) {
    hash = ((hash << 5) + hash + input.charCodeAt(i)) >>> 0;
  }
  return hash.toString(36);
};

const extractFileHint = (stack?: string, fallbackFilename?: string): string => {
  if (fallbackFilename && fallbackFilename.includes('/src/')) {
    const idx = fallbackFilename.indexOf('/src/');
    return fallbackFilename.slice(idx + 1).split('?')[0];
  }
  if (!stack) return '';
  const srcMatch = stack.match(/src\/[A-Za-z0-9_./\-]+\.(?:tsx?|jsx?)(?::\d+:\d+)?/);
  if (srcMatch) return srcMatch[0];
  const fileMatch = stack.match(/([A-Za-z0-9_\-]+\.(?:tsx?|jsx?))(?::\d+:\d+)?/);
  return fileMatch ? fileMatch[0] : '';
};

const matchKnownPattern = (
  category: IncidentCategory,
  message: string
): { severity: IncidentSeverity; diagnosis?: string; quickActionId?: string } => {
  const lower = message.toLowerCase();

  if (lower.includes('dynamically imported module') || lower.includes('importing a module script failed')) {
    return {
      severity: 'high',
      diagnosis:
        'Falha ao carregar módulo sob demanda (geralmente após uma atualização do build ou queda momentânea de rede). Um reload controlado ou fallback no import resolve.',
      quickActionId: 'clean_heavy_local_cache',
    };
  }

  if (lower.includes('permission-denied') || lower.includes('missing or insufficient permissions')) {
    return {
      severity: 'critical',
      diagnosis:
        'Regra de segurança do Firestore bloqueou leitura ou escrita na coleção solicitada. Verifique se a coleção está liberada em firestore.rules e se o payload respeita a validação.',
    };
  }

  if (lower.includes('maximum allowed size') || lower.includes('exceeds the maximum')) {
    return {
      severity: 'high',
      diagnosis:
        'Documento excedeu o limite de 1 MB do Firestore (comum em imagens base64 sem compressão ou backup único muito grande).',
    };
  }

  if (lower.includes('quotaexceedederror') || lower.includes('exceeded the quota')) {
    return {
      severity: 'high',
      diagnosis:
        'Armazenamento local (localStorage) do navegador atingiu a cota máxima (~5 MB). Limpar chaves temporárias de cache resolve imediatamente.',
      quickActionId: 'clean_heavy_local_cache',
    };
  }

  if (
    lower.includes('cannot read properties of undefined') ||
    lower.includes('cannot read properties of null') ||
    lower.includes('is not a function') ||
    lower.includes('is not defined')
  ) {
    return {
      severity: 'critical',
      diagnosis:
        'Acesso a propriedade ou função em objeto nulo/indefinido em tempo de execução. Requer guarda defensiva (optional chaining `?.` ou valor padrão) no componente indicado.',
    };
  }

  if (category === 'performance') {
    return {
      severity: 'medium',
      diagnosis:
        'Tarefa longa detectada na thread principal (>280ms). Recomenda-se memoizar cálculos (`useMemo`), paginar tabelas grandes ou adiar renderizações pesadas.',
    };
  }

  if (category === 'react_boundary') {
    return {
      severity: 'critical',
      diagnosis:
        'Exceção durante renderização de componente React capturada pelo ErrorBoundary. Verifique props nulas ou formato inesperado de dados do banco.',
    };
  }

  return {
    severity: category === 'promise' ? 'high' : 'medium',
  };
};

const isNoiseMessage = (msg: string, filename?: string): boolean => {
  const combined = `${msg || ''} ${filename || ''}`;
  if (!msg || msg.trim().length < 3) return true;
  return IGNORED_NOISE_PATTERNS.some((p) => combined.toLowerCase().includes(p.toLowerCase()));
};

const notifySubscribers = () => {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch (_) {}
  });
};

const persistLocalIncidentsDebounced = () => {
  if (persistTimer) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    scheduleIdle(() => {
      try {
        localStorage.setItem(
          STORAGE_KEY_INCIDENTS,
          JSON.stringify(localIncidents.slice(0, MAX_LOCAL_INCIDENTS))
        );
      } catch (_) {
        // Ignora erro de cota silenciosamente para não gerar loop de erro
      }
    });
  }, 2200);
};

const loadStoredIncidents = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_INCIDENTS);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      localIncidents = parsed.slice(0, MAX_LOCAL_INCIDENTS);
    }
  } catch (_) {}
};

export const isRemoteSentinelEnabled = (): boolean => {
  try {
    const val = localStorage.getItem(STORAGE_KEY_REMOTE_ENABLED);
    return val === null ? true : val === '1';
  } catch {
    return true;
  }
};

export const setRemoteSentinelEnabled = (enabled: boolean) => {
  try {
    localStorage.setItem(STORAGE_KEY_REMOTE_ENABLED, enabled ? '1' : '0');
  } catch (_) {}
  notifySubscribers();
};

const queueRemoteReport = (incident: SentinelIncident) => {
  if (!isRemoteSentinelEnabled()) return;
  if (!sentinelCtx.authReady || !sentinelCtx.dbFirestore) return;
  if (incident.severity === 'low') return;
  if (remoteWritesSessionCount >= MAX_REMOTE_WRITES_PER_SESSION) return;

  const now = Date.now();
  const lastSent = remoteSentTimestamps.get(incident.fingerprint) || 0;
  if (now - lastSent < REMOTE_COOLDOWN_MS) return;

  remoteSentTimestamps.set(incident.fingerprint, now);
  remoteWritesSessionCount += 1;

  scheduleIdle(async () => {
    try {
      const safeAppId = String(incident.appId || 'default').replace(/[^a-zA-Z0-9_.\-]/g, '_').slice(0, 48);
      const docId = `inc_${safeAppId}_${incident.fingerprint}`.slice(0, 110);
      const ref = doc(
        sentinelCtx.dbFirestore,
        'artifacts',
        'GIPP_MASTER',
        'public',
        'data',
        'system_incidents',
        docId
      );
      await setDoc(
        ref,
        {
          id: docId,
          fingerprint: incident.fingerprint,
          category: incident.category,
          severity: incident.severity,
          message: sanitizeDiagnosticText(incident.message, 500),
          stack: sanitizeDiagnosticText(incident.stack || '', 1400),
          moduleView: sanitizeDiagnosticText(incident.moduleView || 'desconhecido', 80),
          fileHint: sanitizeDiagnosticText(incident.fileHint || '', 160),
          appId: safeAppId,
          churchName: sanitizeDiagnosticText(incident.churchName || 'Igreja Cliente', 140),
          userRole: sanitizeDiagnosticText(incident.userRole || 'usuario', 40),
          systemVersion: sanitizeDiagnosticText(incident.systemVersion || '14.0.0', 32),
          occurrences: incident.occurrences,
          firstSeen: incident.firstSeen,
          lastSeen: incident.lastSeen,
          status: 'open',
          quickDiagnosis: sanitizeDiagnosticText(incident.quickDiagnosis || '', 500),
        },
        { merge: true }
      );
    } catch (_) {
      // Nunca dispara novo erro caso a rede ou permissão falhe ao reportar
    }
  });
};

export const recordSentinelIncident = (params: {
  category: IncidentCategory;
  message: string;
  stack?: string;
  filename?: string;
  durationMs?: number;
  severityOverride?: IncidentSeverity;
  skipNoiseFilter?: boolean;
}): SentinelIncident | null => {
  const cleanMessage = sanitizeDiagnosticText(params.message || '', 500);
  if (!params.skipNoiseFilter && isNoiseMessage(cleanMessage, params.filename)) {
    return null;
  }

  const cleanStack = sanitizeDiagnosticText(params.stack || '', 1600);
  const fileHint = extractFileHint(cleanStack, params.filename);
  const pattern = matchKnownPattern(params.category, cleanMessage);
  const severity = params.severityOverride || pattern.severity;
  const fingerprint = simpleHash(`${params.category}|${cleanMessage.slice(0, 140)}|${fileHint}`);
  const nowIso = new Date().toISOString();

  const existingIdx = localIncidents.findIndex((i) => i.fingerprint === fingerprint);
  let target: SentinelIncident;

  if (existingIdx >= 0) {
    const existing = localIncidents[existingIdx];
    target = {
      ...existing,
      occurrences: existing.occurrences + 1,
      lastSeen: nowIso,
      status: 'open',
      moduleView: sentinelCtx.activeView || existing.moduleView,
      stack: cleanStack || existing.stack,
      fileHint: fileHint || existing.fileHint,
      durationMs: params.durationMs ?? existing.durationMs,
    };
    localIncidents.splice(existingIdx, 1);
    localIncidents.unshift(target);
  } else {
    target = {
      id: `loc_${fingerprint}_${Date.now().toString(36)}`,
      fingerprint,
      source: 'local',
      category: params.category,
      severity,
      message: cleanMessage,
      stack: cleanStack,
      moduleView: sentinelCtx.activeView || 'dashboard',
      fileHint,
      appId: sentinelCtx.appId,
      churchName: sentinelCtx.churchName,
      userRole: sentinelCtx.userRole,
      systemVersion: sentinelCtx.systemVersion,
      occurrences: 1,
      firstSeen: nowIso,
      lastSeen: nowIso,
      status: 'open',
      durationMs: params.durationMs,
      quickDiagnosis: pattern.diagnosis,
      quickActionId: pattern.quickActionId,
    };
    localIncidents.unshift(target);
    if (localIncidents.length > MAX_LOCAL_INCIDENTS) {
      localIncidents = localIncidents.slice(0, MAX_LOCAL_INCIDENTS);
    }
  }

  persistLocalIncidentsDebounced();
  notifySubscribers();
  queueRemoteReport(target);
  return target;
};

export const configureSentinelContext = (partial: Partial<SentinelContextState>) => {
  Object.assign(sentinelCtx, partial);
};

export const initSystemSentinel = () => {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;
  loadStoredIncidents();

  // 1. Captura passiva de erros JS não tratados (zero polling)
  window.addEventListener(
    'error',
    (event: ErrorEvent) => {
      const targetEl = event.target as HTMLElement | null;
      if (targetEl && targetEl !== (window as any) && targetEl.tagName === 'SCRIPT') {
        const src = (targetEl as HTMLScriptElement).src || '';
        if (src && !src.includes('chrome-extension')) {
          recordSentinelIncident({
            category: 'chunk_load',
            message: `Falha ao carregar script do aplicativo: ${src}`,
            filename: src,
          });
        }
        return;
      }

      const msg = event.message || event.error?.message || '';
      const stack = event.error?.stack || '';
      const isChunk = msg.toLowerCase().includes('dynamically imported module');
      recordSentinelIncident({
        category: isChunk ? 'chunk_load' : 'runtime',
        message: msg,
        stack,
        filename: event.filename,
      });
    },
    true
  );

  // 2. Captura passiva de Promises rejeitadas (Firestore, Fetch, async)
  window.addEventListener('unhandledrejection', (event: PromiseRejectionEvent) => {
    const reason = event.reason;
    const msg =
      typeof reason === 'string'
        ? reason
        : reason?.message || reason?.code || String(reason || '');
    const stack = reason?.stack || '';
    const lower = msg.toLowerCase();
    const isChunk = lower.includes('dynamically imported module');
    const isFirestore =
      lower.includes('firestore') ||
      lower.includes('permission-denied') ||
      lower.includes('firebase');
    const isNet = lower.includes('failed to fetch') || lower.includes('networkerror');

    recordSentinelIncident({
      category: isChunk
        ? 'chunk_load'
        : isFirestore
          ? 'firestore'
          : isNet
            ? 'network'
            : 'promise',
      message: msg,
      stack,
    });
  });

  // 3. Detector passivo nativo de lentidão (Long Tasks > 280ms) — custo zero de CPU
  try {
    if ('PerformanceObserver' in window && PerformanceObserver.supportedEntryTypes?.includes('longtask')) {
      const observer = new PerformanceObserver((list) => {
        const now = Date.now();
        if (now - lastLongTaskAt < LONGTASK_COOLDOWN_MS) return;
        const entries = list.getEntries();
        for (const entry of entries) {
          if (entry.duration >= LONGTASK_THRESHOLD_MS) {
            lastLongTaskAt = now;
            recordSentinelIncident({
              category: 'performance',
              message: `Bloqueio de fluidez detectado na tela "${sentinelCtx.activeView}" (${Math.round(entry.duration)} ms na thread principal).`,
              durationMs: Math.round(entry.duration),
              severityOverride: entry.duration >= 600 ? 'high' : 'medium',
            });
            break;
          }
        }
      });
      observer.observe({ entryTypes: ['longtask'] });
    }
  } catch (_) {
    // Navegador sem suporte a PerformanceObserver longtask
  }
};

export const reportErrorBoundaryCrash = (error: any, componentStack?: string) => {
  const msg = error?.message || String(error || 'Erro de renderização React');
  const isChunk = msg.toLowerCase().includes('dynamically imported module');
  recordSentinelIncident({
    category: isChunk ? 'chunk_load' : 'react_boundary',
    message: msg,
    stack: `${error?.stack || ''}\n${componentStack || ''}`.trim(),
  });
};

export const getLocalSentinelIncidents = (): SentinelIncident[] => [...localIncidents];

export const subscribeSentinel = (callback: () => void): (() => void) => {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
};

export const updateLocalIncidentAiDiagnosis = (
  incidentId: string,
  aiDiagnosis: SentinelIncident['aiDiagnosis']
) => {
  localIncidents = localIncidents.map((item) =>
    item.id === incidentId ? { ...item, aiDiagnosis } : item
  );
  persistLocalIncidentsDebounced();
  notifySubscribers();
};

export const markLocalIncidentStatus = (incidentId: string, status: 'open' | 'resolved') => {
  localIncidents = localIncidents.map((item) =>
    item.id === incidentId ? { ...item, status } : item
  );
  persistLocalIncidentsDebounced();
  notifySubscribers();
};

export const removeLocalIncident = (incidentId: string) => {
  localIncidents = localIncidents.filter((item) => item.id !== incidentId);
  persistLocalIncidentsDebounced();
  notifySubscribers();
};

export const clearAllLocalIncidents = () => {
  localIncidents = [];
  try {
    localStorage.removeItem(STORAGE_KEY_INCIDENTS);
  } catch (_) {}
  notifySubscribers();
};

/** Busca incidentes reportados por todas as igrejas clientes no GIPP_MASTER */
export const fetchRemoteMultiClientIncidents = async (
  dbFirestore: any
): Promise<SentinelIncident[]> => {
  if (!dbFirestore) return [];
  try {
    const colRef = collection(
      dbFirestore,
      'artifacts',
      'GIPP_MASTER',
      'public',
      'data',
      'system_incidents'
    );
    const snap = await getDocs(query(colRef, limit(120)));
    const list: SentinelIncident[] = [];
    snap.forEach((d) => {
      const raw: any = d.data() || {};
      list.push({
        id: d.id,
        fingerprint: raw.fingerprint || d.id,
        source: 'remote',
        category: raw.category || 'runtime',
        severity: raw.severity || 'medium',
        message: raw.message || 'Incidente reportado remotamente',
        stack: raw.stack || '',
        moduleView: raw.moduleView || 'desconhecido',
        fileHint: raw.fileHint || '',
        appId: raw.appId || 'desconhecido',
        churchName: raw.churchName || raw.appId || 'Igreja Cliente',
        userRole: raw.userRole || 'usuario',
        systemVersion: raw.systemVersion || '14.0.0',
        occurrences: Number(raw.occurrences) || 1,
        firstSeen: raw.firstSeen || new Date().toISOString(),
        lastSeen: raw.lastSeen || new Date().toISOString(),
        status: raw.status === 'resolved' ? 'resolved' : 'open',
        quickDiagnosis: raw.quickDiagnosis || '',
      });
    });
    list.sort((a, b) => new Date(b.lastSeen).getTime() - new Date(a.lastSeen).getTime());
    return list;
  } catch (err) {
    console.warn('[Sentinela Multi-Cliente] Não foi possível carregar incidentes remotos:', err);
    return [];
  }
};

export const updateRemoteIncidentStatus = async (
  dbFirestore: any,
  incident: SentinelIncident,
  status: 'open' | 'resolved'
) => {
  if (!dbFirestore || !incident?.id) return;
  const ref = doc(
    dbFirestore,
    'artifacts',
    'GIPP_MASTER',
    'public',
    'data',
    'system_incidents',
    incident.id
  );
  await setDoc(
    ref,
    {
      id: incident.id,
      fingerprint: incident.fingerprint,
      category: incident.category,
      severity: incident.severity,
      message: incident.message,
      appId: incident.appId,
      status,
      lastSeen: incident.lastSeen,
    },
    { merge: true }
  );
};

export const deleteRemoteIncident = async (dbFirestore: any, incidentId: string) => {
  if (!dbFirestore || !incidentId) return;
  const ref = doc(
    dbFirestore,
    'artifacts',
    'GIPP_MASTER',
    'public',
    'data',
    'system_incidents',
    incidentId
  );
  await deleteDoc(ref);
};

/** Varredura sob demanda de integridade do banco e do navegador (nunca roda sozinha) */
export const runSystemIntegrityAudit = (db: any): SystemIntegrityReport => {
  const findings: IntegrityFinding[] = [];
  const financeiro: any[] = Array.isArray(db?.financeiro) ? db.financeiro.filter((f: any) => f && !f.deleted) : [];
  const membros: any[] = Array.isArray(db?.membros) ? db.membros.filter((m: any) => m && !m.deleted) : [];
  const agenda: any[] = Array.isArray(db?.agenda) ? db.agenda.filter((a: any) => a && !a.deleted) : [];

  // 1. Lançamentos financeiros com valor inválido (NaN, string com vírgula ou negativo)
  const invalidFin = financeiro.filter((f) => {
    const raw = f.valor;
    if (raw === null || raw === undefined || raw === '') return true;
    const num = typeof raw === 'number' ? raw : Number(String(raw).replace(',', '.'));
    return !Number.isFinite(num) || num < 0 || (typeof raw === 'string' && raw.includes(','));
  });
  if (invalidFin.length > 0) {
    findings.push({
      id: 'fin_invalid_values',
      title: 'Lançamentos financeiros com formato numérico inválido',
      area: 'Financeiro',
      severity: 'high',
      count: invalidFin.length,
      description: `${invalidFin.length} lançamento(s) possuem valor nulo, negativo ou com vírgula em texto, podendo distorcer o saldo e o DRE.`,
      recommendation: 'Normalizar automaticamente os valores para número decimal válido.',
      autoFixId: 'fix_invalid_financial_values',
      autoFixLabel: 'Normalizar Valores',
    });
  }

  // 2. Registros órfãos sem congregacao_id
  const missingCongFin = financeiro.filter((f) => !f.congregacao_id);
  const missingCongMem = membros.filter((m) => !m.congregacao_id);
  const totalMissingCong = missingCongFin.length + missingCongMem.length;
  if (totalMissingCong > 0) {
    findings.push({
      id: 'missing_congregacao',
      title: 'Registros sem vínculo de Congregação / Sede',
      area: 'Financeiro',
      severity: 'medium',
      count: totalMissingCong,
      description: `${missingCongFin.length} lançamento(s) financeiro(s) e ${missingCongMem.length} membro(s) estão sem "congregacao_id", podendo ficar ocultos em filtros de filial.`,
      recommendation: 'Vincular automaticamente os registros sem filial à congregação "sede".',
      autoFixId: 'normalize_missing_congregacao',
      autoFixLabel: 'Vincular à Sede',
    });
  }

  // 3. CPFs duplicados em Membros
  const cpfMap = new Map<string, number>();
  membros.forEach((m) => {
    const cleanCpf = String(m.cpf || '').replace(/\D/g, '');
    if (cleanCpf.length === 11) {
      cpfMap.set(cleanCpf, (cpfMap.get(cleanCpf) || 0) + 1);
    }
  });
  const duplicatedCpfs = Array.from(cpfMap.values()).filter((c) => c > 1).length;
  if (duplicatedCpfs > 0) {
    findings.push({
      id: 'dup_member_cpf',
      title: 'Membros com CPF duplicado na base',
      area: 'Membros',
      severity: 'medium',
      count: duplicatedCpfs,
      description: `${duplicatedCpfs} CPF(s) aparecem em mais de um cadastro ativo de membro, o que pode gerar duplicidade no Portal do Membro e relatórios.`,
      recommendation: 'Revisar os cadastros duplicados no módulo de Secretaria / Membros e consolidar.',
    });
  }

  // 4. Tamanho estimado do Backup em Nuvem vs limite de 1 MB do Firestore
  let backupEstimatedKb = 0;
  try {
    const clone = JSON.parse(JSON.stringify(db || {}));
    const stripHeavy = (obj: any) => {
      if (!obj || typeof obj !== 'object') return;
      Object.keys(obj).forEach((k) => {
        if (typeof obj[k] === 'string' && (obj[k].startsWith('data:image') || obj[k].length > 10000)) {
          obj[k] = '[IMG]';
        } else if (typeof obj[k] === 'object') {
          stripHeavy(obj[k]);
        }
      });
    };
    stripHeavy(clone);
    const bytes = new Blob([JSON.stringify(clone)]).size;
    backupEstimatedKb = Math.round(bytes / 1024);
  } catch (_) {}

  if (backupEstimatedKb > 720) {
    findings.push({
      id: 'backup_near_limit',
      title: 'Backup em Nuvem próximo do limite de 1 MB do Firestore',
      area: 'Backup & Nuvem',
      severity: backupEstimatedKb > 920 ? 'critical' : 'high',
      count: backupEstimatedKb,
      description: `O snapshot atual da base ocupa ~${backupEstimatedKb} KB (limite do documento Firestore: 1.024 KB).`,
      recommendation: 'Manter backups locais (.json) regulares e avaliar particionamento de backups em nuvem.',
    });
  }

  // 5. Uso do localStorage
  let localStorageBytes = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i) || '';
      const v = localStorage.getItem(k) || '';
      localStorageBytes += (k.length + v.length) * 2;
    }
  } catch (_) {}
  const localStorageKb = Math.round(localStorageBytes / 1024);

  if (localStorageKb > 3200) {
    findings.push({
      id: 'local_storage_heavy',
      title: 'Cache local do navegador elevado',
      area: 'Cache Local',
      severity: 'high',
      count: localStorageKb,
      description: `O navegador está utilizando ~${localStorageKb} KB de localStorage (limite típico: ~5.120 KB), podendo causar lentidão ou erro QuotaExceededError.`,
      recommendation: 'Executar limpeza segura de caches temporários sem desconectar o usuário.',
      autoFixId: 'clean_heavy_local_cache',
      autoFixLabel: 'Limpar Cache Seguro',
    });
  }

  // 6. Dados institucionais essenciais
  const igreja = db?.igreja || {};
  const missingInfo: string[] = [];
  if (!igreja.nome) missingInfo.push('Nome da Igreja');
  if (!igreja.pastor) missingInfo.push('Pastor Presidente');
  if (!igreja.cnpj) missingInfo.push('CNPJ');
  if (missingInfo.length > 0) {
    findings.push({
      id: 'missing_church_settings',
      title: 'Campos institucionais incompletos',
      area: 'Configurações',
      severity: 'low',
      count: missingInfo.length,
      description: `Faltam preencher: ${missingInfo.join(', ')}. Isso impacta certificados, relatórios oficiais e recibos.`,
      recommendation: 'Preencher os dados institucionais na tela Dados da Igreja (usuário Master).',
    });
  }

  // Cálculo transparente de pontuação de saúde (0-100)
  let score = 100;
  findings.forEach((f) => {
    if (f.severity === 'critical') score -= 25;
    else if (f.severity === 'high') score -= 15;
    else if (f.severity === 'medium') score -= 8;
    else score -= 3;
  });
  score = Math.max(15, Math.min(100, score));

  return {
    scannedAt: new Date().toISOString(),
    score,
    backupEstimatedKb,
    localStorageKb,
    totalRecords: financeiro.length + membros.length + agenda.length,
    findings,
  };
};

/** Executa reparo automático seguro (dados/cache) sob comando explícito do Desenvolvedor */
export const executeSafeAutoHeal = async (
  fixId: IntegrityFinding['autoFixId'],
  params: { db: any; dbFirestore: any; appId: string; setDbState?: any }
): Promise<{ ok: boolean; summary: string }> => {
  const { db, dbFirestore, appId, setDbState } = params;

  if (fixId === 'clean_heavy_local_cache') {
    const protectedPrefixes = [
      'gipp_user_session',
      'gipp_app_id',
      'gipp_official_system_',
      'gipp_login_premium_',
      'gipp_saas_tenants_cache',
      'gipp_theme',
      'gipp_os_theme',
    ];
    let removed = 0;
    try {
      const keys: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k) keys.push(k);
      }
      keys.forEach((k) => {
        const isProtected = protectedPrefixes.some((p) => k.startsWith(p));
        if (!isProtected && (k.includes('cache') || k.includes('backup') || k.includes('temp') || k.includes('ebd_cover'))) {
          localStorage.removeItem(k);
          removed += 1;
        }
      });
    } catch (_) {}
    return {
      ok: true,
      summary:
        removed > 0
          ? `Limpeza concluída: ${removed} entrada(s) temporária(s) removida(s) sem afetar sua sessão.`
          : 'Nenhum cache temporário excedente encontrado; o armazenamento local está otimizado.',
    };
  }

  if (fixId === 'normalize_missing_congregacao') {
    if (!dbFirestore || !appId) {
      return { ok: false, summary: 'Conexão com o Firestore indisponível no momento.' };
    }
    const finToFix = (Array.isArray(db?.financeiro) ? db.financeiro : []).filter(
      (f: any) => f && !f.deleted && f.id && !f.congregacao_id
    );
    const memToFix = (Array.isArray(db?.membros) ? db.membros : []).filter(
      (m: any) => m && !m.deleted && m.id && !m.congregacao_id
    );

    const total = finToFix.length + memToFix.length;
    if (total === 0) {
      return { ok: true, summary: 'Todos os registros já estão vinculados a uma congregação.' };
    }

    const batch = writeBatch(dbFirestore);
    finToFix.slice(0, 200).forEach((f: any) => {
      batch.set(
        doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'financeiro', f.id),
        { congregacao_id: 'sede' },
        { merge: true }
      );
    });
    memToFix.slice(0, 200).forEach((m: any) => {
      batch.set(
        doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'membros', m.id),
        { congregacao_id: 'sede' },
        { merge: true }
      );
    });
    await batch.commit();

    if (setDbState) {
      setDbState((prev: any) => ({
        ...prev,
        financeiro: (prev.financeiro || []).map((f: any) =>
          f && !f.congregacao_id ? { ...f, congregacao_id: 'sede' } : f
        ),
        membros: (prev.membros || []).map((m: any) =>
          m && !m.congregacao_id ? { ...m, congregacao_id: 'sede' } : m
        ),
      }));
    }

    return {
      ok: true,
      summary: `${Math.min(total, 400)} registro(s) normalizado(s) com congregacao_id = "sede".`,
    };
  }

  if (fixId === 'fix_invalid_financial_values') {
    if (!dbFirestore || !appId) {
      return { ok: false, summary: 'Conexão com o Firestore indisponível no momento.' };
    }
    const invalidFin = (Array.isArray(db?.financeiro) ? db.financeiro : []).filter((f: any) => {
      if (!f || f.deleted || !f.id) return false;
      const raw = f.valor;
      if (raw === null || raw === undefined || raw === '') return true;
      const num = typeof raw === 'number' ? raw : Number(String(raw).replace(',', '.'));
      return !Number.isFinite(num) || num < 0 || (typeof raw === 'string' && raw.includes(','));
    });

    if (invalidFin.length === 0) {
      return { ok: true, summary: 'Todos os lançamentos financeiros estão com valores válidos.' };
    }

    const batch = writeBatch(dbFirestore);
    const fixedMap = new Map<string, number>();

    invalidFin.slice(0, 250).forEach((f: any) => {
      const parsed = Number(String(f.valor ?? '0').replace(',', '.'));
      const cleanVal = Number.isFinite(parsed) && parsed >= 0 ? Number(parsed.toFixed(2)) : 0;
      fixedMap.set(f.id, cleanVal);
      batch.set(
        doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'financeiro', f.id),
        { valor: cleanVal },
        { merge: true }
      );
    });

    await batch.commit();

    if (setDbState) {
      setDbState((prev: any) => ({
        ...prev,
        financeiro: (prev.financeiro || []).map((f: any) =>
          f && fixedMap.has(f.id) ? { ...f, valor: fixedMap.get(f.id) } : f
        ),
      }));
    }

    return {
      ok: true,
      summary: `${fixedMap.size} lançamento(s) financeiro(s) normalizado(s) com segurança.`,
    };
  }

  return { ok: false, summary: 'Rotina de reparo não reconhecida.' };
};

/** Gera o pacote técnico pronto para colar no ambiente DEV e aplicar o patch */
export const buildDevPatchClipboardPackage = (incident: SentinelIncident): string => {
  const lines = [
    `[REPARO DEV — SENTINELA GIPP]`,
    `Severidade: ${incident.severity.toUpperCase()} | Categoria: ${incident.category}`,
    `Cliente: ${incident.churchName} (App ID: ${incident.appId}) | Tela/Módulo: ${incident.moduleView}`,
    `Ocorrências: ${incident.occurrences} | Última vez: ${new Date(incident.lastSeen).toLocaleString('pt-BR')}`,
    incident.fileHint ? `Arquivo provável: ${incident.fileHint}` : '',
    `Erro detectado: ${incident.message}`,
    incident.stack ? `\nStack Trace:\n${incident.stack.slice(0, 800)}` : '',
    incident.aiDiagnosis
      ? `\nDiagnóstico IA:\n- Causa raiz: ${incident.aiDiagnosis.causaRaiz}\n- Arquivos: ${incident.aiDiagnosis.arquivosProvaveis}\n\nCódigo sugerido para correção:\n${incident.aiDiagnosis.codigoCorrecao}`
      : incident.quickDiagnosis
        ? `\nDiagnóstico rápido:\n${incident.quickDiagnosis}`
        : '',
    `\nSolicitação: Aplique esta correção no código-fonte mantendo a compatibilidade e fluidez do sistema.`,
  ];
  return lines.filter(Boolean).join('\n');
};
