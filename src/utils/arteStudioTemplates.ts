import { safeText } from './appFormatters';

// ============================================================================
// FORMATOS OFICIAIS PARA REDES SOCIAIS, SLIDES (POWERPOINT) E IMPRESSÃO A4
// ============================================================================
export interface ArteFormatPreset {
  id: string;
  label: string;
  shortLabel: string;
  category: 'social' | 'video' | 'slide' | 'print';
  width: number;
  height: number;
  ratioLabel: string;
  description: string;
}

export const ARTE_FORMATS: ArteFormatPreset[] = [
  {
    id: 'feed_square',
    label: 'Post Feed (Quadrado)',
    shortLabel: 'Post 1:1',
    category: 'social',
    width: 1080,
    height: 1080,
    ratioLabel: '1:1',
    description: 'Instagram, Facebook, WhatsApp',
  },
  {
    id: 'feed_portrait',
    label: 'Post Retrato / Carrossel',
    shortLabel: 'Post 4:5',
    category: 'social',
    width: 1080,
    height: 1350,
    ratioLabel: '4:5',
    description: 'Máximo alcance no Feed do Instagram',
  },
  {
    id: 'stories_reels',
    label: 'Stories / Reels / Status',
    shortLabel: 'Stories 9:16',
    category: 'video',
    width: 1080,
    height: 1920,
    ratioLabel: '9:16',
    description: 'Instagram Stories, Reels, TikTok, WhatsApp',
  },
  {
    id: 'slide_widescreen',
    label: 'Slide Apresentação / Telão',
    shortLabel: 'Slide 16:9',
    category: 'slide',
    width: 1920,
    height: 1080,
    ratioLabel: '16:9',
    description: 'PowerPoint, Telão do Culto, YouTube',
  },
  {
    id: 'banner_wide',
    label: 'Capa / Banner de Congresso',
    shortLabel: 'Banner',
    category: 'social',
    width: 1640,
    height: 924,
    ratioLabel: '16:9',
    description: 'Capa Facebook, Portal de Membros, Site',
  },
  {
    id: 'a4_portrait',
    label: 'Cartaz / Panfleto A4 Vertical',
    shortLabel: 'A4 Retrato',
    category: 'print',
    width: 1240,
    height: 1754,
    ratioLabel: 'A4',
    description: 'Impressão comercial no Motor GIPP',
  },
  {
    id: 'a4_landscape',
    label: 'Folha A4 Horizontal',
    shortLabel: 'A4 Paisagem',
    category: 'print',
    width: 1754,
    height: 1240,
    ratioLabel: 'A4-L',
    description: 'Impressão paisagem no Motor GIPP',
  },
];

export type ArteElementType =
  | 'text'
  | 'shape'
  | 'line'
  | 'image'
  | 'logo'
  | 'icon'
  | 'qr'
  | 'table';

export type ArteShapeKind = 'rect' | 'circle' | 'pill' | 'triangle' | 'diamond' | 'glass';
export type ArtePatternKind = 'none' | 'dots' | 'diagonal' | 'grid' | 'rays' | 'guilloche';
export type SlideTransitionKind = 'none' | 'fade' | 'slide' | 'zoom';

export interface ArteTableRow {
  col1: string;
  col2: string;
  col3: string;
}

export interface ArteElement {
  id: string;
  type: ArteElementType;
  label: string;
  // Posição do centro em porcentagem do canvas (0-100)
  x: number;
  y: number;
  // Dimensões em porcentagem do canvas (0-100)
  w: number;
  h: number;
  rotation?: number;
  opacity?: number; // 0-100
  visible?: boolean;
  locked?: boolean;

  // Texto
  text?: string;
  fontSize?: number; // px no espaço virtual do canvas
  fontFamily?: string;
  fontWeight?: number;
  italic?: boolean;
  underline?: boolean;
  uppercase?: boolean;
  color?: string;
  textAlign?: 'left' | 'center' | 'right';
  letterSpacing?: number;
  lineHeight?: number;
  textShadow?: boolean;
  shadowColor?: string;
  shadowBlur?: number;
  textBgColor?: string;
  textPaddingX?: number;
  textPaddingY?: number;

  // Forma / Linha / Moldura
  shapeKind?: ArteShapeKind;
  bgColor?: string;
  bgColor2?: string;
  bgAngle?: number;
  borderColor?: string;
  borderWidth?: number;
  borderRadius?: number;
  lineStyle?: 'solid' | 'dashed' | 'dotted';
  shadow?: boolean;

  // Imagem / Foto
  src?: string;
  objectFit?: 'cover' | 'contain';
  brightness?: number; // 100 = normal
  contrast?: number; // 100 = normal
  saturate?: number; // 100 = normal
  grayscale?: number; // 0 = normal

  // Ícone vetorial
  iconName?: string;

  // QR Code
  qrValue?: string;

  // Tabela PowerPoint (Programação de Congresso)
  tableHeaders?: [string, string, string];
  tableRows?: ArteTableRow[];
  tableHeaderBg?: string;
  tableHeaderColor?: string;
  tableRowBg?: string;
  tableTextColor?: string;
}

export interface ArteSlide {
  id: string;
  name: string;
  notes?: string; // Notas do apresentador (PowerPoint)
  transition?: SlideTransitionKind;
  bgType: 'solid' | 'gradient';
  bgColor: string;
  bgColor2?: string;
  bgAngle?: number;
  bgImage?: string | null;
  bgImageOpacity?: number;
  overlayColor?: string;
  overlayOpacity?: number; // 0-100
  pattern?: ArtePatternKind;
  patternColor?: string;
  patternOpacity?: number; // 0-100
  elements: ArteElement[];
}

export interface ArteProject {
  version: 2;
  id: string;
  name: string;
  subtitle?: string;
  category:
    | 'congressos_ad'
    | 'conferencias'
    | 'cultos_ceia'
    | 'stories_reels'
    | 'slides_ppt'
    | 'cartaz_a4'
    | 'personalizado';
  formatId: string;
  width: number;
  height: number;
  slides: ArteSlide[];
  savedAt?: string;
}

export const ARTE_CATEGORIES = [
  { id: 'all', label: 'Todos' },
  { id: 'congressos_ad', label: 'Congressos AD' },
  { id: 'conferencias', label: 'Conferências' },
  { id: 'stories_reels', label: 'Stories & Reels' },
  { id: 'slides_ppt', label: 'Slides 16:9' },
  { id: 'cultos_ceia', label: 'Cultos & Ceia' },
  { id: 'cartaz_a4', label: 'Cartaz A4' },
];

export const ARTE_FONTS = [
  { value: 'Outfit', label: 'Outfit (Impacto)' },
  { value: 'Cinzel', label: 'Cinzel (Clássica AD)' },
  { value: 'Plus Jakarta Sans', label: 'Plus Jakarta Sans' },
  { value: 'Playfair Display', label: 'Playfair Display (Editorial)' },
  { value: 'Great Vibes', label: 'Great Vibes (Caligráfica)' },
  { value: 'DM Sans', label: 'DM Sans (Moderna)' },
  { value: 'JetBrains Mono', label: 'JetBrains Mono' },
];

export const ARTE_GRADIENTS: { name: string; c1: string; c2: string; angle: number }[] = [
  { name: 'Fogo Pentecostal', c1: '#450a0a', c2: '#b91c1c', angle: 140 },
  { name: 'Azul Assembleia', c1: '#071330', c2: '#1e3a8a', angle: 135 },
  { name: 'Púrpura Oração', c1: '#2e0249', c2: '#6b21a8', angle: 135 },
  { name: 'Obsidiana & Ouro', c1: '#090d16', c2: '#1e293b', angle: 145 },
  { name: 'Missões Esmeralda', c1: '#022c22', c2: '#047857', angle: 135 },
  { name: 'Jovens Elétrico', c1: '#0f172a', c2: '#1d4ed8', angle: 130 },
  { name: 'Família Rose', c1: '#4c0519', c2: '#9f1239', angle: 140 },
  { name: 'AD Kids Céu', c1: '#0369a1', c2: '#0ea5e9', angle: 150 },
  { name: 'Vigília Meia-Noite', c1: '#020617', c2: '#312e81', angle: 155 },
  { name: 'Ouro Real', c1: '#78350f', c2: '#d97706', angle: 135 },
  { name: 'Marfim Elegante', c1: '#fffbeb', c2: '#fef3c7', angle: 170 },
  { name: 'Branco Studio', c1: '#ffffff', c2: '#f1f5f9', angle: 180 },
];

export const ARTE_SOLID_COLORS = [
  '#090d16', '#0f172a', '#1e3a8a', '#312e81', '#450a0a', '#7f1d1d',
  '#3b0764', '#064e3b', '#14532d', '#78350f', '#d97706', '#fbbf24',
  '#ef4444', '#ec4899', '#6366f1', '#0ea5e9', '#10b981', '#ffffff',
  '#f8fafc', '#fef3c7',
];

export interface ChurchArteEvent {
  id: string;
  titulo: string;
  data: string;
  hora: string;
  local: string;
  descricao: string;
}

export interface ChurchArteProfile {
  nomeIgreja: string;
  nomeIgrejaUpper: string;
  pastor: string;
  vicePresidente: string;
  secretario: string;
  tesoureiro: string;
  endereco: string;
  cidadeUf: string;
  telefone: string;
  whatsapp: string;
  email: string;
  site: string;
  instagram: string;
  youtube: string;
  facebook: string;
  chavePix: string;
  cnpj: string;
  qrUrl: string;
  contatoLinha: string;
  rodapeInstitucional: string;
  upcomingEvents: ChurchArteEvent[];
  deptLeaders: Record<string, string>;
}

const normalizeWebsiteUrl = (site?: string): string => {
  const s = safeText(site || '').trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  return `https://${s}`;
};

const formatInstagramHandle = (ig?: string): string => {
  const raw = safeText(ig || '').trim();
  if (!raw) return '';
  if (raw.startsWith('@')) return raw;
  const cleaned = raw.replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/\/.*$/, '').trim();
  return cleaned ? `@${cleaned}` : '';
};

export const extractChurchArteProfile = (igreja?: any, fullDb?: any): ChurchArteProfile => {
  const nomeIgreja = safeText(igreja?.nome || 'Assembleia de Deus').trim() || 'Assembleia de Deus';
  const nomeIgrejaUpper = nomeIgreja.toUpperCase();
  const pastorRaw = safeText(igreja?.pastor_presidente || igreja?.pastor || '').trim();
  const pastor = pastorRaw || 'Pr. Presidente';
  const vicePresidente = safeText(igreja?.vicePresidente1 || igreja?.vice_presidente || '').trim();
  const secretario = safeText(igreja?.secretario1 || igreja?.secretario || '').trim();
  const tesoureiro = safeText(igreja?.tesoureiro1 || igreja?.tesoureiro || '').trim();

  const endBase = safeText(igreja?.endereco || '').trim();
  const bairro = safeText(igreja?.bairro || '').trim();
  const cidade = safeText(igreja?.cidade || '').trim();
  const uf = safeText(igreja?.uf || igreja?.estado || '').trim().toUpperCase();
  const cidadeUf = [cidade, uf].filter(Boolean).join(' - ');

  const addrParts: string[] = [];
  if (endBase) addrParts.push(endBase);
  if (bairro && !endBase.toLowerCase().includes(bairro.toLowerCase())) addrParts.push(bairro);
  if (cidadeUf && !endBase.toLowerCase().includes(cidade.toLowerCase())) addrParts.push(cidadeUf);
  const endereco = addrParts.join(' • ') || 'Templo Sede';

  const telefone = safeText(igreja?.telefone || igreja?.whatsapp || '').trim();
  const whatsapp = safeText(igreja?.whatsapp || igreja?.telefone || '').trim();
  const email = safeText(igreja?.email || '').trim();
  const site = safeText(igreja?.site || '').trim();
  const instagram = formatInstagramHandle(igreja?.instagram);
  const youtube = safeText(igreja?.youtube || '').trim();
  const facebook = safeText(igreja?.facebook || '').trim();
  const chavePix = safeText(igreja?.chave_pix || '').trim();
  const cnpj = safeText(igreja?.cnpj || '').trim();

  const waDigits = whatsapp.replace(/\D/g, '');
  const qrUrl =
    normalizeWebsiteUrl(site) ||
    (waDigits.length >= 10 ? `https://wa.me/55${waDigits}` : '') ||
    (instagram ? `https://instagram.com/${instagram.replace(/^@/, '')}` : '') ||
    chavePix ||
    `https://gipp.org.br/${encodeURIComponent(nomeIgreja)}`;

  const contactBits = [telefone, instagram, site].filter(Boolean);
  const contatoLinha = contactBits.slice(0, 2).join(' • ');

  const rodapeInstitucional = [nomeIgrejaUpper, endereco, contatoLinha]
    .filter(Boolean)
    .join(' • ');

  // Extrai eventos reais da agenda da igreja logada
  const rawAgenda: any[] = [
    ...(Array.isArray(fullDb?.agenda) ? fullDb.agenda : []),
    ...(Array.isArray(fullDb?.pastor_agenda) ? fullDb.pastor_agenda : []),
  ];
  const seenEv = new Set<string>();
  const upcomingEvents: ChurchArteEvent[] = [];
  for (const ev of rawAgenda) {
    const titulo = safeText(ev?.titulo || ev?.nome || ev?.evento || '').trim();
    if (!titulo) continue;
    const key = `${titulo}-${ev?.data || ''}`;
    if (seenEv.has(key)) continue;
    seenEv.add(key);
    upcomingEvents.push({
      id: String(ev?.id || key),
      titulo,
      data: safeText(ev?.data || ev?.data_inicio || '').trim(),
      hora: safeText(ev?.hora || ev?.horario || '').trim(),
      local: safeText(ev?.local || ev?.endereco || endereco).trim(),
      descricao: safeText(ev?.descricao || ev?.observacoes || '').trim(),
    });
  }
  upcomingEvents.sort((a, b) => (a.data || '').localeCompare(b.data || ''));

  // Extrai líderes reais de departamentos da igreja
  const deptLeaders: Record<string, string> = {};
  const rawDepts: any[] = Array.isArray(fullDb?.departamentos) ? fullDb.departamentos : [];
  for (const d of rawDepts) {
    const dName = safeText(d?.nome || d?.titulo || '').toLowerCase();
    const leader = safeText(d?.lider || d?.coordenador || d?.responsavel || d?.diretor || '').trim();
    if (!dName || !leader) continue;
    if (dName.includes('jov') || dName.includes('umad') || dName.includes('mocidade')) deptLeaders.umad = leader;
    if (dName.includes('mulher') || dName.includes('ufad') || dName.includes('irmã') || dName.includes('circulo') || dName.includes('círculo')) deptLeaders.ufad = leader;
    if (dName.includes('miss') || dName.includes('semad')) deptLeaders.semad = leader;
    if (dName.includes('kids') || dName.includes('infantil') || dName.includes('crian')) deptLeaders.kids = leader;
    if (dName.includes('casal') || dName.includes('famíl') || dName.includes('famil')) deptLeaders.familia = leader;
    if (dName.includes('adolesc') || dName.includes('uad')) deptLeaders.uad = leader;
    if (dName.includes('ebd') || dName.includes('ensino')) deptLeaders.ebd = leader;
  }

  return {
    nomeIgreja,
    nomeIgrejaUpper,
    pastor,
    vicePresidente,
    secretario,
    tesoureiro,
    endereco,
    cidadeUf: cidadeUf || 'Templo Sede',
    telefone,
    whatsapp,
    email,
    site,
    instagram,
    youtube,
    facebook,
    chavePix,
    cnpj,
    qrUrl,
    contatoLinha,
    rodapeInstitucional,
    upcomingEvents: upcomingEvents.slice(0, 12),
    deptLeaders,
  };
};

export const resolveArteTokens = (raw: string | undefined, igreja?: any, fullDb?: any): string => {
  if (!raw) return '';
  const p = extractChurchArteProfile(igreja, fullDb);
  const hoje = new Date().toLocaleDateString('pt-BR');
  const ano = String(new Date().getFullYear());

  return raw
    .replace(/\{\{IGREJA\}\}/g, p.nomeIgreja)
    .replace(/\{\{PASTOR\}\}/g, p.pastor)
    .replace(/\{\{VICE_PRESIDENTE\}\}/g, p.vicePresidente || p.pastor)
    .replace(/\{\{SECRETARIO\}\}/g, p.secretario || 'Secretaria Oficial')
    .replace(/\{\{TESOUREIRO\}\}/g, p.tesoureiro || 'Tesouraria')
    .replace(/\{\{ENDERECO\}\}/g, p.endereco)
    .replace(/\{\{CIDADE_UF\}\}/g, p.cidadeUf)
    .replace(/\{\{TELEFONE\}\}/g, p.telefone || 'Consulte a Secretaria')
    .replace(/\{\{WHATSAPP\}\}/g, p.whatsapp || p.telefone || 'Consulte a Secretaria')
    .replace(/\{\{EMAIL\}\}/g, p.email || '')
    .replace(/\{\{SITE\}\}/g, p.site || '')
    .replace(/\{\{INSTAGRAM\}\}/g, p.instagram || '')
    .replace(/\{\{YOUTUBE\}\}/g, p.youtube || '')
    .replace(/\{\{PIX\}\}/g, p.chavePix || '')
    .replace(/\{\{CNPJ\}\}/g, p.cnpj || '')
    .replace(/\{\{DATA_HOJE\}\}/g, hoje)
    .replace(/\{\{ANO\}\}/g, ano);
};

export const hydrateArteProjectWithChurchData = (
  project: ArteProject,
  igreja?: any,
  fullDb?: any
): ArteProject => {
  const profile = extractChurchArteProfile(igreja, fullDb);
  return {
    ...project,
    slides: project.slides.map((slide) => ({
      ...slide,
      elements: slide.elements.map((el) => {
        if (el.type === 'text' && el.text) {
          return { ...el, text: resolveArteTokens(el.text, igreja, fullDb) };
        }
        if (el.type === 'qr') {
          const nextQr = el.qrValue ? resolveArteTokens(el.qrValue, igreja, fullDb) : profile.qrUrl;
          return { ...el, qrValue: nextQr || profile.qrUrl };
        }
        if (el.type === 'table' && el.tableRows) {
          return {
            ...el,
            tableRows: el.tableRows.map((row) => ({
              col1: resolveArteTokens(row.col1, igreja, fullDb),
              col2: resolveArteTokens(row.col2, igreja, fullDb),
              col3: resolveArteTokens(row.col3, igreja, fullDb),
            })),
          };
        }
        return el;
      }),
    })),
  };
};

// ============================================================================
// CRIAR PROJETO EM BRANCO DO ZERO
// ============================================================================
export const createBlankArteProject = (options?: {
  name?: string;
  formatId?: string;
  width?: number;
  height?: number;
  bgColor?: string;
}): ArteProject => {
  const preset = ARTE_FORMATS.find((f) => f.id === options?.formatId) || ARTE_FORMATS[0];
  const w = options?.width || preset.width;
  const h = options?.height || preset.height;
  const bg = options?.bgColor || '#0f172a';

  return {
    version: 2,
    id: `arte_blank_${Date.now()}`,
    name: options?.name?.trim() || 'Nova Arte em Branco',
    subtitle: `${preset.label} (${w}×${h} px)`,
    category: 'personalizado',
    formatId: preset.id,
    width: w,
    height: h,
    slides: [
      {
        id: `slide_${Date.now()}_1`,
        name: 'Slide 1',
        notes: '',
        transition: 'fade',
        bgType: 'solid',
        bgColor: bg,
        bgColor2: '#1e293b',
        bgAngle: 135,
        bgImage: null,
        bgImageOpacity: 100,
        overlayColor: '#000000',
        overlayOpacity: 0,
        pattern: 'none',
        patternColor: '#ffffff',
        patternOpacity: 8,
        elements: [],
      },
    ],
  };
};

// ============================================================================
// CATÁLOGO OFICIAL DE MODELOS — CONGRESSOS E CONFERÊNCIAS DA ASSEMBLEIA DE DEUS
// ============================================================================
export const getOfficialArteTemplates = (igreja?: any, fullDb?: any): ArteProject[] => {
  const profile = extractChurchArteProfile(igreja, fullDb);
  const nomeIgreja = profile.nomeIgrejaUpper;
  const pastor = profile.pastor;
  const endereco = profile.endereco;
  const contatoExtra = profile.contatoLinha ? ` • ${profile.contatoLinha}` : '';
  const youtubeInfo = profile.youtube
    ? `Transmissão ao vivo: ${profile.youtube}`
    : profile.instagram
    ? `Acompanhe também no Instagram: ${profile.instagram}`
    : `Presidência: ${pastor}`;
  const umadLider = profile.deptLeaders.umad ? `Coord.: ${profile.deptLeaders.umad} • ` : '';
  const viceInfo = profile.vicePresidente || 'Preletor Convidado';
  const secInfo = profile.secretario ? `Sec.: ${profile.secretario}` : 'Coordenação Geral';

  return [
    // ------------------------------------------------------------------------
    // 1. UMAD — CONGRESSO GERAL DE JOVENS (FEED 1:1)
    // ------------------------------------------------------------------------
    {
      version: 2,
      id: 'ad_umad_jovens_feed',
      name: 'UMAD · Congresso Geral de Jovens',
      subtitle: 'Post Feed 1:1 · Congresso da Mocidade Assembleia de Deus',
      category: 'congressos_ad',
      formatId: 'feed_square',
      width: 1080,
      height: 1080,
      slides: [
        {
          id: 's1',
          name: 'Capa UMAD',
          transition: 'fade',
          bgType: 'gradient',
          bgColor: '#2a050b',
          bgColor2: '#7f1d1d',
          bgAngle: 140,
          pattern: 'rays',
          patternColor: '#fbbf24',
          patternOpacity: 12,
          elements: [
            {
              id: 'frame_gold',
              type: 'shape',
              label: 'Moldura Dourada',
              shapeKind: 'rect',
              x: 50,
              y: 50,
              w: 92,
              h: 92,
              bgColor: 'transparent',
              borderColor: '#f59e0b',
              borderWidth: 3,
              borderRadius: 24,
              opacity: 45,
            },
            {
              id: 'logo',
              type: 'logo',
              label: 'Logo da Igreja',
              x: 50,
              y: 12.5,
              w: 11,
              h: 11,
              bgColor: '#ffffff',
              borderColor: '#fbbf24',
              borderWidth: 3,
              borderRadius: 99,
            },
            {
              id: 'badge_top',
              type: 'shape',
              label: 'Faixa UMAD',
              shapeKind: 'pill',
              x: 50,
              y: 23,
              w: 48,
              h: 5.5,
              bgColor: '#f59e0b',
              borderRadius: 99,
            },
            {
              id: 'txt_badge',
              type: 'text',
              label: 'Sigla UMAD',
              x: 50,
              y: 23,
              w: 46,
              h: 5,
              text: 'UMAD • CONGRESSO DE JOVENS',
              fontSize: 24,
              fontFamily: 'Plus Jakarta Sans',
              fontWeight: 800,
              color: '#1c0407',
              textAlign: 'center',
              letterSpacing: 3,
              uppercase: true,
            },
            {
              id: 'txt_title_1',
              type: 'text',
              label: 'Tema Principal',
              x: 50,
              y: 39,
              w: 88,
              h: 18,
              text: 'GERAÇÃO\nAVIVADA',
              fontSize: 112,
              fontFamily: 'Outfit',
              fontWeight: 900,
              color: '#ffffff',
              textAlign: 'center',
              lineHeight: 0.94,
              letterSpacing: -1,
              textShadow: true,
              shadowColor: '#000000',
              shadowBlur: 24,
            },
            {
              id: 'txt_verse',
              type: 'text',
              label: 'Versículo Tema',
              x: 50,
              y: 57,
              w: 80,
              h: 8,
              text: '“Não desprezes o dom que há em ti” — 1 Timóteo 4:14',
              fontSize: 28,
              fontFamily: 'Playfair Display',
              fontWeight: 600,
              italic: true,
              color: '#fde68a',
              textAlign: 'center',
            },
            {
              id: 'card_info',
              type: 'shape',
              label: 'Cartão Data e Local',
              shapeKind: 'glass',
              x: 50,
              y: 73,
              w: 80,
              h: 17,
              bgColor: '#000000',
              borderColor: '#fbbf24',
              borderWidth: 2,
              borderRadius: 22,
              opacity: 42,
            },
            {
              id: 'txt_date',
              type: 'text',
              label: 'Data e Horário',
              x: 50,
              y: 69.5,
              w: 76,
              h: 6,
              text: '18, 19 E 20 DE JULHO • ÀS 19H00',
              fontSize: 34,
              fontFamily: 'Outfit',
              fontWeight: 800,
              color: '#fbbf24',
              textAlign: 'center',
              letterSpacing: 2,
            },
            {
              id: 'txt_speakers',
              type: 'text',
              label: 'Preletores & Louvor',
              x: 50,
              y: 76.5,
              w: 76,
              h: 6,
              text: `${umadLider}PRESIDÊNCIA: ${pastor.toUpperCase()} • GRANDE CORAL UMAD`,
              fontSize: 20,
              fontFamily: 'Plus Jakarta Sans',
              fontWeight: 700,
              color: '#f8fafc',
              textAlign: 'center',
              letterSpacing: 1.5,
            },
            {
              id: 'txt_church',
              type: 'text',
              label: 'Rodapé Igreja',
              x: 50,
              y: 89.5,
              w: 88,
              h: 7,
              text: `${nomeIgreja} • ${endereco}${contatoExtra}`,
              fontSize: 19,
              fontFamily: 'Plus Jakarta Sans',
              fontWeight: 700,
              color: '#fecaca',
              textAlign: 'center',
              letterSpacing: 1.2,
            },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------------
    // 2. UFAD / CÍRCULO DE ORAÇÃO — CONGRESSO DE IRMÃS (FEED 1:1)
    // ------------------------------------------------------------------------
    {
      version: 2,
      id: 'ad_ufad_circulo_oracao',
      name: 'UFAD · Congresso do Círculo de Oração',
      subtitle: 'Post Feed 1:1 · União Feminina das Assembleias de Deus',
      category: 'congressos_ad',
      formatId: 'feed_square',
      width: 1080,
      height: 1080,
      slides: [
        {
          id: 's1',
          name: 'Capa UFAD',
          transition: 'fade',
          bgType: 'gradient',
          bgColor: '#24053a',
          bgColor2: '#581c87',
          bgAngle: 145,
          pattern: 'guilloche',
          patternColor: '#f5d0fe',
          patternOpacity: 10,
          elements: [
            {
              id: 'glow_circle',
              type: 'shape',
              label: 'Círculo Decorativo',
              shapeKind: 'circle',
              x: 50,
              y: 42,
              w: 62,
              h: 62,
              bgColor: '#a855f7',
              opacity: 16,
            },
            {
              id: 'icon_crown',
              type: 'icon',
              label: 'Emblema Coroa',
              iconName: 'crown',
              x: 50,
              y: 14,
              w: 9,
              h: 9,
              color: '#fbbf24',
            },
            {
              id: 'txt_sub_top',
              type: 'text',
              label: 'Cabeçalho UFAD',
              x: 50,
              y: 23,
              w: 84,
              h: 6,
              text: 'UFAD • CONGRESSO ANUAL DO CÍRCULO DE ORAÇÃO',
              fontSize: 24,
              fontFamily: 'Plus Jakarta Sans',
              fontWeight: 800,
              color: '#fde68a',
              textAlign: 'center',
              letterSpacing: 4,
            },
            {
              id: 'txt_main',
              type: 'text',
              label: 'Título Principal',
              x: 50,
              y: 38,
              w: 88,
              h: 18,
              text: 'MULHERES DE\nORAÇÃO',
              fontSize: 96,
              fontFamily: 'Cinzel',
              fontWeight: 900,
              color: '#ffffff',
              textAlign: 'center',
              lineHeight: 1.05,
              letterSpacing: 3,
              textShadow: true,
              shadowColor: '#000000',
              shadowBlur: 20,
            },
            {
              id: 'divider',
              type: 'line',
              label: 'Divisor Dourado',
              x: 50,
              y: 53,
              w: 44,
              h: 0.6,
              bgColor: '#fbbf24',
            },
            {
              id: 'txt_verse',
              type: 'text',
              label: 'Versículo',
              x: 50,
              y: 61,
              w: 80,
              h: 10,
              text: '“A oração feita por um justo pode muito em seus efeitos”\nTiago 5:16',
              fontSize: 27,
              fontFamily: 'Playfair Display',
              italic: true,
              color: '#f5d0fe',
              textAlign: 'center',
              lineHeight: 1.35,
            },
            {
              id: 'pill_date',
              type: 'shape',
              label: 'Faixa Data',
              shapeKind: 'pill',
              x: 50,
              y: 76,
              w: 68,
              h: 8,
              bgColor: '#fbbf24',
            },
            {
              id: 'txt_date',
              type: 'text',
              label: 'Data e Hora',
              x: 50,
              y: 76,
              w: 64,
              h: 6,
              text: 'SÁBADO E DOMINGO • 14H E 18H30',
              fontSize: 29,
              fontFamily: 'Outfit',
              fontWeight: 900,
              color: '#24053a',
              textAlign: 'center',
              letterSpacing: 1.5,
            },
            {
              id: 'txt_footer',
              type: 'text',
              label: 'Igreja e Pastor',
              x: 50,
              y: 89,
              w: 88,
              h: 7,
              text: `${nomeIgreja} • ${pastor}\n${endereco}${contatoExtra}`,
              fontSize: 19,
              fontFamily: 'Plus Jakarta Sans',
              fontWeight: 700,
              color: '#e9d5ff',
              textAlign: 'center',
              lineHeight: 1.35,
            },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------------
    // 3. CONFERÊNCIA MISSIONÁRIA — SEMAD (FEED RETRATO 4:5)
    // ------------------------------------------------------------------------
    {
      version: 2,
      id: 'ad_semad_conferencia_missoes',
      name: 'SEMAD · Conferência Missionária AD',
      subtitle: 'Post Retrato 4:5 · Missões Nacionais e Transculturais com QR Code',
      category: 'conferencias',
      formatId: 'feed_portrait',
      width: 1080,
      height: 1350,
      slides: [
        {
          id: 's1',
          name: 'Conferência de Missões',
          transition: 'fade',
          bgType: 'gradient',
          bgColor: '#022c22',
          bgColor2: '#065f46',
          bgAngle: 150,
          pattern: 'dots',
          patternColor: '#34d399',
          patternOpacity: 12,
          elements: [
            {
              id: 'top_bar',
              type: 'shape',
              label: 'Barra Superior',
              shapeKind: 'rect',
              x: 50,
              y: 5,
              w: 100,
              h: 10,
              bgColor: '#064e3b',
            },
            {
              id: 'txt_top',
              type: 'text',
              label: 'Topo SEMAD',
              x: 50,
              y: 5,
              w: 90,
              h: 6,
              text: `SEMAD • ${nomeIgreja}`,
              fontSize: 24,
              fontFamily: 'Plus Jakarta Sans',
              fontWeight: 800,
              color: '#6ee7b7',
              textAlign: 'center',
              letterSpacing: 3,
            },
            {
              id: 'txt_kicker',
              type: 'text',
              label: 'Subtítulo',
              x: 50,
              y: 17,
              w: 84,
              h: 5,
              text: 'CONFERÊNCIA ANUAL DE MISSÕES',
              fontSize: 28,
              fontFamily: 'Plus Jakarta Sans',
              fontWeight: 800,
              color: '#fbbf24',
              textAlign: 'center',
              letterSpacing: 6,
            },
            {
              id: 'txt_hero',
              type: 'text',
              label: 'Título Principal',
              x: 50,
              y: 31,
              w: 90,
              h: 18,
              text: 'ATÉ AOS\nCONFINS DA\nTERRA',
              fontSize: 96,
              fontFamily: 'Outfit',
              fontWeight: 900,
              color: '#ffffff',
              textAlign: 'center',
              lineHeight: 0.96,
              textShadow: true,
              shadowColor: '#000000',
              shadowBlur: 22,
            },
            {
              id: 'txt_ref',
              type: 'text',
              label: 'Referência Bíblica',
              x: 50,
              y: 47,
              w: 76,
              h: 6,
              text: '“Ide por todo o mundo, pregai o evangelho a toda criatura.” — Mc 16:15',
              fontSize: 25,
              fontFamily: 'Playfair Display',
              italic: true,
              color: '#a7f3d0',
              textAlign: 'center',
            },
            {
              id: 'box_info',
              type: 'shape',
              label: 'Bloco Programação',
              shapeKind: 'glass',
              x: 50,
              y: 65,
              w: 84,
              h: 22,
              bgColor: '#022c22',
              borderColor: '#34d399',
              borderWidth: 2,
              borderRadius: 24,
              opacity: 55,
            },
            {
              id: 'txt_dates',
              type: 'text',
              label: 'Datas e Horários',
              x: 38,
              y: 61,
              w: 52,
              h: 7,
              text: '10 A 12 DE OUTUBRO\nSEXTA A DOMINGO • 19H',
              fontSize: 30,
              fontFamily: 'Outfit',
              fontWeight: 800,
              color: '#fbbf24',
              textAlign: 'left',
              lineHeight: 1.25,
            },
            {
              id: 'txt_desc',
              type: 'text',
              label: 'Detalhes',
              x: 38,
              y: 70.5,
              w: 52,
              h: 8,
              text: 'Entrada Franca • Apresentação de Bandeiras • Relatórios Missionários',
              fontSize: 21,
              fontFamily: 'Plus Jakarta Sans',
              fontWeight: 600,
              color: '#ecfdf5',
              textAlign: 'left',
              lineHeight: 1.35,
            },
            {
              id: 'qr_insc',
              type: 'qr',
              label: 'QR Code Inscrição',
              x: 78,
              y: 65,
              w: 19,
              h: 15.2,
              qrValue: profile.qrUrl,
              bgColor: '#ffffff',
              borderRadius: 16,
            },
            {
              id: 'txt_addr',
              type: 'text',
              label: 'Endereço',
              x: 50,
              y: 86,
              w: 88,
              h: 7,
              text: `${endereco}${contatoExtra}\n${youtubeInfo}`,
              fontSize: 21,
              fontFamily: 'Plus Jakarta Sans',
              fontWeight: 600,
              color: '#d1fae5',
              textAlign: 'center',
              lineHeight: 1.4,
            },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------------
    // 4. EBO — CONFERÊNCIA DE OBREIROS & EBD (DECK POWERPOINT 16:9 — 3 SLIDES!)
    // ------------------------------------------------------------------------
    {
      version: 2,
      id: 'ad_ebo_deck_powerpoint',
      name: 'EBO · Conferência de Obreiros (3 Slides 16:9)',
      subtitle: 'Apresentação PowerPoint completa: Capa, Cronograma em Tabela e Chamada',
      category: 'slides_ppt',
      formatId: 'slide_widescreen',
      width: 1920,
      height: 1080,
      slides: [
        {
          id: 'ebo_s1',
          name: 'Slide 1 · Capa EBO',
          notes: 'Boas-vindas aos obreiros, pastores, evangelistas, presbíteros, diáconos e cooperadores presentes.',
          transition: 'fade',
          bgType: 'gradient',
          bgColor: '#071330',
          bgColor2: '#1e3a8a',
          bgAngle: 135,
          pattern: 'guilloche',
          patternColor: '#fbbf24',
          patternOpacity: 9,
          elements: [
            {
              id: 'bar_left',
              type: 'shape',
              label: 'Barra Lateral Ouro',
              shapeKind: 'rect',
              x: 1.5,
              y: 50,
              w: 3,
              h: 100,
              bgColor: '#f59e0b',
            },
            {
              id: 'logo',
              type: 'logo',
              label: 'Logo Igreja',
              x: 11,
              y: 17,
              w: 8.5,
              h: 15,
              bgColor: '#ffffff',
              borderColor: '#fbbf24',
              borderWidth: 3,
              borderRadius: 18,
            },
            {
              id: 'kicker',
              type: 'text',
              label: 'Cabeçalho',
              x: 54,
              y: 17,
              w: 72,
              h: 8,
              text: `${nomeIgreja} • ESCOLA BÍBLICA DE OBREIROS`,
              fontSize: 30,
              fontFamily: 'Plus Jakarta Sans',
              fontWeight: 800,
              color: '#fbbf24',
              textAlign: 'left',
              letterSpacing: 4,
            },
            {
              id: 'title',
              type: 'text',
              label: 'Título da Conferência',
              x: 49,
              y: 44,
              w: 84,
              h: 26,
              text: 'CONFERÊNCIA ANUAL DE\nOBREIROS E LÍDERES',
              fontSize: 92,
              fontFamily: 'Cinzel',
              fontWeight: 900,
              color: '#ffffff',
              textAlign: 'left',
              lineHeight: 1.1,
              textShadow: true,
              shadowColor: '#000000',
              shadowBlur: 20,
            },
            {
              id: 'verse',
              type: 'text',
              label: 'Versículo',
              x: 49,
              y: 69,
              w: 82,
              h: 10,
              text: '“Procura apresentar-te a Deus aprovado, como obreiro que não tem de que se envergonhar.” (2 Tm 2:15)',
              fontSize: 30,
              fontFamily: 'Playfair Display',
              italic: true,
              color: '#bfdbfe',
              textAlign: 'left',
            },
            {
              id: 'footer',
              type: 'text',
              label: 'Rodapé',
              x: 49,
              y: 86,
              w: 82,
              h: 7,
              text: `PRESIDÊNCIA: ${pastor.toUpperCase()}   •   ${endereco.toUpperCase()}`,
              fontSize: 24,
              fontFamily: 'Plus Jakarta Sans',
              fontWeight: 700,
              color: '#fde68a',
              textAlign: 'left',
              letterSpacing: 2,
            },
          ],
        },
        {
          id: 'ebo_s2',
          name: 'Slide 2 · Programação',
          notes: 'Apresentar a grade oficial de plenárias e horários da Escola Bíblica de Obreiros.',
          transition: 'slide',
          bgType: 'gradient',
          bgColor: '#0b1736',
          bgColor2: '#172554',
          bgAngle: 180,
          pattern: 'grid',
          patternColor: '#60a5fa',
          patternOpacity: 7,
          elements: [
            {
              id: 's2_title',
              type: 'text',
              label: 'Título Programação',
              x: 50,
              y: 12,
              w: 86,
              h: 10,
              text: 'PROGRAMAÇÃO OFICIAL • EBO',
              fontSize: 58,
              fontFamily: 'Cinzel',
              fontWeight: 900,
              color: '#fbbf24',
              textAlign: 'center',
              letterSpacing: 3,
            },
            {
              id: 's2_table',
              type: 'table',
              label: 'Tabela de Cronograma',
              x: 50,
              y: 54,
              w: 84,
              h: 62,
              tableHeaders: ['HORÁRIO', 'ATIVIDADE / PLENÁRIA', 'PRELETOR / RESPONSÁVEL'],
              tableRows: [
                { col1: '08h30', col2: 'Abertura, Louvor e Devocional', col3: 'Mesa Diretora da Igreja' },
                { col1: '09h30', col2: '1ª Plenária: Doutrina Pentecostal (CGADB)', col3: pastor },
                { col1: '11h00', col2: '2ª Plenária: Ética e Liderança Cristã', col3: viceInfo },
                { col1: '14h30', col2: 'Oficina de Secretaria, EBD e Discipulado', col3: secInfo },
                { col1: '19h00', col2: 'Grande Culto de Consagração e Encerramento', col3: 'Ministério & Coral' },
              ],
              tableHeaderBg: '#f59e0b',
              tableHeaderColor: '#0f172a',
              tableRowBg: 'rgba(15, 23, 42, 0.72)',
              tableTextColor: '#f8fafc',
            },
          ],
        },
        {
          id: 'ebo_s3',
          name: 'Slide 3 · Palavra Final',
          notes: 'Momento de oração final e envio de obreiros ao campo.',
          transition: 'zoom',
          bgType: 'gradient',
          bgColor: '#090d16',
          bgColor2: '#1e293b',
          bgAngle: 140,
          pattern: 'rays',
          patternColor: '#fbbf24',
          patternOpacity: 10,
          elements: [
            {
              id: 's3_icon',
              type: 'icon',
              label: 'Bíblia',
              iconName: 'bible',
              x: 50,
              y: 22,
              w: 8,
              h: 14,
              color: '#fbbf24',
            },
            {
              id: 's3_quote',
              type: 'text',
              label: 'Palavra Final',
              x: 50,
              y: 48,
              w: 80,
              h: 24,
              text: '“Sê tu um exemplo dos fiéis, na palavra, no trato, no amor, no espírito, na fé, na pureza.”',
              fontSize: 54,
              fontFamily: 'Playfair Display',
              italic: true,
              color: '#ffffff',
              textAlign: 'center',
              lineHeight: 1.3,
            },
            {
              id: 's3_ref',
              type: 'text',
              label: 'Referência',
              x: 50,
              y: 70,
              w: 50,
              h: 8,
              text: '1 TIMÓTEO 4:12',
              fontSize: 34,
              fontFamily: 'Outfit',
              fontWeight: 900,
              color: '#fbbf24',
              textAlign: 'center',
              letterSpacing: 6,
            },
            {
              id: 's3_church',
              type: 'text',
              label: 'Igreja',
              x: 50,
              y: 86,
              w: 75,
              h: 6,
              text: `${nomeIgreja} • DEUS ABENÇOE O SEU MINISTÉRIO`,
              fontSize: 24,
              fontFamily: 'Plus Jakarta Sans',
              fontWeight: 700,
              color: '#94a3b8',
              textAlign: 'center',
              letterSpacing: 3,
            },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------------
    // 5. STORIES / REELS — CONGRESSO DE ADOLESCENTES (UAD 9:16)
    // ------------------------------------------------------------------------
    {
      version: 2,
      id: 'ad_uad_stories_reels',
      name: 'UAD · Congresso de Adolescentes (Stories / Reels)',
      subtitle: 'Formato Vertical 9:16 · Stories, Reels, TikTok e WhatsApp Status',
      category: 'stories_reels',
      formatId: 'stories_reels',
      width: 1080,
      height: 1920,
      slides: [
        {
          id: 's1',
          name: 'Stories UAD',
          transition: 'zoom',
          bgType: 'gradient',
          bgColor: '#090d1f',
          bgColor2: '#1d4ed8',
          bgAngle: 165,
          pattern: 'diagonal',
          patternColor: '#38bdf8',
          patternOpacity: 11,
          elements: [
            {
              id: 'badge',
              type: 'shape',
              label: 'Selo UAD',
              shapeKind: 'pill',
              x: 50,
              y: 16,
              w: 56,
              h: 4,
              bgColor: '#38bdf8',
            },
            {
              id: 'txt_badge',
              type: 'text',
              label: 'Texto Selo',
              x: 50,
              y: 16,
              w: 54,
              h: 3.5,
              text: 'UAD • CONGRESSO DE ADOLESCENTES',
              fontSize: 24,
              fontFamily: 'Plus Jakarta Sans',
              fontWeight: 900,
              color: '#082f49',
              textAlign: 'center',
              letterSpacing: 2,
            },
            {
              id: 'txt_hero',
              type: 'text',
              label: 'Título',
              x: 50,
              y: 34,
              w: 90,
              h: 22,
              text: 'CHAMADOS\nPARA\nBRILHAR',
              fontSize: 122,
              fontFamily: 'Outfit',
              fontWeight: 900,
              color: '#ffffff',
              textAlign: 'center',
              lineHeight: 0.92,
              textShadow: true,
              shadowColor: '#020617',
              shadowBlur: 28,
            },
            {
              id: 'txt_verse',
              type: 'text',
              label: 'Versículo',
              x: 50,
              y: 52,
              w: 82,
              h: 7,
              text: '“Vós sois a luz do mundo” — Mateus 5:14',
              fontSize: 34,
              fontFamily: 'Playfair Display',
              italic: true,
              color: '#fde047',
              textAlign: 'center',
            },
            {
              id: 'glass_box',
              type: 'shape',
              label: 'Cartão Evento',
              shapeKind: 'glass',
              x: 50,
              y: 68,
              w: 82,
              h: 17,
              bgColor: '#020617',
              borderColor: '#38bdf8',
              borderWidth: 3,
              borderRadius: 28,
              opacity: 55,
            },
            {
              id: 'txt_date',
              type: 'text',
              label: 'Data',
              x: 50,
              y: 64,
              w: 76,
              h: 6,
              text: '25 E 26 DE SETEMBRO • 18H30',
              fontSize: 38,
              fontFamily: 'Outfit',
              fontWeight: 900,
              color: '#38bdf8',
              textAlign: 'center',
            },
            {
              id: 'txt_cta',
              type: 'text',
              label: 'Chamada',
              x: 50,
              y: 72,
              w: 76,
              h: 6,
              text: 'LOUVOR • PALAVRA • COMUNHÃO • ENTRADA FRANCA',
              fontSize: 23,
              fontFamily: 'Plus Jakarta Sans',
              fontWeight: 700,
              color: '#ffffff',
              textAlign: 'center',
              letterSpacing: 2,
            },
            {
              id: 'txt_church',
              type: 'text',
              label: 'Igreja',
              x: 50,
              y: 84,
              w: 84,
              h: 5,
              text: `${nomeIgreja}\n${endereco}`,
              fontSize: 25,
              fontFamily: 'Plus Jakarta Sans',
              fontWeight: 700,
              color: '#bae6fd',
              textAlign: 'center',
              lineHeight: 1.4,
            },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------------
    // 6. CARROSSEL INSTAGRAM DE CONGRESSO (3 SLIDES 4:5)
    // ------------------------------------------------------------------------
    {
      version: 2,
      id: 'ad_carrossel_congresso_3slides',
      name: 'Carrossel de Congresso AD (3 Slides 4:5)',
      subtitle: 'Post Carrossel pronto: Capa + Preletores & Louvor + Local e QR Code',
      category: 'congressos_ad',
      formatId: 'feed_portrait',
      width: 1080,
      height: 1350,
      slides: [
        {
          id: 'car_1',
          name: 'Slide 1 · Capa',
          transition: 'slide',
          bgType: 'gradient',
          bgColor: '#0f172a',
          bgColor2: '#1e1b4b',
          bgAngle: 145,
          pattern: 'rays',
          patternColor: '#f59e0b',
          patternOpacity: 11,
          elements: [
            {
              id: 'c1_logo',
              type: 'logo',
              label: 'Logo',
              x: 50,
              y: 12,
              w: 12,
              h: 9.6,
              bgColor: '#ffffff',
              borderRadius: 20,
            },
            {
              id: 'c1_kicker',
              type: 'text',
              label: 'Topo',
              x: 50,
              y: 23,
              w: 84,
              h: 5,
              text: 'CONGRESSO GERAL DA IGREJA',
              fontSize: 28,
              fontFamily: 'Plus Jakarta Sans',
              fontWeight: 800,
              color: '#fbbf24',
              textAlign: 'center',
              letterSpacing: 5,
            },
            {
              id: 'c1_title',
              type: 'text',
              label: 'Tema',
              x: 50,
              y: 44,
              w: 90,
              h: 22,
              text: 'TEMPO DE\nCOLHEITA',
              fontSize: 122,
              fontFamily: 'Cinzel',
              fontWeight: 900,
              color: '#ffffff',
              textAlign: 'center',
              lineHeight: 1.0,
              textShadow: true,
              shadowColor: '#000000',
              shadowBlur: 24,
            },
            {
              id: 'c1_verse',
              type: 'text',
              label: 'Versículo',
              x: 50,
              y: 63,
              w: 80,
              h: 8,
              text: '“Os que semeiam em lágrimas segarão com alegria.” — Salmos 126:5',
              fontSize: 28,
              fontFamily: 'Playfair Display',
              italic: true,
              color: '#cbd5e1',
              textAlign: 'center',
            },
            {
              id: 'c1_swipe',
              type: 'shape',
              label: 'Botão Arraste',
              shapeKind: 'pill',
              x: 50,
              y: 84,
              w: 58,
              h: 6.5,
              bgColor: '#f59e0b',
            },
            {
              id: 'c1_swipe_txt',
              type: 'text',
              label: 'Texto Arraste',
              x: 50,
              y: 84,
              w: 56,
              h: 5,
              text: 'ARRASTE PARA VER A PROGRAMAÇÃO →',
              fontSize: 22,
              fontFamily: 'Plus Jakarta Sans',
              fontWeight: 900,
              color: '#0f172a',
              textAlign: 'center',
              letterSpacing: 1.5,
            },
          ],
        },
        {
          id: 'car_2',
          name: 'Slide 2 · Preletores',
          transition: 'slide',
          bgType: 'gradient',
          bgColor: '#0f172a',
          bgColor2: '#1e1b4b',
          bgAngle: 145,
          pattern: 'dots',
          patternColor: '#fbbf24',
          patternOpacity: 9,
          elements: [
            {
              id: 'c2_head',
              type: 'text',
              label: 'Título',
              x: 50,
              y: 12,
              w: 86,
              h: 8,
              text: 'PRELETORES & LOUVOR',
              fontSize: 52,
              fontFamily: 'Cinzel',
              fontWeight: 900,
              color: '#fbbf24',
              textAlign: 'center',
              letterSpacing: 3,
            },
            {
              id: 'c2_tbl',
              type: 'table',
              label: 'Cronograma',
              x: 50,
              y: 52,
              w: 86,
              h: 56,
              tableHeaders: ['DIA', 'HORÁRIO', 'MINISTRAÇÃO'],
              tableRows: [
                { col1: 'SEXTA', col2: '19h30', col3: 'Abertura • Preletor Convidado' },
                { col1: 'SÁBADO', col2: '19h00', col3: 'Noite de Avivamento • Grande Coral' },
                { col1: 'DOMINGO', col2: '09h00', col3: 'EBD Especial e Consagração' },
                { col1: 'DOMINGO', col2: '18h30', col3: 'Encerramento • ' + pastor },
              ],
              tableHeaderBg: '#f59e0b',
              tableHeaderColor: '#0f172a',
              tableRowBg: 'rgba(30, 41, 59, 0.8)',
              tableTextColor: '#ffffff',
            },
            {
              id: 'c2_foot',
              type: 'text',
              label: 'Rodapé',
              x: 50,
              y: 88,
              w: 84,
              h: 5,
              text: 'ARRASTE PARA O LOCAL E INSCRIÇÃO →',
              fontSize: 22,
              fontFamily: 'Plus Jakarta Sans',
              fontWeight: 800,
              color: '#93c5fd',
              textAlign: 'center',
              letterSpacing: 2,
            },
          ],
        },
        {
          id: 'car_3',
          name: 'Slide 3 · Local & QR',
          transition: 'slide',
          bgType: 'gradient',
          bgColor: '#0f172a',
          bgColor2: '#1e1b4b',
          bgAngle: 145,
          pattern: 'guilloche',
          patternColor: '#fbbf24',
          patternOpacity: 9,
          elements: [
            {
              id: 'c3_head',
              type: 'text',
              label: 'Chamada Final',
              x: 50,
              y: 16,
              w: 86,
              h: 10,
              text: 'VOCÊ E SUA FAMÍLIA\nSÃO NOSSOS CONVIDADOS!',
              fontSize: 48,
              fontFamily: 'Outfit',
              fontWeight: 900,
              color: '#ffffff',
              textAlign: 'center',
              lineHeight: 1.15,
            },
            {
              id: 'c3_qr',
              type: 'qr',
              label: 'QR Code Inscrição',
              x: 50,
              y: 47,
              w: 32,
              h: 25.6,
              qrValue: profile.qrUrl,
              bgColor: '#ffffff',
              borderColor: '#fbbf24',
              borderWidth: 4,
              borderRadius: 24,
            },
            {
              id: 'c3_qr_lbl',
              type: 'text',
              label: 'Legenda QR',
              x: 50,
              y: 65,
              w: 80,
              h: 5,
              text: 'APONTE A CÂMERA PARA MAIS INFORMAÇÕES',
              fontSize: 23,
              fontFamily: 'Plus Jakarta Sans',
              fontWeight: 800,
              color: '#fbbf24',
              textAlign: 'center',
              letterSpacing: 2,
            },
            {
              id: 'c3_addr',
              type: 'text',
              label: 'Endereço',
              x: 50,
              y: 80,
              w: 88,
              h: 12,
              text: `${nomeIgreja}\n${endereco}${contatoExtra}\nPresidência: ${pastor}`,
              fontSize: 24,
              fontFamily: 'Plus Jakarta Sans',
              fontWeight: 700,
              color: '#e2e8f0',
              textAlign: 'center',
              lineHeight: 1.4,
            },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------------
    // 7. CONFERÊNCIA DE AVIVAMENTO & FOGO PENTECOSTAL (STORIES / REELS 9:16)
    // ------------------------------------------------------------------------
    {
      version: 2,
      id: 'ad_conferencia_avivamento_reels',
      name: 'Conferência de Avivamento Pentecostal (Reels 9:16)',
      subtitle: 'Vertical 9:16 · Capa de Reels, Stories e Status',
      category: 'stories_reels',
      formatId: 'stories_reels',
      width: 1080,
      height: 1920,
      slides: [
        {
          id: 's1',
          name: 'Capa Avivamento',
          transition: 'zoom',
          bgType: 'gradient',
          bgColor: '#0c0a09',
          bgColor2: '#7c2d12',
          bgAngle: 170,
          pattern: 'rays',
          patternColor: '#fb923c',
          patternOpacity: 14,
          elements: [
            {
              id: 'icon_fire',
              type: 'icon',
              label: 'Chama Pentecostal',
              iconName: 'flame',
              x: 50,
              y: 17,
              w: 11,
              h: 6.5,
              color: '#fb923c',
            },
            {
              id: 'kicker',
              type: 'text',
              label: 'Subtítulo',
              x: 50,
              y: 24,
              w: 84,
              h: 4,
              text: 'CONFERÊNCIA PENTECOSTAL',
              fontSize: 28,
              fontFamily: 'Plus Jakarta Sans',
              fontWeight: 800,
              color: '#fdba74',
              textAlign: 'center',
              letterSpacing: 7,
            },
            {
              id: 'hero',
              type: 'text',
              label: 'Título',
              x: 50,
              y: 41,
              w: 92,
              h: 22,
              text: 'FOGO NO\nALTAR',
              fontSize: 146,
              fontFamily: 'Cinzel',
              fontWeight: 900,
              color: '#ffffff',
              textAlign: 'center',
              lineHeight: 0.96,
              textShadow: true,
              shadowColor: '#000000',
              shadowBlur: 32,
            },
            {
              id: 'verse',
              type: 'text',
              label: 'Versículo',
              x: 50,
              y: 57,
              w: 84,
              h: 6,
              text: '“O fogo arderá continuamente sobre o altar; não se apagará.” — Lv 6:13',
              fontSize: 29,
              fontFamily: 'Playfair Display',
              italic: true,
              color: '#fed7aa',
              textAlign: 'center',
            },
            {
              id: 'bar_date',
              type: 'shape',
              label: 'Faixa Data',
              shapeKind: 'pill',
              x: 50,
              y: 71,
              w: 76,
              h: 6,
              bgColor: '#ea580c',
            },
            {
              id: 'txt_date',
              type: 'text',
              label: 'Data',
              x: 50,
              y: 71,
              w: 72,
              h: 5,
              text: 'SEXTA A DOMINGO • 19H30',
              fontSize: 36,
              fontFamily: 'Outfit',
              fontWeight: 900,
              color: '#ffffff',
              textAlign: 'center',
              letterSpacing: 2,
            },
            {
              id: 'church',
              type: 'text',
              label: 'Igreja',
              x: 50,
              y: 83,
              w: 84,
              h: 6,
              text: `${nomeIgreja}\n${endereco}`,
              fontSize: 25,
              fontFamily: 'Plus Jakarta Sans',
              fontWeight: 700,
              color: '#fdba74',
              textAlign: 'center',
              lineHeight: 1.4,
            },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------------
    // 8. CONGRESSO INFANTIL — AD KIDS (FEED 1:1)
    // ------------------------------------------------------------------------
    {
      version: 2,
      id: 'ad_kids_congresso_infantil',
      name: 'AD Kids · Congresso do Departamento Infantil',
      subtitle: 'Post Feed 1:1 · Cores alegres para Festividade das Crianças',
      category: 'congressos_ad',
      formatId: 'feed_square',
      width: 1080,
      height: 1080,
      slides: [
        {
          id: 's1',
          name: 'AD Kids',
          transition: 'fade',
          bgType: 'gradient',
          bgColor: '#0284c7',
          bgColor2: '#2563eb',
          bgAngle: 145,
          pattern: 'dots',
          patternColor: '#fde047',
          patternOpacity: 18,
          elements: [
            {
              id: 'card_white',
              type: 'shape',
              label: 'Cartão Central',
              shapeKind: 'rect',
              x: 50,
              y: 50,
              w: 88,
              h: 86,
              bgColor: '#ffffff',
              borderColor: '#facc15',
              borderWidth: 6,
              borderRadius: 36,
              shadow: true,
            },
            {
              id: 'pill_kids',
              type: 'shape',
              label: 'Faixa Infantil',
              shapeKind: 'pill',
              x: 50,
              y: 18,
              w: 54,
              h: 7,
              bgColor: '#f59e0b',
            },
            {
              id: 'txt_pill',
              type: 'text',
              label: 'Departamento Infantil',
              x: 50,
              y: 18,
              w: 50,
              h: 5,
              text: 'DEPARTAMENTO INFANTIL • AD KIDS',
              fontSize: 23,
              fontFamily: 'Outfit',
              fontWeight: 900,
              color: '#ffffff',
              textAlign: 'center',
              letterSpacing: 2,
            },
            {
              id: 'txt_hero',
              type: 'text',
              label: 'Título',
              x: 50,
              y: 38,
              w: 80,
              h: 20,
              text: 'PEQUENOS\nADORADORES',
              fontSize: 92,
              fontFamily: 'Outfit',
              fontWeight: 900,
              color: '#1e3a8a',
              textAlign: 'center',
              lineHeight: 0.98,
            },
            {
              id: 'txt_verse',
              type: 'text',
              label: 'Versículo',
              x: 50,
              y: 56,
              w: 76,
              h: 8,
              text: '“Deixai vir os meninos a mim, e não os impeçais” — Marcos 10:14',
              fontSize: 27,
              fontFamily: 'Plus Jakarta Sans',
              fontWeight: 700,
              color: '#0284c7',
              textAlign: 'center',
            },
            {
              id: 'date_box',
              type: 'shape',
              label: 'Bloco Data',
              shapeKind: 'rect',
              x: 50,
              y: 72,
              w: 74,
              h: 13,
              bgColor: '#fef3c7',
              borderColor: '#f59e0b',
              borderWidth: 2,
              borderRadius: 20,
            },
            {
              id: 'txt_date',
              type: 'text',
              label: 'Data e Hora',
              x: 50,
              y: 72,
              w: 70,
              h: 10,
              text: 'DIA 12 DE OUTUBRO • ÀS 15H00\nLOUVOR INFANTIL • HISTÓRIA BÍBLICA • BRINDES',
              fontSize: 24,
              fontFamily: 'Outfit',
              fontWeight: 800,
              color: '#92400e',
              textAlign: 'center',
              lineHeight: 1.4,
            },
            {
              id: 'txt_church',
              type: 'text',
              label: 'Igreja',
              x: 50,
              y: 86,
              w: 80,
              h: 5,
              text: `${nomeIgreja} • ${endereco}`,
              fontSize: 20,
              fontFamily: 'Plus Jakarta Sans',
              fontWeight: 700,
              color: '#475569',
              textAlign: 'center',
            },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------------
    // 9. CONGRESSO DE CASAIS & FAMÍLIA CRISTÃ (FEED 4:5)
    // ------------------------------------------------------------------------
    {
      version: 2,
      id: 'ad_congresso_familia_casais',
      name: 'Congresso de Casais & Família Cristã',
      subtitle: 'Post Retrato 4:5 · Encontro de Casais e Ministério da Família',
      category: 'conferencias',
      formatId: 'feed_portrait',
      width: 1080,
      height: 1350,
      slides: [
        {
          id: 's1',
          name: 'Família Cristã',
          transition: 'fade',
          bgType: 'gradient',
          bgColor: '#4c0519',
          bgColor2: '#881337',
          bgAngle: 150,
          pattern: 'guilloche',
          patternColor: '#fecdd3',
          patternOpacity: 9,
          elements: [
            {
              id: 'icon_heart',
              type: 'icon',
              label: 'Coração',
              iconName: 'heart',
              x: 50,
              y: 14,
              w: 10,
              h: 8,
              color: '#fda4af',
            },
            {
              id: 'kicker',
              type: 'text',
              label: 'Topo',
              x: 50,
              y: 22,
              w: 82,
              h: 5,
              text: 'CONGRESSO DE CASAIS & FAMÍLIA',
              fontSize: 27,
              fontFamily: 'Plus Jakarta Sans',
              fontWeight: 800,
              color: '#fecdd3',
              textAlign: 'center',
              letterSpacing: 5,
            },
            {
              id: 'hero',
              type: 'text',
              label: 'Título',
              x: 50,
              y: 38,
              w: 88,
              h: 18,
              text: 'Aliança\nEterna',
              fontSize: 132,
              fontFamily: 'Great Vibes',
              fontWeight: 400,
              color: '#ffffff',
              textAlign: 'center',
              lineHeight: 0.98,
              textShadow: true,
              shadowColor: '#000000',
              shadowBlur: 20,
            },
            {
              id: 'verse',
              type: 'text',
              label: 'Versículo',
              x: 50,
              y: 57,
              w: 80,
              h: 10,
              text: '“Eu e a minha casa serviremos ao Senhor.”\nJosué 24:15',
              fontSize: 32,
              fontFamily: 'Playfair Display',
              italic: true,
              color: '#fde68a',
              textAlign: 'center',
              lineHeight: 1.35,
            },
            {
              id: 'box_date',
              type: 'shape',
              label: 'Caixa Data',
              shapeKind: 'glass',
              x: 50,
              y: 74,
              w: 80,
              h: 14,
              bgColor: '#000000',
              borderColor: '#fda4af',
              borderWidth: 2,
              borderRadius: 24,
              opacity: 38,
            },
            {
              id: 'txt_date',
              type: 'text',
              label: 'Data',
              x: 50,
              y: 74,
              w: 76,
              h: 10,
              text: 'SÁBADO • 19H30\nPALESTRAS • JANTAR DE COMUNHÃO • RENOVAÇÃO DE VOTOS',
              fontSize: 24,
              fontFamily: 'Plus Jakarta Sans',
              fontWeight: 700,
              color: '#ffffff',
              textAlign: 'center',
              lineHeight: 1.5,
            },
            {
              id: 'church',
              type: 'text',
              label: 'Rodapé',
              x: 50,
              y: 90,
              w: 86,
              h: 6,
              text: `${nomeIgreja} • ${endereco}`,
              fontSize: 22,
              fontFamily: 'Plus Jakarta Sans',
              fontWeight: 700,
              color: '#fecdd3',
              textAlign: 'center',
            },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------------
    // 10. CARTAZ A4 VERTICAL — ANIVERSÁRIO DA IGREJA / CONGRESSO (IMPRESSÃO GIPP)
    // ------------------------------------------------------------------------
    {
      version: 2,
      id: 'ad_cartaz_a4_aniversario',
      name: 'Cartaz A4 · Aniversário & Festividade da Igreja',
      subtitle: 'Folha A4 Vertical (1240×1754) · Pronto para o Motor de Impressão GIPP',
      category: 'cartaz_a4',
      formatId: 'a4_portrait',
      width: 1240,
      height: 1754,
      slides: [
        {
          id: 's1',
          name: 'Cartaz A4',
          transition: 'fade',
          bgType: 'gradient',
          bgColor: '#0f172a',
          bgColor2: '#1e3a8a',
          bgAngle: 165,
          pattern: 'guilloche',
          patternColor: '#fbbf24',
          patternOpacity: 8,
          elements: [
            {
              id: 'outer_border',
              type: 'shape',
              label: 'Moldura Externa',
              shapeKind: 'rect',
              x: 50,
              y: 50,
              w: 93,
              h: 94,
              bgColor: 'transparent',
              borderColor: '#fbbf24',
              borderWidth: 4,
              borderRadius: 16,
              opacity: 65,
            },
            {
              id: 'logo',
              type: 'logo',
              label: 'Logo',
              x: 50,
              y: 11,
              w: 12,
              h: 8.5,
              bgColor: '#ffffff',
              borderColor: '#fbbf24',
              borderWidth: 3,
              borderRadius: 20,
            },
            {
              id: 'church_top',
              type: 'text',
              label: 'Nome da Igreja',
              x: 50,
              y: 19,
              w: 86,
              h: 5,
              text: nomeIgreja,
              fontSize: 34,
              fontFamily: 'Cinzel',
              fontWeight: 900,
              color: '#fde68a',
              textAlign: 'center',
              letterSpacing: 3,
            },
            {
              id: 'kicker',
              type: 'text',
              label: 'Chamada',
              x: 50,
              y: 25,
              w: 84,
              h: 4,
              text: 'GRANDE FESTIVIDADE & CULTO EM AÇÃO DE GRAÇAS',
              fontSize: 24,
              fontFamily: 'Plus Jakarta Sans',
              fontWeight: 800,
              color: '#93c5fd',
              textAlign: 'center',
              letterSpacing: 4,
            },
            {
              id: 'hero',
              type: 'text',
              label: 'Título Festividade',
              x: 50,
              y: 38,
              w: 88,
              h: 16,
              text: 'EBENÉZER\nATÉ AQUI NOS\nAJUDOU O SENHOR',
              fontSize: 84,
              fontFamily: 'Cinzel',
              fontWeight: 900,
              color: '#ffffff',
              textAlign: 'center',
              lineHeight: 1.06,
              textShadow: true,
              shadowColor: '#000000',
              shadowBlur: 24,
            },
            {
              id: 'tbl_prog',
              type: 'table',
              label: 'Programação do Cartaz',
              x: 50,
              y: 63,
              w: 84,
              h: 24,
              tableHeaders: ['DIA', 'HORÁRIO', 'PROGRAMAÇÃO'],
              tableRows: [
                { col1: 'SEXTA-FEIRA', col2: '19h30', col3: 'Culto de Abertura • Louvor & Palavra' },
                { col1: 'SÁBADO', col2: '19h00', col3: 'Noite de Avivamento • Departamentos' },
                { col1: 'DOMINGO', col2: '18h30', col3: 'Grande Culto de Ação de Graças' },
              ],
              tableHeaderBg: '#f59e0b',
              tableHeaderColor: '#0f172a',
              tableRowBg: 'rgba(15, 23, 42, 0.72)',
              tableTextColor: '#ffffff',
            },
            {
              id: 'pastor_txt',
              type: 'text',
              label: 'Presidência e Endereço',
              x: 50,
              y: 83,
              w: 86,
              h: 10,
              text: `PRESIDÊNCIA: ${pastor.toUpperCase()}\n${endereco}${contatoExtra}\nENTRADA FRANCA — TRAGA SUA FAMÍLIA!`,
              fontSize: 24,
              fontFamily: 'Plus Jakarta Sans',
              fontWeight: 700,
              color: '#e2e8f0',
              textAlign: 'center',
              lineHeight: 1.5,
            },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------------
    // 11. SANTA CEIA DO SENHOR (FEED 1:1)
    // ------------------------------------------------------------------------
    {
      version: 2,
      id: 'ad_santa_ceia_solene',
      name: 'Santa Ceia do Senhor (Culto Solene)',
      subtitle: 'Post Feed 1:1 · Liturgia solene em bordô e ouro',
      category: 'cultos_ceia',
      formatId: 'feed_square',
      width: 1080,
      height: 1080,
      slides: [
        {
          id: 's1',
          name: 'Santa Ceia',
          transition: 'fade',
          bgType: 'gradient',
          bgColor: '#3b070c',
          bgColor2: '#7f1d1d',
          bgAngle: 155,
          pattern: 'guilloche',
          patternColor: '#fbbf24',
          patternOpacity: 9,
          elements: [
            {
              id: 'icon_cross',
              type: 'icon',
              label: 'Cruz',
              iconName: 'cross',
              x: 50,
              y: 16,
              w: 9,
              h: 9,
              color: '#fbbf24',
            },
            {
              id: 'kicker',
              type: 'text',
              label: 'Subtítulo',
              x: 50,
              y: 26,
              w: 80,
              h: 5,
              text: 'CULTO SOLENE DE COMUNHÃO',
              fontSize: 24,
              fontFamily: 'Plus Jakarta Sans',
              fontWeight: 800,
              color: '#fde68a',
              textAlign: 'center',
              letterSpacing: 6,
            },
            {
              id: 'title',
              type: 'text',
              label: 'Título',
              x: 50,
              y: 43,
              w: 88,
              h: 18,
              text: 'SANTA CEIA\nDO SENHOR',
              fontSize: 98,
              fontFamily: 'Cinzel',
              fontWeight: 900,
              color: '#ffffff',
              textAlign: 'center',
              lineHeight: 1.05,
              textShadow: true,
              shadowColor: '#000000',
              shadowBlur: 22,
            },
            {
              id: 'verse',
              type: 'text',
              label: 'Versículo',
              x: 50,
              y: 61,
              w: 80,
              h: 8,
              text: '“Fazei isto em memória de mim.” — 1 Coríntios 11:24',
              fontSize: 32,
              fontFamily: 'Playfair Display',
              italic: true,
              color: '#fecaca',
              textAlign: 'center',
            },
            {
              id: 'date_pill',
              type: 'shape',
              label: 'Faixa Horário',
              shapeKind: 'pill',
              x: 50,
              y: 76,
              w: 66,
              h: 7.5,
              bgColor: '#fbbf24',
            },
            {
              id: 'txt_date',
              type: 'text',
              label: 'Horário',
              x: 50,
              y: 76,
              w: 64,
              h: 5,
              text: 'PRIMEIRO DOMINGO DO MÊS • 18H30',
              fontSize: 27,
              fontFamily: 'Outfit',
              fontWeight: 900,
              color: '#3b070c',
              textAlign: 'center',
              letterSpacing: 1.5,
            },
            {
              id: 'footer',
              type: 'text',
              label: 'Igreja',
              x: 50,
              y: 89,
              w: 84,
              h: 5,
              text: `${nomeIgreja} • ${endereco}`,
              fontSize: 21,
              fontFamily: 'Plus Jakarta Sans',
              fontWeight: 700,
              color: '#fca5a5',
              textAlign: 'center',
            },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------------
    // 12. CULTO DE DOUTRINA & ENSINO (SLIDE 16:9 PROJEÇÃO)
    // ------------------------------------------------------------------------
    {
      version: 2,
      id: 'ad_culto_doutrina_slide',
      name: 'Culto de Doutrina & Ensino Bíblico (Slide 16:9)',
      subtitle: 'Projeção Widescreen 16:9 · Telão de Culto e YouTube',
      category: 'slides_ppt',
      formatId: 'slide_widescreen',
      width: 1920,
      height: 1080,
      slides: [
        {
          id: 's1',
          name: 'Slide Doutrina',
          transition: 'fade',
          bgType: 'gradient',
          bgColor: '#090d16',
          bgColor2: '#1e293b',
          bgAngle: 135,
          pattern: 'grid',
          patternColor: '#fbbf24',
          patternOpacity: 7,
          elements: [
            {
              id: 'accent',
              type: 'shape',
              label: 'Faixa Dourada',
              shapeKind: 'rect',
              x: 50,
              y: 97.5,
              w: 100,
              h: 5,
              bgColor: '#f59e0b',
            },
            {
              id: 'icon_bible',
              type: 'icon',
              label: 'Bíblia',
              iconName: 'bible',
              x: 12,
              y: 26,
              w: 8,
              h: 14,
              color: '#fbbf24',
            },
            {
              id: 'title',
              type: 'text',
              label: 'Título',
              x: 52,
              y: 42,
              w: 82,
              h: 26,
              text: 'CULTO DE DOUTRINA\nE ENSINO BÍBLICO',
              fontSize: 96,
              fontFamily: 'Cinzel',
              fontWeight: 900,
              color: '#ffffff',
              textAlign: 'left',
              lineHeight: 1.08,
            },
            {
              id: 'verse',
              type: 'text',
              label: 'Subtítulo',
              x: 52,
              y: 67,
              w: 82,
              h: 8,
              text: '“Examinais as Escrituras, porque vós cuidais ter nelas a vida eterna.” — João 5:39',
              fontSize: 32,
              fontFamily: 'Playfair Display',
              italic: true,
              color: '#fde68a',
              textAlign: 'left',
            },
            {
              id: 'schedule',
              type: 'text',
              label: 'Horário e Igreja',
              x: 52,
              y: 82,
              w: 82,
              h: 7,
              text: `TODAS AS QUINTAS-FEIRAS ÀS 19H30  •  ${nomeIgreja}  •  ${pastor.toUpperCase()}`,
              fontSize: 24,
              fontFamily: 'Plus Jakarta Sans',
              fontWeight: 800,
              color: '#94a3b8',
              textAlign: 'left',
              letterSpacing: 2.5,
            },
          ],
        },
      ],
    },
  ];
};
