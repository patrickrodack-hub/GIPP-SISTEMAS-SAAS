import React, { useState, useEffect, useContext, useMemo, useCallback } from 'react';
import {
  ShieldAlert,
  Sparkles,
  Copy,
  Check,
  RefreshCw,
  Wrench,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Building2,
  Code2,
  Search,
  Activity,
  Cpu,
  HardDrive,
  Database,
  Play,
  RotateCcw,
  Lightbulb,
  Loader2,
  Terminal,
  Globe,
  ShieldCheck,
  ArrowUpRight,
  Layers,
} from 'lucide-react';
import { ChurchContext, copyToClipboard } from '../App';
import {
  SentinelIncident,
  IncidentSeverity,
  IncidentCategory,
  SystemIntegrityReport,
  IntegrityFinding,
  getLocalSentinelIncidents,
  subscribeSentinel,
  recordSentinelIncident,
  updateLocalIncidentAiDiagnosis,
  markLocalIncidentStatus,
  removeLocalIncident,
  clearAllLocalIncidents,
  isRemoteSentinelEnabled,
  setRemoteSentinelEnabled,
  fetchRemoteMultiClientIncidents,
  updateRemoteIncidentStatus,
  deleteRemoteIncident,
  runSystemIntegrityAudit,
  executeSafeAutoHeal,
  buildDevPatchClipboardPackage,
} from '../services/systemSentinelService';

interface SentinelDevPanelProps {
  tenants?: any[];
}

interface ImprovementSuggestion {
  id: string;
  area: 'Performance' | 'Estabilidade' | 'Segurança' | 'UX' | 'Arquitetura';
  prioridade: 'Alta' | 'Média' | 'Baixa';
  titulo: string;
  diagnostico: string;
  acaoRecomendada: string;
  promptDev: string;
}

type SentinelSubTab = 'incidentes' | 'auto_reparo' | 'melhorias' | 'multi_cliente';

const SEVERITY_META: Record<
  IncidentSeverity,
  { label: string; textClass: string; dotClass: string; rank: number }
> = {
  critical: {
    label: 'Crítico',
    textClass: 'text-rose-600 dark:text-rose-400',
    dotClass: 'bg-rose-500',
    rank: 4,
  },
  high: {
    label: 'Alto',
    textClass: 'text-amber-600 dark:text-amber-400',
    dotClass: 'bg-amber-500',
    rank: 3,
  },
  medium: {
    label: 'Médio',
    textClass: 'text-indigo-600 dark:text-indigo-400',
    dotClass: 'bg-indigo-500',
    rank: 2,
  },
  low: {
    label: 'Baixo',
    textClass: 'text-slate-500 dark:text-slate-400',
    dotClass: 'bg-slate-400',
    rank: 1,
  },
};

const CATEGORY_LABELS: Record<IncidentCategory, string> = {
  runtime: 'Runtime JS',
  promise: 'Promise / Async',
  react_boundary: 'Render React',
  chunk_load: 'Módulo / Chunk',
  firestore: 'Firestore / Banco',
  performance: 'Fluidez / Lentidão',
  network: 'Rede / API',
};

const formatRelativeTime = (iso?: string): string => {
  if (!iso) return 'agora';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'há segundos';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `há ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `há ${diffHours}h`;
  const diffDays = Math.floor(diffHours / 24);
  return `há ${diffDays}d`;
};

const parseJsonSafe = <T,>(rawText: string): T | null => {
  if (!rawText) return null;
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const startObj = cleaned.indexOf('{');
    const endObj = cleaned.lastIndexOf('}');
    if (startObj >= 0 && endObj > startObj) {
      try {
        return JSON.parse(cleaned.slice(startObj, endObj + 1)) as T;
      } catch {}
    }
    const startArr = cleaned.indexOf('[');
    const endArr = cleaned.lastIndexOf(']');
    if (startArr >= 0 && endArr > startArr) {
      try {
        return JSON.parse(cleaned.slice(startArr, endArr + 1)) as T;
      } catch {}
    }
    return null;
  }
};

export const SentinelDevPanel: React.FC<SentinelDevPanelProps> = ({ tenants = [] }) => {
  const { db, dbFirestore, appId, setDbState, addToast, callGeminiAI } = useContext(ChurchContext);

  const [subTab, setSubTab] = useState<SentinelSubTab>('incidentes');
  const [localIncidents, setLocalIncidents] = useState<SentinelIncident[]>(() =>
    getLocalSentinelIncidents()
  );
  const [remoteIncidents, setRemoteIncidents] = useState<SentinelIncident[]>([]);
  const [loadingRemote, setLoadingRemote] = useState(false);
  const [remoteEnabled, setRemoteEnabled] = useState<boolean>(() => isRemoteSentinelEnabled());
  const [lastRemoteSync, setLastRemoteSync] = useState<string | null>(null);

  // Filtros de incidentes
  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'all' | IncidentSeverity>('all');
  const [statusFilter, setStatusFilter] = useState<'open' | 'resolved' | 'all'>('open');
  const [clientFilter, setClientFilter] = useState<string>('all');
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);

  // Diagnóstico IA por incidente (também persiste em memória para incidentes remotos)
  const [remoteDiagnosisCache, setRemoteDiagnosisCache] = useState<
    Record<string, SentinelIncident['aiDiagnosis']>
  >({});
  const [diagnosingId, setDiagnosingId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Auditoria de Integridade & Auto-Reparo
  const [integrityReport, setIntegrityReport] = useState<SystemIntegrityReport>(() =>
    runSystemIntegrityAudit(db)
  );
  const [runningAutoFixId, setRunningAutoFixId] = useState<string | null>(null);

  // Engenheiro IA — Melhorias Contínuas
  const [improvements, setImprovements] = useState<ImprovementSuggestion[]>([]);
  const [generatingImprovements, setGeneratingImprovements] = useState(false);
  const [improvementsGeneratedAt, setImprovementsGeneratedAt] = useState<string | null>(null);

  // Subscreve ao Sentinela local (zero polling)
  useEffect(() => {
    setLocalIncidents(getLocalSentinelIncidents());
    return subscribeSentinel(() => {
      setLocalIncidents(getLocalSentinelIncidents());
      setRemoteEnabled(isRemoteSentinelEnabled());
    });
  }, []);

  const loadRemoteIncidents = useCallback(
    async (silent = false) => {
      if (!dbFirestore) return;
      setLoadingRemote(true);
      try {
        const list = await fetchRemoteMultiClientIncidents(dbFirestore);
        setRemoteIncidents(list);
        setLastRemoteSync(new Date().toISOString());
        if (!silent) {
          addToast(
            `Sentinela Multi-Cliente sincronizado: ${list.length} ocorrência(s) na nuvem.`,
            'success'
          );
        }
      } catch {
        if (!silent) {
          addToast('Não foi possível sincronizar os incidentes multi-cliente agora.', 'error');
        }
      } finally {
        setLoadingRemote(false);
      }
    },
    [dbFirestore, addToast]
  );

  // Carrega incidentes remotos uma única vez ao abrir o painel do desenvolvedor
  useEffect(() => {
    loadRemoteIncidents(true);
  }, [loadRemoteIncidents]);

  // Mescla incidentes locais e remotos sem duplicar o mesmo appId + fingerprint
  const allIncidents = useMemo(() => {
    const merged = new Map<string, SentinelIncident>();
    remoteIncidents.forEach((inc) => {
      const key = `${inc.appId}::${inc.fingerprint}`;
      merged.set(key, {
        ...inc,
        aiDiagnosis: remoteDiagnosisCache[inc.id] || inc.aiDiagnosis,
      });
    });
    localIncidents.forEach((inc) => {
      const key = `${inc.appId}::${inc.fingerprint}`;
      const existing = merged.get(key);
      if (existing) {
        merged.set(key, {
          ...existing,
          occurrences: Math.max(existing.occurrences, inc.occurrences),
          lastSeen:
            new Date(inc.lastSeen).getTime() >= new Date(existing.lastSeen).getTime()
              ? inc.lastSeen
              : existing.lastSeen,
          stack: inc.stack || existing.stack,
          quickDiagnosis: inc.quickDiagnosis || existing.quickDiagnosis,
          quickActionId: inc.quickActionId || existing.quickActionId,
          aiDiagnosis: inc.aiDiagnosis || existing.aiDiagnosis,
        });
      } else {
        merged.set(key, inc);
      }
    });
    return Array.from(merged.values()).sort(
      (a, b) => new Date(b.lastSeen).getTime() - new Date(a.lastSeen).getTime()
    );
  }, [localIncidents, remoteIncidents, remoteDiagnosisCache]);

  const filteredIncidents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allIncidents.filter((inc) => {
      if (statusFilter !== 'all' && inc.status !== statusFilter) return false;
      if (severityFilter !== 'all' && inc.severity !== severityFilter) return false;
      if (clientFilter !== 'all' && inc.appId !== clientFilter) return false;
      if (q) {
        const hay = `${inc.message} ${inc.churchName} ${inc.appId} ${inc.moduleView} ${inc.fileHint || ''} ${inc.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allIncidents, searchQuery, severityFilter, statusFilter, clientFilter]);

  const selectedIncident = useMemo(() => {
    if (!filteredIncidents.length) return null;
    return (
      filteredIncidents.find((i) => i.id === selectedIncidentId) || filteredIncidents[0]
    );
  }, [filteredIncidents, selectedIncidentId]);

  useEffect(() => {
    if (selectedIncident && selectedIncident.id !== selectedIncidentId) {
      setSelectedIncidentId(selectedIncident.id);
    } else if (!selectedIncident && selectedIncidentId !== null) {
      setSelectedIncidentId(null);
    }
  }, [selectedIncident, selectedIncidentId]);

  // Agregação Multi-Cliente (combina tenants cadastrados + clientes com incidentes)
  const clientHealthRows = useMemo(() => {
    const map = new Map<
      string,
      {
        appId: string;
        churchName: string;
        plano: string;
        licencaStatus: string;
        openCount: number;
        criticalCount: number;
        resolvedCount: number;
        lastSeen: string | null;
      }
    >();

    if (appId) {
      map.set(appId, {
        appId,
        churchName: db?.igreja?.nome || 'Igreja Atual (Local)',
        plano: db?.igreja?.plano || 'Local',
        licencaStatus: 'ativo',
        openCount: 0,
        criticalCount: 0,
        resolvedCount: 0,
        lastSeen: null,
      });
    }

    (Array.isArray(tenants) ? tenants : []).forEach((t: any) => {
      const tid = String(t?.id || '').trim();
      if (!tid) return;
      map.set(tid, {
        appId: tid,
        churchName: t.nome || tid,
        plano: t.plano || 'Padrão',
        licencaStatus: t.licenca_status || 'ativo',
        openCount: 0,
        criticalCount: 0,
        resolvedCount: 0,
        lastSeen: null,
      });
    });

    allIncidents.forEach((inc) => {
      const cid = inc.appId || 'desconhecido';
      const current = map.get(cid) || {
        appId: cid,
        churchName: inc.churchName || cid,
        plano: 'Cliente Remoto',
        licencaStatus: 'ativo',
        openCount: 0,
        criticalCount: 0,
        resolvedCount: 0,
        lastSeen: null,
      };
      if (inc.status === 'open') {
        current.openCount += 1;
        if (inc.severity === 'critical' || inc.severity === 'high') {
          current.criticalCount += 1;
        }
      } else {
        current.resolvedCount += 1;
      }
      if (
        !current.lastSeen ||
        new Date(inc.lastSeen).getTime() > new Date(current.lastSeen).getTime()
      ) {
        current.lastSeen = inc.lastSeen;
      }
      map.set(cid, current);
    });

    return Array.from(map.values()).sort((a, b) => {
      if (b.criticalCount !== a.criticalCount) return b.criticalCount - a.criticalCount;
      if (b.openCount !== a.openCount) return b.openCount - a.openCount;
      return a.churchName.localeCompare(b.churchName);
    });
  }, [tenants, allIncidents, appId, db?.igreja?.nome, db?.igreja?.plano]);

  // Métricas KPI
  const kpiStats = useMemo(() => {
    const openList = allIncidents.filter((i) => i.status === 'open');
    const criticalOrHigh = openList.filter(
      (i) => i.severity === 'critical' || i.severity === 'high'
    ).length;
    const affectedClients = new Set(openList.map((i) => i.appId)).size;
    return {
      openCount: openList.length,
      criticalOrHigh,
      monitoredClients: clientHealthRows.length,
      affectedClients,
    };
  }, [allIncidents, clientHealthRows.length]);

  const handleCopyText = async (text: string, key: string, toastMsg: string) => {
    try {
      if (typeof copyToClipboard === 'function') {
        copyToClipboard(text);
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
      setCopiedKey(key);
      addToast(toastMsg, 'success');
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2200);
    } catch {
      addToast('Não foi possível copiar para a área de transferência.', 'error');
    }
  };

  const handleSimulateIncident = () => {
    const simulated = recordSentinelIncident({
      category: 'runtime',
      message:
        "TypeError: Cannot read properties of undefined (reading 'toFixed') ao calcular subtotal do relatório financeiro",
      stack:
        'TypeError: Cannot read properties of undefined (reading \'toFixed\')\n    at formatValorRelatorio (src/components/ModuleFinanceiro.tsx:412:24)\n    at renderResumoMensal (src/components/ModuleFinanceiro.tsx:589:18)',
      filename: '/src/components/ModuleFinanceiro.tsx',
      severityOverride: 'high',
      skipNoiseFilter: true,
    });
    if (simulated) {
      setStatusFilter('open');
      setClientFilter('all');
      setSeverityFilter('all');
      setSelectedIncidentId(simulated.id);
      addToast(
        'Incidente de teste registrado instantaneamente. Clique em "Diagnosticar & Gerar Código (IA)" para ver o patch.',
        'info'
      );
    }
  };

  const handleDiagnoseWithAI = async (incident: SentinelIncident) => {
    if (!callGeminiAI) {
      addToast('Serviço de IA indisponível neste contexto.', 'error');
      return;
    }
    setDiagnosingId(incident.id);
    try {
      const prompt = `Você é um Engenheiro de Software Sênior especializado em React 18, TypeScript, Tailwind CSS e Firebase Firestore trabalhando no sistema GIPP (Gestão de Igrejas).

Analise o incidente real capturado pelo Sentinela DEV 24h e retorne SOMENTE um JSON válido (sem texto antes ou depois, sem markdown extra) com exatamente estas 4 chaves de string:
{
  "causaRaiz": "Explicação objetiva e técnica em português (2 a 3 frases) do motivo exato do erro.",
  "arquivosProvaveis": "Lista curta de arquivos prováveis no projeto (ex: src/components/ModuleFinanceiro.tsx, firestore.rules).",
  "codigoCorrecao": "Trecho de código TypeScript/React ou Firestore Rules pronto para colar e corrigir o problema de forma definitiva e defensiva.",
  "validacao": "Passo prático curto (1 a 2 frases) para confirmar que o erro foi resolvido sem impactar a fluidez."
}

DADOS DO INCIDENTE:
- Categoria: ${incident.category}
- Severidade: ${incident.severity}
- Tela / Módulo ativo: ${incident.moduleView}
- Arquivo provável: ${incident.fileHint || 'não informado'}
- Cliente: ${incident.churchName} (App ID: ${incident.appId})
- Ocorrências: ${incident.occurrences}
- Versão do sistema: ${incident.systemVersion}
- Mensagem: ${incident.message}
- Stack trace:
${incident.stack || 'Sem stack detalhado'}
${incident.quickDiagnosis ? `- Pré-diagnóstico local: ${incident.quickDiagnosis}` : ''}`;

      const raw = await callGeminiAI(prompt);
      const parsed = parseJsonSafe<{
        causaRaiz?: string;
        arquivosProvaveis?: string;
        codigoCorrecao?: string;
        validacao?: string;
      }>(String(raw || ''));

      const aiDiagnosis: SentinelIncident['aiDiagnosis'] = parsed?.codigoCorrecao
        ? {
            causaRaiz:
              parsed.causaRaiz || 'Causa raiz identificada com base na mensagem e stack trace.',
            arquivosProvaveis:
              parsed.arquivosProvaveis || incident.fileHint || `Módulo ${incident.moduleView}`,
            codigoCorrecao: parsed.codigoCorrecao,
            validacao:
              parsed.validacao ||
              'Recarregue a tela afetada e verifique no Sentinela DEV se o erro não volta a ocorrer.',
            generatedAt: new Date().toISOString(),
          }
        : {
            causaRaiz: 'Análise técnica gerada pelo Engenheiro IA.',
            arquivosProvaveis: incident.fileHint || `Módulo ${incident.moduleView}`,
            codigoCorrecao: String(raw || 'Sem resposta da IA.'),
            validacao: 'Aplicar o ajuste sugerido e testar o fluxo correspondente.',
            generatedAt: new Date().toISOString(),
          };

      if (incident.source === 'local') {
        updateLocalIncidentAiDiagnosis(incident.id, aiDiagnosis);
      } else {
        setRemoteDiagnosisCache((prev) => ({ ...prev, [incident.id]: aiDiagnosis }));
      }
      addToast('Código de correção gerado pelo Engenheiro IA!', 'success');
    } catch (err: any) {
      addToast(
        err?.message || 'Erro ao consultar o Engenheiro IA. Tente novamente em instantes.',
        'error'
      );
    } finally {
      setDiagnosingId(null);
    }
  };

  const handleToggleIncidentStatus = async (incident: SentinelIncident) => {
    const nextStatus = incident.status === 'open' ? 'resolved' : 'open';
    try {
      if (incident.source === 'remote' && dbFirestore) {
        await updateRemoteIncidentStatus(dbFirestore, incident, nextStatus);
        setRemoteIncidents((prev) =>
          prev.map((item) => (item.id === incident.id ? { ...item, status: nextStatus } : item))
        );
      }
      // Também sincroniza se existir localmente com o mesmo fingerprint
      const matchingLocal = localIncidents.find((l) => l.fingerprint === incident.fingerprint);
      if (matchingLocal) {
        markLocalIncidentStatus(matchingLocal.id, nextStatus);
      }
      addToast(
        nextStatus === 'resolved'
          ? 'Incidente marcado como resolvido.'
          : 'Incidente reaberto para acompanhamento.',
        'success'
      );
    } catch {
      addToast('Falha ao atualizar status do incidente.', 'error');
    }
  };

  const handleDeleteIncident = async (incident: SentinelIncident) => {
    try {
      if (incident.source === 'remote' && dbFirestore) {
        await deleteRemoteIncident(dbFirestore, incident.id);
        setRemoteIncidents((prev) => prev.filter((item) => item.id !== incident.id));
      }
      const matchingLocal = localIncidents.find((l) => l.fingerprint === incident.fingerprint);
      if (matchingLocal) {
        removeLocalIncident(matchingLocal.id);
      }
      addToast('Registro de incidente removido.', 'info');
    } catch {
      addToast('Não foi possível excluir o incidente.', 'error');
    }
  };

  const handleRunIntegrityAudit = () => {
    const report = runSystemIntegrityAudit(db);
    setIntegrityReport(report);
    addToast(
      report.findings.length === 0
        ? 'Auditoria concluída: nenhuma anomalia estrutural encontrada.'
        : `Auditoria concluída: ${report.findings.length} ponto(s) de atenção detectado(s).`,
      report.findings.length === 0 ? 'success' : 'info'
    );
  };

  const handleExecuteAutoHeal = async (fixId: IntegrityFinding['autoFixId']) => {
    if (!fixId) return;
    setRunningAutoFixId(fixId);
    try {
      const result = await executeSafeAutoHeal(fixId, {
        db,
        dbFirestore,
        appId,
        setDbState,
      });
      addToast(result.summary, result.ok ? 'success' : 'error');
      // Re-executa a auditoria para refletir o novo estado imediatamente
      setTimeout(() => {
        setIntegrityReport(runSystemIntegrityAudit(db));
      }, 250);
    } catch (err: any) {
      addToast(err?.message || 'Erro ao executar rotina de auto-reparo.', 'error');
    } finally {
      setRunningAutoFixId(null);
    }
  };

  const handleGenerateImprovements = async () => {
    if (!callGeminiAI) {
      addToast('Serviço de IA indisponível neste contexto.', 'error');
      return;
    }
    setGeneratingImprovements(true);
    try {
      const freshReport = runSystemIntegrityAudit(db);
      setIntegrityReport(freshReport);

      const openSample = allIncidents
        .filter((i) => i.status === 'open')
        .slice(0, 8)
        .map((i) => `- [${i.severity}/${i.category}] (${i.moduleView}) ${i.message}`)
        .join('\n');

      const findingsSample = freshReport.findings
        .map((f) => `- [${f.severity}/${f.area}] ${f.title}: ${f.description}`)
        .join('\n');

      const dbCounts = {
        membros: Array.isArray(db?.membros) ? db.membros.filter((x: any) => !x?.deleted).length : 0,
        financeiro: Array.isArray(db?.financeiro)
          ? db.financeiro.filter((x: any) => !x?.deleted).length
          : 0,
        agenda: Array.isArray(db?.agenda) ? db.agenda.filter((x: any) => !x?.deleted).length : 0,
        celulas: Array.isArray(db?.celulas) ? db.celulas.filter((x: any) => !x?.deleted).length : 0,
        tarefas: Array.isArray(db?.tarefas) ? db.tarefas.filter((x: any) => !x?.deleted).length : 0,
        clientesMonitorados: clientHealthRows.length,
      };

      const prompt = `Você é um Engenheiro Principal (Staff Engineer) fazendo revisão contínua 24h do sistema SaaS GIPP (React + TypeScript + Vite + Firebase Firestore).
Com base na telemetria real abaixo, proponha exatamente 5 melhorias técnicas práticas, priorizadas por impacto real na fluidez, estabilidade, segurança e experiência do cliente.

Retorne SOMENTE um JSON array válido (sem texto extra) onde cada objeto tem:
{
  "id": "imp_1",
  "area": "Performance" | "Estabilidade" | "Segurança" | "UX" | "Arquitetura",
  "prioridade": "Alta" | "Média" | "Baixa",
  "titulo": "Título curto e direto",
  "diagnostico": "Por que isso importa agora com base nos dados observados (1 a 2 frases).",
  "acaoRecomendada": "O que exatamente ajustar no código (1 a 2 frases objetivas).",
  "promptDev": "Instrução pronta, clara e completa para o desenvolvedor colar no DEV e executar essa melhoria imediatamente."
}

TELEMETRIA REAL ATUAL:
- Pontuação de integridade do banco: ${freshReport.score}/100
- Backup estimado: ${freshReport.backupEstimatedKb} KB (limite Firestore: 1024 KB)
- Uso de localStorage: ${freshReport.localStorageKb} KB (limite típico: 5120 KB)
- Volume da base atual: ${JSON.stringify(dbCounts)}
- Achados de integridade:
${findingsSample || 'Nenhum achado crítico no momento.'}
- Incidentes abertos recentes (local + multi-cliente):
${openSample || 'Nenhum incidente aberto no momento — foque em melhorias preventivas de fluidez, cache, segurança Firestore e escalabilidade multi-cliente.'}`;

      const raw = await callGeminiAI(prompt);
      const parsed = parseJsonSafe<ImprovementSuggestion[]>(String(raw || ''));
      if (Array.isArray(parsed) && parsed.length > 0) {
        setImprovements(
          parsed.map((item, idx) => ({
            id: item.id || `imp_${idx + 1}`,
            area: item.area || 'Performance',
            prioridade: item.prioridade || 'Média',
            titulo: item.titulo || 'Melhoria de Engenharia',
            diagnostico: item.diagnostico || '',
            acaoRecomendada: item.acaoRecomendada || '',
            promptDev: item.promptDev || item.acaoRecomendada || item.titulo || '',
          }))
        );
        setImprovementsGeneratedAt(new Date().toISOString());
        addToast(`${parsed.length} sugestões técnicas geradas pelo Engenheiro IA!`, 'success');
      } else {
        addToast('A IA retornou um formato inesperado. Tente gerar novamente.', 'warning');
      }
    } catch (err: any) {
      addToast(err?.message || 'Erro ao gerar sugestões de melhoria.', 'error');
    } finally {
      setGeneratingImprovements(false);
    }
  };

  const handleToggleRemoteMonitoring = () => {
    const next = !remoteEnabled;
    setRemoteSentinelEnabled(next);
    setRemoteEnabled(next);
    addToast(
      next
        ? 'Coleta Multi-Cliente ativada (envio assíncrono e sanitizado LGPD).'
        : 'Coleta Multi-Cliente pausada (monitoramento apenas local).',
      'info'
    );
  };

  const backupPct = Math.min(100, Math.round((integrityReport.backupEstimatedKb / 1024) * 100));
  const localPct = Math.min(100, Math.round((integrityReport.localStorageKb / 5120) * 100));

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* CABEÇALHO PRINCIPAL */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-slate-900 dark:bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <ShieldAlert size={22} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
                  Sentinela DEV 24h — Engenharia & Multi-Cliente
                </h3>
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  · Captura passiva (zero latência)
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                Detecta falhas em tempo real em todas as igrejas clientes, gera o código exato de correção sob demanda, executa auto-reparo seguro e sugere melhorias contínuas.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={() => loadRemoteIncidents(false)}
              disabled={loadingRemote}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <RefreshCw size={14} className={loadingRemote ? 'animate-spin' : ''} />
              Sincronizar Nuvem
            </button>
            <button
              onClick={handleSimulateIncident}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-500 text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Play size={13} />
              Simular Erro de Teste
            </button>
          </div>
        </div>

        {/* FAIXA DE 4 KPIS COMPACTOS */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mt-5 pt-5 border-t border-slate-100 dark:border-slate-800">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span>Incidentes Abertos</span>
              <AlertTriangle
                size={15}
                className={
                  kpiStats.criticalOrHigh > 0
                    ? 'text-rose-500'
                    : 'text-emerald-500'
                }
              />
            </div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">
                {kpiStats.openCount}
              </span>
              <span
                className={`text-xs font-semibold tabular-nums ${
                  kpiStats.criticalOrHigh > 0
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {kpiStats.criticalOrHigh > 0
                  ? `${kpiStats.criticalOrHigh} crítico/alto`
                  : 'Sistema estável'}
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span>Igrejas Monitoradas</span>
              <Globe size={15} className="text-indigo-500" />
            </div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">
                {kpiStats.monitoredClients}
              </span>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                {kpiStats.affectedClients > 0
                  ? `${kpiStats.affectedClients} com alertas`
                  : remoteEnabled
                    ? 'Coleta ativa'
                    : 'Somente local'}
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span>Saúde Estrutural</span>
              <ShieldCheck
                size={15}
                className={
                  integrityReport.score >= 85
                    ? 'text-emerald-500'
                    : integrityReport.score >= 65
                      ? 'text-amber-500'
                      : 'text-rose-500'
                }
              />
            </div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">
                {integrityReport.score}
                <span className="text-sm font-bold text-slate-400">/100</span>
              </span>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                {integrityReport.findings.length} ponto(s)
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span>Backup & Cache Local</span>
              <HardDrive size={15} className="text-slate-500" />
            </div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">
                {integrityReport.backupEstimatedKb}
                <span className="text-xs font-bold text-slate-400 ml-0.5">KB</span>
              </span>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                Cache {integrityReport.localStorageKb} KB
              </span>
            </div>
          </div>
        </div>

        {/* NAVEGAÇÃO SEGMENTADA INTERNA */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-4 mt-4 border-t border-slate-100 dark:border-slate-800">
          {[
            {
              id: 'incidentes' as SentinelSubTab,
              label: `Incidentes & Correção IA (${kpiStats.openCount})`,
              icon: Code2,
            },
            {
              id: 'auto_reparo' as SentinelSubTab,
              label: `Auto-Reparo & Saúde (${integrityReport.findings.length})`,
              icon: Wrench,
            },
            {
              id: 'melhorias' as SentinelSubTab,
              label: 'Melhorias Contínuas (IA)',
              icon: Lightbulb,
            },
            {
              id: 'multi_cliente' as SentinelSubTab,
              label: `Multi-Cliente (${clientHealthRows.length})`,
              icon: Building2,
            },
          ].map((item) => {
            const Icon = item.icon;
            const active = subTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setSubTab(item.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 dark:bg-indigo-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon size={14} />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* SUB-ABA 1: INCIDENTES & CÓDIGO DE CORREÇÃO IA                          */}
      {/* ===================================================================== */}
      {subTab === 'incidentes' && (
        <div className="space-y-4">
          {/* Barra de Filtros */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por erro, arquivo, módulo ou igreja..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <option value="open">Status: Abertos</option>
              <option value="resolved">Status: Resolvidos</option>
              <option value="all">Status: Todos</option>
            </select>

            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as any)}
              className="px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <option value="all">Severidade: Todas</option>
              <option value="critical">Crítico</option>
              <option value="high">Alto</option>
              <option value="medium">Médio</option>
              <option value="low">Baixo</option>
            </select>

            <select
              value={clientFilter}
              onChange={(e) => setClientFilter(e.target.value)}
              className="px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 max-w-[200px] cursor-pointer"
            >
              <option value="all">Todas as Igrejas</option>
              {clientHealthRows.map((c) => (
                <option key={c.appId} value={c.appId}>
                  {c.churchName}
                </option>
              ))}
            </select>

            {localIncidents.length > 0 && (
              <button
                onClick={() => {
                  clearAllLocalIncidents();
                  addToast('Histórico local de incidentes limpo.', 'info');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <Trash2 size={13} />
                Limpar Locais
              </button>
            )}
          </div>

          {/* Workbench 2 Colunas: Fila + Inspetor de Código */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Lista de Incidentes */}
            <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Fila de Incidentes ({filteredIncidents.length})
                </span>
                {lastRemoteSync && (
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    Nuvem {formatRelativeTime(lastRemoteSync)}
                  </span>
                )}
              </div>

              {filteredIncidents.length === 0 ? (
                <div className="p-8 text-center">
                  <CheckCircle2 size={32} className="mx-auto text-emerald-500 mb-2.5" />
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    Nenhum incidente encontrado neste filtro
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs mx-auto">
                    O Sentinela segue em escuta passiva sem consumir recursos. Você pode clicar em "Simular Erro de Teste" acima para testar o fluxo completo de diagnóstico IA.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[640px] overflow-y-auto">
                  {filteredIncidents.map((inc) => {
                    const sev = SEVERITY_META[inc.severity] || SEVERITY_META.medium;
                    const isSelected = selectedIncident?.id === inc.id;
                    return (
                      <button
                        key={inc.id}
                        onClick={() => setSelectedIncidentId(inc.id)}
                        className={`w-full text-left p-4 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-indigo-50/70 dark:bg-indigo-950/30'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className={`w-2 h-2 rounded-full shrink-0 ${sev.dotClass}`} />
                            <span className={`text-[11px] font-bold uppercase tracking-wide ${sev.textClass}`}>
                              {sev.label}
                            </span>
                            <span className="text-[11px] text-slate-400">·</span>
                            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                              {CATEGORY_LABELS[inc.category] || inc.category}
                            </span>
                          </div>
                          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                            {inc.occurrences}x · {formatRelativeTime(inc.lastSeen)}
                          </span>
                        </div>

                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 line-clamp-2 leading-relaxed">
                          {inc.message}
                        </p>

                        <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="truncate">
                            {inc.churchName} · tela {inc.moduleView}
                          </span>
                          <span className="shrink-0 font-semibold">
                            {inc.source === 'remote' ? 'Nuvem' : 'Local'}
                            {inc.aiDiagnosis ? ' · Patch IA' : ''}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Inspetor de Engenharia & Código de Correção */}
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
              {!selectedIncident ? (
                <div className="py-16 text-center">
                  <Terminal size={32} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                    Selecione um incidente à esquerda
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Aqui você visualiza o diagnóstico, gera o código exato de correção com IA e copia o pacote pronto para aplicar no DEV.
                  </p>
                </div>
              ) : (
                <>
                  {/* Cabeçalho do Incidente */}
                  <div className="space-y-2 pb-4 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-bold">
                        <span
                          className={`w-2.5 h-2.5 rounded-full ${
                            SEVERITY_META[selectedIncident.severity].dotClass
                          }`}
                        />
                        <span className={SEVERITY_META[selectedIncident.severity].textClass}>
                          {SEVERITY_META[selectedIncident.severity].label.toUpperCase()}
                        </span>
                        <span className="text-slate-300 dark:text-slate-600">·</span>
                        <span className="text-slate-600 dark:text-slate-300">
                          {CATEGORY_LABELS[selectedIncident.category]}
                        </span>
                        <span className="text-slate-300 dark:text-slate-600">·</span>
                        <span
                          className={
                            selectedIncident.status === 'resolved'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-amber-600 dark:text-amber-400'
                          }
                        >
                          {selectedIncident.status === 'resolved' ? 'Resolvido' : 'Em Aberto'}
                        </span>
                      </div>

                      <span className="text-xs font-semibold text-slate-400 tabular-nums">
                        {selectedIncident.occurrences} ocorrência(s) · v{selectedIncident.systemVersion}
                      </span>
                    </div>

                    <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug break-words">
                      {selectedIncident.message}
                    </h4>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <span>
                        <strong className="text-slate-700 dark:text-slate-200">Cliente:</strong>{' '}
                        {selectedIncident.churchName} ({selectedIncident.appId})
                      </span>
                      <span>·</span>
                      <span>
                        <strong className="text-slate-700 dark:text-slate-200">Módulo:</strong>{' '}
                        {selectedIncident.moduleView}
                      </span>
                      {selectedIncident.fileHint && (
                        <>
                          <span>·</span>
                          <span className="font-mono text-[11px] text-indigo-600 dark:text-indigo-400">
                            {selectedIncident.fileHint}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Ações de Engenharia */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => handleDiagnoseWithAI(selectedIncident)}
                      disabled={diagnosingId === selectedIncident.id}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                    >
                      {diagnosingId === selectedIncident.id ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Sparkles size={14} />
                      )}
                      {selectedIncident.aiDiagnosis
                        ? 'Regerar Código de Correção (IA)'
                        : 'Diagnosticar & Gerar Código (IA)'}
                    </button>

                    <button
                      onClick={() =>
                        handleCopyText(
                          buildDevPatchClipboardPackage(selectedIncident),
                          `pkg_${selectedIncident.id}`,
                          'Pacote técnico completo copiado! Cole diretamente no chat DEV para aplicar.'
                        )
                      }
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                    >
                      {copiedKey === `pkg_${selectedIncident.id}` ? (
                        <Check size={14} className="text-emerald-500" />
                      ) : (
                        <Copy size={14} />
                      )}
                      Copiar Pacote p/ DEV
                    </button>

                    <button
                      onClick={() => handleToggleIncidentStatus(selectedIncident)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                    >
                      {selectedIncident.status === 'open' ? (
                        <>
                          <CheckCircle2 size={14} className="text-emerald-500" />
                          Marcar Resolvido
                        </>
                      ) : (
                        <>
                          <RotateCcw size={14} className="text-amber-500" />
                          Reabrir
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => handleDeleteIncident(selectedIncident)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 whitespace-nowrap shrink-0 transition-colors cursor-pointer ml-auto"
                    >
                      <Trash2 size={14} />
                      Excluir
                    </button>
                  </div>

                  {/* Pré-diagnóstico instantâneo local + Auto-Reparo rápido */}
                  {selectedIncident.quickDiagnosis && (
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                          <Cpu size={14} className="text-indigo-500" />
                          Diagnóstico Instantâneo (Motor Local)
                        </span>
                        {selectedIncident.quickActionId && (
                          <button
                            onClick={() =>
                              handleExecuteAutoHeal(
                                selectedIncident.quickActionId as IntegrityFinding['autoFixId']
                              )
                            }
                            disabled={runningAutoFixId === selectedIncident.quickActionId}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {runningAutoFixId === selectedIncident.quickActionId ? (
                              <Loader2 size={12} className="animate-spin" />
                            ) : (
                              <Wrench size={12} />
                            )}
                            Executar Auto-Reparo Seguro
                          </button>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {selectedIncident.quickDiagnosis}
                      </p>
                    </div>
                  )}

                  {/* Diagnóstico e Código Pronto gerados pela IA */}
                  {selectedIncident.aiDiagnosis && (
                    <div className="space-y-3 pt-1">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="p-3.5 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/25 border border-indigo-200/70 dark:border-indigo-900/50">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 mb-1">
                            Causa Raiz Identificada
                          </p>
                          <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                            {selectedIncident.aiDiagnosis.causaRaiz}
                          </p>
                        </div>

                        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                            Arquivos Prováveis & Validação
                          </p>
                          <p className="text-xs font-mono text-indigo-600 dark:text-indigo-400 break-words">
                            {selectedIncident.aiDiagnosis.arquivosProvaveis}
                          </p>
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                            {selectedIncident.aiDiagnosis.validacao}
                          </p>
                        </div>
                      </div>

                      {/* Bloco de Código Pronto para Copiar */}
                      <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
                        <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-200 flex items-center gap-2">
                            <Code2 size={14} className="text-emerald-400" />
                            Código de Correção Sugerido (Pronto para o DEV)
                          </span>
                          <button
                            onClick={() =>
                              handleCopyText(
                                selectedIncident.aiDiagnosis?.codigoCorrecao || '',
                                `code_${selectedIncident.id}`,
                                'Código de correção copiado para a área de transferência!'
                              )
                            }
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {copiedKey === `code_${selectedIncident.id}` ? (
                              <Check size={12} className="text-emerald-400" />
                            ) : (
                              <Copy size={12} />
                            )}
                            Copiar Código
                          </button>
                        </div>
                        <pre className="p-4 text-xs font-mono text-emerald-100 overflow-x-auto leading-relaxed max-h-[340px]">
                          <code>{selectedIncident.aiDiagnosis.codigoCorrecao}</code>
                        </pre>
                      </div>
                    </div>
                  )}

                  {/* Stack Trace Sanitizado */}
                  {selectedIncident.stack && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Rastro Técnico Sanitizado (LGPD)
                      </p>
                      <pre className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[11px] font-mono text-slate-700 dark:text-slate-300 overflow-x-auto max-h-[160px] leading-relaxed">
                        {selectedIncident.stack}
                      </pre>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SUB-ABA 2: AUTO-REPARO & AUDITORIA DE INTEGRIDADE                      */}
      {/* ===================================================================== */}
      {subTab === 'auto_reparo' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h4 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Database size={17} className="text-indigo-500" />
                  Auditoria de Integridade & Auto-Reparo Seguro (1 Clique)
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Varredura sob demanda na base da igreja ativa e no cache do navegador — zero impacto durante o uso normal.
                </p>
              </div>
              <button
                onClick={handleRunIntegrityAudit}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-500 text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw size={14} />
                Executar Varredura de Saúde
              </button>
            </div>

            {/* Barras de Capacidade (Firestore 1 MB e localStorage 5 MB) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <span>Tamanho do Backup Nuvem</span>
                  <span className="tabular-nums font-bold">
                    {integrityReport.backupEstimatedKb} / 1.024 KB ({backupPct}%)
                  </span>
                </div>
                <div className="mt-2 h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      backupPct > 85
                        ? 'bg-rose-500'
                        : backupPct > 65
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                    }`}
                    style={{ width: `${backupPct}%` }}
                  />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <span>Uso de Cache Local (Browser)</span>
                  <span className="tabular-nums font-bold">
                    {integrityReport.localStorageKb} / 5.120 KB ({localPct}%)
                  </span>
                </div>
                <div className="mt-2 h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      localPct > 75
                        ? 'bg-rose-500'
                        : localPct > 55
                          ? 'bg-amber-500'
                          : 'bg-indigo-500'
                    }`}
                    style={{ width: `${localPct}%` }}
                  />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Registros Auditados
                  </p>
                  <p className="text-xl font-black text-slate-900 dark:text-white tabular-nums mt-0.5">
                    {integrityReport.totalRecords.toLocaleString('pt-BR')}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Última Varredura
                  </p>
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-200 tabular-nums mt-1">
                    {new Date(integrityReport.scannedAt).toLocaleTimeString('pt-BR')}
                  </p>
                </div>
              </div>
            </div>

            {/* Lista de Achados */}
            <div className="mt-5 space-y-3">
              {integrityReport.findings.length === 0 ? (
                <div className="p-6 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/50 flex items-center gap-3.5">
                  <CheckCircle2 size={24} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div>
                    <p className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
                      Base íntegra e otimizada (100/100)
                    </p>
                    <p className="text-xs text-emerald-700 dark:text-emerald-300 mt-0.5">
                      Nenhum lançamento financeiro corrompido, registro órfão, CPF duplicado ou estouro de cache foi detectado.
                    </p>
                  </div>
                </div>
              ) : (
                integrityReport.findings.map((finding) => {
                  const sev = SEVERITY_META[finding.severity];
                  return (
                    <div
                      key={finding.id}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs font-bold">
                          <span className={`w-2 h-2 rounded-full ${sev.dotClass}`} />
                          <span className={sev.textClass}>{sev.label}</span>
                          <span className="text-slate-300 dark:text-slate-600">·</span>
                          <span className="text-slate-500 dark:text-slate-400">{finding.area}</span>
                        </div>
                        <h5 className="text-sm font-bold text-slate-900 dark:text-white">
                          {finding.title}
                        </h5>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {finding.description}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Recomendação: {finding.recommendation}
                        </p>
                      </div>

                      {finding.autoFixId && (
                        <button
                          onClick={() => handleExecuteAutoHeal(finding.autoFixId)}
                          disabled={runningAutoFixId === finding.autoFixId}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {runningAutoFixId === finding.autoFixId ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <Wrench size={14} />
                          )}
                          {finding.autoFixLabel || 'Reparar Agora'}
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Ferramentas Diretas de Manutenção Preventiva */}
            <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
                Rotinas Seguras de Manutenção Preventiva (Sob Comando)
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[
                  {
                    id: 'clean_heavy_local_cache' as const,
                    title: 'Limpar Cache Temporário',
                    desc: 'Remove caches pesados antigos do navegador preservando login, tema e logo oficial.',
                  },
                  {
                    id: 'normalize_missing_congregacao' as const,
                    title: 'Vincular Registros Órfãos',
                    desc: 'Associa membros e lançamentos sem congregacao_id à congregação "sede".',
                  },
                  {
                    id: 'fix_invalid_financial_values' as const,
                    title: 'Sanear Valores Financeiros',
                    desc: 'Converte valores com vírgula ou nulos em decimais válidos para evitar erro no DRE.',
                  },
                ].map((tool) => (
                  <div
                    key={tool.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        {tool.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                        {tool.desc}
                      </p>
                    </div>
                    <button
                      onClick={() => handleExecuteAutoHeal(tool.id)}
                      disabled={runningAutoFixId === tool.id}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold whitespace-nowrap cursor-pointer"
                    >
                      {runningAutoFixId === tool.id ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <Wrench size={13} />
                      )}
                      Executar Rotina
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SUB-ABA 3: ENGENHEIRO IA — SUGESTÕES DE MELHORIA CONTÍNUA              */}
      {/* ===================================================================== */}
      {subTab === 'melhorias' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h4 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Lightbulb size={17} className="text-amber-500" />
                Engenheiro IA — Plano de Melhorias Contínuas
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Analisa incidentes ativos, tamanho do banco, fluidez e achados estruturais para recomendar evoluções priorizadas com prompt pronto para o DEV.
              </p>
            </div>
            <button
              onClick={handleGenerateImprovements}
              disabled={generatingImprovements}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              {generatingImprovements ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Sparkles size={14} />
              )}
              {improvements.length > 0
                ? 'Atualizar Análise de Melhorias (IA)'
                : 'Analisar Sistema & Sugerir Melhorias (IA)'}
            </button>
          </div>

          {improvements.length === 0 ? (
            <div className="py-12 text-center max-w-md mx-auto">
              <Layers size={32} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
              <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                Pronto para auditar oportunidades de evolução
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                Para manter zero consumo em segundo plano, o Engenheiro IA só analisa o sistema quando você clicar no botão acima. Cada sugestão já vem com o comando pronto para colar no DEV.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {improvementsGeneratedAt && (
                <p className="text-[11px] text-slate-400 tabular-nums">
                  Análise gerada em {new Date(improvementsGeneratedAt).toLocaleString('pt-BR')}
                </p>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {improvements.map((imp) => {
                  const prioColor =
                    imp.prioridade === 'Alta'
                      ? 'text-rose-600 dark:text-rose-400'
                      : imp.prioridade === 'Média'
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-emerald-600 dark:text-emerald-400';
                  return (
                    <div
                      key={imp.id}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex flex-col justify-between gap-3.5"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs font-bold">
                          <span className="text-indigo-600 dark:text-indigo-400">{imp.area}</span>
                          <span className={prioColor}>Prioridade {imp.prioridade}</span>
                        </div>
                        <h5 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                          {imp.titulo}
                        </h5>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          <strong className="text-slate-700 dark:text-slate-200">Diagnóstico:</strong>{' '}
                          {imp.diagnostico}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          <strong className="text-slate-700 dark:text-slate-200">Ação:</strong>{' '}
                          {imp.acaoRecomendada}
                        </p>
                      </div>

                      <button
                        onClick={() =>
                          handleCopyText(
                            `[MELHORIA SENTINELA DEV — ${imp.area.toUpperCase()} / ${imp.prioridade.toUpperCase()}]\nObjetivo: ${imp.titulo}\n\n${imp.promptDev}`,
                            `imp_${imp.id}`,
                            'Prompt de melhoria copiado! Cole no DEV para implementar.'
                          )
                        }
                        className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-bold whitespace-nowrap cursor-pointer"
                      >
                        {copiedKey === `imp_${imp.id}` ? (
                          <Check size={14} className="text-emerald-500" />
                        ) : (
                          <Copy size={14} />
                        )}
                        Copiar Prompt p/ DEV
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* SUB-ABA 4: MONITOR MULTI-CLIENTE (TODAS AS IGREJAS)                    */}
      {/* ===================================================================== */}
      {subTab === 'multi_cliente' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h4 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Building2 size={17} className="text-indigo-500" />
                Monitor Multi-Cliente — Saúde por Igreja
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Erros reais de qualquer cliente são deduplicados, mascarados (LGPD) e enviados em tempo ocioso para esta central, sem atrapalhar quem está usando o sistema.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                onClick={handleToggleRemoteMonitoring}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  remoteEnabled
                    ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Activity size={14} />
                {remoteEnabled ? 'Envio Multi-Cliente: Ativo' : 'Envio Multi-Cliente: Pausado'}
              </button>

              <button
                onClick={() => loadRemoteIncidents(false)}
                disabled={loadingRemote}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-500 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
              >
                <RefreshCw size={14} className={loadingRemote ? 'animate-spin' : ''} />
                Atualizar Igrejas
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-3 pr-4">Igreja / Cliente</th>
                  <th className="py-3 px-3">Plano</th>
                  <th className="py-3 px-3 text-right">Abertos</th>
                  <th className="py-3 px-3 text-right">Críticos / Altos</th>
                  <th className="py-3 px-3 text-right">Resolvidos</th>
                  <th className="py-3 px-3">Última Atividade</th>
                  <th className="py-3 pl-3 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {clientHealthRows.map((row) => (
                  <tr
                    key={row.appId}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 pr-4">
                      <p className="font-bold text-slate-900 dark:text-white">{row.churchName}</p>
                      <p className="text-[11px] font-mono text-slate-400">{row.appId}</p>
                    </td>
                    <td className="py-3.5 px-3 text-slate-600 dark:text-slate-300 font-medium">
                      {row.plano}
                    </td>
                    <td className="py-3.5 px-3 text-right font-bold tabular-nums">
                      <span
                        className={
                          row.openCount > 0
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }
                      >
                        {row.openCount}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-right font-bold tabular-nums">
                      <span
                        className={
                          row.criticalCount > 0
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-slate-400'
                        }
                      >
                        {row.criticalCount}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-right font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                      {row.resolvedCount}
                    </td>
                    <td className="py-3.5 px-3 text-slate-500 dark:text-slate-400 tabular-nums">
                      {row.lastSeen ? formatRelativeTime(row.lastSeen) : 'Sem incidentes'}
                    </td>
                    <td className="py-3.5 pl-3 text-right">
                      <button
                        onClick={() => {
                          setClientFilter(row.appId);
                          setStatusFilter(row.openCount > 0 ? 'open' : 'all');
                          setSubTab('incidentes');
                        }}
                        className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap cursor-pointer"
                      >
                        Ver Incidentes
                        <ArrowUpRight size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default SentinelDevPanel;
