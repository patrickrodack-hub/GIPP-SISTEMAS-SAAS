import { collection, deleteDoc, doc, getDocs, setDoc } from 'firebase/firestore';
import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';

export type GippModuleDomainId =
  | 'financeiro'
  | 'membros'
  | 'visitantes'
  | 'celulas'
  | 'agendas'
  | 'escalas'
  | 'boletim_comunicacao'
  | 'email_mensagens'
  | 'ebd_estudos'
  | 'ministerio_missoes'
  | 'ministerio_familia'
  | 'ministerio_louvor'
  | 'ministerio_kids'
  | 'ministerios_midia'
  | 'formacao_teologia'
  | 'secretaria_documentos'
  | 'patrimonio_frotas'
  | 'loja_virtual'
  | 'dp_rh'
  | 'usuarios_auditoria'
  | 'meu_portal';

export interface GippModulePermissionStatus {
  id: GippModuleDomainId;
  label: string;
  targetView: string;
  allowed: boolean;
  recordCount: number;
  description: string;
}

export interface GippIaKpi {
  label: string;
  value: string;
  delta?: string;
  trend?: 'up' | 'down' | 'neutral';
  subtitle?: string;
}

export interface GippIaChartDatum {
  name: string;
  value: number;
  value2?: number;
}

export interface GippIaChartSeries {
  key: 'value' | 'value2';
  label: string;
  color?: string;
}

export interface GippIaChart {
  title: string;
  subtitle?: string;
  type: 'bar' | 'line' | 'area' | 'pie';
  valueFormat?: 'currency' | 'number' | 'percent';
  series: GippIaChartSeries[];
  data: GippIaChartDatum[];
}

export interface GippIaTable {
  title: string;
  columns: string[];
  rows: string[][];
}

export interface GippIaInsight {
  id?: string;
  title: string;
  detail: string;
  severity: 'info' | 'warning' | 'critical' | 'positive';
  moduleTarget?: string;
  suggestedPrompt?: string;
}

export interface GippIaTokenUsage {
  promptTokens: number;
  outputTokens: number;
  totalTokens: number;
  costUsd: number;
  costBrl: number;
  model: string;
  isExact: boolean;
}

export interface GippIaAgentPayload {
  planSteps: string[];
  modulesConsulted: string[];
  answerMarkdown: string;
  kpis: GippIaKpi[];
  charts: GippIaChart[];
  table: GippIaTable | null;
  insights: GippIaInsight[];
  followUpSuggestions: string[];
  usage?: GippIaTokenUsage;
}

export interface GippIaMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  structured?: GippIaAgentPayload;
  error?: string;
}

export interface GippIaConversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  userId: string;
  userName: string;
  messages: GippIaMessage[];
}

export interface GippIaAuditEntry {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  question: string;
  modulesConsulted: string[];
  hasDashboard: boolean;
  hasTable: boolean;
  promptTokens?: number;
  outputTokens?: number;
  totalTokens?: number;
  costUsd?: number;
  costBrl?: number;
  model?: string;
}

export function formatTokenCostBrl(val: number): string {
  const n = Number.isFinite(val) ? Math.max(0, val) : 0;
  const digits = n > 0 && n < 0.0001 ? 5 : n < 1 ? 4 : 2;
  return `R$ ${n.toLocaleString('pt-BR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`;
}

export function formatTokenCostUsd(val: number): string {
  const n = Number.isFinite(val) ? Math.max(0, val) : 0;
  const digits = n > 0 && n < 0.0001 ? 5 : n < 1 ? 4 : 2;
  return `US$ ${n.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`;
}

const UF_TO_REGION: Record<string, string> = {
  AC: 'Norte', AP: 'Norte', AM: 'Norte', PA: 'Norte', RO: 'Norte', RR: 'Norte', TO: 'Norte',
  AL: 'Nordeste', BA: 'Nordeste', CE: 'Nordeste', MA: 'Nordeste', PB: 'Nordeste',
  PE: 'Nordeste', PI: 'Nordeste', RN: 'Nordeste', SE: 'Nordeste',
  DF: 'Centro-Oeste', GO: 'Centro-Oeste', MT: 'Centro-Oeste', MS: 'Centro-Oeste',
  ES: 'Sudeste', MG: 'Sudeste', RJ: 'Sudeste', SP: 'Sudeste',
  PR: 'Sul', RS: 'Sul', SC: 'Sul',
};

const safeArray = (val: any): any[] =>
  Array.isArray(val) ? val.filter((item) => item && !item.deleted) : [];

const readLocalJsonArray = (key: string): any[] => {
  try {
    if (typeof window === 'undefined') return [];
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return safeArray(parsed);
  } catch {
    return [];
  }
};

// Cache em memória (60s) para coleções complementares do Firestore que não estão no sync inicial do App
const SUPPLEMENTAL_CACHE = new Map<string, { fetchedAt: number; data: Record<string, any[]> }>();
const SUPPLEMENTAL_TTL_MS = 60_000;

const SUPPLEMENTAL_FIRESTORE_KEYS: string[] = [
  'louvor_musicas',
  'louvor_musicos',
  'louvor_escalas',
  'louvor_setlists',
  'louvor_reunioes',
  'midia_eventos',
  'midia_equipe',
  'midia_equipamentos',
  'midia_biblioteca',
  'kids_voluntarios',
  'pedidos_oracao',
  'certificados_emitidos',
  'cartas_transferencia',
  'livro_atas_livros',
  'livro_atas_registros',
  'formacao_candidatos',
  'formacao_turmas',
  'formacao_encontros',
  'formacao_estagios',
  'formacao_mentorias',
  'formacao_trabalhos',
  'formacao_avisos',
  'formacao_tutores',
  'formacao_financeiro',
  'dda_boletos',
  'remessas_congregações',
  'ebd_escalas',
  'missoes_missionarios',
  'missoes_agencias',
  'missoes_colaboradores',
  'missoes_agenda',
  'pastor_agenda',
  'pastor_mensagens',
  'pastor_esbocos',
  'pastor_atas',
  'pastor_liturgias',
  'secretaria_contatos',
  'portal_acessos',
  'dispositivos_conectados',
  'visitantes',
  'celulas_relatorios',
  'patrimonio',
  'frotas_veiculos',
  'frotas_motoristas',
  'frotas_despesas',
  'frotas_multas',
  'dp_colaboradores',
  'dp_folhas',
  'orcamentos',
  'fornecedores',
  'centro_custo',
  'auditoria_logs',
];

/**
 * Carrega coleções complementares do Firestore (com cache de 60s) que ainda não foram carregadas em `db`,
 * garantindo cobertura de 100% do banco de dados da igreja para a GIPP IA.
 */
export async function loadSupplementalGippDb(params: {
  db?: any;
  appId?: string;
  dbFirestore?: any;
  forceRefresh?: boolean;
}): Promise<Record<string, any[]>> {
  const { db = {}, appId, dbFirestore, forceRefresh = false } = params;
  if (!dbFirestore || !appId) return {};

  const cached = SUPPLEMENTAL_CACHE.get(appId);
  if (!forceRefresh && cached && Date.now() - cached.fetchedAt < SUPPLEMENTAL_TTL_MS) {
    return cached.data;
  }

  const keysToFetch = SUPPLEMENTAL_FIRESTORE_KEYS.filter((key) => {
    if (key === 'ebd_escalas') return safeArray(db?.ebd?.escalas || db?.ebd_escalas).length === 0;
    if (key === 'missoes_missionarios') return safeArray(db?.missoes?.missionarios || db?.missoes_missionarios).length === 0;
    if (key === 'missoes_agencias') return safeArray(db?.missoes?.agencias || db?.missoes_agencias).length === 0;
    if (key === 'missoes_colaboradores') return safeArray(db?.missoes?.colaboradores || db?.missoes_colaboradores).length === 0;
    if (key === 'missoes_agenda') return safeArray(db?.missoes?.agenda || db?.missoes_agenda).length === 0;
    if (key === 'auditoria_logs') return safeArray(db?.auditoria).length === 0;
    return safeArray(db?.[key]).length === 0;
  });

  if (keysToFetch.length === 0) {
    return cached?.data || {};
  }

  const fetchedData: Record<string, any[]> = { ...(cached?.data || {}) };

  await Promise.allSettled(
    keysToFetch.map(async (colKey) => {
      try {
        const snap = await getDocs(collection(dbFirestore, 'artifacts', appId, 'public', 'data', colKey));
        const items: any[] = [];
        snap.forEach((d) => {
          const data: any = { id: d.id, ...d.data() };
          if (!data.deleted) items.push(data);
        });
        fetchedData[colKey] = items;
      } catch {
        // Ignora coleções inacessíveis ou inexistentes silenciosamente
      }
    })
  );

  SUPPLEMENTAL_CACHE.set(appId, { fetchedAt: Date.now(), data: fetchedData });
  return fetchedData;
}

/**
 * Mescla o `db` em memória com as coleções complementares do Firestore e os registros locais dos módulos.
 */
export function mergeFullGippDb(db: any, supplemental: Record<string, any[]> = {}): any {
  const pickList = (primary: any, fallbackKey: string, localKey?: string): any[] => {
    const p = safeArray(primary);
    if (p.length > 0) return p;
    const s = safeArray(supplemental[fallbackKey]);
    if (s.length > 0) return s;
    return localKey ? readLocalJsonArray(localKey) : [];
  };

  return {
    ...(db || {}),
    ...supplemental,
    ebd: {
      ...(db?.ebd || {}),
      turmas: pickList(db?.ebd?.turmas || db?.ebd_turmas, 'ebd_turmas'),
      alunos: pickList(db?.ebd?.alunos || db?.ebd_alunos, 'ebd_alunos'),
      licoes: pickList(db?.ebd?.licoes || db?.ebd_licoes, 'ebd_licoes'),
      escalas: pickList(db?.ebd?.escalas || db?.ebd_escalas, 'ebd_escalas'),
    },
    missoes: {
      ...(db?.missoes || {}),
      missionarios: pickList(db?.missoes?.missionarios || db?.missoes_missionarios, 'missoes_missionarios'),
      agencias: pickList(db?.missoes?.agencias || db?.missoes_agencias, 'missoes_agencias'),
      colaboradores: pickList(db?.missoes?.colaboradores || db?.missoes_colaboradores, 'missoes_colaboradores'),
      agenda: pickList(db?.missoes?.agenda || db?.missoes_agenda, 'missoes_agenda'),
    },
    auditoria: pickList(db?.auditoria, 'auditoria_logs'),
    visitantes: pickList(db?.visitantes, 'visitantes'),
    celulas_relatorios: pickList(db?.celulas_relatorios, 'celulas_relatorios'),
    patrimonio: pickList(db?.patrimonio, 'patrimonio'),
    frotas_veiculos: pickList(db?.frotas_veiculos, 'frotas_veiculos'),
    frotas_motoristas: pickList(db?.frotas_motoristas, 'frotas_motoristas'),
    frotas_despesas: pickList(db?.frotas_despesas, 'frotas_despesas'),
    frotas_multas: pickList(db?.frotas_multas, 'frotas_multas'),
    dp_colaboradores: pickList(db?.dp_colaboradores, 'dp_colaboradores'),
    dp_folhas: pickList(db?.dp_folhas, 'dp_folhas'),
    orcamentos: pickList(db?.orcamentos, 'orcamentos'),
    fornecedores: pickList(db?.fornecedores, 'fornecedores'),
    centro_custo: pickList(db?.centro_custo, 'centro_custo'),
    pastor_agenda: pickList(db?.pastor_agenda, 'pastor_agenda'),
    pastor_mensagens: pickList(db?.pastor_mensagens, 'pastor_mensagens'),
    pastor_esbocos: pickList(db?.pastor_esbocos, 'pastor_esbocos'),
    pastor_atas: pickList(db?.pastor_atas, 'pastor_atas'),
    pastor_liturgias: pickList(db?.pastor_liturgias, 'pastor_liturgias'),
    secretaria_contatos: pickList(db?.secretaria_contatos, 'secretaria_contatos'),
    portal_acessos: pickList(db?.portal_acessos, 'portal_acessos'),
    dispositivos_conectados: pickList(db?.dispositivos_conectados, 'dispositivos_conectados'),
    eventos: pickList(db?.eventos, 'eventos', 'gipp_eventos'),
    inscricoes_eventos: pickList(db?.inscricoes_eventos, 'inscricoes_eventos', 'gipp_inscricoes_eventos'),
    remessas_congregacoes: pickList(db?.remessas_congregacoes || db?.['remessas_congregações'], 'remessas_congregações'),
    mf_familias: readLocalJsonArray('mf_familias'),
    mf_lideres: readLocalJsonArray('mf_lideres'),
    mf_eventos: readLocalJsonArray('mf_eventos'),
    mf_treinamentos: readLocalJsonArray('mf_treinamentos'),
    mf_aconselhamentos: readLocalJsonArray('mf_aconselhamentos'),
    mf_materiais: readLocalJsonArray('mf_materiais'),
  };
}

const toNumber = (val: any): number => {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  if (typeof val === 'string') {
    const cleaned = val
      .replace(/R\$/gi, '')
      .replace(/\s+/g, '')
      .replace(/\.(?=\d{3}(?:[.,]|$))/g, '')
      .replace(',', '.');
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
};

export const formatBRL = (value: number): string => {
  const num = Number.isFinite(value) ? value : 0;
  return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
};

const extractYearMonth = (rawDate: any): string => {
  if (!rawDate) return '';
  const str = String(rawDate).trim();
  const isoMatch = str.match(/^(\d{4})-(\d{2})/);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}`;
  const brMatch = str.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (brMatch) return `${brMatch[3]}-${brMatch[2]}`;
  const dt = new Date(str);
  if (!Number.isNaN(dt.getTime())) {
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
  }
  return '';
};

const parseIsoDate = (rawDate: any): Date | null => {
  if (!rawDate) return null;
  const str = String(rawDate).trim();
  const brMatch = str.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (brMatch) {
    const dt = new Date(`${brMatch[3]}-${brMatch[2]}-${brMatch[1]}T12:00:00`);
    return Number.isNaN(dt.getTime()) ? null : dt;
  }
  const dt = new Date(str.length === 10 ? `${str}T12:00:00` : str);
  return Number.isNaN(dt.getTime()) ? null : dt;
};

const formatShortMonthLabel = (ym: string): string => {
  const [y, m] = ym.split('-');
  const names = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const idx = Math.max(0, Math.min(11, parseInt(m || '1', 10) - 1));
  return `${names[idx]}/${String(y || '').slice(2)}`;
};

const getLastNMonths = (count: number): string[] => {
  const now = new Date();
  const list: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    list.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }
  return list;
};

/**
 * Avalia estritamente quais módulos do GIPP o usuário atual tem permissão para consultar.
 */
export function evaluateUserModulePermissions(
  rawDb: any,
  user: any,
  hasPermission: (perm: string) => boolean
): GippModulePermissionStatus[] {
  const db = mergeFullGippDb(rawDb);
  const check = (perm: string): boolean => {
    try {
      return Boolean(hasPermission && hasPermission(perm));
    } catch {
      return false;
    }
  };

  const isPortalMember = user?.tipo === 'membro';

  // Mesmas regras de permissão do modo administrador (respeita nível, permissões diretas e funções administrativas)
  const finAllowed =
    check('access_fin_entradas') ||
    check('access_fin_saidas') ||
    check('access_fin_analise') ||
    check('access_fin_carnes') ||
    check('access_carnes') ||
    check('access_fin_conciliacao') ||
    check('access_fin_cadastros');
  const membrosAllowed = check('access_membros');
  const visitantesAllowed = check('access_visitantes');
  const celulasAllowed = check('access_celulas');
  const agendasAllowed =
    check('access_sec_agenda') ||
    check('access_boletim') ||
    check('access_missoes') ||
    check('access_ministerios');
  const escalasAllowed =
    check('access_sec_agenda') ||
    check('access_ebd') ||
    check('access_ministerio_louvor') ||
    check('access_midia') ||
    check('access_ministerio_midia') ||
    check('access_ministerios');
  const boletimAllowed =
    check('access_boletim') ||
    check('access_interativo') ||
    check('access_sec_agenda') ||
    check('access_igreja');
  const emailAllowed = check('access_email') || check('access_sec_agenda');
  const ebdAllowed = check('access_ebd') || check('access_gestao_cursos');
  const missoesAllowed = check('access_missoes');
  const familiaAllowed = check('access_ministerio_familia') || check('access_ministerios');
  const louvorAllowed = check('access_ministerio_louvor') || check('access_ministerios');
  const kidsAllowed = check('access_salinha_kids');
  const midiaAllowed =
    check('access_midia') || check('access_ministerio_midia') || check('access_ministerios');
  const formacaoAllowed = check('access_teologia') || check('access_gestao_cursos');
  const documentosAllowed =
    check('access_sec_livro_atas') ||
    check('access_sec_certificados') ||
    check('access_sec_relatorios') ||
    check('access_sec_agenda');
  const patrimonioAllowed = check('access_patrimonio') || check('access_frotas');
  const lojaAllowed = check('access_loja_virtual');
  const dpAllowed = check('access_dp_contabilidade') || check('access_fin_saidas');
  const auditAllowed =
    check('master') ||
    check('access_auditoria') ||
    check('access_auditoria_aparelhos') ||
    check('access_acessos_portal');

  const ebdTurmas = safeArray(db?.ebd?.turmas || db?.ebd_turmas);
  const ebdAlunos = safeArray(db?.ebd?.alunos || db?.ebd_alunos);
  const ebdLicoes = safeArray(db?.ebd?.licoes || db?.ebd_licoes);
  const ebdEscalas = safeArray(db?.ebd?.escalas || db?.ebd_escalas);
  const missoesAgenda = safeArray(db?.missoes?.agenda || db?.missoes_agenda);
  const boletimEventos = safeArray(db?.igreja?.boletim_eventos);
  const boletimProgramacao = safeArray(db?.igreja?.boletim_programacao);

  const modules: GippModulePermissionStatus[] = [
    {
      id: 'financeiro',
      label: 'Financeiro, Carnês & DDA',
      targetView: 'fin_dre',
      allowed: finAllowed,
      recordCount: finAllowed
        ? safeArray(db?.financeiro).length +
          safeArray(db?.carnes).length +
          safeArray(db?.fornecedores).length +
          safeArray(db?.dda_boletos).length +
          safeArray(db?.remessas_congregacoes).length
        : 0,
      description: 'Receitas, despesas, saldo, evolução mensal, carnês, inadimplência, DDA, remessas, orçamentos e fornecedores.',
    },
    {
      id: 'membros',
      label: 'Membros & Congregações',
      targetView: 'cad_membro',
      allowed: membrosAllowed,
      recordCount: membrosAllowed ? safeArray(db?.membros).length + safeArray(db?.congregacoes).length : 0,
      description: 'Rol de membros, ativos/inativos, congregações, cargos, regiões/UFs e aniversariantes.',
    },
    {
      id: 'visitantes',
      label: 'Visitantes & CRM',
      targetView: 'visitantes',
      allowed: visitantesAllowed,
      recordCount: visitantesAllowed ? safeArray(db?.visitantes).length : 0,
      description: 'Visitantes cadastrados, retornos e acompanhamentos pendentes.',
    },
    {
      id: 'celulas',
      label: 'Células & Grupos',
      targetView: 'cad_celula',
      allowed: celulasAllowed,
      recordCount: celulasAllowed ? safeArray(db?.celulas).length + safeArray(db?.celulas_relatorios).length : 0,
      description: 'Células ativas, líderes e relatórios de frequência.',
    },
    {
      id: 'agendas',
      label: 'Agendas & Eventos',
      targetView: 'secretaria_integrada',
      allowed: agendasAllowed,
      recordCount: agendasAllowed
        ? safeArray(db?.agenda).length +
          safeArray(db?.pastor_agenda).length +
          missoesAgenda.length +
          safeArray(db?.eventos).length +
          safeArray(db?.inscricoes_eventos).length +
          boletimEventos.length
        : 0,
      description: 'Agenda geral, agenda pastoral, agenda missionária, eventos com inscrições e programação oficial.',
    },
    {
      id: 'escalas',
      label: 'Escalas & Produtividade',
      targetView: 'secretaria_integrada',
      allowed: escalasAllowed,
      recordCount: escalasAllowed
        ? safeArray(db?.tarefas).length +
          ebdEscalas.length +
          safeArray(db?.louvor_escalas).length +
          safeArray(db?.midia_eventos).length
        : 0,
      description: 'Escalas de secretaria/equipe, tarefas, escalas de professores EBD, escalas do louvor e eventos de mídia.',
    },
    {
      id: 'boletim_comunicacao',
      label: 'Boletim, Mural & Oração',
      targetView: 'boletim',
      allowed: boletimAllowed,
      recordCount: boletimAllowed
        ? boletimEventos.length +
          boletimProgramacao.length +
          safeArray(db?.mural).length +
          safeArray(db?.pedidos_oracao).length +
          safeArray(db?.pastor_mensagens).length +
          safeArray(db?.pastor_esbocos).length +
          safeArray(db?.pastor_liturgias).length
        : 0,
      description: 'Boletim semanal, programação de cultos, mural de avisos, pedidos de oração, mensagens e liturgias pastorais.',
    },
    {
      id: 'email_mensagens',
      label: 'E-mail & Mensagens Internas',
      targetView: 'email_interno',
      allowed: emailAllowed,
      recordCount: emailAllowed
        ? safeArray(db?.emails).length +
          safeArray(db?.solicitacoes).length +
          safeArray(db?.secretaria_contatos).length +
          safeArray(db?.support_chats).length
        : 0,
      description: 'Caixa de e-mails internos, não lidos, solicitações administrativas, contatos da secretaria e suporte.',
    },
    {
      id: 'ebd_estudos',
      label: 'EBD & Estudos EBD',
      targetView: 'secretaria_ebd',
      allowed: ebdAllowed,
      recordCount: ebdAllowed ? ebdTurmas.length + ebdAlunos.length + ebdLicoes.length + ebdEscalas.length : 0,
      description: 'Turmas, alunos, professores, lições/estudos bíblicos da EBD, escalas e conclusão de estudos pelos membros.',
    },
    {
      id: 'ministerio_missoes',
      label: 'Ministério de Missões',
      targetView: 'missoes_painel',
      allowed: missoesAllowed,
      recordCount: missoesAllowed
        ? safeArray(db?.missoes?.missionarios || db?.missoes_missionarios).length +
          safeArray(db?.missoes?.agencias || db?.missoes_agencias).length +
          safeArray(db?.missoes?.colaboradores || db?.missoes_colaboradores).length +
          missoesAgenda.length
        : 0,
      description: 'Missionários em campo, agências missionárias, colaboradores/mantenedores e agenda de missões.',
    },
    {
      id: 'ministerio_familia',
      label: 'Ministério da Família',
      targetView: 'ministerio_familia',
      allowed: familiaAllowed,
      recordCount: familiaAllowed
        ? safeArray(db?.mf_familias).length +
          safeArray(db?.mf_lideres).length +
          safeArray(db?.mf_eventos).length +
          safeArray(db?.mf_treinamentos).length +
          safeArray(db?.mf_aconselhamentos).length
        : 0,
      description: 'Famílias acompanhadas, líderes/mentores, eventos, treinamentos para casais e aniversários de casamento.',
    },
    {
      id: 'ministerio_louvor',
      label: 'Ministério de Louvor',
      targetView: 'ministerio_louvor',
      allowed: louvorAllowed,
      recordCount: louvorAllowed
        ? safeArray(db?.louvor_musicas).length +
          safeArray(db?.louvor_musicos).length +
          safeArray(db?.louvor_escalas).length +
          safeArray(db?.louvor_setlists).length +
          safeArray(db?.louvor_reunioes).length
        : 0,
      description: 'Repertório de músicas, músicos, escalas de cultos, setlists e reuniões/ensaios do louvor.',
    },
    {
      id: 'ministerio_kids',
      label: 'Ministério Kids (Salinha Kids)',
      targetView: 'salinha_kids',
      allowed: kidsAllowed,
      recordCount: kidsAllowed
        ? safeArray(db?.kids_criancas).length +
          safeArray(db?.kids_presencas).length +
          safeArray(db?.kids_ocorrencias).length +
          safeArray(db?.kids_voluntarios).length
        : 0,
      description: 'Crianças cadastradas, presenças/check-in, ocorrências e voluntários da Salinha Kids.',
    },
    {
      id: 'ministerios_midia',
      label: 'Departamentos & Mídia',
      targetView: 'ministerio_midia',
      allowed: midiaAllowed,
      recordCount: midiaAllowed
        ? safeArray(db?.departamentos).length +
          safeArray(db?.projetos_midia).length +
          safeArray(db?.midia_eventos).length +
          safeArray(db?.midia_equipe).length +
          safeArray(db?.midia_equipamentos).length +
          safeArray(db?.midia_biblioteca).length
        : 0,
      description: 'Departamentos/ministérios, projetos de mídia, eventos/transmissões, equipe, equipamentos e biblioteca.',
    },
    {
      id: 'formacao_teologia',
      label: 'Formação de Obreiros & Teologia',
      targetView: 'formacao_obreiros',
      allowed: formacaoAllowed,
      recordCount: formacaoAllowed
        ? safeArray(db?.formacao_candidatos).length +
          safeArray(db?.formacao_turmas).length +
          safeArray(db?.formacao_encontros).length +
          safeArray(db?.formacao_estagios).length +
          safeArray(db?.formacao_mentorias).length +
          safeArray(db?.formacao_trabalhos).length
        : 0,
      description: 'Candidatos/alunos de formação e teologia, turmas, encontros, estágios, mentorias, trabalhos e tutores.',
    },
    {
      id: 'secretaria_documentos',
      label: 'Secretaria, Atas & Documentos',
      targetView: 'secretaria_livro_atas',
      allowed: documentosAllowed,
      recordCount: documentosAllowed
        ? safeArray(db?.livro_atas_livros).length +
          safeArray(db?.livro_atas_registros).length +
          safeArray(db?.pastor_atas).length +
          safeArray(db?.certificados_emitidos).length +
          safeArray(db?.cartas_transferencia).length
        : 0,
      description: 'Livros e registros de atas, atas pastorais, certificados emitidos e cartas de transferência.',
    },
    {
      id: 'patrimonio_frotas',
      label: 'Patrimônio & Frotas',
      targetView: 'cad_patrimonio',
      allowed: patrimonioAllowed,
      recordCount: patrimonioAllowed
        ? safeArray(db?.patrimonio).length +
          safeArray(db?.frotas_veiculos).length +
          safeArray(db?.frotas_motoristas).length +
          safeArray(db?.frotas_despesas).length +
          safeArray(db?.frotas_multas).length
        : 0,
      description: 'Inventário de bens, valores estimados, veículos, motoristas, despesas e multas de frota.',
    },
    {
      id: 'loja_virtual',
      label: 'Loja Virtual & Estoque',
      targetView: 'loja_virtual',
      allowed: lojaAllowed,
      recordCount: lojaAllowed
        ? safeArray(db?.loja_produtos).length +
          safeArray(db?.loja_pedidos).length +
          safeArray(db?.loja_movimentacoes).length +
          safeArray(db?.loja_transferencias).length
        : 0,
      description: 'Produtos, estoque baixo, pedidos, faturamento, movimentações e transferências da loja.',
    },
    {
      id: 'dp_rh',
      label: 'Depto. Pessoal / RH',
      targetView: 'dp_contabilidade',
      allowed: dpAllowed,
      recordCount: dpAllowed
        ? safeArray(db?.dp_colaboradores).length + safeArray(db?.dp_folhas).length
        : 0,
      description: 'Colaboradores, contratos de trabalho, massa salarial e folhas de pagamento.',
    },
    {
      id: 'usuarios_auditoria',
      label: 'Usuários & Auditoria',
      targetView: 'auditoria',
      allowed: auditAllowed,
      recordCount: auditAllowed
        ? safeArray(db?.usuarios).length +
          safeArray(db?.auditoria).length +
          safeArray(db?.portal_acessos).length +
          safeArray(db?.dispositivos_conectados).length
        : 0,
      description: 'Usuários do sistema, níveis de permissão, trilhas de auditoria, acessos ao portal e dispositivos.',
    },
  ];

  if (isPortalMember) {
    const uid = String(user?.id || '');
    const uname = String(user?.nome || '').trim().toLowerCase();
    const uemail = String(user?.email || '').trim().toLowerCase();
    const myFinCount = safeArray(db?.financeiro).filter((f: any) => String(f.membro_id || '') === uid).length;
    const myCarnesCount = safeArray(db?.carnes).filter((c: any) => String(c.membro_id || '') === uid).length;
    const myTasksCount = safeArray(db?.tarefas).filter((t: any) =>
      Array.isArray(t.equipe) && t.equipe.some((m: any) => String(m?.id || '') === uid || (uname && String(m?.nome || '').trim().toLowerCase() === uname))
    ).length;
    const myEmailsCount = safeArray(db?.emails).filter((e: any) => {
      const remId = String(e.remetente_id || e.de_id || '');
      const destId = String(e.destinatario_id || e.para_id || '');
      const deStr = String(e.de || e.remetente || '').trim().toLowerCase();
      const paraStr = String(e.para || e.destinatario || '').trim().toLowerCase();
      return (uid && (remId === uid || destId === uid)) || (uemail && (deStr.includes(uemail) || paraStr.includes(uemail)));
    }).length;
    const publicAgendaCount = safeArray(db?.agenda).length + boletimEventos.length;
    const publicMuralCount = safeArray(db?.mural).length;

    modules.unshift({
      id: 'meu_portal',
      label: 'Meu Portal (Meus Dados & Igreja)',
      targetView: 'portal_home',
      allowed: true,
      recordCount: myFinCount + myCarnesCount + myTasksCount + myEmailsCount + publicAgendaCount + publicMuralCount,
      description: 'Seus próprios dízimos, ofertas, carnês, escalas, e-mails internos, Estudos EBD/cursos, boletim e agenda oficial da igreja.',
    });
  }

  return modules;
}

/**
 * Compila um snapshot compacto, estruturado e ESTRITAMENTE filtrado pelas permissões do usuário.
 * Cobre 100% dos módulos autorizados do GIPP sem incluir senhas, tokens ou notas confidenciais.
 */
export function buildPermittedDataSnapshot(
  rawDb: any,
  user: any,
  hasPermission: (perm: string) => boolean
): {
  permissions: GippModulePermissionStatus[];
  permittedModules: string[];
  restrictedModules: string[];
  snapshot: Record<string, any>;
} {
  const db = mergeFullGippDb(rawDb);
  const permissions = evaluateUserModulePermissions(db, user, hasPermission);
  const allowedSet = new Set(permissions.filter((p) => p.allowed).map((p) => p.id));
  const permittedModules = permissions.filter((p) => p.allowed).map((p) => p.label);
  const restrictedModules = permissions.filter((p) => !p.allowed).map((p) => p.label);

  const now = new Date();
  const currentYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevYM = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;
  const last12Months = getLastNMonths(12);
  const todayIso = now.toISOString().slice(0, 10);
  const currentMonthNum = now.getMonth() + 1;

  const snapshot: Record<string, any> = {
    contexto_sistema: {
      igreja_nome: db?.igreja?.nome || 'GIPP',
      cidade: db?.igreja?.cidade || '',
      uf: db?.igreja?.uf || '',
      regiao_sede: UF_TO_REGION[String(db?.igreja?.uf || '').toUpperCase()] || 'Não informada',
      data_atual: todayIso,
      mes_atual: currentYM,
      mes_anterior: prevYM,
    },
  };

  // 1. FINANCEIRO, CARNÊS, DDA & REMESSAS
  if (allowedSet.has('financeiro')) {
    const canSeeEntradas = hasPermission('access_fin_entradas') || hasPermission('access_fin_analise');
    const canSeeSaidas = hasPermission('access_fin_saidas') || hasPermission('access_fin_analise');
    const financeiro = safeArray(db?.financeiro);
    const carnes = safeArray(db?.carnes);
    const fornecedores = safeArray(db?.fornecedores);
    const orcamentos = safeArray(db?.orcamentos);
    const ddaBoletos = safeArray(db?.dda_boletos);
    const remessas = safeArray(db?.remessas_congregacoes);
    const congregacoes = safeArray(db?.congregacoes);
    const congMap = new Map<string, any>();
    congregacoes.forEach((c: any) => congMap.set(String(c.id), c));

    const monthlyMap = new Map<string, { ym: string; label: string; receitas: number; despesas: number; saldo: number; qtd: number }>();
    last12Months.forEach((ym) => {
      monthlyMap.set(ym, { ym, label: formatShortMonthLabel(ym), receitas: 0, despesas: 0, saldo: 0, qtd: 0 });
    });

    let totalReceitas = 0;
    let totalDespesas = 0;
    let receitasMesAtual = 0;
    let despesasMesAtual = 0;
    let receitasMesAnterior = 0;
    let despesasMesAnterior = 0;

    const receitasPorCategoria: Record<string, number> = {};
    const despesasPorCategoria: Record<string, number> = {};
    const financeiroPorCongregacao: Record<string, { nome: string; uf: string; regiao: string; receitas: number; despesas: number }> = {};
    const pendentesOuAtrasados: Array<{ tipo: string; descricao: string; pessoa: string; valor: number; vencimento: string; status: string; diasAtraso: number }> = [];

    financeiro.forEach((tx: any) => {
      const tipo = String(tx.tipo || '').toLowerCase();
      const isEntrada = tipo === 'entrada' || tipo === 'receita';
      const isSaida = tipo === 'saida' || tipo === 'despesa';
      if (isEntrada && !canSeeEntradas) return;
      if (isSaida && !canSeeSaidas) return;

      const valor = toNumber(tx.valor);
      const ym = extractYearMonth(tx.data || tx.vencimento || tx.createdAt);
      const categoria = String(tx.categoria || tx.tipo_entrada || 'Outros').trim();
      const status = String(tx.status || 'pago').toLowerCase();
      const isPending = status.includes('pend') || status.includes('atras') || status.includes('abert') || status.includes('venci');

      const congId = String(tx.congregacao_id || 'sede');
      const cong = congMap.get(congId);
      const congNome = cong?.nome || (congId === 'sede' ? 'Sede' : congId);
      const congUf = String(cong?.uf || db?.igreja?.uf || '').toUpperCase();
      const congRegiao = UF_TO_REGION[congUf] || 'Não informada';

      if (!financeiroPorCongregacao[congNome]) {
        financeiroPorCongregacao[congNome] = { nome: congNome, uf: congUf, regiao: congRegiao, receitas: 0, despesas: 0 };
      }

      if (isEntrada) {
        totalReceitas += valor;
        receitasPorCategoria[categoria] = (receitasPorCategoria[categoria] || 0) + valor;
        financeiroPorCongregacao[congNome].receitas += valor;
        if (ym === currentYM) receitasMesAtual += valor;
        if (ym === prevYM) receitasMesAnterior += valor;
        const mEntry = monthlyMap.get(ym);
        if (mEntry) {
          mEntry.receitas += valor;
          mEntry.qtd += 1;
        }
      } else if (isSaida) {
        totalDespesas += valor;
        despesasPorCategoria[categoria] = (despesasPorCategoria[categoria] || 0) + valor;
        financeiroPorCongregacao[congNome].despesas += valor;
        if (ym === currentYM) despesasMesAtual += valor;
        if (ym === prevYM) despesasMesAnterior += valor;
        const mEntry = monthlyMap.get(ym);
        if (mEntry) {
          mEntry.despesas += valor;
          mEntry.qtd += 1;
        }
      }

      if (isPending) {
        const vencStr = String(tx.vencimento || tx.data || '').slice(0, 10);
        const vencDt = parseIsoDate(vencStr);
        const diffDays = vencDt ? Math.floor((now.getTime() - vencDt.getTime()) / 86400000) : 0;
        pendentesOuAtrasados.push({
          tipo: isEntrada ? 'Receita Pendente' : 'Despesa Pendente',
          descricao: String(tx.descricao || categoria).slice(0, 80),
          pessoa: String(tx.membro_nome || tx.fornecedor_nome || tx.pagador || 'Não informado').slice(0, 60),
          valor,
          vencimento: vencStr || 'Sem data',
          status: diffDays > 0 ? 'Em atraso' : 'A vencer',
          diasAtraso: Math.max(0, diffDays),
        });
      }
    });

    let carnesAtrasadosQtd = 0;
    let carnesAtrasadosValor = 0;
    let carnesProximosVencimentoQtd = 0;
    let carnesCadastradosMes = 0;
    carnes.forEach((carne: any) => {
      if (extractYearMonth(carne.createdAt || carne.data_inicio || carne.data) === currentYM) {
        carnesCadastradosMes += 1;
      }
      const parcelas = Array.isArray(carne.parcelas) ? carne.parcelas : [];
      if (parcelas.length > 0) {
        parcelas.forEach((p: any) => {
          const pStatus = String(p.status || '').toLowerCase();
          if (pStatus === 'pago' || pStatus === 'quitado') return;
          const vencDt = parseIsoDate(p.vencimento || p.data);
          const valor = toNumber(p.valor);
          if (vencDt) {
            const diffDays = Math.floor((now.getTime() - vencDt.getTime()) / 86400000);
            if (diffDays > 0) {
              carnesAtrasadosQtd += 1;
              carnesAtrasadosValor += valor;
              pendentesOuAtrasados.push({
                tipo: 'Carnê/Campanha',
                descricao: String(carne.campanha || carne.titulo || 'Parcela').slice(0, 70),
                pessoa: String(carne.membro_nome || carne.nome || 'Membro').slice(0, 60),
                valor,
                vencimento: String(p.vencimento || p.data || '').slice(0, 10),
                status: 'Em atraso',
                diasAtraso: diffDays,
              });
            } else if (diffDays >= -15) {
              carnesProximosVencimentoQtd += 1;
            }
          }
        });
      } else {
        const cStatus = String(carne.status || '').toLowerCase();
        if (cStatus.includes('atras') || cStatus.includes('pend')) {
          const valor = toNumber(carne.valor_parcela || carne.valor);
          carnesAtrasadosQtd += 1;
          carnesAtrasadosValor += valor;
          pendentesOuAtrasados.push({
            tipo: 'Carnê/Campanha',
            descricao: String(carne.campanha || carne.titulo || 'Carnê').slice(0, 70),
            pessoa: String(carne.membro_nome || carne.nome || 'Membro').slice(0, 60),
            valor,
            vencimento: String(carne.vencimento || carne.data || '').slice(0, 10),
            status: cStatus.includes('atras') ? 'Em atraso' : 'Pendente',
            diasAtraso: 0,
          });
        }
      }
    });

    const evolucaoMensal12M = Array.from(monthlyMap.values()).map((m) => ({
      ...m,
      receitas: Math.round(m.receitas * 100) / 100,
      despesas: Math.round(m.despesas * 100) / 100,
      saldo: Math.round((m.receitas - m.despesas) * 100) / 100,
    }));

    const variacaoReceitaPct =
      receitasMesAnterior > 0
        ? Math.round(((receitasMesAtual - receitasMesAnterior) / receitasMesAnterior) * 1000) / 10
        : null;

    const ddaPendentes = ddaBoletos.filter((b: any) => !String(b.status || '').toLowerCase().includes('pag'));

    snapshot.financeiro = {
      resumo: {
        total_receitas_geral: Math.round(totalReceitas * 100) / 100,
        total_despesas_geral: Math.round(totalDespesas * 100) / 100,
        saldo_liquido_geral: Math.round((totalReceitas - totalDespesas) * 100) / 100,
        receitas_mes_atual: Math.round(receitasMesAtual * 100) / 100,
        despesas_mes_atual: Math.round(despesasMesAtual * 100) / 100,
        saldo_mes_atual: Math.round((receitasMesAtual - despesasMesAtual) * 100) / 100,
        receitas_mes_anterior: Math.round(receitasMesAnterior * 100) / 100,
        despesas_mes_anterior: Math.round(despesasMesAnterior * 100) / 100,
        variacao_receita_mensal_pct: variacaoReceitaPct,
        total_lancamentos: financeiro.length,
        total_carnes_contratos: carnes.length,
        carnes_cadastrados_mes_atual: carnesCadastradosMes,
        carnes_em_atraso_qtd: carnesAtrasadosQtd,
        carnes_em_atraso_valor: Math.round(carnesAtrasadosValor * 100) / 100,
        carnes_proximos_vencimento_15d: carnesProximosVencimentoQtd,
        dda_boletos_total: ddaBoletos.length,
        dda_boletos_pendentes: ddaPendentes.length,
        dda_valor_pendente: Math.round(ddaPendentes.reduce((a, b) => a + toNumber(b.valor), 0) * 100) / 100,
        remessas_congregacoes_total: remessas.length,
        total_fornecedores: fornecedores.length,
        total_orcamentos: orcamentos.length,
      },
      evolucao_mensal_12m: evolucaoMensal12M,
      top_categorias_receita: Object.entries(receitasPorCategoria)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([categoria, valor]) => ({ categoria, valor: Math.round(valor * 100) / 100 })),
      top_categorias_despesa: Object.entries(despesasPorCategoria)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([categoria, valor]) => ({ categoria, valor: Math.round(valor * 100) / 100 })),
      por_congregacao_regiao: Object.values(financeiroPorCongregacao).slice(0, 18),
      pendentes_ou_atrasados: pendentesOuAtrasados
        .sort((a, b) => b.diasAtraso - a.diasAtraso || b.valor - a.valor)
        .slice(0, 20),
    };
  }

  // 2. MEMBROS & CONGREGAÇÕES
  if (allowedSet.has('membros')) {
    const membros = safeArray(db?.membros);
    const congregacoes = safeArray(db?.congregacoes);
    const congNameMap = new Map<string, string>();
    congregacoes.forEach((c: any) => congNameMap.set(String(c.id), c.nome || c.id));

    let ativos = 0;
    let inativos = 0;
    let batizados = 0;
    let novosMesAtual = 0;
    const porCargo: Record<string, number> = {};
    const porCongregacao: Record<string, number> = {};
    const porUf: Record<string, number> = {};
    const porRegiao: Record<string, number> = {};
    const aniversariantesMes: Array<{ nome: string; dia: string; cargo: string }> = [];

    membros.forEach((m: any) => {
      const status = String(m.status || 'Ativo').toLowerCase();
      if (status.includes('inativ') || status.includes('deslig') || status.includes('transf')) {
        inativos += 1;
      } else {
        ativos += 1;
      }
      if (m.data_batismo || m.batizado === true || String(m.batizado || '').toLowerCase() === 'sim') {
        batizados += 1;
      }
      if (extractYearMonth(m.data_cadastro || m.createdAt || m.data_membresia) === currentYM) {
        novosMesAtual += 1;
      }
      const cargo = String(m.cargo || m.funcao || 'Membro').trim() || 'Membro';
      porCargo[cargo] = (porCargo[cargo] || 0) + 1;

      const congLabel = congNameMap.get(String(m.congregacao_id || '')) || m.congregacao || 'Sede';
      porCongregacao[congLabel] = (porCongregacao[congLabel] || 0) + 1;

      const uf = String(m.uf || m.estado || db?.igreja?.uf || '').toUpperCase().slice(0, 2);
      if (uf) {
        porUf[uf] = (porUf[uf] || 0) + 1;
        const reg = UF_TO_REGION[uf] || 'Outra';
        porRegiao[reg] = (porRegiao[reg] || 0) + 1;
      }

      const nasc = parseIsoDate(m.data_nascimento || m.nascimento);
      if (nasc && nasc.getMonth() + 1 === currentMonthNum) {
        aniversariantesMes.push({
          nome: String(m.nome || 'Membro'),
          dia: `${String(nasc.getDate()).padStart(2, '0')}/${String(currentMonthNum).padStart(2, '0')}`,
          cargo,
        });
      }
    });

    snapshot.membros = {
      resumo: {
        total: membros.length,
        ativos,
        inativos,
        batizados,
        novos_mes_atual: novosMesAtual,
        total_congregacoes: congregacoes.length,
        aniversariantes_mes_atual_qtd: aniversariantesMes.length,
      },
      por_cargo: Object.entries(porCargo).sort((a, b) => b[1] - a[1]).slice(0, 12),
      por_congregacao: Object.entries(porCongregacao).sort((a, b) => b[1] - a[1]).slice(0, 15),
      por_regiao: Object.entries(porRegiao).sort((a, b) => b[1] - a[1]),
      por_uf: Object.entries(porUf).sort((a, b) => b[1] - a[1]).slice(0, 10),
      aniversariantes_mes: aniversariantesMes.slice(0, 18),
    };
  }

  // 3. VISITANTES
  if (allowedSet.has('visitantes')) {
    const visitantes = safeArray(db?.visitantes);
    const novosMes = visitantes.filter((v: any) => extractYearMonth(v.data || v.createdAt) === currentYM).length;
    const pendentes = visitantes.filter((v: any) => {
      const s = String(v.status || 'pendente').toLowerCase();
      return s.includes('pend') || s.includes('novo') || !v.acompanhado;
    });
    snapshot.visitantes = {
      total: visitantes.length,
      novos_mes_atual: novosMes,
      aguardando_acompanhamento: pendentes.length,
      recentes: visitantes.slice(-12).map((v: any) => ({
        nome: v.nome || 'Visitante',
        data: String(v.data || v.createdAt || '').slice(0, 10),
        status: v.status || 'Novo',
      })),
    };
  }

  // 4. CÉLULAS
  if (allowedSet.has('celulas')) {
    const celulas = safeArray(db?.celulas);
    const relatorios = safeArray(db?.celulas_relatorios);
    snapshot.celulas = {
      total_celulas: celulas.length,
      total_relatorios: relatorios.length,
      lista: celulas.slice(0, 18).map((c: any) => ({
        nome: c.nome || 'Célula',
        lider: c.lider || c.lider_nome || 'Não definido',
        dia: c.dia || '',
        bairro: c.bairro || '',
      })),
    };
  }

  // 5. AGENDAS & EVENTOS (Geral, Pastoral, Missões, Boletim, Inscrições)
  if (allowedSet.has('agendas')) {
    const agendaGeral = safeArray(db?.agenda);
    const pastorAgenda = safeArray(db?.pastor_agenda);
    const missoesAgenda = safeArray(db?.missoes?.agenda || db?.missoes_agenda);
    const eventos = safeArray(db?.eventos);
    const inscricoes = safeArray(db?.inscricoes_eventos);
    const boletimEventos = safeArray(db?.igreja?.boletim_eventos);

    const unifiedEvents: Array<{ origem: string; titulo: string; data: string; hora: string; local: string; categoria: string }> = [
      ...agendaGeral.map((e: any) => ({
        origem: 'Agenda Geral',
        titulo: String(e.titulo || e.nome || 'Evento').slice(0, 80),
        data: String(e.data || '').slice(0, 10),
        hora: String(e.hora || e.horario || ''),
        local: String(e.local || 'Templo Sede').slice(0, 50),
        categoria: String(e.categoria || e.tipo || 'Geral'),
      })),
      ...pastorAgenda.map((e: any) => ({
        origem: 'Agenda Pastoral',
        titulo: String(e.titulo || e.assunto || 'Compromisso Pastoral').slice(0, 80),
        data: String(e.data || '').slice(0, 10),
        hora: String(e.hora || ''),
        local: String(e.local || '').slice(0, 50),
        categoria: String(e.tipo || 'Pastoral'),
      })),
      ...missoesAgenda.map((e: any) => ({
        origem: 'Agenda de Missões',
        titulo: String(e.titulo || e.evento || 'Evento Missionário').slice(0, 80),
        data: String(e.data || '').slice(0, 10),
        hora: String(e.hora || ''),
        local: String(e.local || '').slice(0, 50),
        categoria: 'Missões',
      })),
      ...boletimEventos.map((e: any) => ({
        origem: 'Boletim',
        titulo: String(e.titulo || e.nome || 'Evento do Boletim').slice(0, 80),
        data: String(e.data || '').slice(0, 10),
        hora: String(e.hora || e.horario || ''),
        local: String(e.local || 'Templo Sede').slice(0, 50),
        categoria: 'Boletim',
      })),
      ...eventos.map((e: any) => ({
        origem: 'Eventos/Inscrições',
        titulo: String(e.titulo || e.nome || 'Evento').slice(0, 80),
        data: String(e.data || e.data_inicio || '').slice(0, 10),
        hora: String(e.hora || ''),
        local: String(e.local || '').slice(0, 50),
        categoria: String(e.categoria || 'Inscrição'),
      })),
    ];

    const futuros = unifiedEvents
      .filter((e) => e.data && e.data >= todayIso)
      .sort((a, b) => a.data.localeCompare(b.data));

    snapshot.agendas = {
      resumo: {
        total_agenda_geral: agendaGeral.length,
        total_agenda_pastoral: pastorAgenda.length,
        total_agenda_missoes: missoesAgenda.length,
        total_eventos_inscricao: eventos.length,
        total_inscricoes_eventos: inscricoes.length,
        total_eventos_boletim: boletimEventos.length,
        eventos_futuros_qtd: futuros.length,
      },
      proximos_eventos: futuros.slice(0, 18),
      eventos_com_inscricao: eventos.slice(0, 10).map((e: any) => ({
        titulo: String(e.titulo || e.nome || 'Evento').slice(0, 70),
        data: String(e.data || e.data_inicio || '').slice(0, 10),
        vagas: toNumber(e.vagas || e.capacidade),
        valor: toNumber(e.valor || e.preco),
        inscritos: inscricoes.filter((i: any) => String(i.evento_id || '') === String(e.id || '')).length,
      })),
    };
  }

  // 6. ESCALAS & PRODUTIVIDADE DA EQUIPE (Tarefas, EBD, Louvor, Mídia)
  if (allowedSet.has('escalas')) {
    const tarefas = safeArray(db?.tarefas);
    const ebdEscalas = safeArray(db?.ebd?.escalas || db?.ebd_escalas);
    const louvorEscalas = safeArray(db?.louvor_escalas);
    const midiaEventos = safeArray(db?.midia_eventos);

    let concluidas = 0;
    let pendentes = 0;
    let atrasadas = 0;
    const porResponsavel: Record<string, { nome: string; total: number; concluidas: number; pendentes: number; atrasadas: number }> = {};

    tarefas.forEach((t: any) => {
      const st = String(t.status || 'pendente').toLowerCase();
      const done = st.includes('concl') || st.includes('final') || st.includes('feit') || st === 'done';
      const prazo = String(t.prazo || t.data || '').slice(0, 10);
      const isLate = !done && Boolean(prazo) && prazo < todayIso;

      if (done) concluidas += 1;
      else pendentes += 1;
      if (isLate) atrasadas += 1;

      const resp = String(t.responsavel || t.atribuido_para || 'Sem responsável').trim() || 'Sem responsável';
      if (!porResponsavel[resp]) {
        porResponsavel[resp] = { nome: resp, total: 0, concluidas: 0, pendentes: 0, atrasadas: 0 };
      }
      porResponsavel[resp].total += 1;
      if (done) porResponsavel[resp].concluidas += 1;
      else porResponsavel[resp].pendentes += 1;
      if (isLate) porResponsavel[resp].atrasadas += 1;
    });

    snapshot.escalas_produtividade = {
      resumo: {
        total_tarefas_escalas: tarefas.length,
        concluidas,
        pendentes,
        atrasadas,
        taxa_conclusao_pct: tarefas.length > 0 ? Math.round((concluidas / tarefas.length) * 1000) / 10 : 0,
        escalas_ebd_total: ebdEscalas.length,
        escalas_louvor_total: louvorEscalas.length,
        escalas_midia_total: midiaEventos.length,
      },
      produtividade_por_responsavel: Object.values(porResponsavel)
        .sort((a, b) => b.total - a.total)
        .slice(0, 14),
      proximas_escalas_gerais: tarefas
        .filter((t: any) => !String(t.status || '').toLowerCase().includes('concl'))
        .slice(0, 12)
        .map((t: any) => ({
          titulo: String(t.titulo || t.descricao || 'Escala').slice(0, 70),
          data: String(t.data || t.prazo || '').slice(0, 10),
          responsavel: String(t.responsavel || t.atribuido_para || 'Equipe'),
          status: String(t.status || 'Pendente'),
        })),
      proximas_escalas_ebd: ebdEscalas.slice(0, 10).map((e: any) => ({
        data: String(e.data || '').slice(0, 10),
        turma: String(e.turma_nome || e.turma || e.turma_id || 'Turma'),
        professor: String(e.professor_nome || e.professor || 'Professor'),
        licao: String(e.licao || e.tema || '').slice(0, 60),
      })),
      proximas_escalas_louvor: louvorEscalas.slice(0, 10).map((e: any) => ({
        data: String(e.data || '').slice(0, 10),
        culto: String(e.culto || e.titulo || e.evento || 'Culto').slice(0, 60),
        lider: String(e.lider || e.ministro || ''),
        integrantes_qtd: Array.isArray(e.musicos || e.integrantes) ? (e.musicos || e.integrantes).length : 0,
      })),
      proximas_escalas_midia: midiaEventos.slice(0, 8).map((e: any) => ({
        data: String(e.data || '').slice(0, 10),
        titulo: String(e.titulo || e.evento || 'Evento Mídia').slice(0, 60),
        status: String(e.status || ''),
      })),
    };
  }

  // 7. BOLETIM, MURAL, ORAÇÃO & COMUNICAÇÃO PASTORAL
  if (allowedSet.has('boletim_comunicacao')) {
    const boletimEventos = safeArray(db?.igreja?.boletim_eventos);
    const boletimProgramacao = safeArray(db?.igreja?.boletim_programacao);
    const mural = safeArray(db?.mural);
    const pedidosOracao = safeArray(db?.pedidos_oracao);
    const pastorMensagens = safeArray(db?.pastor_mensagens);
    const pastorEsbocos = safeArray(db?.pastor_esbocos);
    const pastorLiturgias = safeArray(db?.pastor_liturgias);
    const pushSubs = safeArray(db?.push_subscriptions);

    const pedidosPendentes = pedidosOracao.filter((p: any) => {
      const st = String(p.status || 'pendente').toLowerCase();
      return !st.includes('atend') && !st.includes('concl') && !st.includes('orado');
    });

    snapshot.boletim_comunicacao = {
      resumo: {
        boletim_eventos_qtd: boletimEventos.length,
        boletim_programacao_qtd: boletimProgramacao.length,
        avisos_mural_qtd: mural.length,
        pedidos_oracao_total: pedidosOracao.length,
        pedidos_oracao_pendentes: pedidosPendentes.length,
        mensagens_pastorais_qtd: pastorMensagens.length,
        esbocos_pastorais_qtd: pastorEsbocos.length,
        liturgias_qtd: pastorLiturgias.length,
        assinantes_push_qtd: pushSubs.length,
      },
      boletim_programacao_cultos: boletimProgramacao.slice(0, 12).map((p: any) => ({
        dia: String(p.dia || p.dia_semana || ''),
        horario: String(p.horario || p.hora || ''),
        titulo: String(p.titulo || p.culto || p.nome || '').slice(0, 70),
      })),
      boletim_eventos: boletimEventos.slice(0, 12).map((e: any) => ({
        titulo: String(e.titulo || e.nome || 'Evento').slice(0, 70),
        data: String(e.data || '').slice(0, 10),
        horario: String(e.horario || e.hora || ''),
        local: String(e.local || ''),
      })),
      mural_recentes: mural.slice(-10).reverse().map((m: any) => ({
        titulo: String(m.titulo || m.categoria || 'Aviso').slice(0, 70),
        conteudo: String(m.conteudo || m.mensagem || '').slice(0, 120),
        data: String(m.data || m.createdAt || '').slice(0, 10),
      })),
      pedidos_oracao_recentes: pedidosOracao.slice(-10).reverse().map((p: any) => ({
        solicitante: p.anonimo ? 'Anônimo' : String(p.nome || p.membro_nome || 'Membro').slice(0, 50),
        categoria: String(p.categoria || p.motivo || 'Oração').slice(0, 40),
        status: String(p.status || 'Pendente'),
        data: String(p.data || p.createdAt || '').slice(0, 10),
      })),
      ultimas_mensagens_pastorais: pastorMensagens.slice(-6).reverse().map((m: any) => ({
        titulo: String(m.titulo || 'Mensagem').slice(0, 70),
        data: String(m.data || m.createdAt || '').slice(0, 10),
      })),
    };
  }

  // 8. E-MAIL & MENSAGENS INTERNAS
  if (allowedSet.has('email_mensagens')) {
    const emails = safeArray(db?.emails);
    const solicitacoes = safeArray(db?.solicitacoes);
    const contatos = safeArray(db?.secretaria_contatos);
    const supportChats = safeArray(db?.support_chats);

    const naoLidos = emails.filter((e: any) => e.lido === false || e.status === 'nao_lido' || e.unread === true);
    const solicitacoesAbertas = solicitacoes.filter((s: any) => {
      const st = String(s.status || 'pendente').toLowerCase();
      return !st.includes('concl') && !st.includes('resolv') && !st.includes('fechad');
    });

    snapshot.email_mensagens = {
      resumo: {
        total_emails: emails.length,
        emails_nao_lidos: naoLidos.length,
        solicitacoes_total: solicitacoes.length,
        solicitacoes_abertas: solicitacoesAbertas.length,
        contatos_secretaria_total: contatos.length,
        chats_suporte_total: supportChats.length,
      },
      emails_recentes: emails.slice(-14).reverse().map((e: any) => ({
        assunto: String(e.assunto || e.subject || 'Sem assunto').slice(0, 80),
        de: String(e.de_nome || e.remetente_nome || e.de || e.remetente || '').slice(0, 50),
        para: String(e.para_nome || e.destinatario_nome || e.para || e.destinatario || '').slice(0, 50),
        data: String(e.data || e.createdAt || '').slice(0, 16),
        lido: e.lido !== false,
        pasta: String(e.pasta || e.categoria || 'entrada'),
      })),
      solicitacoes_abertas_lista: solicitacoesAbertas.slice(0, 10).map((s: any) => ({
        titulo: String(s.titulo || s.tipo || s.assunto || 'Solicitação').slice(0, 70),
        solicitante: String(s.solicitante || s.membro_nome || '').slice(0, 50),
        status: String(s.status || 'Pendente'),
        data: String(s.data || s.createdAt || '').slice(0, 10),
      })),
    };
  }

  // 9. EBD & ESTUDOS EBD
  if (allowedSet.has('ebd_estudos')) {
    const turmas = safeArray(db?.ebd?.turmas || db?.ebd_turmas);
    const alunos = safeArray(db?.ebd?.alunos || db?.ebd_alunos);
    const licoes = safeArray(db?.ebd?.licoes || db?.ebd_licoes);
    const escalas = safeArray(db?.ebd?.escalas || db?.ebd_escalas);
    const membros = safeArray(db?.membros);

    let membrosComEstudosEbd = 0;
    let totalEstudosEbdConcluidos = 0;
    let totalCursosConcluidos = 0;
    membros.forEach((m: any) => {
      const est = Array.isArray(m.estudos_ebd_concluidos) ? m.estudos_ebd_concluidos.length : 0;
      const cur = Array.isArray(m.cursos_concluidos) ? m.cursos_concluidos.length : 0;
      if (est > 0) membrosComEstudosEbd += 1;
      totalEstudosEbdConcluidos += est;
      totalCursosConcluidos += cur;
    });

    const alunosPorTurma: Record<string, number> = {};
    alunos.forEach((a: any) => {
      const tid = String(a.turma_id || a.turma || 'Sem turma');
      alunosPorTurma[tid] = (alunosPorTurma[tid] || 0) + 1;
    });

    snapshot.ebd_estudos = {
      resumo: {
        total_turmas: turmas.length,
        total_alunos_matriculados: alunos.length,
        total_licoes_estudos: licoes.length,
        total_escalas_ebd: escalas.length,
        membros_com_estudos_ebd_concluidos: membrosComEstudosEbd,
        total_estudos_ebd_concluidos_portal: totalEstudosEbdConcluidos,
        total_cursos_concluidos_portal: totalCursosConcluidos,
      },
      turmas: turmas.slice(0, 14).map((t: any) => ({
        nome: String(t.nome || t.titulo || 'Turma').slice(0, 60),
        professor: String(t.professor || t.professor_nome || ''),
        faixa_etaria: String(t.faixa_etaria || t.publico || ''),
        alunos_qtd: alunosPorTurma[String(t.id)] || alunosPorTurma[String(t.nome)] || 0,
      })),
      licoes_estudos_recentes: licoes.slice(-12).reverse().map((l: any) => ({
        titulo: String(l.titulo || l.tema || l.nome || 'Lição EBD').slice(0, 75),
        data: String(l.data || '').slice(0, 10),
        trimestre: String(l.trimestre || ''),
        turma: String(l.turma_nome || l.turma || ''),
      })),
      proximas_escalas_professores: escalas.slice(0, 10).map((e: any) => ({
        data: String(e.data || '').slice(0, 10),
        turma: String(e.turma_nome || e.turma || ''),
        professor: String(e.professor_nome || e.professor || ''),
      })),
    };
  }

  // 10. MINISTÉRIO DE MISSÕES
  if (allowedSet.has('ministerio_missoes')) {
    const missionarios = safeArray(db?.missoes?.missionarios || db?.missoes_missionarios);
    const agencias = safeArray(db?.missoes?.agencias || db?.missoes_agencias);
    const colaboradores = safeArray(db?.missoes?.colaboradores || db?.missoes_colaboradores);
    const agendaMissoes = safeArray(db?.missoes?.agenda || db?.missoes_agenda);
    const sustentoTotal = missionarios.reduce((a, m) => a + toNumber(m.sustento || m.valor_sustento || m.oferta_mensal), 0);

    snapshot.ministerio_missoes = {
      resumo: {
        total_missionarios: missionarios.length,
        total_agencias: agencias.length,
        total_colaboradores_mantenedores: colaboradores.length,
        total_eventos_agenda_missoes: agendaMissoes.length,
        sustento_mensal_estimado: Math.round(sustentoTotal * 100) / 100,
      },
      missionarios: missionarios.slice(0, 14).map((m: any) => ({
        nome: String(m.nome || 'Missionário').slice(0, 60),
        campo: String(m.campo || m.cidade || m.pais || m.local || '').slice(0, 50),
        status: String(m.status || 'Ativo'),
        sustento: toNumber(m.sustento || m.valor_sustento || m.oferta_mensal),
      })),
      agencias: agencias.slice(0, 10).map((a: any) => ({
        nome: String(a.nome || 'Agência').slice(0, 60),
        sigla: String(a.sigla || ''),
      })),
      agenda_missoes: agendaMissoes.slice(0, 10).map((e: any) => ({
        titulo: String(e.titulo || e.evento || 'Evento').slice(0, 70),
        data: String(e.data || '').slice(0, 10),
        local: String(e.local || ''),
      })),
    };
  }

  // 11. MINISTÉRIO DA FAMÍLIA (SEM EXPOR NOTAS CONFIDENCIAIS DE ACONSELHAMENTO)
  if (allowedSet.has('ministerio_familia')) {
    const familias = safeArray(db?.mf_familias);
    const lideres = safeArray(db?.mf_lideres);
    const eventos = safeArray(db?.mf_eventos);
    const treinamentos = safeArray(db?.mf_treinamentos);
    const aconselhamentos = safeArray(db?.mf_aconselhamentos);
    const membros = safeArray(db?.membros);

    const porStatus: Record<string, number> = {};
    familias.forEach((f: any) => {
      const st = String(f.status || 'Estável');
      porStatus[st] = (porStatus[st] || 0) + 1;
    });

    const aniversariosCasamentoMes: Array<{ nome: string; dia: string }> = [];
    membros.forEach((m: any) => {
      const dtCas = parseIsoDate(m.data_casamento || m.casamento);
      if (dtCas && dtCas.getMonth() + 1 === currentMonthNum) {
        aniversariosCasamentoMes.push({
          nome: String(m.nome || 'Casal').slice(0, 60),
          dia: `${String(dtCas.getDate()).padStart(2, '0')}/${String(currentMonthNum).padStart(2, '0')}`,
        });
      }
    });

    snapshot.ministerio_familia = {
      resumo: {
        total_familias: familias.length,
        familias_por_status: porStatus,
        total_lideres_mentores: lideres.length,
        total_eventos_familia: eventos.length,
        total_treinamentos_casais: treinamentos.length,
        total_aconselhamentos_registrados: aconselhamentos.length,
        aconselhamentos_em_andamento: aconselhamentos.filter((a: any) => !String(a.status || '').toLowerCase().includes('concl')).length,
        aniversarios_casamento_mes_qtd: aniversariosCasamentoMes.length,
      },
      eventos_familia: eventos.slice(0, 10).map((e: any) => ({
        titulo: String(e.titulo || e.nome || 'Evento').slice(0, 70),
        data: String(e.data || '').slice(0, 10),
        tipo: String(e.tipo || ''),
        participantes: toNumber(e.participantes || e.inscritos),
      })),
      treinamentos: treinamentos.slice(0, 8).map((t: any) => ({
        titulo: String(t.titulo || t.nome || 'Treinamento').slice(0, 70),
        status: String(t.status || ''),
      })),
      aniversarios_casamento_mes: aniversariosCasamentoMes.slice(0, 12),
    };
  }

  // 12. MINISTÉRIO DE LOUVOR
  if (allowedSet.has('ministerio_louvor')) {
    const musicas = safeArray(db?.louvor_musicas);
    const musicos = safeArray(db?.louvor_musicos);
    const escalas = safeArray(db?.louvor_escalas);
    const setlists = safeArray(db?.louvor_setlists);
    const reunioes = safeArray(db?.louvor_reunioes);

    const porInstrumento: Record<string, number> = {};
    musicos.forEach((m: any) => {
      const inst = String(m.instrumento || m.funcao || m.voz || 'Vocal/Instrumento').trim();
      porInstrumento[inst] = (porInstrumento[inst] || 0) + 1;
    });

    snapshot.ministerio_louvor = {
      resumo: {
        total_musicas_repertorio: musicas.length,
        total_musicos: musicos.length,
        total_escalas_louvor: escalas.length,
        total_setlists: setlists.length,
        total_reunioes_ensaios: reunioes.length,
      },
      musicos_por_funcao: Object.entries(porInstrumento).sort((a, b) => b[1] - a[1]).slice(0, 12),
      repertorio_recente: musicas.slice(-12).reverse().map((m: any) => ({
        titulo: String(m.titulo || m.nome || 'Música').slice(0, 65),
        artista: String(m.artista || m.autor || '').slice(0, 40),
        tom: String(m.tom || m.tonalidade || ''),
        bpm: String(m.bpm || ''),
      })),
      proximas_escalas: escalas.slice(0, 10).map((e: any) => ({
        data: String(e.data || '').slice(0, 10),
        culto: String(e.culto || e.titulo || e.evento || 'Culto').slice(0, 60),
        lider: String(e.lider || e.ministro || ''),
      })),
    };
  }

  // 13. MINISTÉRIO KIDS (SALINHA KIDS)
  if (allowedSet.has('ministerio_kids')) {
    const criancas = safeArray(db?.kids_criancas);
    const presencas = safeArray(db?.kids_presencas);
    const ocorrencias = safeArray(db?.kids_ocorrencias);
    const voluntarios = safeArray(db?.kids_voluntarios);

    const presencasMes = presencas.filter((p: any) => extractYearMonth(p.data || p.data_checkin || p.createdAt) === currentYM).length;
    const comAlergias = criancas.filter((c: any) => Boolean(String(c.alergias || c.restricoes || '').trim())).length;

    snapshot.ministerio_kids = {
      resumo: {
        total_criancas: criancas.length,
        criancas_com_alergia_sinalizada: comAlergias,
        total_presencas_registradas: presencas.length,
        presencas_mes_atual: presencasMes,
        total_ocorrencias: ocorrencias.length,
        total_voluntarios_kids: voluntarios.length,
      },
      ultimas_ocorrencias: ocorrencias.slice(-8).reverse().map((o: any) => ({
        data: String(o.data || o.createdAt || '').slice(0, 10),
        tipo: String(o.tipo || o.categoria || 'Ocorrência').slice(0, 40),
        status: String(o.status || 'Registrada'),
      })),
      voluntarios: voluntarios.slice(0, 12).map((v: any) => ({
        nome: String(v.nome || 'Voluntário').slice(0, 50),
        funcao: String(v.funcao || v.cargo || 'Professor(a) Kids'),
      })),
    };
  }

  // 14. DEPARTAMENTOS & MÍDIA
  if (allowedSet.has('ministerios_midia')) {
    const departamentos = safeArray(db?.departamentos);
    const projetos = safeArray(db?.projetos_midia);
    const eventosMidia = safeArray(db?.midia_eventos);
    const equipeMidia = safeArray(db?.midia_equipe);
    const equipamentos = safeArray(db?.midia_equipamentos);
    const biblioteca = safeArray(db?.midia_biblioteca);

    snapshot.ministerios_midia = {
      resumo: {
        total_departamentos: departamentos.length,
        total_projetos_midia: projetos.length,
        total_eventos_midia: eventosMidia.length,
        total_equipe_midia: equipeMidia.length,
        total_equipamentos_midia: equipamentos.length,
        total_itens_biblioteca: biblioteca.length,
      },
      departamentos: departamentos.slice(0, 15).map((d: any) => ({
        nome: String(d.nome || 'Departamento').slice(0, 60),
        lider: String(d.lider || d.responsavel || ''),
      })),
      projetos_recentes: projetos.slice(-8).reverse().map((p: any) => ({
        titulo: String(p.titulo || p.nome || 'Projeto').slice(0, 65),
        status: String(p.status || ''),
      })),
    };
  }

  // 15. FORMAÇÃO DE OBREIROS & TEOLOGIA
  if (allowedSet.has('formacao_teologia')) {
    const candidatos = safeArray(db?.formacao_candidatos);
    const turmas = safeArray(db?.formacao_turmas);
    const encontros = safeArray(db?.formacao_encontros);
    const estagios = safeArray(db?.formacao_estagios);
    const mentorias = safeArray(db?.formacao_mentorias);
    const trabalhos = safeArray(db?.formacao_trabalhos);
    const tutores = safeArray(db?.formacao_tutores);
    const formFinanceiro = safeArray(db?.formacao_financeiro);

    const porStatus: Record<string, number> = {};
    candidatos.forEach((c: any) => {
      const st = String(c.status || 'Ativo');
      porStatus[st] = (porStatus[st] || 0) + 1;
    });

    snapshot.formacao_teologia = {
      resumo: {
        total_candidatos_alunos: candidatos.length,
        candidatos_por_status: porStatus,
        total_turmas: turmas.length,
        total_encontros_aulas: encontros.length,
        total_estagios: estagios.length,
        total_mentorias: mentorias.length,
        total_trabalhos: trabalhos.length,
        total_tutores: tutores.length,
        lancamentos_financeiros_formacao: formFinanceiro.length,
      },
      turmas: turmas.slice(0, 10).map((t: any) => ({
        nome: String(t.nome || t.titulo || 'Turma').slice(0, 65),
        nivel: String(t.nivel || ''),
        status: String(t.status || 'Ativa'),
      })),
    };
  }

  // 16. SECRETARIA, ATAS & DOCUMENTOS
  if (allowedSet.has('secretaria_documentos')) {
    const livrosAtas = safeArray(db?.livro_atas_livros);
    const registrosAtas = safeArray(db?.livro_atas_registros);
    const pastorAtas = safeArray(db?.pastor_atas);
    const certificados = safeArray(db?.certificados_emitidos);
    const cartas = safeArray(db?.cartas_transferencia);

    snapshot.secretaria_documentos = {
      resumo: {
        livros_de_atas: livrosAtas.length,
        registros_de_atas: registrosAtas.length,
        atas_pastorais: pastorAtas.length,
        certificados_emitidos: certificados.length,
        cartas_transferencia: cartas.length,
      },
      ultimas_atas: [...registrosAtas, ...pastorAtas].slice(-8).reverse().map((a: any) => ({
        titulo: String(a.titulo || a.assunto || a.tipo || 'Ata').slice(0, 70),
        data: String(a.data || a.createdAt || '').slice(0, 10),
      })),
      ultimos_certificados: certificados.slice(-8).reverse().map((c: any) => ({
        tipo: String(c.tipo || c.modelo || 'Certificado').slice(0, 50),
        beneficiario: String(c.nome || c.membro_nome || '').slice(0, 50),
        data: String(c.data || c.createdAt || '').slice(0, 10),
      })),
    };
  }

  // 17. PATRIMÔNIO & FROTAS
  if (allowedSet.has('patrimonio_frotas')) {
    const patrimonio = safeArray(db?.patrimonio);
    const veiculos = safeArray(db?.frotas_veiculos);
    const motoristas = safeArray(db?.frotas_motoristas);
    const despesasFrota = safeArray(db?.frotas_despesas);
    const multasFrota = safeArray(db?.frotas_multas);
    const valorPatrimonio = patrimonio.reduce((acc, p) => acc + toNumber(p.valor || p.valor_estimado), 0);
    snapshot.patrimonio_frotas = {
      total_bens: patrimonio.length,
      valor_patrimonio_total: Math.round(valorPatrimonio * 100) / 100,
      total_veiculos: veiculos.length,
      total_motoristas: motoristas.length,
      total_despesas_frota: Math.round(despesasFrota.reduce((a, d) => a + toNumber(d.valor), 0) * 100) / 100,
      total_multas_frota: multasFrota.length,
    };
  }

  // 18. LOJA VIRTUAL
  if (allowedSet.has('loja_virtual')) {
    const produtos = safeArray(db?.loja_produtos);
    const pedidos = safeArray(db?.loja_pedidos);
    const movimentacoes = safeArray(db?.loja_movimentacoes);
    const transferencias = safeArray(db?.loja_transferencias);
    const estoqueBaixo = produtos.filter((p: any) => toNumber(p.estoque ?? p.quantidade) <= 5);
    const faturamentoLoja = pedidos.reduce((a, p) => a + toNumber(p.total || p.valor_total), 0);
    snapshot.loja_virtual = {
      total_produtos: produtos.length,
      estoque_baixo_qtd: estoqueBaixo.length,
      estoque_baixo_itens: estoqueBaixo.slice(0, 10).map((p: any) => ({ nome: p.nome, estoque: toNumber(p.estoque ?? p.quantidade) })),
      total_pedidos: pedidos.length,
      faturamento_loja_total: Math.round(faturamentoLoja * 100) / 100,
      total_movimentacoes: movimentacoes.length,
      total_transferencias: transferencias.length,
    };
  }

  // 19. DP / RH
  if (allowedSet.has('dp_rh')) {
    const colabs = safeArray(db?.dp_colaboradores);
    const folhas = safeArray(db?.dp_folhas);
    const massaSalarial = colabs.reduce((a, c) => a + toNumber(c.salario || c.remuneracao), 0);
    snapshot.dp_rh = {
      total_colaboradores: colabs.length,
      massa_salarial_estimada: Math.round(massaSalarial * 100) / 100,
      folhas_registradas: folhas.length,
    };
  }

  // 20. USUÁRIOS & AUDITORIA (SEM SENHAS!)
  if (allowedSet.has('usuarios_auditoria')) {
    const usuarios = safeArray(db?.usuarios);
    const auditoria = safeArray(db?.auditoria);
    const portalAcessos = safeArray(db?.portal_acessos);
    const dispositivos = safeArray(db?.dispositivos_conectados);
    const porNivel: Record<string, number> = {};
    usuarios.forEach((u: any) => {
      const nv = String(u.nivel || 'padrao');
      porNivel[nv] = (porNivel[nv] || 0) + 1;
    });
    snapshot.usuarios_auditoria = {
      total_usuarios: usuarios.length,
      por_nivel: porNivel,
      total_logs_auditoria: auditoria.length,
      total_acessos_portal: portalAcessos.length,
      dispositivos_conectados: dispositivos.length,
      ultimas_acoes: auditoria
        .slice(-10)
        .reverse()
        .map((a: any) => ({
          acao: a.acao || '',
          usuario: a.usuario_nome || a.usuario || 'Sistema',
          data_hora: String(a.data_hora || '').slice(0, 19),
        })),
    };
  }

  // 21. MEU PORTAL (DADOS ESTRITAMENTE PESSOAIS DO MEMBRO LOGADO + CONTEÚDO PÚBLICO DA IGREJA)
  if (allowedSet.has('meu_portal')) {
    const uid = String(user?.id || '');
    const uname = String(user?.nome || '').trim().toLowerCase();
    const uemail = String(user?.email || '').trim().toLowerCase();
    const memberRecord = safeArray(db?.membros).find((m: any) => String(m.id || '') === uid) || user || {};

    const myFinanceiro = safeArray(db?.financeiro).filter((f: any) => String(f.membro_id || '') === uid);
    let totalContribuicoes = 0;
    let contribuicoesMesAtual = 0;
    const myMonthlyMap = new Map<string, { ym: string; label: string; valor: number; qtd: number }>();
    getLastNMonths(6).forEach((ym) => {
      myMonthlyMap.set(ym, { ym, label: formatShortMonthLabel(ym), valor: 0, qtd: 0 });
    });

    myFinanceiro.forEach((f: any) => {
      const val = toNumber(f.valor);
      const ym = extractYearMonth(f.data_competencia || f.data_pagamento || f.data);
      totalContribuicoes += val;
      if (ym === currentYM) contribuicoesMesAtual += val;
      const bucket = myMonthlyMap.get(ym);
      if (bucket) {
        bucket.valor += val;
        bucket.qtd += 1;
      }
    });

    const myCarnes = safeArray(db?.carnes).filter((c: any) => String(c.membro_id || '') === uid);
    let minhasParcelasPendentes = 0;
    let minhasParcelasAtrasadas = 0;
    let meuValorAtrasado = 0;
    const detalhesCarnes: Array<{ campanha: string; vencimento: string; valor: number; status: string }> = [];

    myCarnes.forEach((c: any) => {
      const parcelas = Array.isArray(c.parcelas) ? c.parcelas : [];
      parcelas.forEach((p: any) => {
        const st = String(p.status || '').toLowerCase();
        if (st === 'pago' || st === 'quitado') return;
        const val = toNumber(p.valor);
        const vencStr = String(p.vencimento || p.data || '').slice(0, 10);
        const vencDt = parseIsoDate(vencStr);
        const diffDays = vencDt ? Math.floor((now.getTime() - vencDt.getTime()) / 86400000) : 0;
        minhasParcelasPendentes += 1;
        if (diffDays > 0) {
          minhasParcelasAtrasadas += 1;
          meuValorAtrasado += val;
        }
        detalhesCarnes.push({
          campanha: String(c.campanha || c.titulo || 'Carnê').slice(0, 60),
          vencimento: vencStr || 'Sem data',
          valor: val,
          status: diffDays > 0 ? 'Em atraso' : 'A vencer',
        });
      });
    });

    const myTasks = safeArray(db?.tarefas).filter((t: any) =>
      Array.isArray(t.equipe) &&
      t.equipe.some(
        (m: any) =>
          String(m?.id || '') === uid ||
          (uname && String(m?.nome || '').trim().toLowerCase() === uname)
      )
    );
    const minhasTarefasPendentes = myTasks
      .filter((t: any) => String(t.status || '').toLowerCase() !== 'concluido')
      .slice(0, 12)
      .map((t: any) => ({
        titulo: String(t.titulo || t.descricao || 'Escala').slice(0, 80),
        data: String(t.data || '').slice(0, 10),
        status: String(t.status || 'Pendente'),
      }));

    // E-mails estritamente próprios do membro logado
    const myEmails = safeArray(db?.emails).filter((e: any) => {
      const remId = String(e.remetente_id || e.de_id || '');
      const destId = String(e.destinatario_id || e.para_id || '');
      const deStr = String(e.de || e.remetente || '').trim().toLowerCase();
      const paraStr = String(e.para || e.destinatario || '').trim().toLowerCase();
      return (uid && (remId === uid || destId === uid)) || (uemail && (deStr.includes(uemail) || paraStr.includes(uemail)));
    });

    const publicAgenda = safeArray(db?.agenda)
      .filter((e: any) => String(e.data || '') >= todayIso)
      .sort((a: any, b: any) => String(a.data || '').localeCompare(String(b.data || '')))
      .slice(0, 12)
      .map((e: any) => ({
        titulo: String(e.titulo || 'Evento').slice(0, 80),
        data: String(e.data || '').slice(0, 10),
        hora: String(e.hora || ''),
        local: String(e.local || ''),
      }));

    const publicMural = safeArray(db?.mural)
      .slice(-8)
      .reverse()
      .map((m: any) => ({
        titulo: String(m.titulo || m.categoria || 'Aviso').slice(0, 70),
        conteudo: String(m.conteudo || m.mensagem || '').slice(0, 140),
        data: String(m.data || '').slice(0, 10),
      }));

    const boletimProgramacao = safeArray(db?.igreja?.boletim_programacao).slice(0, 10);

    const ebdAluno = safeArray(db?.ebd?.alunos || db?.ebd_alunos).find(
      (a: any) => String(a.membro_id || '') === uid || (uname && String(a.nome || '').trim().toLowerCase() === uname)
    );
    const ebdTurma = ebdAluno
      ? safeArray(db?.ebd?.turmas || db?.ebd_turmas).find((t: any) => String(t.id || '') === String(ebdAluno.turma_id || ''))
      : null;

    snapshot.meu_portal = {
      perfil_proprio: {
        nome: String(memberRecord.nome || user?.nome || 'Membro'),
        cargo: String(memberRecord.cargo || 'Membro'),
        funcao_administrativa: String(memberRecord.funcao_administrativa || 'NENHUMA'),
        status: String(memberRecord.status || 'Ativo'),
        estudos_ebd_concluidos_qtd: Array.isArray(memberRecord.estudos_ebd_concluidos) ? memberRecord.estudos_ebd_concluidos.length : 0,
        cursos_concluidos_qtd: Array.isArray(memberRecord.cursos_concluidos) ? memberRecord.cursos_concluidos.length : 0,
        turma_ebd: ebdTurma?.nome || 'Não matriculado',
      },
      minhas_contribuicoes: {
        total_historico: Math.round(totalContribuicoes * 100) / 100,
        mes_atual: Math.round(contribuicoesMesAtual * 100) / 100,
        total_registros: myFinanceiro.length,
        evolucao_6m: Array.from(myMonthlyMap.values()).map((m) => ({
          ...m,
          valor: Math.round(m.valor * 100) / 100,
        })),
      },
      meus_carnes: {
        total_carnes: myCarnes.length,
        parcelas_pendentes: minhasParcelasPendentes,
        parcelas_atrasadas: minhasParcelasAtrasadas,
        valor_atrasado: Math.round(meuValorAtrasado * 100) / 100,
        proximas_parcelas: detalhesCarnes.slice(0, 12),
      },
      minhas_escalas: {
        total_escalas: myTasks.length,
        pendentes_qtd: minhasTarefasPendentes.length,
        lista_pendentes: minhasTarefasPendentes,
      },
      meus_emails: {
        total: myEmails.length,
        nao_lidos: myEmails.filter((e: any) => e.lido === false).length,
        recentes: myEmails.slice(-6).reverse().map((e: any) => ({
          assunto: String(e.assunto || 'Mensagem').slice(0, 70),
          de: String(e.de_nome || e.de || '').slice(0, 40),
          data: String(e.data || e.createdAt || '').slice(0, 10),
        })),
      },
      programacao_publica_igreja: {
        proximos_eventos: publicAgenda,
        boletim_cultos: boletimProgramacao,
        avisos_mural_recentes: publicMural,
      },
    };
  }

  return { permissions, permittedModules, restrictedModules, snapshot };
}

/**
 * Gera recomendações e insights proativos automaticamente a partir APENAS dos dados permitidos.
 */
export function computeProactiveInsights(
  db: any,
  user: any,
  hasPermission: (perm: string) => boolean
): GippIaInsight[] {
  const { snapshot } = buildPermittedDataSnapshot(db, user, hasPermission);
  const insights: GippIaInsight[] = [];

  if (snapshot.financeiro) {
    const r = snapshot.financeiro.resumo;
    if (typeof r.variacao_receita_mensal_pct === 'number' && r.variacao_receita_mensal_pct <= -10) {
      insights.push({
        id: 'fin_drop',
        title: `Receitas caíram ${Math.abs(r.variacao_receita_mensal_pct)}% em relação ao mês anterior`,
        detail: `Mês atual em ${formatBRL(r.receitas_mes_atual)} frente a ${formatBRL(r.receitas_mes_anterior)} no mês anterior.`,
        severity: 'warning',
        moduleTarget: 'fin_dre',
        suggestedPrompt: 'Analise a queda de receitas deste mês em comparação ao mês anterior e mostre as categorias com maior variação.',
      });
    } else if (typeof r.variacao_receita_mensal_pct === 'number' && r.variacao_receita_mensal_pct >= 10) {
      insights.push({
        id: 'fin_growth',
        title: `Receitas cresceram ${r.variacao_receita_mensal_pct}% neste mês`,
        detail: `Entradas atingiram ${formatBRL(r.receitas_mes_atual)} até o momento.`,
        severity: 'positive',
        moduleTarget: 'fin_dre',
        suggestedPrompt: 'Crie um dashboard financeiro dos últimos 6 meses destacando o crescimento das receitas.',
      });
    }

    if (r.carnes_em_atraso_qtd > 0 || snapshot.financeiro.pendentes_ou_atrasados.length > 0) {
      const atrasosCount = Math.max(
        r.carnes_em_atraso_qtd,
        snapshot.financeiro.pendentes_ou_atrasados.filter((p: any) => p.status === 'Em atraso').length
      );
      if (atrasosCount > 0) {
        insights.push({
          id: 'fin_overdue',
          title: `${atrasosCount} pagamento(s) ou carnê(s) em atraso`,
          detail: r.carnes_em_atraso_valor > 0
            ? `Valor acumulado em atraso nos carnês: ${formatBRL(r.carnes_em_atraso_valor)}.`
            : 'Há lançamentos pendentes vencidos aguardando baixa ou acompanhamento.',
          severity: 'critical',
          moduleTarget: 'fin_carnes',
          suggestedPrompt: 'Quais pagamentos, lançamentos ou carnês estão em atraso? Liste em tabela com valores e vencimentos.',
        });
      }
    }

    if (r.carnes_proximos_vencimento_15d > 0) {
      insights.push({
        id: 'fin_expiring',
        title: `${r.carnes_proximos_vencimento_15d} parcela(s) vencem nos próximos 15 dias`,
        detail: 'Recomenda-se enviar lembrete preventivo aos contribuintes antes do vencimento.',
        severity: 'info',
        moduleTarget: 'fin_carnes',
        suggestedPrompt: 'Mostre um resumo das parcelas e compromissos próximos do vencimento.',
      });
    }
  }

  if (snapshot.escalas_produtividade) {
    const tr = snapshot.escalas_produtividade.resumo;
    if (tr.atrasadas > 0) {
      insights.push({
        id: 'sec_tasks_late',
        title: `${tr.atrasadas} escala(s) ou tarefa(s) estão atrasadas`,
        detail: `Taxa atual de conclusão: ${tr.taxa_conclusao_pct}% (${tr.concluidas} de ${tr.total_tarefas_escalas}).`,
        severity: 'warning',
        moduleTarget: 'secretaria_integrada',
        suggestedPrompt: 'Apresente um relatório completo das escalas e da produtividade da equipe por responsável, destacando pendências.',
      });
    }
  }

  if (snapshot.agendas && snapshot.agendas.resumo.eventos_futuros_qtd > 0) {
    const nextEvt = snapshot.agendas.proximos_eventos[0];
    insights.push({
      id: 'sec_next_event',
      title: `${snapshot.agendas.resumo.eventos_futuros_qtd} evento(s) programados nas agendas`,
      detail: nextEvt ? `Próximo: ${nextEvt.titulo} em ${nextEvt.data}${nextEvt.hora ? ` às ${nextEvt.hora}` : ''} (${nextEvt.origem}).` : 'Confira a programação oficial.',
      severity: 'info',
      moduleTarget: 'secretaria_integrada',
      suggestedPrompt: 'Liste os próximos eventos unificados de todas as agendas (Geral, Pastoral, Missões e Boletim) em tabela.',
    });
  }

  if (snapshot.email_mensagens && (snapshot.email_mensagens.resumo.emails_nao_lidos > 0 || snapshot.email_mensagens.resumo.solicitacoes_abertas > 0)) {
    const unread = snapshot.email_mensagens.resumo.emails_nao_lidos;
    const reqs = snapshot.email_mensagens.resumo.solicitacoes_abertas;
    insights.push({
      id: 'email_pending',
      title: unread > 0 ? `${unread} e-mail(s) interno(s) não lido(s)` : `${reqs} solicitação(ões) administrativa(s) em aberto`,
      detail: `Caixa interna com ${snapshot.email_mensagens.resumo.total_emails} mensagens e ${reqs} solicitações aguardando retorno.`,
      severity: 'info',
      moduleTarget: 'email_interno',
      suggestedPrompt: 'Faça um resumo dos e-mails internos recentes não lidos e das solicitações administrativas em aberto.',
    });
  }

  if (snapshot.boletim_comunicacao && snapshot.boletim_comunicacao.resumo.pedidos_oracao_pendentes > 0) {
    insights.push({
      id: 'boletim_prayer',
      title: `${snapshot.boletim_comunicacao.resumo.pedidos_oracao_pendentes} pedido(s) de oração aguardam intercessão`,
      detail: `Boletim com ${snapshot.boletim_comunicacao.resumo.boletim_eventos_qtd} eventos e ${snapshot.boletim_comunicacao.resumo.avisos_mural_qtd} avisos ativos no mural.`,
      severity: 'info',
      moduleTarget: 'boletim',
      suggestedPrompt: 'Apresente um panorama do Boletim, avisos recentes do mural e resumo dos pedidos de oração pendentes.',
    });
  }

  if (snapshot.ebd_estudos && snapshot.ebd_estudos.resumo.total_turmas > 0) {
    insights.push({
      id: 'ebd_overview',
      title: `EBD ativa com ${snapshot.ebd_estudos.resumo.total_turmas} turma(s) e ${snapshot.ebd_estudos.resumo.total_alunos_matriculados} aluno(s)`,
      detail: `${snapshot.ebd_estudos.resumo.total_licoes_estudos} lição(ões) cadastradas e ${snapshot.ebd_estudos.resumo.total_estudos_ebd_concluidos_portal} estudo(s) concluídos no portal.`,
      severity: 'positive',
      moduleTarget: 'secretaria_ebd',
      suggestedPrompt: 'Gere um dashboard da EBD e Estudos EBD mostrando alunos por turma, lições cadastradas e escalas de professores.',
    });
  }

  if (snapshot.ministerio_kids && snapshot.ministerio_kids.resumo.total_ocorrencias > 0) {
    insights.push({
      id: 'kids_alerts',
      title: `Salinha Kids: ${snapshot.ministerio_kids.resumo.total_criancas} criança(s) e ${snapshot.ministerio_kids.resumo.total_ocorrencias} ocorrência(s)`,
      detail: `${snapshot.ministerio_kids.resumo.criancas_com_alergia_sinalizada} criança(s) com alerta de alergia/restrição e ${snapshot.ministerio_kids.resumo.total_voluntarios_kids} voluntário(s).`,
      severity: 'warning',
      moduleTarget: 'salinha_kids',
      suggestedPrompt: 'Faça um relatório do Ministério Kids com total de crianças, presenças no mês, alertas e voluntários.',
    });
  }

  if (snapshot.membros && snapshot.membros.resumo.aniversariantes_mes_atual_qtd > 0) {
    insights.push({
      id: 'mem_birthdays',
      title: `${snapshot.membros.resumo.aniversariantes_mes_atual_qtd} aniversariante(s) neste mês`,
      detail: `Base atual conta com ${snapshot.membros.resumo.ativos} membros ativos em ${snapshot.membros.resumo.total_congregacoes || 1} congregação(ões).`,
      severity: 'positive',
      moduleTarget: 'cad_membro',
      suggestedPrompt: 'Gere um relatório completo de membros ativos por congregação e liste os aniversariantes deste mês.',
    });
  }

  if (snapshot.visitantes && snapshot.visitantes.aguardando_acompanhamento > 0) {
    insights.push({
      id: 'vis_pending',
      title: `${snapshot.visitantes.aguardando_acompanhamento} visitante(s) aguardam acompanhamento`,
      detail: 'Manter contato em até 48h aumenta significativamente a integração à igreja.',
      severity: 'info',
      moduleTarget: 'visitantes',
      suggestedPrompt: 'Apresente um resumo dos visitantes recentes e os que aguardam acompanhamento.',
    });
  }

  if (snapshot.loja_virtual && snapshot.loja_virtual.estoque_baixo_qtd > 0) {
    insights.push({
      id: 'store_low_stock',
      title: `${snapshot.loja_virtual.estoque_baixo_qtd} produto(s) da loja com estoque baixo`,
      detail: 'Produtos com 5 ou menos unidades disponíveis para venda.',
      severity: 'warning',
      moduleTarget: 'loja_virtual',
      suggestedPrompt: 'Liste os produtos com estoque baixo na Loja Virtual e o faturamento total dos pedidos.',
    });
  }

  if (snapshot.meu_portal) {
    const mp = snapshot.meu_portal;
    if (mp.meus_carnes?.parcelas_atrasadas > 0) {
      insights.push({
        id: 'portal_my_carnes_late',
        title: `Você possui ${mp.meus_carnes.parcelas_atrasadas} parcela(s) de carnê em atraso`,
        detail: `Valor pendente em atraso: ${formatBRL(mp.meus_carnes.valor_atrasado)}.`,
        severity: 'warning',
        moduleTarget: 'portal_financas',
        suggestedPrompt: 'Mostre um resumo dos meus carnês e parcelas pendentes ou em atraso.',
      });
    }
    if (mp.minhas_escalas?.pendentes_qtd > 0) {
      insights.push({
        id: 'portal_my_tasks',
        title: `Você tem ${mp.minhas_escalas.pendentes_qtd} escala(s) ou tarefa(s) pendente(s)`,
        detail: mp.minhas_escalas.lista_pendentes[0]
          ? `Próxima: ${mp.minhas_escalas.lista_pendentes[0].titulo} (${mp.minhas_escalas.lista_pendentes[0].data || 'sem data'}).`
          : 'Acompanhe suas próximas escalas ministeriais.',
        severity: 'info',
        moduleTarget: 'portal_tarefas',
        suggestedPrompt: 'Quais são minhas próximas escalas e tarefas pendentes no portal?',
      });
    }
    if (!snapshot.agendas && mp.programacao_publica_igreja?.proximos_eventos?.length > 0) {
      const nextEvt = mp.programacao_publica_igreja.proximos_eventos[0];
      insights.push({
        id: 'portal_next_event',
        title: `${mp.programacao_publica_igreja.proximos_eventos.length} evento(s) na agenda da igreja`,
        detail: `Próximo: ${nextEvt.titulo} em ${nextEvt.data}${nextEvt.hora ? ` às ${nextEvt.hora}` : ''}.`,
        severity: 'positive',
        moduleTarget: 'portal_agenda',
        suggestedPrompt: 'Mostre os próximos eventos da agenda da igreja, programação do boletim e avisos recentes do mural.',
      });
    }
  }

  return insights.slice(0, 8);
}

/**
 * Prompts sugeridos adaptados dinamicamente às permissões do usuário logado.
 */
export function getContextualStarterPrompts(
  permissions: GippModulePermissionStatus[]
): Array<{ title: string; subtitle: string; prompt: string; domain: GippModuleDomainId }> {
  const allowed = new Set(permissions.filter((p) => p.allowed).map((p) => p.id));
  const items: Array<{ title: string; subtitle: string; prompt: string; domain: GippModuleDomainId }> = [];

  if (allowed.has('financeiro')) {
    items.push({
      title: 'Dashboard financeiro (6 meses)',
      subtitle: 'Receita total, despesas, saldo líquido, carnês e DDA',
      prompt: 'Crie um dashboard financeiro dos últimos 6 meses com receita total, despesas totais, saldo líquido e gráficos comparativos.',
      domain: 'financeiro',
    });
  }

  if (allowed.has('ebd_estudos') || allowed.has('ministerio_louvor') || allowed.has('ministerio_missoes') || allowed.has('ministerio_familia') || allowed.has('ministerio_kids')) {
    items.push({
      title: 'Panorama dos Ministérios',
      subtitle: 'EBD & Estudos, Missões, Família, Louvor e Salinha Kids',
      prompt: 'Crie um dashboard consolidado dos Ministérios autorizados (EBD e Estudos EBD, Missões, Família, Louvor e Salinha Kids) com indicadores e gráficos.',
      domain: allowed.has('ebd_estudos')
        ? 'ebd_estudos'
        : allowed.has('ministerio_louvor')
          ? 'ministerio_louvor'
          : allowed.has('ministerio_missoes')
            ? 'ministerio_missoes'
            : allowed.has('ministerio_familia')
              ? 'ministerio_familia'
              : 'ministerio_kids',
    });
  }

  if (allowed.has('escalas') || allowed.has('agendas')) {
    items.push({
      title: 'Escalas, Agendas & Eventos',
      subtitle: 'Próximos eventos, escalas da equipe, EBD, louvor e mídia',
      prompt: 'Apresente um relatório completo das próximas escalas (equipe, EBD, louvor e mídia) e dos próximos eventos nas agendas da igreja.',
      domain: allowed.has('escalas') ? 'escalas' : 'agendas',
    });
  }

  if (allowed.has('boletim_comunicacao') || allowed.has('email_mensagens')) {
    items.push({
      title: 'Boletim, Mural & E-mail Interno',
      subtitle: 'Programação semanal, avisos, pedidos de oração e mensagens',
      prompt: 'Resuma o Boletim semanal, os avisos recentes do mural, pedidos de oração pendentes e o status da caixa de e-mail interno.',
      domain: allowed.has('boletim_comunicacao') ? 'boletim_comunicacao' : 'email_mensagens',
    });
  }

  if (allowed.has('membros')) {
    items.push({
      title: 'Panorama de membros & congregações',
      subtitle: 'Distribuição por congregação, região, cargos e aniversariantes',
      prompt: 'Gere um dashboard de membros mostrando ativos vs inativos, distribuição por congregação, cargos e aniversariantes do mês.',
      domain: 'membros',
    });
  }

  if (allowed.has('financeiro') && items.length < 6) {
    items.push({
      title: 'Pagamentos e carnês em atraso',
      subtitle: 'Relatório tabular com vencimentos e valores pendentes',
      prompt: 'Quais pagamentos, lançamentos ou carnês estão em atraso ou próximos do vencimento? Monte um relatório tabular completo.',
      domain: 'financeiro',
    });
  }

  if (allowed.has('formacao_teologia') && items.length < 6) {
    items.push({
      title: 'Formação de Obreiros & Teologia',
      subtitle: 'Candidatos, turmas, estágios, mentorias e avaliações',
      prompt: 'Apresente um relatório do módulo de Formação de Obreiros e Teologia com turmas, candidatos por status e encontros.',
      domain: 'formacao_teologia',
    });
  }

  if (allowed.has('usuarios_auditoria') && items.length < 6) {
    items.push({
      title: 'Resumo de auditoria e acessos',
      subtitle: 'Últimas ações críticas e distribuição de níveis de acesso',
      prompt: 'Faça uma análise das últimas ações de auditoria, acessos ao portal e estrutura atual de usuários do sistema.',
      domain: 'usuarios_auditoria',
    });
  }

  if (allowed.has('meu_portal') && items.length < 4) {
    items.push({
      title: 'Resumo das minhas contribuições',
      subtitle: 'Evolução de dízimos, ofertas e situação dos seus carnês',
      prompt: 'Gere um resumo com gráfico das minhas contribuições dos últimos 6 meses e mostre a situação dos meus carnês.',
      domain: 'meu_portal',
    });
    items.push({
      title: 'Minhas escalas, boletim e agenda',
      subtitle: 'Escalas pendentes, cultos do boletim e próximos eventos',
      prompt: 'Liste minhas escalas pendentes, meus e-mails recentes, os próximos eventos da agenda oficial da igreja e o boletim.',
      domain: 'meu_portal',
    });
    if (items.length < 4) {
      items.push({
        title: 'Meu progresso em Estudos EBD e cursos',
        subtitle: 'Acompanhe sua turma da EBD, estudos e cursos concluídos',
        prompt: 'Mostre um resumo do meu perfil ministerial, minha turma da EBD e meu progresso nos Estudos EBD e cursos.',
        domain: 'meu_portal',
      });
    }
  }

  if (items.length === 0) {
    items.push({
      title: 'Quais dados posso consultar?',
      subtitle: 'Veja o resumo dos módulos disponíveis para o seu perfil',
      prompt: 'Quais módulos do sistema GIPP estão disponíveis no meu perfil de acesso e como você pode me ajudar hoje?',
      domain: 'agendas',
    });
  }

  return items.slice(0, 6);
}

/**
 * Envia a conversa + snapshot filtrado por permissões ao agente Gemini no backend (/api/gipp-ia/agent).
 * Quando `dbFirestore` e `appId` são fornecidos, carrega automaticamente (com cache de 60s)
 * as coleções complementares do banco de dados para cobertura de 100% dos módulos autorizados.
 */
export async function queryGippIaAgent(params: {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  db: any;
  user: any;
  hasPermission: (perm: string) => boolean;
  appId?: string;
  dbFirestore?: any;
}): Promise<GippIaAgentPayload> {
  let effectiveDb = params.db;
  if (params.dbFirestore && params.appId) {
    const supplemental = await loadSupplementalGippDb({
      db: params.db,
      appId: params.appId,
      dbFirestore: params.dbFirestore,
    });
    effectiveDb = mergeFullGippDb(params.db, supplemental);
  } else {
    effectiveDb = mergeFullGippDb(params.db);
  }

  const { permittedModules, restrictedModules, snapshot } = buildPermittedDataSnapshot(
    effectiveDb,
    params.user,
    params.hasPermission
  );

  const response = await fetch('/api/gipp-ia/agent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: params.messages.slice(-14),
      permittedModules,
      restrictedModules,
      dataSnapshot: snapshot,
      userProfile: {
        nome: params.user?.nome || 'Usuário',
        nivel: params.user?.nivel || params.user?.cargo || 'Operador',
        igreja: effectiveDb?.igreja?.nome || 'GIPP',
      },
    }),
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const errMsg = payload?.error || `Falha na comunicação com a GIPP IA (HTTP ${response.status}).`;
    throw new Error(errMsg);
  }

  if (!payload || typeof payload.answerMarkdown !== 'string') {
    throw new Error('A resposta do agente retornou em formato inesperado.');
  }

  const rawUsage = payload.usage && typeof payload.usage === 'object' ? payload.usage : null;
  const usage: GippIaTokenUsage | undefined = rawUsage
    ? {
        promptTokens: Math.max(0, Math.round(Number(rawUsage.promptTokens) || 0)),
        outputTokens: Math.max(0, Math.round(Number(rawUsage.outputTokens) || 0)),
        totalTokens: Math.max(0, Math.round(Number(rawUsage.totalTokens) || 0)),
        costUsd: Math.max(0, Number(rawUsage.costUsd) || 0),
        costBrl: Math.max(0, Number(rawUsage.costBrl) || 0),
        model: String(rawUsage.model || 'gemini'),
        isExact: Boolean(rawUsage.isExact),
      }
    : undefined;

  return {
    planSteps: Array.isArray(payload.planSteps) ? payload.planSteps : [],
    modulesConsulted: Array.isArray(payload.modulesConsulted) ? payload.modulesConsulted : [],
    answerMarkdown: payload.answerMarkdown,
    kpis: Array.isArray(payload.kpis) ? payload.kpis : [],
    charts: Array.isArray(payload.charts) ? payload.charts : [],
    table: payload.table && Array.isArray(payload.table.columns) ? payload.table : null,
    insights: Array.isArray(payload.insights) ? payload.insights : [],
    followUpSuggestions: Array.isArray(payload.followUpSuggestions) ? payload.followUpSuggestions : [],
    usage,
  };
}

// ============================================================================
// PERSISTÊNCIA DE HISTÓRICO (Firestore privativo por usuário + localStorage)
// ============================================================================

const CONV_STORAGE_PREFIX = 'gipp_ia_convs_v1_';
const AUDIT_STORAGE_PREFIX = 'gipp_ia_audit_v1_';

const safeStorageKey = (prefix: string, appId: string, userId: string) =>
  `${prefix}${String(appId || 'default').replace(/[^a-zA-Z0-9_-]/g, '_')}_${String(userId || 'anon').replace(/[^a-zA-Z0-9_-]/g, '_')}`;

export function loadLocalConversations(appId: string, userId: string): GippIaConversation[] {
  try {
    const raw = localStorage.getItem(safeStorageKey(CONV_STORAGE_PREFIX, appId, userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalConversations(appId: string, userId: string, list: GippIaConversation[]): void {
  try {
    localStorage.setItem(
      safeStorageKey(CONV_STORAGE_PREFIX, appId, userId),
      JSON.stringify(list.slice(0, 35))
    );
  } catch {
    // ignore quota error
  }
}

export async function loadUserConversations(params: {
  appId: string;
  userId: string;
  authUid?: string;
  dbFirestore?: any;
}): Promise<GippIaConversation[]> {
  const local = loadLocalConversations(params.appId, params.userId);
  if (!params.dbFirestore || !params.authUid || !params.appId) {
    return local;
  }

  try {
    const colRef = collection(
      params.dbFirestore,
      'artifacts',
      params.appId,
      'users',
      params.authUid,
      'gipp_ia_conversations'
    );
    const snap = await getDocs(colRef);
    const remote: GippIaConversation[] = [];
    snap.forEach((docSnap) => {
      const data: any = docSnap.data();
      if (data && data.id && Array.isArray(data.messages)) {
        remote.push(data as GippIaConversation);
      }
    });

    const mergedMap = new Map<string, GippIaConversation>();
    local.forEach((c) => mergedMap.set(c.id, c));
    remote.forEach((c) => {
      const prev = mergedMap.get(c.id);
      if (!prev || String(c.updatedAt || '') >= String(prev.updatedAt || '')) {
        mergedMap.set(c.id, c);
      }
    });

    const merged = Array.from(mergedMap.values())
      .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
      .slice(0, 35);
    saveLocalConversations(params.appId, params.userId, merged);
    return merged;
  } catch {
    return local;
  }
}

export async function persistConversation(params: {
  appId: string;
  userId: string;
  authUid?: string;
  dbFirestore?: any;
  conversation: GippIaConversation;
  allConversations: GippIaConversation[];
}): Promise<void> {
  saveLocalConversations(params.appId, params.userId, params.allConversations);

  if (!params.dbFirestore || !params.authUid || !params.appId) return;
  try {
    const docRef = doc(
      params.dbFirestore,
      'artifacts',
      params.appId,
      'users',
      params.authUid,
      'gipp_ia_conversations',
      params.conversation.id
    );
    const sanitized = JSON.parse(JSON.stringify(params.conversation));
    await setDoc(docRef, sanitized, { merge: true });
  } catch {
    // Mantém cópia local se offline
  }
}

export async function deleteConversationRemote(params: {
  appId: string;
  userId: string;
  authUid?: string;
  dbFirestore?: any;
  conversationId: string;
  remaining: GippIaConversation[];
}): Promise<void> {
  saveLocalConversations(params.appId, params.userId, params.remaining);
  if (!params.dbFirestore || !params.authUid || !params.appId) return;
  try {
    const docRef = doc(
      params.dbFirestore,
      'artifacts',
      params.appId,
      'users',
      params.authUid,
      'gipp_ia_conversations',
      params.conversationId
    );
    await deleteDoc(docRef);
  } catch {
    // ignore
  }
}

export function loadLocalIaAudit(appId: string, userId: string): GippIaAuditEntry[] {
  try {
    const raw = localStorage.getItem(safeStorageKey(AUDIT_STORAGE_PREFIX, appId, userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function appendLocalIaAudit(
  appId: string,
  userId: string,
  entry: GippIaAuditEntry
): GippIaAuditEntry[] {
  const prev = loadLocalIaAudit(appId, userId);
  const next = [entry, ...prev].slice(0, 60);
  try {
    localStorage.setItem(safeStorageKey(AUDIT_STORAGE_PREFIX, appId, userId), JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

// ============================================================================
// EXPORTAÇÃO DE RELATÓRIOS E DASHBOARDS (PDF E EXCEL .XLSX)
// ============================================================================

const stripMarkdown = (md: string): string =>
  String(md || '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/[#*_`>~]/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

export function exportGippIaToExcel(params: {
  title: string;
  churchName: string;
  userName: string;
  question: string;
  payload: GippIaAgentPayload;
}): void {
  const wb = XLSX.utils.book_new();

  // Aba 1: Resumo Executivo & KPIs
  const summaryRows: Array<Array<string | number>> = [
    ['RELATÓRIO ANALÍTICO - GIPP IA'],
    ['Organização', params.churchName],
    ['Solicitante', params.userName],
    ['Emitido em', new Date().toLocaleString('pt-BR')],
    ['Consulta', params.question],
    ['Módulos Consultados', params.payload.modulesConsulted.join(', ') || 'Geral'],
    ...(params.payload.usage
      ? [
          [
            'Consumo de Tokens',
            `${params.payload.usage.totalTokens.toLocaleString('pt-BR')} total (${params.payload.usage.promptTokens.toLocaleString('pt-BR')} entrada / ${params.payload.usage.outputTokens.toLocaleString('pt-BR')} saída)`,
          ],
          [
            'Valor Estimado da Consulta',
            `${formatTokenCostBrl(params.payload.usage.costBrl)} (${formatTokenCostUsd(params.payload.usage.costUsd)}) · Modelo: ${params.payload.usage.model}`,
          ],
        ]
      : []),
    [],
    ['INDICADORES (KPIs)'],
    ['Indicador', 'Valor', 'Variação / Nota'],
    ...params.payload.kpis.map((k) => [k.label, k.value, k.delta || k.subtitle || '']),
    [],
    ['SÍNTESE EXECUTIVA'],
    [stripMarkdown(params.payload.answerMarkdown)],
  ];
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 32 }, { wch: 24 }, { wch: 42 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Resumo Executivo');

  // Aba 2: Tabela Analítica (se houver)
  if (params.payload.table && params.payload.table.columns.length > 0) {
    const tableAoa = [params.payload.table.columns, ...params.payload.table.rows];
    const wsTable = XLSX.utils.aoa_to_sheet(tableAoa);
    wsTable['!cols'] = params.payload.table.columns.map(() => ({ wch: 22 }));
    XLSX.utils.book_append_sheet(wb, wsTable, 'Relatório Tabular');
  }

  // Aba 3+: Séries dos Gráficos
  params.payload.charts.forEach((chart, idx) => {
    const headers = ['Categoria', ...chart.series.map((s) => s.label)];
    const rows = chart.data.map((d) => [
      d.name,
      ...chart.series.map((s) => (s.key === 'value2' ? d.value2 ?? 0 : d.value ?? 0)),
    ]);
    const wsChart = XLSX.utils.aoa_to_sheet([[chart.title], [], headers, ...rows]);
    wsChart['!cols'] = headers.map(() => ({ wch: 22 }));
    XLSX.utils.book_append_sheet(wb, wsChart, `Grafico_${idx + 1}`.slice(0, 31));
  });

  const safeName = params.title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .slice(0, 36);
  XLSX.writeFile(wb, `gipp_ia_${safeName || 'relatorio'}_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export function exportGippIaToPdf(params: {
  title: string;
  churchName: string;
  userName: string;
  question: string;
  payload: GippIaAgentPayload;
}): void {
  const docPdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = docPdf.internal.pageSize.getWidth();
  const pageHeight = docPdf.internal.pageSize.getHeight();
  const margin = 15;
  const maxWidth = pageWidth - margin * 2;
  let y = 18;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 16) {
      docPdf.addPage();
      y = 18;
    }
  };

  // Cabeçalho institucional
  docPdf.setFillColor(15, 23, 42);
  docPdf.rect(0, 0, pageWidth, 28, 'F');
  docPdf.setTextColor(255, 255, 255);
  docPdf.setFont('helvetica', 'bold');
  docPdf.setFontSize(14);
  docPdf.text('GIPP IA · Relatório Analítico', margin, 12);
  docPdf.setFont('helvetica', 'normal');
  docPdf.setFontSize(9);
  docPdf.text(
    `${params.churchName}  |  Solicitante: ${params.userName}  |  ${new Date().toLocaleString('pt-BR')}`,
    margin,
    20
  );

  y = 36;
  docPdf.setTextColor(15, 23, 42);
  docPdf.setFont('helvetica', 'bold');
  docPdf.setFontSize(11);
  const titleLines = docPdf.splitTextToSize(params.title || params.question, maxWidth);
  docPdf.text(titleLines, margin, y);
  y += titleLines.length * 5.5 + 3;

  if (params.payload.modulesConsulted.length > 0) {
    docPdf.setFont('helvetica', 'normal');
    docPdf.setFontSize(8.5);
    docPdf.setTextColor(100, 116, 139);
    docPdf.text(`Fontes consultadas: ${params.payload.modulesConsulted.join(' · ')}`, margin, y);
    y += 6;
  }

  // KPIs
  if (params.payload.kpis.length > 0) {
    ensureSpace(24);
    const cols = Math.min(3, params.payload.kpis.length);
    const cardW = (maxWidth - (cols - 1) * 4) / cols;
    params.payload.kpis.slice(0, 6).forEach((kpi, idx) => {
      const colIdx = idx % cols;
      if (colIdx === 0 && idx > 0) {
        y += 20;
        ensureSpace(20);
      }
      const x = margin + colIdx * (cardW + 4);
      docPdf.setDrawColor(226, 232, 240);
      docPdf.setFillColor(248, 250, 252);
      docPdf.roundedRect(x, y, cardW, 17, 2, 2, 'FD');

      docPdf.setFont('helvetica', 'normal');
      docPdf.setFontSize(7.5);
      docPdf.setTextColor(100, 116, 139);
      docPdf.text(String(kpi.label).slice(0, 30), x + 3, y + 5.5);

      docPdf.setFont('helvetica', 'bold');
      docPdf.setFontSize(10.5);
      docPdf.setTextColor(15, 23, 42);
      docPdf.text(String(kpi.value).slice(0, 24), x + 3, y + 11.5);

      if (kpi.delta || kpi.subtitle) {
        docPdf.setFont('helvetica', 'normal');
        docPdf.setFontSize(7);
        docPdf.setTextColor(71, 85, 105);
        docPdf.text(String(kpi.delta || kpi.subtitle).slice(0, 30), x + 3, y + 15.2);
      }
    });
    y += 23;
  }

  // Síntese textual
  docPdf.setFont('helvetica', 'bold');
  docPdf.setFontSize(10);
  docPdf.setTextColor(15, 23, 42);
  ensureSpace(10);
  docPdf.text('Análise Executiva', margin, y);
  y += 5.5;

  docPdf.setFont('helvetica', 'normal');
  docPdf.setFontSize(9);
  docPdf.setTextColor(51, 65, 85);
  const plainText = stripMarkdown(params.payload.answerMarkdown);
  const bodyLines = docPdf.splitTextToSize(plainText, maxWidth);
  bodyLines.forEach((line: string) => {
    ensureSpace(5);
    docPdf.text(line, margin, y);
    y += 4.6;
  });
  y += 4;

  // Tabela analítica
  if (params.payload.table && params.payload.table.columns.length > 0) {
    ensureSpace(18);
    docPdf.setFont('helvetica', 'bold');
    docPdf.setFontSize(10);
    docPdf.setTextColor(15, 23, 42);
    docPdf.text(params.payload.table.title || 'Relatório Tabular', margin, y);
    y += 5.5;

    const cols = params.payload.table.columns;
    const colW = maxWidth / cols.length;

    docPdf.setFillColor(241, 245, 249);
    docPdf.rect(margin, y, maxWidth, 7, 'F');
    docPdf.setFont('helvetica', 'bold');
    docPdf.setFontSize(8);
    docPdf.setTextColor(30, 41, 59);
    cols.forEach((col, ci) => {
      docPdf.text(String(col).slice(0, 22), margin + ci * colW + 2, y + 4.8);
    });
    y += 7;

    docPdf.setFont('helvetica', 'normal');
    docPdf.setFontSize(8);
    params.payload.table.rows.slice(0, 60).forEach((row, ri) => {
      ensureSpace(7);
      if (ri % 2 === 1) {
        docPdf.setFillColor(248, 250, 252);
        docPdf.rect(margin, y, maxWidth, 6.5, 'F');
      }
      docPdf.setTextColor(51, 65, 85);
      row.forEach((cell, ci) => {
        docPdf.text(String(cell ?? '').slice(0, 24), margin + ci * colW + 2, y + 4.4);
      });
      y += 6.5;
    });
  }

  if (params.payload.usage) {
    ensureSpace(12);
    y += 4;
    docPdf.setFont('helvetica', 'normal');
    docPdf.setFontSize(8);
    docPdf.setTextColor(100, 116, 139);
    const u = params.payload.usage;
    docPdf.text(
      `Consumo IA: ${u.totalTokens.toLocaleString('pt-BR')} tokens (${u.promptTokens.toLocaleString('pt-BR')} entrada / ${u.outputTokens.toLocaleString('pt-BR')} saída) | Valor: ${formatTokenCostBrl(u.costBrl)} (${formatTokenCostUsd(u.costUsd)}) | Modelo: ${u.model}`,
      margin,
      y
    );
  }

  const safeName = params.title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .slice(0, 36);
  docPdf.save(`gipp_ia_${safeName || 'relatorio'}_${new Date().toISOString().slice(0, 10)}.pdf`);
}
