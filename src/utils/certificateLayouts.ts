import { useEffect, useState } from 'react';
import { doc, setDoc } from 'firebase/firestore';

export type CertificateLayoutId =
  | 'classico_ouro'
  | 'pergaminho_solene'
  | 'catedral_azul'
  | 'editorial_moderno'
  | 'diploma_academico'
  | 'minimalista_nobre'
  | 'gala_noturno'
  | 'botanico_graca';

export interface CertificateLayoutMeta {
  id: CertificateLayoutId;
  numero: string;
  nome: string;
  estilo: string;
  descricao: string;
  recomendadoPara: string;
  isDark?: boolean;
  swatchPrimary: string;
  swatchSecondary: string;
  swatchBg: string;
}

export const CERTIFICATE_LAYOUTS: CertificateLayoutMeta[] = [
  {
    id: 'classico_ouro',
    numero: '01',
    nome: 'Clássico Imperial & Ouro',
    estilo: 'Tradicional Eclesiástico',
    descricao: 'Moldura dupla ornamental com cantoneiras filigranadas, fundo radial suave e serifa clássica.',
    recomendadoPara: 'Batismo, Consagração e Eventos Gerais',
    swatchPrimary: '#1e3a8a',
    swatchSecondary: '#b45309',
    swatchBg: '#ffffff',
  },
  {
    id: 'pergaminho_solene',
    numero: '02',
    nome: 'Pergaminho Solene',
    estilo: 'Cartorário Histórico',
    descricao: 'Papel marfim quente com moldura tripla em bronze envelhecido, brasão central e filetes solenes.',
    recomendadoPara: 'Consagração Ministerial e Casamento',
    swatchPrimary: '#78350f',
    swatchSecondary: '#b45309',
    swatchBg: '#fbf7ee',
  },
  {
    id: 'catedral_azul',
    numero: '03',
    nome: 'Catedral Azul & Ouro',
    estilo: 'Institucional Convenção',
    descricao: 'Cabeçalho nobre em azul-marinho real com filete dourado e corpo alvo de alta legibilidade.',
    recomendadoPara: 'Batismo, EBD e Formação de Obreiros',
    swatchPrimary: '#0f2952',
    swatchSecondary: '#ca8a04',
    swatchBg: '#ffffff',
  },
  {
    id: 'editorial_moderno',
    numero: '04',
    nome: 'Editorial Contemporâneo',
    estilo: 'Moderno & Arquitetônico',
    descricao: 'Faixa lateral estrutural com assinatura cromática da cerimônia, respiro generoso e layout limpo.',
    recomendadoPara: 'Cursos EAD, Congressos e Liderança',
    swatchPrimary: '#1e293b',
    swatchSecondary: '#4f46e5',
    swatchBg: '#ffffff',
  },
  {
    id: 'diploma_academico',
    numero: '05',
    nome: 'Diploma Acadêmico',
    estilo: 'Seminário & Teologia',
    descricao: 'Moldura guilhochê geométrica de precisão, faixa de honra superior e composição formal universitária.',
    recomendadoPara: 'Universidade Teológica, EAD e EBD',
    swatchPrimary: '#312e81',
    swatchSecondary: '#b45309',
    swatchBg: '#fcfcfd',
  },
  {
    id: 'minimalista_nobre',
    numero: '06',
    nome: 'Minimalista Nobre',
    estilo: 'Galeria & Econômico',
    descricao: 'Alabastro puro com linhas finíssimas, micro-losangos nos cantos e sofisticação em qualquer impressora.',
    recomendadoPara: 'Emissão em Lote, Eventos e EBD',
    swatchPrimary: '#18181b',
    swatchSecondary: '#a16207',
    swatchBg: '#ffffff',
  },
  {
    id: 'gala_noturno',
    numero: '07',
    nome: 'Gala Real (Escuro & Ouro)',
    estilo: 'Cerimonial Premium',
    descricao: 'Fundo azul-obsidiana profundo com molduras douradas luminosas e alto impacto visual em papel fotográfico.',
    recomendadoPara: 'Bodas, Homenagens e Consagrações',
    isDark: true,
    swatchPrimary: '#0c162c',
    swatchSecondary: '#eab308',
    swatchBg: '#0c162c',
  },
  {
    id: 'botanico_graca',
    numero: '08',
    nome: 'Ramo de Oliveira & Graça',
    estilo: 'Delicado & Familiar',
    descricao: 'Ornamentos botânicos sutis nos quatro cantos, paleta acolhedora e moldura serena de celebração.',
    recomendadoPara: 'Apresentação Infantil, Casamento e Família',
    swatchPrimary: '#065f46',
    swatchSecondary: '#b45309',
    swatchBg: '#fdfcf8',
  },
];

export interface CertificateModuleBinding {
  key: string;
  label: string;
  grupo: 'Secretaria (Tipos de Certificado)' | 'Módulos de Geração Integrados';
  desc: string;
  fallbackMode: string;
}

export const CERTIFICATE_MODULE_BINDINGS: CertificateModuleBinding[] = [
  {
    key: 'cert_batismo',
    label: 'Batismo nas Águas',
    grupo: 'Secretaria (Tipos de Certificado)',
    desc: 'Certificado oficial de descida às águas batismais.',
    fallbackMode: 'cert_batismo',
  },
  {
    key: 'cert_consagracao',
    label: 'Consagração Ministerial',
    grupo: 'Secretaria (Tipos de Certificado)',
    desc: 'Ordenação a diácono, presbítero, evangelista ou pastor.',
    fallbackMode: 'cert_consagracao',
  },
  {
    key: 'cert_crianca',
    label: 'Apresentação de Criança',
    grupo: 'Secretaria (Tipos de Certificado)',
    desc: 'Consagração e bênção infantil no templo.',
    fallbackMode: 'cert_crianca',
  },
  {
    key: 'cert_casamento',
    label: 'Casamento Religioso',
    grupo: 'Secretaria (Tipos de Certificado)',
    desc: 'Enlace matrimonial abençoado diante da igreja.',
    fallbackMode: 'cert_casamento',
  },
  {
    key: 'cert_aniversario_casamento',
    label: 'Aniversário de Casamento / Bodas',
    grupo: 'Secretaria (Tipos de Certificado)',
    desc: 'Homenagem de bodas e renovação de aliança conjugal.',
    fallbackMode: 'cert_aniversario_casamento',
  },
  {
    key: 'cert_curso',
    label: 'Conclusão de Curso (Secretaria)',
    grupo: 'Secretaria (Tipos de Certificado)',
    desc: 'Emissão avulsa de certificados de cursos na secretaria.',
    fallbackMode: 'cert_curso',
  },
  {
    key: 'cert_evento',
    label: 'Participação em Evento / Congresso',
    grupo: 'Secretaria (Tipos de Certificado)',
    desc: 'Congressos, conferências, simpósios e retiros.',
    fallbackMode: 'cert_evento',
  },
  {
    key: 'cert_ebd',
    label: 'Escola Bíblica Dominical (EBD)',
    grupo: 'Secretaria (Tipos de Certificado)',
    desc: 'Aproveitamento trimestral e frequência nas classes da EBD.',
    fallbackMode: 'cert_ebd',
  },
  {
    key: 'mod_ead_cursos',
    label: 'EAD Cursos de Capacitação & Portal',
    grupo: 'Módulos de Geração Integrados',
    desc: 'Certificados emitidos no módulo EAD e no Portal do Membro.',
    fallbackMode: 'cert_curso',
  },
  {
    key: 'mod_formacao_obreiros',
    label: 'Formação de Obreiros GIPP',
    grupo: 'Módulos de Geração Integrados',
    desc: 'Diplomas e certificados da Escola de Formação de Obreiros.',
    fallbackMode: 'cert_consagracao',
  },
  {
    key: 'mod_teologia',
    label: 'Universidade Teológica GIPP',
    grupo: 'Módulos de Geração Integrados',
    desc: 'Diplomas acadêmicos de conclusão dos cursos de Teologia.',
    fallbackMode: 'cert_curso',
  },
  {
    key: 'mod_familia',
    label: 'Ministério da Família (Cursos)',
    grupo: 'Módulos de Geração Integrados',
    desc: 'Certificados de Curso de Noivos, Casais e Formação Familiar.',
    fallbackMode: 'cert_curso',
  },
];

export interface CertificateLayoutsConfig {
  defaultLayout: CertificateLayoutId;
  moduleLayouts: Partial<Record<string, CertificateLayoutId>>;
}

const STORAGE_KEY = 'gipp_certificate_layouts_config_v1';

export const CERT_LAYOUT_PERMISSION_ID = 'access_certificados_layouts';

/**
 * Somente o usuário Master/Desenvolvedor ou operadores explicitamente liberados
 * em Restrições de Usuários ('access_certificados_layouts') podem visualizar e
 * alterar o layout/modelo padrão dos certificados.
 */
export const canManageCertificateLayouts = (user?: any): boolean => {
  if (!user) return false;
  const nivel = String(user.nivel || '').toLowerCase();
  const isDevOrMaster = Boolean(
    nivel === 'master' ||
      nivel === 'dev' ||
      user.id === 'dev' ||
      user.id === 'admin-master' ||
      (typeof user.usuario === 'string' && user.usuario.toUpperCase() === 'PATRICK PESSOA') ||
      (typeof user.nome === 'string' && user.nome.toUpperCase() === 'PATRICK PESSOA')
  );
  if (isDevOrMaster) return true;
  return Array.isArray(user.permissoes) && user.permissoes.includes(CERT_LAYOUT_PERMISSION_ID);
};

const VALID_LAYOUT_IDS = new Set<string>(CERTIFICATE_LAYOUTS.map((l) => l.id));

export const isValidCertificateLayoutId = (val: unknown): val is CertificateLayoutId =>
  typeof val === 'string' && VALID_LAYOUT_IDS.has(val);

export const getCertificateLayoutMeta = (id?: string | null): CertificateLayoutMeta => {
  if (id && VALID_LAYOUT_IDS.has(id)) {
    return CERTIFICATE_LAYOUTS.find((l) => l.id === id) || CERTIFICATE_LAYOUTS[0];
  }
  return CERTIFICATE_LAYOUTS[0];
};

export const readLocalCertificateConfig = (): CertificateLayoutsConfig => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        defaultLayout: isValidCertificateLayoutId(parsed?.defaultLayout)
          ? parsed.defaultLayout
          : 'classico_ouro',
        moduleLayouts:
          parsed?.moduleLayouts && typeof parsed.moduleLayouts === 'object'
            ? parsed.moduleLayouts
            : {},
      };
    }
  } catch {
    // ignore storage errors
  }
  return { defaultLayout: 'classico_ouro', moduleLayouts: {} };
};

export const getChurchCertificateConfig = (igreja?: any): CertificateLayoutsConfig => {
  const localCfg = readLocalCertificateConfig();
  const remote = igreja?.certificados_config;
  if (remote && typeof remote === 'object') {
    return {
      defaultLayout: isValidCertificateLayoutId(remote.defaultLayout)
        ? remote.defaultLayout
        : localCfg.defaultLayout,
      moduleLayouts: {
        ...localCfg.moduleLayouts,
        ...(remote.moduleLayouts && typeof remote.moduleLayouts === 'object'
          ? remote.moduleLayouts
          : {}),
      },
    };
  }
  return localCfg;
};

export const resolveCertificateLayoutId = (
  igreja?: any,
  contextKey?: string | null,
  explicitLayoutId?: string | null,
  fallbackTypeKey?: string | null
): CertificateLayoutId => {
  if (isValidCertificateLayoutId(explicitLayoutId)) {
    return explicitLayoutId;
  }
  const cfg = getChurchCertificateConfig(igreja);
  if (contextKey && isValidCertificateLayoutId(cfg.moduleLayouts?.[contextKey])) {
    return cfg.moduleLayouts[contextKey] as CertificateLayoutId;
  }
  if (fallbackTypeKey && isValidCertificateLayoutId(cfg.moduleLayouts?.[fallbackTypeKey])) {
    return cfg.moduleLayouts[fallbackTypeKey] as CertificateLayoutId;
  }
  return cfg.defaultLayout || 'classico_ouro';
};

export const saveChurchCertificateConfig = async (
  nextConfig: CertificateLayoutsConfig,
  options: {
    dbFirestore?: any;
    appId?: string;
    setDbState?: (updater: any) => void;
  } = {}
): Promise<boolean> => {
  const cleanConfig: CertificateLayoutsConfig = {
    defaultLayout: isValidCertificateLayoutId(nextConfig.defaultLayout)
      ? nextConfig.defaultLayout
      : 'classico_ouro',
    moduleLayouts: Object.fromEntries(
      Object.entries(nextConfig.moduleLayouts || {}).filter(([, v]) =>
        isValidCertificateLayoutId(v)
      )
    ) as Partial<Record<string, CertificateLayoutId>>,
  };

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cleanConfig));
  } catch {
    // ignore localStorage quota
  }

  if (options.setDbState) {
    options.setDbState((prev: any) => ({
      ...prev,
      igreja: {
        ...(prev?.igreja || {}),
        certificados_config: cleanConfig,
      },
    }));
  }

  if (options.dbFirestore && options.appId) {
    try {
      await setDoc(
        doc(options.dbFirestore, 'artifacts', options.appId, 'public', 'data', 'settings', 'config'),
        { certificados_config: cleanConfig },
        { merge: true }
      );
      return true;
    } catch (err) {
      console.error('Erro ao salvar configuração de layouts de certificados:', err);
      return false;
    }
  }

  return true;
};

// ============================================================================
// OVERRIDE EM TEMPO REAL NO ESTÚDIO DE IMPRESSÃO (PREVIEW + WINDOW.PRINT)
// ============================================================================
let currentCertLayoutOverride: CertificateLayoutId | null = null;
const certLayoutListeners = new Set<() => void>();

export const setPrintCertificateLayoutOverride = (val: CertificateLayoutId | null) => {
  currentCertLayoutOverride = val;
  certLayoutListeners.forEach((fn) => fn());
};

export const usePrintCertificateLayoutOverride = (): [
  CertificateLayoutId | null,
  (val: CertificateLayoutId | null) => void,
] => {
  const [val, setVal] = useState<CertificateLayoutId | null>(currentCertLayoutOverride);
  useEffect(() => {
    const sync = () => setVal(currentCertLayoutOverride);
    certLayoutListeners.add(sync);
    sync();
    return () => {
      certLayoutListeners.delete(sync);
    };
  }, []);
  return [val, setPrintCertificateLayoutOverride];
};
