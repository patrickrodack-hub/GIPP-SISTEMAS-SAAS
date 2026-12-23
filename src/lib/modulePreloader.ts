// src/lib/modulePreloader.ts - Gerenciador de Route Prefetching Baseado em Permissões para Navegação 0ms
type ModuleLoader = () => Promise<any>;

const MODULE_IMPORT_MAP: Record<string, ModuleLoader> = {
  // --- MÓDULOS DO PORTAL DO MEMBRO (PRIORIDADE MOBILE) ---
  'portal_home': () => import('../components/PortalHome'),
  'portal_mapa': () => import('../components/PortalMapaIgrejas'),
  'portal_gipp_ia': () => import('../components/ModuleGippIA'),
  'portal_financas': () => import('../components/PortalFinanceiro'),
  'portal_mural': () => import('../components/PortalMural'),
  'portal_agenda': () => import('../components/PortalAgenda'),
  'portal_tarefas': () => import('../components/PortalTarefas'),
  'portal_ebd': () => import('../components/PortalEBD'),
  'portal_cursos': () => import('../components/PortalCursos'),
  'portal_carteirinha': () => import('../components/PortalCarteirinha'),
  'portal_frequencia': () => import('../components/PortalFrequencia'),
  'portal_perfil': () => import('../components/PortalPerfil'),
  'portal_email': () => import('../components/ModuleEmailMember'),
  'portal_biblia': () => import('../components/ModuleBiblia'),
  'portal_loja': () => import('../components/PortalLojaMembro'),
  'portal_repertorio': () => import('../components/PortalRepertorio'),
  'portal_inscricoes': () => import('../components/ModuleInscricoesEventos'),
  'portal_informativo': () => import('../components/ModuleBoletim'),
  'portal_salinha_kids': () => import('../components/ModuleSalinhaKids'),
  'portal_professor_ebd': () => import('../components/ModuleEBD'),
  'portal_candidato': () => import('../components/ModuleFormacaoObreiros'),
  'portal_interativo': () => import('../components/ModuleInterativo'),
  'portal_pastor': () => import('../components/ModulePortalPastor'),
  'portal_tesoureiro': () => import('../components/ModulePortalTesoureiro'),
  'portal_meet': () => import('../components/ModuleGoogleMeet'),
  'portal_sheets': () => import('../components/ModuleGoogleSheets'),
  'portal_docs': () => import('../components/ModuleGoogleDocs'),
  'portal_google_tasks': () => import('../components/ModuleGoogleTasks'),
  'portal_calendar': () => import('../components/ModuleGoogleCalendar'),
  'portal_gmail': () => import('../components/ModuleGmail'),
  'portal_forms': () => import('../components/ModuleGoogleForms'),
  'portal_classroom': () => import('../components/ModuleGoogleClassroom'),

  // --- MÓDULOS ADMINISTRATIVOS ---
  'dashboard': () => import('../components/DashboardModule'),
  'cad_membro': () => import('../components/ModuleMembros'),
  'fin_entrada': () => import('../components/ModuleFinanceiro'),
  'fin_saida': () => import('../components/ModuleFinanceiro'),
  'fin_dre': () => import('../components/ModuleFinanceiro'),
  'secretaria_integrada': () => import('../components/ModuleSecretariaIntegrada'),
  'cad_departamento': () => import('../components/ModuleMinisterios'),
  'ministerio_louvor': () => import('../components/ModuleMinisterios'),
  'ministerio_midia': () => import('../components/ModuleMinisterios'),
  'secretaria_ebd': () => import('../components/ModuleEBD'),
  'curso_teologia': () => import('../components/ModuleTeologia'),
  'formacao_obreiros': () => import('../components/ModuleFormacaoObreiros'),
  'biblia': () => import('../components/ModuleBiblia'),
  'loja_virtual': () => import('../components/ModuleLojaVirtualAdmin'),
  'inscricoes_eventos': () => import('../components/ModuleInscricoesEventos'),
  'relatorios': () => import('../components/ModuleRelatorios'),
  'salinha_kids': () => import('../components/ModuleSalinhaKids'),
  'gestao_cursos': () => import('../components/ModuleGestaoCursos'),
  'boletim': () => import('../components/ModuleBoletim'),
  'cad_igreja': () => import('../components/ModuleIgreja'),
  'cad_patrimonio': () => import('../components/ModulePatrimonio'),
  'controle_frotas': () => import('../components/ModuleFrotas'),
  'cad_celula': () => import('../components/ModuleCelulas'),
  'visitantes': () => import('../components/ModuleVisitantes'),
  'cad_usuario': () => import('../components/ModuleUsuarios'),
  'acessos_portal': () => import('../components/ModuleAcessosPortal'),
  'ministerio_familia': () => import('../components/ModuleFamilia'),
  'secretaria_livro_atas': () => import('../components/ModuleLivroAtas'),
  'secretaria_certificados': () => import('../components/ModuleCertificados'),
  'carteirinha_studio': () => import('../components/ModuleCarteirinha'),
  'credencial_lote': () => import('../components/ModuleCredencial'),
  'missoes_painel': () => import('../components/ModuleMissoes'),
  'rede_social': () => import('../components/ModuleRedeSocial'),
  'interativo': () => import('../components/ModuleInterativo'),
  'docs_editor': () => import('../components/ModuleGippDocs'),
  'sheets_editor': () => import('../components/ModuleGippPlanilhas'),
  'google_sheets': () => import('../components/ModuleGoogleSheets'),
  'google_docs': () => import('../components/ModuleGoogleDocs'),
  'google_tasks': () => import('../components/ModuleGoogleTasks'),
  'google_calendar': () => import('../components/ModuleGoogleCalendar'),
  'gmail_oficial': () => import('../components/ModuleGmail'),
  'google_forms': () => import('../components/ModuleGoogleForms'),
  'google_classroom': () => import('../components/ModuleGoogleClassroom'),
  'google_meet': () => import('../components/ModuleGoogleMeet'),
  'gipp_ia': () => import('../components/ModuleGippIA'),
  'assistente_ai': () => import('../components/ModuleAssistenteAI'),
  'dp_contabilidade': () => import('../components/ModuleDPContabilidade'),
  'fin_conciliacao': () => import('../components/ModuleConciliacaoBancaria'),
  'fin_carnes': () => import('../components/ModuleCarnes'),
  'fin_utilitarios': () => import('../components/ModuleUtilitarios'),
  'config_backup': () => import('../components/ModuleBackup'),
  'auditoria': () => import('../components/ModuleAuditoria'),
  'lixeira': () => import('../components/ModuleLixeira'),
  'sobre': () => import('../components/ModuleSobre'),
  'manual': () => import('../components/ModuleManualUsuario'),
  'amparo_legal': () => import('../components/ModuleAmparoLegal'),
  'registro_software': () => import('../components/ModuleRegistroSoftware'),
  'desenvolvedor': () => import('../components/ModuleDesenvolvedor'),
  'config_visual': () => import('../components/ModuleConfigVisual'),
  'config_sistema': () => import('../components/ModuleConfiguracoesGerais'),
  'mensagens_lote': () => import('../components/ModuleMensagensLote'),
  'qr_checkin': () => import('../components/ModuleQrCheckin'),
  'marketing_social': () => import('../components/ModuleMarketingSocial'),
  'suporte_dev': () => import('../components/ModuleDevSuporte'),
  'email_interno': () => import('../components/ModuleEmailAdmin'),
  'changelog': () => import('../components/ModuleChangelog'),
};

const preloadedSet = new Set<string>();
const pendingQueueSet = new Set<string>();
let activeQueueWorker = false;
const routeQueue: string[] = [];

export interface RoutePrefetchOptions {
  immediateCount?: number;
  batchSize?: number;
  delayMs?: number;
}

/**
 * Verifica se o módulo já foi pré-carregado na sessão atual
 */
export function isModulePreloaded(moduleId: string): boolean {
  return preloadedSet.has(moduleId);
}

/**
 * Pré-carrega um módulo específico sob demanda (ex: ao tocar, focar ou passar o mouse sobre o menu/ícone)
 */
export function preloadModule(moduleId: string): void {
  if (!moduleId || preloadedSet.has(moduleId)) return;
  const loader = MODULE_IMPORT_MAP[moduleId];
  if (loader) {
    preloadedSet.add(moduleId);
    pendingQueueSet.delete(moduleId);
    loader().catch(() => {
      preloadedSet.delete(moduleId);
    });
  }
}

/**
 * Processa a fila de route prefetching em segundo plano durante períodos ociosos da thread principal
 */
function drainPrefetchQueue(batchSize = 2, intervalMs = 50): void {
  if (activeQueueWorker || typeof window === 'undefined') return;
  activeQueueWorker = true;

  const scheduleNext = (cb: () => void) => {
    if ('requestIdleCallback' in window) {
      (window as any).requestIdleCallback(() => {
        setTimeout(cb, intervalMs);
      }, { timeout: 800 });
    } else {
      setTimeout(cb, intervalMs + 20);
    }
  };

  const step = () => {
    if (routeQueue.length === 0) {
      activeQueueWorker = false;
      return;
    }

    const batch = routeQueue.splice(0, batchSize);
    for (const routeId of batch) {
      pendingQueueSet.delete(routeId);
      if (!preloadedSet.has(routeId)) {
        preloadModule(routeId);
      }
    }

    if (routeQueue.length > 0) {
      scheduleNext(step);
    } else {
      activeQueueWorker = false;
    }
  };

  scheduleNext(step);
}

/**
 * Mecanismo principal de Route Prefetching baseado nas permissões reais do usuário.
 * Pré-carrega prioritariamente os módulos que o usuário tem permissão para acessar,
 * eliminando o tempo de carregamento visual ao navegar no menu.
 */
export function prefetchPermittedRoutes(
  permittedRouteIds: string[],
  options: RoutePrefetchOptions = {}
): void {
  if (typeof window === 'undefined' || !Array.isArray(permittedRouteIds) || permittedRouteIds.length === 0) {
    return;
  }

  const {
    immediateCount = 6,
    batchSize = 2,
    delayMs = 45,
  } = options;

  // Filtra apenas rotas válidas ainda não carregadas, preservando a ordem de prioridade
  const uniqueValidRoutes: string[] = [];
  const seen = new Set<string>();

  for (const id of permittedRouteIds) {
    if (!id || seen.has(id) || !MODULE_IMPORT_MAP[id] || preloadedSet.has(id)) continue;
    seen.add(id);
    uniqueValidRoutes.push(id);
  }

  if (uniqueValidRoutes.length === 0) return;

  // Se o navegador estiver com economia extrema de dados ativa, carrega apenas o lote prioritário imediato
  const saveData = Boolean((navigator as any)?.connection?.saveData);
  const immediateRoutes = uniqueValidRoutes.slice(0, immediateCount);
  const backgroundRoutes = saveData ? [] : uniqueValidRoutes.slice(immediateCount);

  // 1. Dispara o lote prioritário imediatamente após o frame atual
  setTimeout(() => {
    for (const routeId of immediateRoutes) {
      preloadModule(routeId);
    }
  }, delayMs);

  // 2. Enfileira os demais módulos permitidos para carregamento assíncrono em idle time
  if (backgroundRoutes.length > 0) {
    for (const routeId of backgroundRoutes) {
      if (!preloadedSet.has(routeId) && !pendingQueueSet.has(routeId)) {
        pendingQueueSet.add(routeId);
        routeQueue.push(routeId);
      }
    }
    drainPrefetchQueue(batchSize, delayMs);
  }
}

/**
 * Pré-carregamento inteligente para o Portal do Membro baseado nos módulos permitidos ao membro.
 */
export function startPortalMemberPreload(allowedModules?: string[]): void {
  const defaultCorePortal = [
    'portal_home',
    'portal_mapa',
    'portal_gipp_ia',
    'portal_financas',
    'portal_tarefas',
    'portal_agenda',
    'portal_mural',
    'portal_carteirinha',
    'portal_cursos',
    'portal_ebd',
    'portal_biblia',
  ];

  const permittedList = Array.isArray(allowedModules) && allowedModules.length > 0
    ? [
        ...defaultCorePortal.filter((id) => allowedModules.includes(id) || id === 'portal_home' || id === 'portal_mapa' || id === 'portal_cursos'),
        ...allowedModules,
        'portal_loja',
        'portal_inscricoes',
        'portal_interativo',
        'portal_perfil',
      ]
    : [
        ...defaultCorePortal,
        'portal_frequencia',
        'portal_loja',
        'portal_repertorio',
        'portal_email',
        'portal_perfil',
        'portal_informativo',
        'portal_inscricoes',
        'portal_salinha_kids',
        'portal_interativo',
      ];

  prefetchPermittedRoutes(permittedList, {
    immediateCount: 6,
    batchSize: 2,
    delayMs: 40,
  });
}

/**
 * Inicia o pré-carregamento em segundo plano para o painel administrativo,
 * filtrando pelos módulos que o usuário tem permissão de acessar quando fornecidos.
 */
export function startBackgroundModulePreload(allowedModules?: string[]): void {
  if (typeof window === 'undefined') return;

  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent || ''
  );

  if (isMobile && (!allowedModules || allowedModules.some((m) => m.startsWith('portal_')))) {
    startPortalMemberPreload(allowedModules);
    return;
  }

  const priorityKeys = [
    'dashboard',
    'cad_membro',
    'fin_entrada',
    'fin_saida',
    'secretaria_integrada',
    'ministerio_midia',
    'ministerio_louvor',
    'secretaria_ebd',
    'curso_teologia',
    'formacao_obreiros',
    'gestao_cursos',
    'biblia',
    'loja_virtual',
    'inscricoes_eventos',
    'relatorios',
    'config_sistema',
    'config_visual',
    'boletim',
    'cad_patrimonio',
    'visitantes',
    'cad_departamento',
    'secretaria_certificados',
    'carteirinha_studio',
    'docs_editor',
    'sheets_editor',
    'assistente_ai',
    'fin_dre',
    'fin_conciliacao',
    'mensagens_lote',
    'portal_pastor',
    'sobre',
    'manual',
  ];

  if (Array.isArray(allowedModules) && allowedModules.length > 0) {
    const allowedSet = new Set(allowedModules);
    const prioritizedPermitted = [
      ...priorityKeys.filter((k) => allowedSet.has(k)),
      ...allowedModules.filter((k) => !priorityKeys.includes(k)),
    ];
    prefetchPermittedRoutes(prioritizedPermitted, {
      immediateCount: 6,
      batchSize: 2,
      delayMs: 60,
    });
    return;
  }

  const remainingKeys = Object.keys(MODULE_IMPORT_MAP).filter((k) => !priorityKeys.includes(k) && !k.startsWith('portal_'));
  prefetchPermittedRoutes([...priorityKeys, ...remainingKeys], {
    immediateCount: 5,
    batchSize: 2,
    delayMs: 80,
  });
}
