import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import jsPDF from 'jspdf';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  LayoutGrid,
  Download,
  Check,
  Building2,
  ShieldCheck,
  Cloud,
  Lock,
  Layers,
  Globe,
  Mail,
  MessageCircle,
  Instagram,
  QrCode,
  CheckCircle2,
  X,
  Loader2,
  Search,
  Smartphone,
  Sparkles,
  Headset,
  BookOpen,
  Award
} from 'lucide-react';
import { SAAS_MODULES_LIST, SaaSModuleDivulgation } from './ModuleDivulgacaoData';
import {
  OfficialScreenFrame,
  ScreenDashboardExecutivo,
  ScreenSecretariaMembros,
  ScreenCarteirinhasCertificados,
  ScreenVisitantesCrm,
  ScreenCongregacoesMapa,
  ScreenTesourariaLivroCaixa,
  ScreenPixConciliacaoReal,
  ScreenCarnesPortalTesoureiro,
  ScreenContabilidadeDp,
  ScreenPortalMembroPwa,
  ScreenMinisteriosEscalas,
  ScreenEbdCelulas,
  ScreenSalinhaKids,
  ScreenEadTeologiaBiblia,
  ScreenMissoesPatrimonioFrotasLoja,
  ScreenGippIa,
  ScreenOfficeGoogleWorkspace,
  ScreenComunicacaoPortalPastor,
  ScreenSegurancaAuditoriaLgpd,
  LivePresentationStats
} from './SaasPresentationScreens';

import COVER_HERO_IMG from '../assets/images/saas_slide_cover_hero_1798126866882.jpg';
import CLOUD_ENG_IMG from '../assets/images/saas_slide_engenharia_nuvem_1798126869274.jpg';

const CUSTOM_SCREENS_STORAGE_KEY = 'gipp_saas_presentation_custom_screens_v2';

export interface SaasPresentationDeckProps {
  systemName: string;
  systemVersion: string;
  systemLogo: string;
  systemDescription: string;
  developerName: string;
  developerPhoto: string;
  contactWhatsapp: string;
  contactEmail: string;
  contactSite: string;
  contactInstagram: string;
  pixKey: string;
  planosConfig: Record<string, string[]>;
  planosValores: Record<string, number | string>;
  allModulesList: { id: string; label: string }[];
  tenantsCount: number;
  liveStats: LivePresentationStats;
  addToast?: (msg: string, type?: string) => void;
}

type ChapterId =
  | 'abertura'
  | 'secretaria'
  | 'financeiro'
  | 'ensino_ops'
  | 'ia_office'
  | 'governanca_planos';

interface SlideMeta {
  id: string;
  number: string;
  chapterId: ChapterId;
  chapterLabel: string;
  kicker: string;
  title: string;
  theme: 'dark' | 'light';
}

const CHAPTERS: { id: 'all' | ChapterId; label: string }[] = [
  { id: 'all', label: 'Todos (26)' },
  { id: 'abertura', label: '1. Visão & Engenharia' },
  { id: 'secretaria', label: '2. Secretaria & Filiais' },
  { id: 'financeiro', label: '3. Financeiro & PIX' },
  { id: 'ensino_ops', label: '4. Ministérios & Ensino' },
  { id: 'ia_office', label: '5. IA, Office & Mídia' },
  { id: 'governanca_planos', label: '6. Segurança & Planos' }
];

const SLIDES: SlideMeta[] = [
  // Capítulo 1 · Visão, Engenharia & Liderança (01–04)
  { id: 'capa', number: '01', chapterId: 'abertura', chapterLabel: 'Visão & Engenharia', kicker: 'Apresentação Institucional', title: 'Capa & Proposta Comercial', theme: 'dark' },
  { id: 'cenario', number: '02', chapterId: 'abertura', chapterLabel: 'Visão & Engenharia', kicker: 'Diagnóstico & Transformação', title: 'Cenário Atual vs. Gestão Integrada', theme: 'light' },
  { id: 'engenharia', number: '03', chapterId: 'abertura', chapterLabel: 'Visão & Engenharia', kicker: 'Desenvolvimento do Sistema', title: 'Arquitetura, Nuvem & Engenharia', theme: 'light' },
  { id: 'desenvolvedor', number: '04', chapterId: 'abertura', chapterLabel: 'Visão & Engenharia', kicker: 'Liderança Técnica', title: 'Sobre o Desenvolvedor', theme: 'light' },

  // Capítulo 2 · Secretaria, Pessoas & Filiais (05–09)
  { id: 'dashboard', number: '05', chapterId: 'secretaria', chapterLabel: 'Secretaria & Filiais', kicker: 'Comando Executivo', title: 'Visão Geral, Indicadores & BI', theme: 'light' },
  { id: 'secretaria', number: '06', chapterId: 'secretaria', chapterLabel: 'Secretaria & Filiais', kicker: 'Secretaria Integrada', title: 'Rol de Membros & Prontuário Digital', theme: 'light' },
  { id: 'carteirinhas', number: '07', chapterId: 'secretaria', chapterLabel: 'Secretaria & Filiais', kicker: 'Documentação Oficial', title: 'Carteirinhas PVC, Certificados & Atas', theme: 'light' },
  { id: 'visitantes', number: '08', chapterId: 'secretaria', chapterLabel: 'Secretaria & Filiais', kicker: 'Crescimento & Cuidado', title: 'Visitantes, CRM & Acolhimento', theme: 'light' },
  { id: 'congregacoes', number: '09', chapterId: 'secretaria', chapterLabel: 'Secretaria & Filiais', kicker: 'Expansão Multi-Igreja', title: 'Sede, Filiais & Mapa Inteligente', theme: 'light' },

  // Capítulo 3 · Financeiro Real, PIX & Contabilidade (10–13)
  { id: 'tesouraria', number: '10', chapterId: 'financeiro', chapterLabel: 'Financeiro & PIX', kicker: 'Tesouraria Profissional', title: 'Livro Caixa, Entradas, Saídas & DRE', theme: 'light' },
  { id: 'pix_conciliacao', number: '11', chapterId: 'financeiro', chapterLabel: 'Financeiro & PIX', kicker: 'Auditoria Financeira Real', title: 'PIX Real, Webhook & Conciliação OFX', theme: 'light' },
  { id: 'carnes_tesoureiro', number: '12', chapterId: 'financeiro', chapterLabel: 'Financeiro & PIX', kicker: 'Agilidade na Coleta', title: 'Carnês, Campanhas & Portal do Tesoureiro', theme: 'light' },
  { id: 'contabilidade_dp', number: '13', chapterId: 'financeiro', chapterLabel: 'Financeiro & PIX', kicker: 'Conformidade Fiscal', title: 'Contabilidade Eclesiástica & Depto. Pessoal', theme: 'light' },

  // Capítulo 4 · Ministérios, Ensino, Família & Operações (14–19)
  { id: 'portal_membro', number: '14', chapterId: 'ensino_ops', chapterLabel: 'Ministérios & Ensino', kicker: 'Experiência do Membro', title: 'Portal do Membro (App PWA) & Frequência', theme: 'light' },
  { id: 'ministerios', number: '15', chapterId: 'ensino_ops', chapterLabel: 'Ministérios & Ensino', kicker: 'Serviço & Escalas', title: 'Ministérios: Louvor, Mídia & Família', theme: 'light' },
  { id: 'ebd_celulas', number: '16', chapterId: 'ensino_ops', chapterLabel: 'Ministérios & Ensino', kicker: 'Discipulado & Redes', title: 'Escola Bíblica (EBD) & Células', theme: 'light' },
  { id: 'salinha_kids', number: '17', chapterId: 'ensino_ops', chapterLabel: 'Ministérios & Ensino', kicker: 'Proteção Infantil', title: 'Salinha Kids, QR Code & Alergias', theme: 'light' },
  { id: 'ead_teologia', number: '18', chapterId: 'ensino_ops', chapterLabel: 'Ministérios & Ensino', kicker: 'Ensino Bíblico & EAD', title: 'EAD, Obreiros, Teologia & Bíblia Digital', theme: 'light' },
  { id: 'operacoes_loja', number: '19', chapterId: 'ensino_ops', chapterLabel: 'Ministérios & Ensino', kicker: 'Gestão Operacional', title: 'Missões, Patrimônio, Frotas & Loja Virtual', theme: 'light' },

  // Capítulo 5 · IA, Produtividade & Comunicação (20–22)
  { id: 'gipp_ia', number: '20', chapterId: 'ia_office', chapterLabel: 'IA, Office & Mídia', kicker: 'Inteligência Artificial', title: 'GIPP IA Analítica & Assistente Pastoral', theme: 'light' },
  { id: 'office_google', number: '21', chapterId: 'ia_office', chapterLabel: 'IA, Office & Mídia', kicker: 'Produtividade na Nuvem', title: 'GIPP DOCs, Planilhas & Google Workspace', theme: 'light' },
  { id: 'comunicacao_pastor', number: '22', chapterId: 'ia_office', chapterLabel: 'IA, Office & Mídia', kicker: 'Comunicação & Liderança', title: 'Portal do Pastor, Boletim & Estúdio de Artes', theme: 'light' },

  // Capítulo 6 · Ecossistema, Segurança, Implantação & Planos (23–26)
  { id: 'catalogo', number: '23', chapterId: 'governanca_planos', chapterLabel: 'Segurança & Planos', kicker: 'Ecossistema Completo', title: 'Catálogo Interativo de Todos os Módulos', theme: 'light' },
  { id: 'seguranca', number: '24', chapterId: 'governanca_planos', chapterLabel: 'Segurança & Planos', kicker: 'Governança & Proteção', title: 'Auditoria, Permissões, Backup, LGPD & INPI', theme: 'light' },
  { id: 'implantacao', number: '25', chapterId: 'governanca_planos', chapterLabel: 'Segurança & Planos', kicker: 'Jornada Sem Trauma', title: 'Implantação Assistida, Treinamento & Suporte', theme: 'light' },
  { id: 'valores', number: '26', chapterId: 'governanca_planos', chapterLabel: 'Segurança & Planos', kicker: 'Investimento & Fechamento', title: 'Planos, Valores & Ativação Imediata', theme: 'dark' }
];

interface FeatureSlideSpec {
  id: string;
  screenKey: string;
  windowTitle: string;
  headline: string;
  lead: string;
  points: { title: string; desc: string }[];
  impactLabel: string;
  impactValue: string;
  screenPosition: 'right' | 'left';
}

const FEATURE_SPECS: Record<string, FeatureSlideSpec> = {
  dashboard: {
    id: 'dashboard',
    screenKey: 'dashboard',
    windowTitle: 'GIPP · Painel Principal & Business Intelligence',
    headline: 'Visão completa da igreja em uma única tela executiva',
    lead: 'Pastores e diretoria acompanham o crescimento de membros, a saúde financeira e os alertas diários sem precisar montar planilhas manuais.',
    points: [
      { title: 'KPIs atualizados em tempo real', desc: 'Total de membros ativos, congregações, departamentos, células e comparativo mensal instantâneo.' },
      { title: 'Gráficos financeiros gerenciais', desc: 'Curva de entradas vs. saídas dos últimos meses com leitura direta para reuniões da diretoria.' },
      { title: 'Radar de cuidado pastoral', desc: 'Alertas diários de aniversariantes, visitantes aguardando contato e pendências de secretaria.' },
      { title: 'Relatórios & BI prontos para PDF', desc: 'Pirâmide etária, dispersão geográfica por bairro e estatísticas encadernáveis em um clique.' }
    ],
    impactLabel: 'Resultado direto para a liderança',
    impactValue: 'Decisões baseadas em dados reais, não em estimativas',
    screenPosition: 'right'
  },
  secretaria: {
    id: 'secretaria',
    screenKey: 'secretaria',
    windowTitle: 'GIPP · Secretaria Integrada & Rol de Membros',
    headline: 'Prontuário digital completo de cada membro e família',
    lead: 'Organize todo o histórico espiritual, civil e ministerial da igreja com busca instantânea por nome, congregação, cargo ou situação cadastral.',
    points: [
      { title: 'Ficha completa com foto e núcleo familiar', desc: 'Vínculo entre cônjuges e filhos, dados pessoais, endereço, telefone e histórico ministerial.' },
      { title: 'Linha do tempo espiritual', desc: 'Datas de conversão, batismo nas águas, admissão, consagrações a cargos e transferências.' },
      { title: 'Filtros inteligentes e listagens oficiais', desc: 'Filtre obreiros, membros em comunhão, dizimistas ou aniversariantes do mês em segundos.' },
      { title: 'Agenda de tarefas da secretaria', desc: 'Controle de cartas de recomendação, solicitações de membros e demandas administrativas.' }
    ],
    impactLabel: 'Ganho operacional comprovado',
    impactValue: 'Eliminação total de fichas perdidas e retrabalho manual',
    screenPosition: 'left'
  },
  carteirinhas: {
    id: 'carteirinhas',
    screenKey: 'carteirinhas',
    windowTitle: 'GIPP · Estúdio de Carteirinhas, Certificados & Atas',
    headline: 'Credenciais PVC, certificados oficiais e livro de atas digital',
    lead: 'Padronize a documentação institucional da igreja com visual cartorário, assinatura pastoral digital e validação antifraude via QR Code.',
    points: [
      { title: 'Estúdio de Carteirinhas & Emissão em Lote', desc: 'Layout personalizável pronto para impressão em PVC ou folha A4, individual ou centenas de uma vez.' },
      { title: 'Validação pública por QR Code antifraude', desc: 'Qualquer igreja ou liderança pode conferir a autenticidade e validade da credencial pelo celular.' },
      { title: 'Fábrica de Certificados Oficiais', desc: 'Modelos elegantes para Batismo, Casamento, Apresentação de Crianças, Consagração e Cursos.' },
      { title: 'Livro Digital de Atas', desc: 'Registro estruturado de assembleias gerais, decisões da diretoria e histórico permanente com busca.' }
    ],
    impactLabel: 'Economia imediata com gráfica',
    impactValue: 'Emissão interna em segundos com acabamento profissional',
    screenPosition: 'right'
  },
  visitantes: {
    id: 'visitantes',
    screenKey: 'visitantes',
    windowTitle: 'GIPP · CRM de Visitantes & Consolidação Pós-Culto',
    headline: 'Nenhum visitante passa pela igreja sem ser acolhido',
    lead: 'Transforme o momento de boas-vindas em um processo organizado de discipulado, conectando quem visita no culto diretamente à equipe de consolidação.',
    points: [
      { title: 'Portal de Visitantes via QR Code no telão', desc: 'O visitante aponta a câmera do celular durante o culto e preenche seus dados sem papel ou caneta.' },
      { title: 'Distribuição automática para a equipe', desc: 'Cada novo cadastro entra na fila de acolhimento com responsável designado e status de acompanhamento.' },
      { title: 'Régua de boas-vindas pelo WhatsApp', desc: 'Envio ágil de mensagem personalizada de agradecimento, convite para células e oração.' },
      { title: 'Funil de conversão e integração', desc: 'Acompanhe a jornada desde a primeira visita até o batismo e entrada oficial no rol de membros.' }
    ],
    impactLabel: 'Impacto no crescimento da igreja',
    impactValue: 'Mais retenção de visitantes e acompanhamento real',
    screenPosition: 'left'
  },
  congregacoes: {
    id: 'congregacoes',
    screenKey: 'congregacoes',
    windowTitle: 'GIPP · Sede, Filiais & Google Maps Integrado',
    headline: 'Matriz e congregações conectadas sob a mesma visão',
    lead: 'Gerencie quantas filiais e pontos de pregação a igreja possuir, mantendo autonomia operacional local e consolidação estratégica na sede.',
    points: [
      { title: 'Cadastro unificado de Sede e Filiais', desc: 'Dados de endereço, dirigentes locais, horários de culto, capacidade e relatórios por unidade.' },
      { title: 'Mapa interativo oficial (Google Maps)', desc: 'Membros e visitantes encontram a congregação mais próxima com rota direta pelo Google Maps, Waze ou Uber.' },
      { title: 'Isolamento de acessos por congregação', desc: 'Cada secretário ou tesoureiro filial enxerga apenas sua unidade, enquanto a sede vê o todo.' },
      { title: 'Transferência de membros entre filiais', desc: 'Movimentação instantânea sem perder histórico de batismo, cargos ou dízimos anteriores.' }
    ],
    impactLabel: 'Escala sem perder o controle',
    impactValue: 'Estrutura preparada para igrejas locais e grandes campos',
    screenPosition: 'right'
  },
  tesouraria: {
    id: 'tesouraria',
    screenKey: 'tesouraria',
    windowTitle: 'GIPP · Gestão Financeira, Livro Caixa & DRE',
    headline: 'Transparência absoluta em cada centavo que entra e sai',
    lead: 'Substitua planilhas vulneráveis por uma tesouraria eclesiástica completa, com prestação de contas cristalina para pastores, conselho fiscal e membros.',
    points: [
      { title: 'Entradas e Saídas por Centro de Custo', desc: 'Classificação detalhada de dízimos, ofertas, missões, construção, manutenção, água, luz e projetos.' },
      { title: 'Anexo digital de cupons e notas fiscais', desc: 'Digitalize e vincule o comprovante diretamente ao lançamento de saída para auditoria futura.' },
      { title: 'DRE & Balanço Gerencial automáticos', desc: 'Demonstrativo de resultado mensal e anual gerado automaticamente com gráficos comparativos.' },
      { title: 'Livro Caixa Oficial em PDF', desc: 'Documento formatado, assinado e pronto para aprovação em assembleia ou arquivamento fiscal.' }
    ],
    impactLabel: 'Confiança diante da igreja',
    impactValue: 'Prestação de contas pronta em minutos, com 100% de clareza',
    screenPosition: 'left'
  },
  pix_conciliacao: {
    id: 'pix_conciliacao',
    screenKey: 'pix_conciliacao',
    windowTitle: 'GIPP · PIX Real, Webhook Bancário & Conciliação OFX',
    headline: 'PIX real auditado: nada entra no saldo sem confirmação bancária',
    lead: 'Diferente de sistemas que apenas simulam recebimentos, o GIPP valida pagamentos PIX de forma real via API/Webhook e conciliação bancária OFX.',
    points: [
      { title: 'Confirmação real por Webhook & EndToEndId', desc: 'Cada PIX recebido pelo portal ou cobrança é verificado contra a resposta oficial da instituição bancária.' },
      { title: 'Fila de pendências separada do caixa validado', desc: 'Lançamentos manuais ou PIX pendentes permanecem em pendência e só entram na planilha validada após confirmação.' },
      { title: 'Importação de extrato OFX de qualquer banco', desc: 'Suba o arquivo OFX do banco e concilie dezenas de transações em segundos, sem redigitação.' },
      { title: 'Rastreabilidade total de controladoria', desc: 'Identificação automática de taxas bancárias e vínculo exato entre extrato e lançamento interno.' }
    ],
    impactLabel: 'Padrão de auditoria financeira',
    impactValue: 'Saldo do sistema idêntico ao extrato bancário real',
    screenPosition: 'right'
  },
  carnes_tesoureiro: {
    id: 'carnes_tesoureiro',
    screenKey: 'carnes_tesoureiro',
    windowTitle: 'GIPP · Portal do Tesoureiro & Emissor de Carnês',
    headline: 'Agilidade no fechamento do culto e gestão de campanhas de fé',
    lead: 'Facilite a rotina dos voluntários da tesouraria com telas rápidas de lançamento em lote e organize campanhas de construção ou reformas com carnês digitais.',
    points: [
      { title: 'Portal do Tesoureiro simplificado', desc: 'Interface focada na digitação veloz de envelopes e dízimos em lote logo após o término do culto.' },
      { title: 'Recibo térmico (80mm) e comprovante digital', desc: 'Impressão instantânea de recibo ao dizimista ou envio direto do comprovante pelo WhatsApp.' },
      { title: 'Abertura e fechamento com dupla validação', desc: 'Mais segurança para o tesoureiro e para a igreja no controle de caixa por filial.' },
      { title: 'Carnês e Promessas de Fé com QR PIX', desc: 'Gere carnês personalizados em PDF para reformas, terreno ou missões com acompanhamento da meta.' }
    ],
    impactLabel: 'Menos tempo contando papel',
    impactValue: 'Fechamento de culto até 3x mais rápido e sem erros de soma',
    screenPosition: 'left'
  },
  contabilidade_dp: {
    id: 'contabilidade_dp',
    screenKey: 'contabilidade_dp',
    windowTitle: 'GIPP · Contabilidade Eclesiástica & Departamento Pessoal',
    headline: 'Rotinas contábeis, prebendas e departamento pessoal em dia',
    lead: 'Mantenha a igreja juridicamente protegida e organizada para o contador, controlando prebendas pastorais, funcionários e obrigações patronais.',
    points: [
      { title: 'Recibos de Prebenda Pastoral', desc: 'Emissão padronizada de prebendas com histórico organizado e retenções corretamente registradas.' },
      { title: 'Folha de Pagamento & Encargos (DP/RH)', desc: 'Controle de zeladores, secretários, músicos contratados, férias, benefícios e guias mensais.' },
      { title: 'Balancete Analítico para o Contador', desc: 'Exportação limpa e estruturada de dados financeiros e comprovantes para fechamento contábil.' },
      { title: 'Conformidade fiscal e imunidade de templos', desc: 'Apoio documental alinhado às exigências legais das instituições religiosas no Brasil.' }
    ],
    impactLabel: 'Segurança jurídica e fiscal',
    impactValue: 'Igreja protegida e documentação pronta para o fisco',
    screenPosition: 'right'
  },
  portal_membro: {
    id: 'portal_membro',
    screenKey: 'portal_membro',
    windowTitle: 'GIPP · Portal do Membro (PWA), Frequência & Gamificação',
    headline: 'A igreja no bolso de cada membro, sem depender de lojas caras',
    lead: 'Aplicativo PWA moderno instalável direto no Android e iPhone, aproximando o membro da rotina da igreja com serviços úteis todos os dias.',
    points: [
      { title: 'Carteirinha digital e atualização cadastral', desc: 'O membro acessa sua credencial com QR Code, consulta seu histórico e mantém seus dados atualizados.' },
      { title: 'Dízimos via PIX, pedidos de oração e agenda', desc: 'Contribuição prática com QR Code oficial, envio de pedidos ao pastor e consulta de eventos.' },
      { title: 'Frequência Rápida nos cultos', desc: 'Check-in ágil na recepção por leitor de QR Code/carteirinha com alerta automático de membros ausentes.' },
      { title: 'Módulo Interativo & Gamificação', desc: 'Planos de leitura bíblica, desafios espirituais e quiz para engajar jovens, adultos e famílias.' }
    ],
    impactLabel: 'Engajamento durante toda a semana',
    impactValue: 'Membro conectado de domingo a domingo pelo celular',
    screenPosition: 'left'
  },
  ministerios: {
    id: 'ministerios',
    screenKey: 'ministerios',
    windowTitle: 'GIPP · Ministérios (Louvor, Mídia, Família) & Escalas',
    headline: 'Escalas organizadas sem conflitos e equipes alinhadas',
    lead: 'Chega de confusão em grupos de WhatsApp: cada departamento gerencia seus voluntários, repertórios, checklists e escalas mensais no mesmo lugar.',
    points: [
      { title: 'Departamentos ilimitados com líderes dedicados', desc: 'Diaconato, recepção, jovens, mulheres, varões, intercessão e todos os grupos da igreja.' },
      { title: 'Módulos dedicados: Louvor, Mídia e Família', desc: 'Repertório e escalas de palco no Louvor, roteiro de som/telão na Mídia e agenda no Min. da Família.' },
      { title: 'Escalas inteligentes sem choque de horários', desc: 'O sistema evita escalar a mesma pessoa em duas funções simultâneas no mesmo culto.' },
      { title: 'Envio automático da escala no WhatsApp', desc: 'Lembretes claros para cada voluntário confirmar presença com antecedência.' }
    ],
    impactLabel: 'Voluntariado mais leve e comprometido',
    impactValue: 'Cultos bem servidos e liderança livre de desgaste',
    screenPosition: 'right'
  },
  ebd_celulas: {
    id: 'ebd_celulas',
    screenKey: 'ebd_celulas',
    windowTitle: 'GIPP · Escola Bíblica Dominical (EBD) & Células',
    headline: 'Ensino bíblico organizado e células multiplicando com acompanhamento',
    lead: 'Acompanhe de perto o crescimento espiritual da igreja tanto nas salas da Escola Bíblica Dominical quanto nos pequenos grupos nos lares.',
    points: [
      { title: 'Chamada eletrônica da EBD pelo celular', desc: 'O professor registra presença, visitantes, bíblias, revistas e ofertas da classe em segundos.' },
      { title: 'Ranking de turmas e relatórios trimestrais', desc: 'Estatísticas automáticas de frequência média por classe (crianças, jovens, adultos e casais).' },
      { title: 'Relatórios de Células em tempo real', desc: 'Líderes e anfitriões lançam reuniões, decisões, ofertas e visitantes direto do smartphone.' },
      { title: 'Supervisão de redes e mapa de calor', desc: 'Visualize os bairros cobertos por células e planeje novas multiplicações com estratégia.' }
    ],
    impactLabel: 'Discipulado mensurável',
    impactValue: 'Fim das cadernetas perdidas na EBD e nos lares',
    screenPosition: 'left'
  },
  salinha_kids: {
    id: 'salinha_kids',
    screenKey: 'salinha_kids',
    windowTitle: 'GIPP · Salinha Kids & Segurança Infantil',
    headline: 'Paz total para os pais enquanto adoram no culto',
    lead: 'Um protocolo profissional de check-in e check-out infantil que eleva drasticamente a confiança das famílias visitantes e dos membros da igreja.',
    points: [
      { title: 'Etiqueta dupla com QR Code exclusivo', desc: 'Identificação segura para a criança e código correspondente entregue exclusivamente ao responsável.' },
      { title: 'Check-out validado na retirada', desc: 'A criança só é liberada mediante leitura/conferência do código do tutor autorizado.' },
      { title: 'Alertas críticos de alergias e saúde', desc: 'Restrições alimentares, medicamentos e observações médicas aparecem em destaque para a professora.' },
      { title: 'Chamada imediata dos pais', desc: 'Acionamento rápido do responsável no celular caso a criança precise de atenção durante o culto.' }
    ],
    impactLabel: 'Diferencial decisivo para famílias',
    impactValue: 'Segurança infantil de padrão profissional no berçário e kids',
    screenPosition: 'right'
  },
  ead_teologia: {
    id: 'ead_teologia',
    screenKey: 'ead_teologia',
    windowTitle: 'GIPP · EAD, Formação de Obreiros, Teologia & Bíblia',
    headline: 'Capacite obreiros, líderes e alunos dentro da própria plataforma',
    lead: 'Estruture a escola ministerial da sua igreja com trilhas EAD, apostilas de Teologia organizadas, avaliações e Bíblia Digital integrada.',
    points: [
      { title: 'EAD Cursos de Capacitação', desc: 'Matrículas, turmas, cronograma de aulas, diário de presença, notas e boletim no celular do aluno.' },
      { title: 'Formação de Obreiros & Universidade Teológica', desc: 'Módulos didáticos estruturados (níveis Básico, Médio e Avançado) com provas de fixação e diploma.' },
      { title: 'Bíblia Digital de Estudo em 5 traduções', desc: 'Consulta rápida nas versões ARA, ARC, NVI, NVT e AA com busca por palavras-chave e comentários.' },
      { title: 'Modo Projeção integrado para o telão', desc: 'Exiba versículos diretamente no telão do templo com tipografia limpa e legível.' }
    ],
    impactLabel: 'Igreja que forma seus próprios líderes',
    impactValue: 'Ensino teológico e treinamento ministerial 100% integrados',
    screenPosition: 'left'
  },
  operacoes_loja: {
    id: 'operacoes_loja',
    screenKey: 'operacoes_loja',
    windowTitle: 'GIPP · Missões, Patrimônio, Frotas & Loja Virtual',
    headline: 'Quatro frentes operacionais estratégicas no mesmo painel',
    lead: 'Além de pessoas e finanças, o sistema organiza o sustento missionário, os bens físicos da igreja, os veículos oficiais e as vendas internas.',
    points: [
      { title: 'Departamento de Missões & Ação Social', desc: 'Cadastro de missionários, agências, cartas de campo, campanhas de alimentos e caixa missionário.' },
      { title: 'Patrimônio & Inventário completo', desc: 'Tombamento de equipamentos e imóveis com etiquetas de código de barras, cautelas e depreciação.' },
      { title: 'Controle de Frotas (vans, ônibus e carros)', desc: 'Agenda de reservas, controle de quilometragem, combustível, checklist visual e alertas de revisão.' },
      { title: 'Loja Virtual & Retaguarda Comercial', desc: 'Venda organizada de livros, bíblias, revistas EBD, camisetas de congressos e eventos com estoque.' }
    ],
    impactLabel: 'Controle de ponta a ponta',
    impactValue: 'Nenhum bem, veículo ou projeto social fica sem gestão',
    screenPosition: 'right'
  },
  gipp_ia: {
    id: 'gipp_ia',
    screenKey: 'gipp_ia',
    windowTitle: 'GIPP IA · Agente Analítico & Assistente Pastoral',
    headline: 'Inteligência Artificial conectada aos dados reais da sua igreja',
    lead: 'Pergunte em português natural e receba análises, gráficos, tabelas exportáveis e apoio redacional — com controle rigoroso de permissões e custos.',
    points: [
      { title: 'GIPP IA Analítica nos 11 domínios reais', desc: 'Cruza dados autorizados de membros, financeiro, EBD, células e filiais para responder em segundos.' },
      { title: 'Dashboards dinâmicos + Exportação PDF/Excel', desc: 'Gera gráficos de barras, linhas, área e pizza prontos para apresentar na reunião da diretoria.' },
      { title: 'Transparência absoluta de tokens e custos', desc: 'Mostra o consumo exato de tokens e o valor estimado em R$ e US$ ao final de cada resposta.' },
      { title: 'Assistente Pastoral IA no dia a dia', desc: 'Auxilia na estruturação de esboços bíblicos, cartas oficiais, roteiros de culto e comunicados.' }
    ],
    impactLabel: 'Tecnologia de ponta a serviço do Reino',
    impactValue: 'Horas de análise e redação resolvidas em poucos segundos',
    screenPosition: 'left'
  },
  office_google: {
    id: 'office_google',
    screenKey: 'office_google',
    windowTitle: 'GIPP Office (DOCs/Planilhas) & Google Workspace Oficial',
    headline: 'Editores nativos + 8 ferramentas oficiais do Google Workspace',
    lead: 'Produza ofícios, cartas, atas e planilhas dentro do próprio sistema ou sincronize tudo oficialmente com a nuvem do Google da sua igreja.',
    points: [
      { title: 'GIPP DOCs (.docx / .gdoc)', desc: 'Processador de texto completo com modelos eclesiásticos timbrados: cartas, ofícios, atas e regimentos.' },
      { title: 'GIPP Planilhas (.xlsx / .gplan)', desc: 'Planilha eletrônica com fórmulas financeiras, múltiplas abas e modelos prontos de fluxo e escalas.' },
      { title: 'Integração Google Meet, Calendar e Gmail', desc: 'Salas virtuais de reunião, agenda sincronizada e e-mail eclesiástico oficial conectados.' },
      { title: 'Google Docs, Sheets, Forms, Tasks & Classroom', desc: 'Formulários de inscrição, listas de tarefas e salas de aula virtuais integrados via OAuth oficial.' }
    ],
    impactLabel: 'Produtividade sem pagar dezenas de licenças',
    impactValue: 'Escritório completo da igreja reunido em um só ambiente',
    screenPosition: 'right'
  },
  comunicacao_pastor: {
    id: 'comunicacao_pastor',
    screenKey: 'comunicacao_pastor',
    windowTitle: 'GIPP · Portal do Pastor, Boletim Digital & Comunicação',
    headline: 'Comunicação clara com a igreja e painel executivo para o pastor',
    lead: 'Entregue ao pastor um painel móvel de cuidado ministerial e modernize a comunicação semanal sem gastar fortunas com impressão de papel.',
    points: [
      { title: 'Portal Executivo do Pastor no celular', desc: 'Indicadores de frequência e finanças, agenda de visitas, aniversariantes do dia e pedidos urgentes.' },
      { title: 'Boletim Digital semanal via link público', desc: 'Layout limpo para compartilhar nos grupos de WhatsApp com avisos, escalas e versículo da semana.' },
      { title: 'Estúdio de Artes & GIPP Social', desc: 'Artes rápidas para telão/redes sociais e rede interna privada para avisos e intercessões moderadas.' },
      { title: 'Webmail Direto & Mensageria Automática', desc: 'Envio segmentado para liderança, EBD ou aniversariantes e alertas automáticos ao conselho fiscal.' }
    ],
    impactLabel: 'Comunicação moderna e econômica',
    impactValue: 'Igreja bem informada e redução imediata de custos gráficos',
    screenPosition: 'left'
  },
  seguranca: {
    id: 'seguranca',
    screenKey: 'seguranca',
    windowTitle: 'GIPP · Auditoria, Permissões, Backup, LGPD & Amparo Legal',
    headline: 'Segurança de nível corporativo e tranquilidade jurídica total',
    lead: 'Proteja os dados pessoais dos membros, blinde a tesouraria contra alterações indevidas e mantenha cópias de segurança sempre acessíveis.',
    points: [
      { title: 'Permissões granulares por usuário e filial', desc: 'Defina exatamente quais telas cada operador pode visualizar, editar ou aprovar.' },
      { title: 'Auditoria de Logs imutável', desc: 'Registra usuário, data, hora, IP e dados anteriores em qualquer alteração ou exclusão sensível.' },
      { title: 'Backup em 1 clique + Lixeira Inteligente', desc: 'Exportação redundante em nuvem e recuperação rápida de registros deletados por engano.' },
      { title: 'LGPD, Amparo Constitucional & Registro INPI', desc: 'Termos de consentimento, modelos de estatuto, contratos de voluntariado e software oficialmente protegido.' }
    ],
    impactLabel: 'Blindagem institucional',
    impactValue: 'Dados da igreja seguros, auditáveis e sob seu controle total',
    screenPosition: 'right'
  }
};

const formatBRL = (val: number) =>
  val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const SystemLogoMark: React.FC<{
  logo?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg';
  inverted?: boolean;
}> = ({ logo, name, size = 'md', inverted = false }) => {
  const [imgError, setImgError] = useState(false);
  const dim =
    size === 'lg' ? 'w-14 h-14 rounded-2xl' : size === 'sm' ? 'w-8 h-8 rounded-lg' : 'w-10 h-10 rounded-xl';
  const initials = (name || 'GIPP')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  if (logo && !imgError) {
    return (
      <div
        className={`${dim} overflow-hidden shrink-0 flex items-center justify-center ${
          inverted ? 'bg-white/10 border border-white/15' : 'bg-white border border-slate-200'
        } p-1`}
      >
        <img
          src={logo}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-contain rounded-lg"
        />
      </div>
    );
  }

  return (
    <div
      className={`${dim} shrink-0 flex items-center justify-center font-bold tracking-tight ${
        inverted
          ? 'bg-indigo-600 text-white border border-indigo-400/30'
          : 'bg-slate-900 text-white border border-slate-800'
      }`}
    >
      <span className={size === 'lg' ? 'text-lg' : size === 'sm' ? 'text-xs' : 'text-sm'}>{initials}</span>
    </div>
  );
};

export const SaasPresentationDeck: React.FC<SaasPresentationDeckProps> = ({
  systemName,
  systemVersion,
  systemLogo,
  systemDescription,
  developerName,
  developerPhoto,
  contactWhatsapp,
  contactEmail,
  contactSite,
  contactInstagram,
  pixKey,
  planosConfig,
  planosValores,
  allModulesList,
  tenantsCount,
  liveStats,
  addToast
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showOverview, setShowOverview] = useState(false);
  const [overviewChapter, setOverviewChapter] = useState<'all' | ChapterId>('all');
  const [billingCycle, setBillingCycle] = useState<'mensal' | 'anual'>('mensal');
  const [targetChurchName, setTargetChurchName] = useState('');
  const [catalogCategory, setCatalogCategory] = useState<string>('Todos');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [devPhotoErr, setDevPhotoErr] = useState(false);
  const [coverImgErr, setCoverImgErr] = useState(false);
  const [cloudImgErr, setCloudImgErr] = useState(false);

  const [customScreens, setCustomScreens] = useState<Record<string, string>>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_SCREENS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const stageRef = useRef<HTMLDivElement | null>(null);
  const filmstripRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const currentSlide = SLIDES[currentIndex];
  const progressPct = Math.round(((currentIndex + 1) / SLIDES.length) * 100);
  const totalModulosSistema = Math.max(allModulesList.length || 0, liveStats.modulosTotais || 0, SAAS_MODULES_LIST.length);

  const goNext = useCallback(() => {
    setCurrentIndex((prev) => Math.min(prev + 1, SLIDES.length - 1));
  }, []);

  const goPrev = useCallback(() => {
    setCurrentIndex((prev) => Math.max(prev - 1, 0));
  }, []);

  // Auto-scroll filmstrip to keep current slide centered
  useEffect(() => {
    const activeBtn = filmstripRefs.current[currentIndex];
    if (activeBtn && !isFullscreen) {
      activeBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [currentIndex, isFullscreen]);

  const toggleFullscreen = useCallback(async () => {
    if (!isFullscreen) {
      setIsFullscreen(true);
      try {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        }
      } catch {
        // Fallback em iframe: portal full-viewport já cobre 100% da janela
      }
    } else {
      setIsFullscreen(false);
      try {
        if (document.fullscreenElement && document.exitFullscreen) {
          await document.exitFullscreen();
        }
      } catch {
        // ignore
      }
    }
  }, [isFullscreen]);

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (e.key === 'ArrowRight' || e.key === 'PageDown' || (e.key === ' ' && isFullscreen)) {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'Escape') {
        if (showOverview) setShowOverview(false);
        else if (isFullscreen) toggleFullscreen();
      } else if (e.key.toLowerCase() === 'f' && !showOverview) {
        toggleFullscreen();
      } else if (e.key.toLowerCase() === 'g') {
        setShowOverview((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, isFullscreen, showOverview, toggleFullscreen]);

  const handleUploadCustomScreen = (key: string, dataUrl: string) => {
    const updated = { ...customScreens, [key]: dataUrl };
    setCustomScreens(updated);
    try {
      localStorage.setItem(CUSTOM_SCREENS_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore quota error
    }
    addToast?.('Print oficial da tela atualizado para esta apresentação!', 'success');
  };

  const handleResetCustomScreen = (key: string) => {
    const updated = { ...customScreens };
    delete updated[key];
    setCustomScreens(updated);
    try {
      localStorage.setItem(CUSTOM_SCREENS_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
    addToast?.('Visualização padrão oficial restaurada.', 'info');
  };

  // Valores reais dos planos a partir do banco SaaS
  const planCards = useMemo(() => {
    const vBasico = Number(planosValores?.basico) || 97;
    const vStandard = Number(planosValores?.standard) || 147;
    const vAvancado = Number(planosValores?.avancado) || 197;

    const countBasico = (planosConfig?.basico || []).length || 14;
    const countStandard = (planosConfig?.standard || []).length || 32;
    const countAvancado = (planosConfig?.avancado || []).length || totalModulosSistema;

    const factor = billingCycle === 'anual' ? 0.85 : 1;

    return [
      {
        key: 'basico',
        name: 'Plano Essencial',
        audience: 'Para igrejas em organização inicial',
        monthlyPrice: vBasico,
        effectivePrice: vBasico * factor,
        modulesCount: countBasico,
        highlighted: false,
        features: [
          `${countBasico} módulos essenciais liberados`,
          'Secretaria, Rol de Membros e Visitantes',
          'Livro Caixa, Relatórios PDF e Backup em nuvem',
          'Acesso pelo computador, tablet e celular (PWA)'
        ]
      },
      {
        key: 'standard',
        name: 'Plano Profissional',
        audience: 'Para igrejas em crescimento com ministérios e EBD',
        monthlyPrice: vStandard,
        effectivePrice: vStandard * factor,
        modulesCount: countStandard,
        highlighted: true,
        features: [
          `${countStandard} módulos completos integrados`,
          'Tudo do Essencial + PIX Real e Conciliação OFX',
          'Portal do Membro, EBD, Salinha Kids e Células',
          'Carteirinhas PVC com QR Code e Portais de Liderança'
        ]
      },
      {
        key: 'avancado',
        name: 'Plano Master Completo',
        audience: 'Para Sedes, Campos e gestão com IA + Workspace',
        monthlyPrice: vAvancado,
        effectivePrice: vAvancado * factor,
        modulesCount: countAvancado,
        highlighted: false,
        features: [
          `Todos os ${countAvancado} módulos do ecossistema liberados`,
          'GIPP IA Analítica, GIPP DOCs, Planilhas e Google Workspace',
          'Multi-congregações ilimitadas, EAD Teologia e Loja Virtual',
          'Contabilidade/DP, Frotas, Patrimônio e Suporte Prioritário'
        ]
      }
    ];
  }, [planosConfig, planosValores, billingCycle, totalModulosSistema]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(SAAS_MODULES_LIST.map((m) => m.categoria)));
    return ['Todos', ...unique];
  }, []);

  const filteredCatalog = useMemo<SaaSModuleDivulgation[]>(() => {
    const q = catalogSearch.trim().toLowerCase();
    return SAAS_MODULES_LIST.filter((m) => {
      const catOk = catalogCategory === 'Todos' || m.categoria === catalogCategory;
      const searchOk =
        !q ||
        m.nome.toLowerCase().includes(q) ||
        m.descricaoCurta.toLowerCase().includes(q) ||
        m.principaisDestaques.some((d) => d.toLowerCase().includes(q));
      return catOk && searchOk;
    });
  }, [catalogCategory, catalogSearch]);

  const filteredOverviewSlides = useMemo(() => {
    if (overviewChapter === 'all') return SLIDES;
    return SLIDES.filter((s) => s.chapterId === overviewChapter);
  }, [overviewChapter]);

  // Exportação PDF Widescreen 16:9 completa de TODOS os 26 slides
  const handleExportPdf = async () => {
    setIsExportingPdf(true);
    try {
      const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [297, 167] });
      const W = 297;
      const H = 167;

      const drawHeader = (slideNum: string, chapter: string, title: string, dark = false) => {
        if (dark) {
          pdf.setFillColor(15, 23, 42);
          pdf.rect(0, 0, W, H, 'F');
        } else {
          pdf.setFillColor(255, 255, 255);
          pdf.rect(0, 0, W, H, 'F');
        }
        pdf.setFillColor(79, 70, 229);
        pdf.rect(0, 0, W, 2.2, 'F');

        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(8.5);
        pdf.setTextColor(dark ? 165 : 79, dark ? 180 : 70, dark ? 252 : 229);
        pdf.text(`${slideNum} / 26  ·  ${chapter.toUpperCase()}`, 16, 15);

        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(20);
        pdf.setTextColor(dark ? 255 : 15, dark ? 255 : 23, dark ? 255 : 42);
        const titleLines = pdf.splitTextToSize(title, W - 32);
        pdf.text(titleLines, 16, 25);

        pdf.setDrawColor(dark ? 51 : 226, dark ? 65 : 232, dark ? 85 : 240);
        pdf.line(16, H - 12, W - 16, H - 12);
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(8);
        pdf.setTextColor(dark ? 148 : 100, dark ? 163 : 116, dark ? 184 : 139);
        pdf.text(
          `${systemName} · ${systemVersion || 'Plataforma SaaS Eclesiástica'} · ${contactSite || 'Apresentação Oficial'}`,
          16,
          H - 6.5
        );
        pdf.text(`Slide ${slideNum} de 26`, W - 16, H - 6.5, { align: 'right' });
      };

      // Slide 01 · Capa
      drawHeader('01', 'Apresentação Institucional', `${systemName} — Plataforma Completa de Gestão Eclesiástica`, true);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(12);
      pdf.setTextColor(203, 213, 225);
      const coverDesc =
        systemDescription ||
        'Gestão integrada de secretaria, tesouraria com PIX real auditado, portal de membros, ensino, IA e Google Workspace em uma única plataforma em nuvem.';
      pdf.text(pdf.splitTextToSize(coverDesc, W - 40), 16, 44);

      if (targetChurchName.trim()) {
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(11);
        pdf.setTextColor(129, 140, 248);
        pdf.text(`Apresentação exclusiva preparada para: ${targetChurchName.trim()}`, 16, 72);
      }

      const coverMetrics = [
        { k: `${totalModulosSistema}+`, l: 'Módulos Oficiais Integrados' },
        { k: '100% Nuvem', l: 'PC, Tablet e Celular (PWA)' },
        { k: 'PIX Real', l: 'Auditoria & Conciliação OFX' },
        { k: 'Multi-Filiais', l: 'Sede & Congregações' }
      ];
      coverMetrics.forEach((m, idx) => {
        const x = 16 + idx * 67;
        pdf.setFillColor(30, 41, 59);
        pdf.roundedRect(x, 95, 62, 30, 3, 3, 'F');
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(14);
        pdf.setTextColor(255, 255, 255);
        pdf.text(m.k, x + 5, 108);
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(8.5);
        pdf.setTextColor(148, 163, 184);
        pdf.text(m.l, x + 5, 117);
      });

      // Slide 02 · Cenário Atual vs Gestão Integrada
      pdf.addPage();
      drawHeader('02', 'Diagnóstico & Transformação', 'Por que modernizar a gestão da igreja agora');
      pdf.setFillColor(248, 250, 252);
      pdf.roundedRect(16, 36, 128, 106, 3, 3, 'F');
      pdf.setFillColor(238, 242, 255);
      pdf.roundedRect(153, 36, 128, 106, 3, 3, 'F');

      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(11);
      pdf.setTextColor(15, 23, 42);
      pdf.text('Desafios do modelo tradicional', 22, 46);
      pdf.text(`Com o ecossistema ${systemName}`, 159, 46);

      const antes = [
        '• Cadernos e planilhas soltas em computadores diferentes',
        '• Perda de histórico de membros, batismos e transferências',
        '• Prestação de contas demorada e conferência manual de PIX',
        '• Voluntários sobrecarregados com retrabalho na secretaria',
        '• Falta de acompanhamento organizado de visitantes e células'
      ];
      const depois = [
        '• Base única em nuvem acessível em qualquer lugar e aparelho',
        '• Prontuário digital vitalício com carteirinha QR antifraude',
        '• PIX real auditado via Webhook/OFX e balancete em minutos',
        '• Portais dedicados para Pastor, Tesoureiro, Professores e Membros',
        '• CRM de visitantes, EBD, Salinha Kids e IA analítica integrados'
      ];
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(9.5);
      pdf.setTextColor(51, 65, 85);
      antes.forEach((line, i) => pdf.text(pdf.splitTextToSize(line, 116), 22, 58 + i * 16));
      pdf.setTextColor(30, 27, 75);
      depois.forEach((line, i) => pdf.text(pdf.splitTextToSize(line, 116), 159, 58 + i * 16));

      // Slide 03 · Engenharia
      pdf.addPage();
      drawHeader('03', 'Desenvolvimento do Sistema', 'Engenharia de software moderna, escalável e 100% em nuvem');
      const engItems = [
        ['Infraestrutura Google Cloud / Firebase', 'Banco de dados em tempo real com isolamento multi-tenant: cada igreja possui ambiente privado e protegido.'],
        ['Aplicativo Multiplataforma (PWA)', 'Roda instantaneamente em Windows, Mac, Android e iOS sem instalações pesadas e com atualizações automáticas.'],
        ['Integrações Oficiais Reais', 'API PIX / Conciliação OFX, Google Maps oficial, Google Workspace (8 apps) e Inteligência Artificial integrada.'],
        ['Conformidade LGPD & Alta Disponibilidade', 'Criptografia HTTPS/TLS, auditoria de logs por operador, backup redundante e lixeira virtual segura.']
      ];
      engItems.forEach(([t, d], idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const x = 16 + col * 136;
        const y = 40 + row * 50;
        pdf.setFillColor(248, 250, 252);
        pdf.roundedRect(x, y, 129, 43, 3, 3, 'F');
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(11);
        pdf.setTextColor(15, 23, 42);
        pdf.text(t, x + 6, y + 12);
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(9.2);
        pdf.setTextColor(71, 85, 105);
        pdf.text(pdf.splitTextToSize(d, 117), x + 6, y + 21);
      });

      // Slide 04 · Sobre o Desenvolvedor
      pdf.addPage();
      drawHeader('04', 'Liderança Técnica', `Sobre o Desenvolvedor — ${developerName || 'Equipe de Engenharia'}`);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(10.5);
      pdf.setTextColor(51, 65, 85);
      pdf.text(
        pdf.splitTextToSize(
          `${developerName || 'Responsável Técnico'} idealizou e desenvolveu o ${systemName} a partir da vivência prática das necessidades reais das igrejas brasileiras — unindo rigor de engenharia de software, auditoria financeira verdadeira e sensibilidade pastoral.`,
          W - 32
        ),
        16,
        42
      );
      const devPillars = [
        ['Atendimento Direto e Humano', 'Relacionamento próximo com pastores, secretários e tesoureiros — sem filas impessoais ou robôs.'],
        ['Evolução Contínua Sem Custo Extra', 'Melhorias constantes em segurança, recursos fiscais, IA e usabilidade incluídas na assinatura.'],
        ['Canais Oficiais de Contato', `WhatsApp: ${contactWhatsapp || 'Sob consulta'}  ·  E-mail: ${contactEmail || 'Sob consulta'}  ·  Site: ${contactSite || 'Sob consulta'}`]
      ];
      devPillars.forEach(([t, d], i) => {
        const y = 66 + i * 26;
        pdf.setFillColor(248, 250, 252);
        pdf.roundedRect(16, y, W - 32, 21, 2.5, 2.5, 'F');
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(10.5);
        pdf.setTextColor(15, 23, 42);
        pdf.text(t, 22, y + 8);
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(9.2);
        pdf.setTextColor(71, 85, 105);
        pdf.text(pdf.splitTextToSize(d, W - 44), 22, y + 15);
      });

      // Slides 05–22 e 24 · Todos os slides funcionais com detalhes completos
      const orderedFeatureIds = [
        'dashboard', 'secretaria', 'carteirinhas', 'visitantes', 'congregacoes',
        'tesouraria', 'pix_conciliacao', 'carnes_tesoureiro', 'contabilidade_dp',
        'portal_membro', 'ministerios', 'ebd_celulas', 'salinha_kids', 'ead_teologia',
        'operacoes_loja', 'gipp_ia', 'office_google', 'comunicacao_pastor'
      ];

      orderedFeatureIds.forEach((fid) => {
        const meta = SLIDES.find((s) => s.id === fid);
        const spec = FEATURE_SPECS[fid];
        if (!meta || !spec) return;
        pdf.addPage();
        drawHeader(meta.number, `${meta.chapterLabel} · ${meta.kicker}`, spec.headline);
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(10);
        pdf.setTextColor(71, 85, 105);
        pdf.text(pdf.splitTextToSize(spec.lead, W - 32), 16, 36);

        spec.points.forEach((pt, idx) => {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const x = 16 + col * 136;
          const y = 52 + row * 40;
          pdf.setFillColor(248, 250, 252);
          pdf.roundedRect(x, y, 129, 34, 2.5, 2.5, 'F');
          pdf.setFont('helvetica', 'bold');
          pdf.setFontSize(10);
          pdf.setTextColor(15, 23, 42);
          pdf.text(pt.title, x + 5, y + 10);
          pdf.setFont('helvetica', 'normal');
          pdf.setFontSize(8.8);
          pdf.setTextColor(71, 85, 105);
          pdf.text(pdf.splitTextToSize(pt.desc, 119), x + 5, y + 18);
        });

        pdf.setFillColor(238, 242, 255);
        pdf.roundedRect(16, 134, W - 32, 16, 2.5, 2.5, 'F');
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(9.5);
        pdf.setTextColor(55, 48, 163);
        pdf.text(`${spec.impactLabel}:  ${spec.impactValue}`, 22, 144);
      });

      // Slide 23 · Catálogo Completo
      pdf.addPage();
      drawHeader('23', 'Ecossistema Completo', `Catálogo de Recursos — ${totalModulosSistema}+ Módulos Integrados`);
      const allLabels = allModulesList.length > 0 ? allModulesList.map((m) => m.label) : SAAS_MODULES_LIST.map((m) => m.nome);
      const colCount = 3;
      const perCol = Math.ceil(Math.min(allLabels.length, 48) / colCount);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8.2);
      pdf.setTextColor(51, 65, 85);
      allLabels.slice(0, 48).forEach((lbl, idx) => {
        const col = Math.floor(idx / perCol);
        const row = idx % perCol;
        const x = 16 + col * 90;
        const y = 38 + row * 6.8;
        pdf.text(`• ${lbl.slice(0, 44)}`, x, y);
      });

      // Slide 24 · Segurança & LGPD
      const segSpec = FEATURE_SPECS.seguranca;
      pdf.addPage();
      drawHeader('24', 'Governança & Proteção', segSpec.headline);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(10);
      pdf.setTextColor(71, 85, 105);
      pdf.text(pdf.splitTextToSize(segSpec.lead, W - 32), 16, 36);
      segSpec.points.forEach((pt, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const x = 16 + col * 136;
        const y = 52 + row * 40;
        pdf.setFillColor(248, 250, 252);
        pdf.roundedRect(x, y, 129, 34, 2.5, 2.5, 'F');
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(10);
        pdf.setTextColor(15, 23, 42);
        pdf.text(pt.title, x + 5, y + 10);
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(8.8);
        pdf.setTextColor(71, 85, 105);
        pdf.text(pdf.splitTextToSize(pt.desc, 119), x + 5, y + 18);
      });

      // Slide 25 · Implantação & Suporte
      pdf.addPage();
      drawHeader('25', 'Jornada Sem Trauma', 'Implantação assistida em 4 passos simples');
      const steps = [
        ['01. Identidade Visual', 'Configuramos logo, cores, CNPJ, congregações e dados oficiais da igreja (White-label).'],
        ['02. Migração de Dados', 'Apoio na importação do rol de membros, departamentos e saldos iniciais sem retrabalho.'],
        ['03. Treinamento Prático', 'Manual interativo, videoaulas integradas e orientação para secretários e tesoureiros.'],
        ['04. Suporte Contínuo', 'Canal direto integrado na plataforma, atualizações automáticas e acompanhamento constante.']
      ];
      steps.forEach(([t, d], idx) => {
        const x = 16 + idx * 67;
        pdf.setFillColor(248, 250, 252);
        pdf.roundedRect(x, 46, 62, 82, 3, 3, 'F');
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(10.5);
        pdf.setTextColor(79, 70, 229);
        pdf.text(t, x + 5, 60);
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(8.8);
        pdf.setTextColor(51, 65, 85);
        pdf.text(pdf.splitTextToSize(d, 52), x + 5, 72);
      });

      // Slide 26 · Planos, Valores & Fechamento
      pdf.addPage();
      drawHeader(
        '26',
        'Investimento & Fechamento',
        `Planos e Valores (${billingCycle === 'anual' ? 'Ciclo Anual · 15% OFF' : 'Investimento Mensal'})`,
        true
      );
      planCards.forEach((p, idx) => {
        const x = 16 + idx * 90;
        pdf.setFillColor(p.highlighted ? 49 : 30, p.highlighted ? 46 : 41, p.highlighted ? 129 : 59);
        pdf.roundedRect(x, 38, 84, 88, 3, 3, 'F');
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(12);
        pdf.setTextColor(255, 255, 255);
        pdf.text(p.name, x + 6, 49);
        pdf.setFontSize(8);
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(199, 210, 254);
        pdf.text(pdf.splitTextToSize(p.audience, 72), x + 6, 56);

        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(18);
        pdf.setTextColor(255, 255, 255);
        pdf.text(`${formatBRL(p.effectivePrice)}/mês`, x + 6, 73);

        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(8.2);
        pdf.setTextColor(226, 232, 240);
        p.features.forEach((f, fIdx) => {
          pdf.text(pdf.splitTextToSize(`• ${f}`, 72), x + 6, 84 + fIdx * 10);
        });
      });

      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(9.5);
      pdf.setTextColor(165, 180, 252);
      pdf.text(
        `Contato Comercial: ${contactWhatsapp || 'WhatsApp'}  ·  ${contactEmail || 'E-mail'}  ·  ${contactSite || 'Site'}${
          pixKey ? `  ·  PIX Ativação: ${pixKey}` : ''
        }`,
        16,
        142
      );

      const safeChurch = targetChurchName.trim()
        ? `_${targetChurchName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_')}`
        : '';
      pdf.save(`apresentacao_comercial_26_slides_${(systemName || 'gipp').toLowerCase().replace(/\s+/g, '_')}${safeChurch}.pdf`);
      addToast?.('PDF completo com os 26 slides exportado com sucesso!', 'success');
    } catch (err) {
      console.error('Erro ao exportar PDF da apresentação:', err);
      addToast?.('Não foi possível gerar o PDF agora. Tente novamente.', 'error');
    } finally {
      setIsExportingPdf(false);
    }
  };

  /* ---------- RENDERIZADOR REUTILIZÁVEL DE SLIDES FUNCIONAIS (05–22 e 24) ---------- */
  const renderOfficialScreenForId = (id: string) => {
    switch (id) {
      case 'dashboard':
        return <ScreenDashboardExecutivo systemName={systemName} stats={liveStats} />;
      case 'secretaria':
        return <ScreenSecretariaMembros stats={liveStats} />;
      case 'carteirinhas':
        return <ScreenCarteirinhasCertificados systemName={systemName} />;
      case 'visitantes':
        return <ScreenVisitantesCrm />;
      case 'congregacoes':
        return <ScreenCongregacoesMapa stats={liveStats} />;
      case 'tesouraria':
        return <ScreenTesourariaLivroCaixa />;
      case 'pix_conciliacao':
        return <ScreenPixConciliacaoReal />;
      case 'carnes_tesoureiro':
        return <ScreenCarnesPortalTesoureiro />;
      case 'contabilidade_dp':
        return <ScreenContabilidadeDp />;
      case 'portal_membro':
        return <ScreenPortalMembroPwa systemName={systemName} />;
      case 'ministerios':
        return <ScreenMinisteriosEscalas />;
      case 'ebd_celulas':
        return <ScreenEbdCelulas stats={liveStats} />;
      case 'salinha_kids':
        return <ScreenSalinhaKids />;
      case 'ead_teologia':
        return <ScreenEadTeologiaBiblia />;
      case 'operacoes_loja':
        return <ScreenMissoesPatrimonioFrotasLoja />;
      case 'gipp_ia':
        return <ScreenGippIa />;
      case 'office_google':
        return <ScreenOfficeGoogleWorkspace />;
      case 'comunicacao_pastor':
        return <ScreenComunicacaoPortalPastor />;
      case 'seguranca':
        return <ScreenSegurancaAuditoriaLgpd />;
      default:
        return null;
    }
  };

  const renderFeatureSlide = (meta: SlideMeta, spec: FeatureSlideSpec) => {
    const textCol = (
      <div className="lg:col-span-5 flex flex-col justify-between gap-4 min-w-0">
        <div>
          <p className="text-xs font-semibold text-indigo-700 tracking-tight">
            {meta.number} <span aria-hidden="true">·</span> {meta.chapterLabel}{' '}
            <span aria-hidden="true">·</span> {meta.kicker}
          </p>
          <h2 className="text-2xl lg:text-[28px] font-bold text-slate-900 font-[Outfit] tracking-tight leading-[1.16] text-balance mt-2">
            {spec.headline}
          </h2>
          <p className="text-xs lg:text-[13.5px] text-slate-600 leading-relaxed mt-2.5">
            {spec.lead}
          </p>

          <div className="mt-4 space-y-2.5">
            {spec.points.map((pt, idx) => (
              <div
                key={pt.title}
                className="flex items-start gap-2.5 pb-2.5 border-b border-slate-100 last:border-0 last:pb-0"
              >
                <span className="text-[11px] font-bold text-indigo-700 font-mono tabular-nums mt-0.5 shrink-0">
                  0{idx + 1}.
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 leading-snug">{pt.title}</p>
                  <p className="text-[11.5px] text-slate-600 leading-snug mt-0.5">{pt.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10.5px] font-medium text-slate-500">{spec.impactLabel}</p>
            <p className="text-xs font-bold text-slate-900 truncate">{spec.impactValue}</p>
          </div>
          <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
        </div>
      </div>
    );

    const screenCol = (
      <div className="lg:col-span-7 min-h-[300px] lg:min-h-0 flex flex-col">
        <OfficialScreenFrame
          screenKey={spec.screenKey}
          windowTitle={spec.windowTitle}
          customImage={customScreens[spec.screenKey]}
          canEdit={!isFullscreen}
          onUploadCustom={handleUploadCustomScreen}
          onResetCustom={handleResetCustomScreen}
        >
          {renderOfficialScreenForId(spec.id)}
        </OfficialScreenFrame>
      </div>
    );

    return (
      <div className="h-full w-full bg-white text-slate-900 p-6 sm:p-8 lg:p-10 flex flex-col justify-between overflow-y-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 flex-1 items-stretch min-h-0">
          {spec.screenPosition === 'left' ? (
            <>
              {screenCol}
              {textCol}
            </>
          ) : (
            <>
              {textCol}
              {screenCol}
            </>
          )}
        </div>
      </div>
    );
  };

  /* ---------- RENDERIZADOR CENTRAL DE TODOS OS 26 SLIDES ---------- */
  const renderSlideContent = () => {
    const id = currentSlide.id;

    // Se for um dos 19 slides funcionais com tela oficial do sistema
    if (FEATURE_SPECS[id]) {
      return renderFeatureSlide(currentSlide, FEATURE_SPECS[id]);
    }

    switch (id) {
      /* === SLIDE 01 · CAPA INSTITUCIONAL === */
      case 'capa':
        return (
          <div className="relative h-full w-full bg-slate-950 text-white overflow-hidden flex flex-col justify-between p-6 sm:p-10 lg:p-12">
            {/* Imagem arquitetônica de fundo com scrim medido (contraste >= 4.5:1) */}
            {!coverImgErr && (
              <img
                src={COVER_HERO_IMG}
                alt="Interior arquitetônico contemporâneo de igreja"
                referrerPolicy="no-referrer"
                onError={() => setCoverImgErr(true)}
                className="absolute inset-0 w-full h-full object-cover opacity-35"
              />
            )}
            <div
              className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/90 to-slate-950/55"
              aria-hidden="true"
            />

            {/* Topo: Identidade oficial do sistema */}
            <div className="relative z-10 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <SystemLogoMark logo={systemLogo} name={systemName} size="lg" inverted />
                <div className="min-w-0">
                  <p className="text-lg font-bold tracking-tight text-white font-[Outfit] truncate">
                    {systemName}
                  </p>
                  <p className="text-xs text-slate-300 truncate">
                    {systemVersion || 'Plataforma SaaS de Gestão Eclesiástica'}
                  </p>
                </div>
              </div>
              <div className="hidden sm:flex items-center gap-2 text-xs text-slate-300 tabular-nums shrink-0">
                <span>Apresentação Oficial</span>
                <span aria-hidden="true">·</span>
                <span>26 Slides Executivos</span>
              </div>
            </div>

            {/* Centro: Headline editorial e proposta */}
            <div className="relative z-10 max-w-3xl my-auto py-6">
              {targetChurchName.trim() ? (
                <p className="text-xs sm:text-sm font-semibold text-indigo-300 mb-3">
                  Apresentação exclusiva preparada para {targetChurchName.trim()}
                </p>
              ) : (
                <p className="text-xs sm:text-sm font-semibold text-indigo-300 mb-3">
                  Ecossistema completo de administração, finanças reais, ensino e cuidado pastoral
                </p>
              )}

              <h1 className="text-3xl sm:text-4xl lg:text-[46px] font-bold font-[Outfit] tracking-tight leading-[1.08] text-white text-balance">
                Gestão eclesiástica moderna, transparente e integrada em um só lugar
              </h1>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed mt-4 max-w-2xl">
                {systemDescription ||
                  'Da secretaria ao PIX auditado em tempo real, do berçário ao Google Workspace e Inteligência Artificial: toda a rotina da sede e das congregações organizada na nuvem.'}
              </p>
            </div>

            {/* Rodapé: 4 métricas reais sem pills */}
            <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5 border-t border-white/15">
              <div>
                <p className="text-2xl font-bold text-white font-[Outfit] tabular-nums">
                  {totalModulosSistema}+
                </p>
                <p className="text-xs text-slate-300 mt-0.5">Módulos oficiais integrados</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-white font-[Outfit]">100% Nuvem</p>
                <p className="text-xs text-slate-300 mt-0.5">PC, tablet e celular (PWA)</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-white font-[Outfit]">PIX Real</p>
                <p className="text-xs text-slate-300 mt-0.5">Webhook & Conciliação OFX</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-white font-[Outfit] tabular-nums">
                  {tenantsCount > 0 ? `${tenantsCount} instâncias` : 'Multi-Filiais'}
                </p>
                <p className="text-xs text-slate-300 mt-0.5">Sede e congregações conectadas</p>
              </div>
            </div>
          </div>
        );

      /* === SLIDE 02 · CENÁRIO ATUAL VS TRANSFORMAÇÃO === */
      case 'cenario':
        return (
          <div className="h-full w-full bg-white text-slate-900 p-6 sm:p-8 lg:p-10 flex flex-col justify-between overflow-y-auto">
            <div>
              <p className="text-xs font-semibold text-indigo-700">
                02 <span aria-hidden="true">·</span> Visão & Engenharia <span aria-hidden="true">·</span> Diagnóstico & Transformação
              </p>
              <h2 className="text-2xl lg:text-3xl font-bold font-[Outfit] tracking-tight text-slate-900 text-balance mt-2 max-w-3xl">
                Por que igrejas em crescimento abandonam planilhas soltas e sistemas fragmentados
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 my-5 flex-1 items-stretch">
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-500">Cenário tradicional sem integração</p>
                  <h3 className="text-lg font-bold text-slate-900 font-[Outfit] mt-1">
                    Retrabalho, riscos financeiros e dados dispersos
                  </h3>
                  <ul className="mt-4 space-y-3 text-xs sm:text-[13px] text-slate-600">
                    {[
                      'Membros cadastrados em cadernos ou planilhas que se perdem a cada troca de diretoria.',
                      'Conferência manual de comprovantes PIX sujeita a falhas e prestação de contas demorada.',
                      'Falta de integração entre secretaria, tesouraria, EBD, células, salinha kids e congregações.',
                      'Gastos recorrentes com gráficas para boletins, carnês, certificados e carteirinhas.',
                      'Visitantes que frequentam o culto e nunca recebem um acompanhamento estruturado.'
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <span className="text-slate-400 font-bold mt-0.5 shrink-0">—</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <p className="text-xs text-slate-500 pt-4 mt-4 border-t border-slate-200">
                  Resultado: liderança sobrecarregada com burocracia em vez de cuidar de vidas.
                </p>
              </div>

              <div className="bg-slate-900 text-white border border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-semibold text-indigo-300">Com o ecossistema {systemName}</p>
                  <h3 className="text-lg font-bold text-white font-[Outfit] mt-1">
                    Uma única plataforma oficial para toda a igreja
                  </h3>
                  <ul className="mt-4 space-y-3 text-xs sm:text-[13px] text-slate-200">
                    {[
                      'Base centralizada em nuvem com histórico vitalício de membros, cargos, famílias e atas.',
                      'Auditoria PIX real via Webhook e OFX: nada entra no caixa validado sem confirmação bancária.',
                      'Portais sob medida para Pastor, Tesoureiro, Secretaria, Professores EBD e Membros no celular.',
                      'Emissão interna imediata de carteirinhas QR, certificados, boletins digitais e carnês.',
                      'Inteligência Artificial analítica, GIPP Office e Google Workspace nativos no mesmo painel.'
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <Check size={15} className="text-emerald-400 mt-0.5 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <p className="text-xs text-emerald-300 font-medium pt-4 mt-4 border-t border-white/10">
                  Resultado: transparência exemplar, economia operacional e foco total na missão pastoral.
                </p>
              </div>
            </div>
          </div>
        );

      /* === SLIDE 03 · DESENVOLVIMENTO & ENGENHARIA === */
      case 'engenharia':
        return (
          <div className="h-full w-full bg-white text-slate-900 p-6 sm:p-8 lg:p-10 flex flex-col justify-between overflow-y-auto">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 flex-1 items-stretch min-h-0">
              <div className="lg:col-span-7 flex flex-col justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-indigo-700">
                    03 <span aria-hidden="true">·</span> Visão & Engenharia <span aria-hidden="true">·</span> Desenvolvimento do Sistema
                  </p>
                  <h2 className="text-2xl lg:text-3xl font-bold font-[Outfit] tracking-tight text-slate-900 text-balance mt-2">
                    Como o {systemName} foi arquitetado para rodar com velocidade e segurança
                  </h2>
                  <p className="text-xs lg:text-[13.5px] text-slate-600 leading-relaxed mt-2">
                    Não é um template adaptado: foi engenheirado do zero especificamente para a realidade administrativa, financeira e ministerial das igrejas no Brasil.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 my-auto">
                  {[
                    {
                      icon: Cloud,
                      title: 'Nuvem Google Cloud & Firestore',
                      desc: 'Sincronização em tempo real com isolamento multi-tenant: cada igreja possui sua base dedicada e protegida.'
                    },
                    {
                      icon: Smartphone,
                      title: 'Tecnologia PWA Multiplataforma',
                      desc: 'Funciona no navegador e instala como aplicativo em Android, iPhone, tablets e computadores sem custo de loja.'
                    },
                    {
                      icon: Layers,
                      title: 'APIs Oficiais Reais',
                      desc: 'Integrações verdadeiras com PIX/OFX, Google Maps, Google Workspace (8 apps) e modelos avançados de IA.'
                    },
                    {
                      icon: Lock,
                      title: 'Criptografia, Backup & LGPD',
                      desc: 'Conexão HTTPS/TLS, controle de permissões por filial, auditoria imutável e redundância em nuvem.'
                    }
                  ].map((card) => {
                    const Icon = card.icon;
                    return (
                      <div key={card.title} className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                        <Icon size={17} className="text-indigo-700 mb-2" />
                        <p className="text-xs font-bold text-slate-900">{card.title}</p>
                        <p className="text-[11.5px] text-slate-600 leading-relaxed mt-1">{card.desc}</p>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 pt-3 border-t border-slate-200">
                  <span>Atualizações contínuas em nuvem</span>
                  <span aria-hidden="true">·</span>
                  <span>Sem servidor local para manter</span>
                  <span aria-hidden="true">·</span>
                  <span>Identidade visual personalizada (White-label)</span>
                </div>
              </div>

              <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 relative min-h-[260px]">
                {!cloudImgErr ? (
                  <img
                    src={CLOUD_ENG_IMG}
                    alt="Infraestrutura em nuvem e arquitetura moderna"
                    referrerPolicy="no-referrer"
                    onError={() => setCloudImgErr(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-6 text-slate-300">
                    <Cloud size={48} />
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-transparent p-5 text-white">
                  <p className="text-xs font-semibold text-indigo-300">Arquitetura Contínua</p>
                  <p className="text-sm font-bold font-[Outfit] mt-0.5">
                    Estabilidade para igrejas locais e grandes campos denominacionais
                  </p>
                </div>
              </div>
            </div>
          </div>
        );

      /* === SLIDE 04 · SOBRE O DESENVOLVEDOR === */
      case 'desenvolvedor':
        return (
          <div className="h-full w-full bg-white text-slate-900 p-6 sm:p-8 lg:p-10 flex flex-col justify-between overflow-y-auto">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 flex-1 items-center">
              {/* Retrato oficial do desenvolvedor */}
              <div className="lg:col-span-4 flex flex-col items-center lg:items-start">
                <div className="w-44 h-52 sm:w-52 sm:h-60 rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 flex items-center justify-center shrink-0">
                  {developerPhoto && !devPhotoErr ? (
                    <img
                      src={developerPhoto}
                      alt={developerName}
                      referrerPolicy="no-referrer"
                      onError={() => setDevPhotoErr(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="text-center p-6 text-white">
                      <p className="text-4xl font-bold font-[Outfit] tracking-tight">
                        {(developerName || 'PP')
                          .split(/\s+/)
                          .slice(0, 2)
                          .map((n) => n[0])
                          .join('')
                          .toUpperCase()}
                      </p>
                      <p className="text-xs text-slate-400 mt-2">Engenharia & Arquitetura</p>
                    </div>
                  )}
                </div>
                <div className="mt-4 text-center lg:text-left">
                  <p className="text-lg font-bold text-slate-900 font-[Outfit]">
                    {developerName || 'Responsável Técnico'}
                  </p>
                  <p className="text-xs text-indigo-700 font-semibold">
                    Idealizador & Arquiteto Principal do {systemName}
                  </p>
                </div>
              </div>

              {/* História, compromisso e canais oficiais */}
              <div className="lg:col-span-8 flex flex-col justify-between gap-5">
                <div>
                  <p className="text-xs font-semibold text-indigo-700">
                    04 <span aria-hidden="true">·</span> Visão & Engenharia <span aria-hidden="true">·</span> Liderança Técnica
                  </p>
                  <h2 className="text-2xl lg:text-3xl font-bold font-[Outfit] tracking-tight text-slate-900 text-balance mt-2">
                    Tecnologia criada por quem entende a rotina real da igreja
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed mt-3">
                    O {systemName} nasceu do propósito de colocar nas mãos de pastores, secretários e tesoureiros uma ferramenta de padrão corporativo, mas simples de usar por voluntários — unindo excelência técnica, seriedade contábil e respeito à missão da igreja.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  {[
                    {
                      title: 'Suporte Direto e Humano',
                      desc: 'Acompanhamento real com quem conhece o sistema por dentro, sem burocracia.'
                    },
                    {
                      title: 'Evolução Constante',
                      desc: 'Novas demandas das igrejas viram melhorias contínuas entregues na nuvem.'
                    },
                    {
                      title: 'Compromisso de Longo Prazo',
                      desc: 'Software documentado, registrado e preparado para acompanhar o crescimento da igreja.'
                    }
                  ].map((p) => (
                    <div key={p.title} className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                      <p className="text-xs font-bold text-slate-900">{p.title}</p>
                      <p className="text-[11.5px] text-slate-600 leading-relaxed mt-1">{p.desc}</p>
                    </div>
                  ))}
                </div>

                <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-700">
                  {contactWhatsapp && (
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <MessageCircle size={14} className="text-emerald-600" />
                      {contactWhatsapp}
                    </span>
                  )}
                  {contactEmail && (
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Mail size={14} className="text-indigo-600" />
                      {contactEmail}
                    </span>
                  )}
                  {contactSite && (
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Globe size={14} className="text-slate-600" />
                      {contactSite}
                    </span>
                  )}
                  {contactInstagram && (
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Instagram size={14} className="text-rose-600" />
                      {contactInstagram}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        );

      /* === SLIDE 23 · CATÁLOGO INTERATIVO DE TODOS OS MÓDULOS === */
      case 'catalogo':
        return (
          <div className="h-full w-full bg-white text-slate-900 p-6 sm:p-8 flex flex-col gap-4 overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 shrink-0">
              <div>
                <p className="text-xs font-semibold text-indigo-700">
                  23 <span aria-hidden="true">·</span> Ecossistema Completo <span aria-hidden="true">·</span>{' '}
                  <span className="tabular-nums">{totalModulosSistema}+ recursos cadastrados no sistema</span>
                </p>
                <h2 className="text-2xl font-bold font-[Outfit] tracking-tight text-slate-900 mt-1">
                  Explore ao vivo todos os módulos do {systemName}
                </h2>
              </div>

              <div className="relative w-full sm:w-64 shrink-0">
                <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  placeholder="Buscar módulo (ex: PIX, EBD, Ata...)"
                  className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-indigo-500 text-slate-900"
                />
              </div>
            </div>

            {/* Filtro interativo por categoria (botões funcionais) */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 shrink-0">
              {categories.map((cat) => {
                const active = catalogCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCatalogCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
              <span className="text-xs text-slate-400 ml-auto pl-2 tabular-nums whitespace-nowrap shrink-0">
                {filteredCatalog.length} exibidos
              </span>
            </div>

            {/* Grade limpa e rolável */}
            <div className="flex-1 min-h-0 overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 custom-scrollbar">
              {filteredCatalog.map((mod) => (
                <div
                  key={mod.id}
                  className="bg-slate-50/80 border border-slate-200 rounded-xl p-3.5 flex flex-col justify-between"
                >
                  <div>
                    <p className="text-[10.5px] font-medium text-indigo-700">{mod.categoria}</p>
                    <p className="text-xs font-bold text-slate-900 mt-0.5 leading-snug">{mod.nome}</p>
                    <p className="text-[11px] text-slate-600 mt-1.5 leading-relaxed line-clamp-2">
                      {mod.descricaoCurta}
                    </p>
                  </div>
                  <p className="text-[10.5px] text-slate-500 mt-2.5 pt-2 border-t border-slate-200/70 truncate">
                    Destaque: {mod.principaisDestaques[0]}
                  </p>
                </div>
              ))}
              {filteredCatalog.length === 0 && (
                <div className="col-span-full py-10 text-center text-sm text-slate-500">
                  Nenhum módulo encontrado para "{catalogSearch}". Limpe o filtro para ver o catálogo completo.
                </div>
              )}
            </div>
          </div>
        );

      /* === SLIDE 25 · IMPLANTAÇÃO ASSISTIDA, TREINAMENTO & SUPORTE === */
      case 'implantacao':
        return (
          <div className="h-full w-full bg-white text-slate-900 p-6 sm:p-8 lg:p-10 flex flex-col justify-between overflow-y-auto">
            <div>
              <p className="text-xs font-semibold text-indigo-700">
                25 <span aria-hidden="true">·</span> Segurança & Planos <span aria-hidden="true">·</span> Jornada Sem Trauma
              </p>
              <h2 className="text-2xl lg:text-3xl font-bold font-[Outfit] tracking-tight text-slate-900 text-balance mt-2 max-w-3xl">
                Implantação guiada em 4 passos: sua igreja operando rapidamente e sem dor de cabeça
              </h2>
              <p className="text-sm text-slate-600 mt-2 max-w-2xl">
                Sabemos que a maior dúvida da diretoria ao trocar de sistema é a adaptação da equipe. Por isso, estruturamos um roteiro assistido do primeiro dia ao uso diário.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 my-6">
              {[
                {
                  step: '01',
                  icon: Sparkles,
                  title: 'Personalização Visual',
                  time: 'Dia 1',
                  desc: 'Inserimos a logomarca, cores oficiais, CNPJ, sede, filiais e tela de login exclusiva da igreja (White-label).'
                },
                {
                  step: '02',
                  icon: Layers,
                  title: 'Migração & Setup',
                  time: 'Primeira semana',
                  desc: 'Organização inicial do rol de membros, centros de custo da tesouraria, departamentos e perfis de acesso.'
                },
                {
                  step: '03',
                  icon: BookOpen,
                  title: 'Treinamento da Equipe',
                  time: 'Integrado no app',
                  desc: 'Manual do Usuário passo a passo e videoaulas dentro do sistema para secretários, tesoureiros e líderes.'
                },
                {
                  step: '04',
                  icon: Headset,
                  title: 'Suporte & Evolução',
                  time: 'Contínuo',
                  desc: 'Canal de suporte integrado com o desenvolvedor, atualizações automáticas na nuvem e acompanhamento real.'
                }
              ].map((st) => {
                const Icon = st.icon;
                return (
                  <div
                    key={st.step}
                    className="bg-slate-50 border border-slate-200 rounded-2xl p-5 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold font-mono text-indigo-700 tabular-nums">
                          Passo {st.step}
                        </span>
                        <span className="text-[11px] text-slate-500">{st.time}</span>
                      </div>
                      <Icon size={20} className="text-slate-900 mt-4 mb-2.5" />
                      <h3 className="text-sm font-bold text-slate-900 font-[Outfit]">{st.title}</h3>
                      <p className="text-xs text-slate-600 leading-relaxed mt-2">{st.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="bg-slate-900 text-white rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Award size={22} className="text-indigo-300 shrink-0" />
                <div>
                  <p className="text-sm font-bold font-[Outfit]">
                    Sem fidelidade abusiva e sem custo escondido por membro cadastrado
                  </p>
                  <p className="text-xs text-slate-300 mt-0.5">
                    A igreja cresce em membros e filiais mantendo previsibilidade total de orçamento.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={goNext}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Ver Planos & Valores →
              </button>
            </div>
          </div>
        );

      /* === SLIDE 26 · PLANOS, VALORES & FECHAMENTO COMERCIAL === */
      case 'valores':
        return (
          <div className="h-full w-full bg-slate-950 text-white p-6 sm:p-8 lg:p-10 flex flex-col justify-between overflow-y-auto">
            {/* Cabeçalho + Toggle Mensal / Anual */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-indigo-300">
                  26 <span aria-hidden="true">·</span> Investimento & Fechamento Comercial
                </p>
                <h2 className="text-2xl lg:text-3xl font-bold font-[Outfit] tracking-tight text-white text-balance mt-1">
                  Escolha o plano ideal para o momento da sua igreja
                </h2>
              </div>

              <div className="inline-flex items-center p-1 bg-slate-900 border border-white/10 rounded-xl shrink-0 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setBillingCycle('mensal')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    billingCycle === 'mensal' ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Plano Mensal
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('anual')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    billingCycle === 'anual' ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Plano Anual (-15%)
                </button>
              </div>
            </div>

            {/* 3 Cards de Planos sincronizados com os valores reais do Painel SaaS */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 my-5 flex-1 items-stretch">
              {planCards.map((plan) => (
                <div
                  key={plan.key}
                  className={`rounded-2xl p-5 flex flex-col justify-between border ${
                    plan.highlighted
                      ? 'bg-indigo-950/70 border-indigo-400/60'
                      : 'bg-slate-900/90 border-white/10'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-base font-bold font-[Outfit] text-white">{plan.name}</p>
                      {plan.highlighted && (
                        <span className="text-[11px] font-semibold text-indigo-300">Mais escolhido</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-300 mt-1">{plan.audience}</p>

                    <div className="mt-4 pb-4 border-b border-white/10">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-3xl font-bold font-[Outfit] text-white tabular-nums">
                          {formatBRL(plan.effectivePrice)}
                        </span>
                        <span className="text-xs text-slate-400">/mês</span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
                        {billingCycle === 'anual'
                          ? `Economia anual de ${formatBRL((plan.monthlyPrice - plan.effectivePrice) * 12)} · ${plan.modulesCount} módulos`
                          : `Sem taxa de adesão · ${plan.modulesCount} módulos ativos`}
                      </p>
                    </div>

                    <ul className="mt-4 space-y-2.5 text-xs text-slate-200">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <Check size={14} className="text-emerald-400 mt-0.5 shrink-0" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-4 mt-4 border-t border-white/10 text-[11px] text-slate-300 flex items-center justify-between">
                    <span>Ativação imediata na nuvem</span>
                    <span className="font-semibold text-indigo-300">Suporte incluso</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Barra de Fechamento Comercial com contatos oficiais e Chave PIX */}
            <div className="bg-slate-900 border border-white/10 rounded-xl px-5 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <SystemLogoMark logo={systemLogo} name={systemName} size="sm" inverted />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">
                    Pronto para transformar a gestão {targetChurchName.trim() ? `da ${targetChurchName.trim()}` : 'da sua igreja'}?
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">
                    Fale agora com {developerName || 'nossa equipe'} para ativar o ambiente oficial hoje mesmo.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-200 shrink-0">
                {contactWhatsapp && (
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <MessageCircle size={13} className="text-emerald-400" />
                    {contactWhatsapp}
                  </span>
                )}
                {contactEmail && (
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Mail size={13} className="text-indigo-300" />
                    {contactEmail}
                  </span>
                )}
                {contactSite && (
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Globe size={13} className="text-slate-300" />
                    {contactSite}
                  </span>
                )}
                {pixKey && (
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-emerald-300">
                    <QrCode size={13} />
                    PIX: {pixKey}
                  </span>
                )}
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  /* ---------- PALCO DE APRESENTAÇÃO (INLINE OU FULLSCREEN PORTAL) ---------- */
  const presentationStage = (
    <div
      ref={stageRef}
      className={
        isFullscreen
          ? 'fixed inset-0 z-[10500] bg-slate-950 flex flex-col items-center justify-between p-4 sm:p-6 select-none'
          : 'flex flex-col space-y-4'
      }
    >
      {/* Barra discreta no modo Tela Cheia */}
      {isFullscreen && (
        <div className="w-full max-w-[1400px] flex items-center justify-between gap-4 pb-3 text-slate-300">
          <div className="flex items-center gap-3 min-w-0">
            <SystemLogoMark logo={systemLogo} name={systemName} size="sm" inverted />
            <span className="text-xs font-semibold text-white truncate">{systemName}</span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className="text-xs text-slate-400 truncate">
              {currentSlide.number} / {SLIDES.length} — {currentSlide.title}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowOverview(true)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/15 text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <LayoutGrid size={13} />
              Grade ({SLIDES.length})
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/15 text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Minimize2 size={13} />
              Sair da Tela Cheia
            </button>
          </div>
        </div>
      )}

      {/* Moldura Widescreen 16:9 do Slide */}
      <div
        className={`w-full ${
          isFullscreen ? 'max-w-[1400px] flex-1 min-h-0 flex items-center justify-center' : ''
        }`}
      >
        <div
          className={`w-full rounded-2xl overflow-hidden border shadow-xl transition-all ${
            currentSlide.theme === 'dark'
              ? 'border-slate-800 bg-slate-950'
              : 'border-slate-200 dark:border-slate-800 bg-white'
          } ${
            isFullscreen
              ? 'h-full max-h-[82vh] aspect-[16/9]'
              : 'min-h-[580px] lg:aspect-[16/9]'
          }`}
        >
          {renderSlideContent()}
        </div>
      </div>

      {/* Controles de Navegação Fluida + Barra de Progresso */}
      <div
        className={`w-full ${
          isFullscreen ? 'max-w-[1400px] mt-3' : ''
        } flex flex-col sm:flex-row items-center justify-between gap-3 px-1`}
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={goPrev}
            disabled={currentIndex === 0}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0 ${
              isFullscreen
                ? 'bg-slate-900 text-white border-white/10 hover:bg-slate-800'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <ChevronLeft size={15} />
            Anterior
          </button>

          <button
            type="button"
            onClick={goNext}
            disabled={currentIndex === SLIDES.length - 1}
            className="px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
          >
            Próximo Slide
            <ChevronRight size={15} />
          </button>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto sm:min-w-[280px]">
          <span
            className={`text-xs font-semibold tabular-nums whitespace-nowrap ${
              isFullscreen ? 'text-slate-300' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Slide {currentSlide.number} de {String(SLIDES.length).padStart(2, '0')}
          </span>
          <div
            className={`flex-1 h-1.5 rounded-full overflow-hidden ${
              isFullscreen ? 'bg-slate-800' : 'bg-slate-200 dark:bg-slate-800'
            }`}
          >
            <div
              className="h-full bg-indigo-600 transition-all duration-200"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span
            className={`text-xs tabular-nums ${
              isFullscreen ? 'text-slate-400' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {progressPct}%
          </span>
        </div>

        <div
          className={`hidden md:flex items-center gap-2 text-[11px] ${
            isFullscreen ? 'text-slate-400' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <span>Setas ← → navegam</span>
          <span aria-hidden="true">·</span>
          <span>Tecla F: tela cheia</span>
          <span aria-hidden="true">·</span>
          <span>Tecla G: grade</span>
        </div>
      </div>

      {/* Filmstrip de navegação rápida pelos 26 slides (com auto-scroll) */}
      {!isFullscreen && (
        <div className="pt-2">
          <div className="flex items-center gap-2 overflow-x-auto pb-2 custom-scrollbar">
            {SLIDES.map((s, idx) => {
              const active = idx === currentIndex;
              return (
                <button
                  key={s.id}
                  ref={(el) => {
                    filmstripRefs.current[idx] = el;
                  }}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  className={`shrink-0 w-48 text-left p-3 rounded-xl border transition-all cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900 dark:bg-indigo-600 dark:border-indigo-500'
                      : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                  }`}
                >
                  <p
                    className={`text-[10px] font-semibold tabular-nums truncate ${
                      active ? 'text-indigo-300 dark:text-indigo-100' : 'text-slate-400'
                    }`}
                  >
                    {s.number} · {s.chapterLabel}
                  </p>
                  <p className="text-xs font-bold truncate mt-0.5">{s.title}</p>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Barra do Apresentador */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white font-[Outfit] tracking-tight">
            Apresentação Comercial Completa ({SLIDES.length} Slides)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Deck executivo detalhado cobrindo todos os {totalModulosSistema}+ recursos do sistema · Dados e valores sincronizados com o painel SaaS.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Building2 size={14} className="absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={targetChurchName}
              onChange={(e) => setTargetChurchName(e.target.value)}
              placeholder="Personalizar p/ igreja visitada..."
              className="pl-8 pr-3 py-2 text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-indigo-500 text-slate-900 dark:text-slate-100 w-56"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowOverview(true)}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <LayoutGrid size={14} />
            Ver Grade ({SLIDES.length})
          </button>

          <button
            type="button"
            onClick={handleExportPdf}
            disabled={isExportingPdf}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {isExportingPdf ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
            {isExportingPdf ? 'Gerando PDF...' : 'Exportar PDF (26)'}
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-700 text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Maximize2 size={14} />
            Apresentar em Tela Cheia
          </button>
        </div>
      </div>

      {/* Palco Principal */}
      {isFullscreen && typeof document !== 'undefined'
        ? createPortal(presentationStage, document.body)
        : presentationStage}

      {/* Modal de Grade de Todos os 26 Slides com filtro por capítulo */}
      {showOverview &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[11000] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 sm:p-8"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowOverview(false);
            }}
          >
            <div className="w-full max-w-6xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
              <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
                <div>
                  <h4 className="text-base font-bold text-slate-900 dark:text-white font-[Outfit]">
                    Mapa Completo da Apresentação ({SLIDES.length} slides)
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Filtre por capítulo ou clique em qualquer slide para saltar instantaneamente.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowOverview(false)}
                  className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  aria-label="Fechar grade de slides"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Abas de capítulos */}
              <div className="px-6 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto shrink-0">
                {CHAPTERS.map((ch) => {
                  const active = overviewChapter === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setOverviewChapter(ch.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-slate-900 text-white dark:bg-indigo-600'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {ch.label}
                    </button>
                  );
                })}
              </div>

              <div className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 custom-scrollbar">
                {filteredOverviewSlides.map((s) => {
                  const realIdx = SLIDES.findIndex((item) => item.id === s.id);
                  const isCurrent = realIdx === currentIndex;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setCurrentIndex(realIdx);
                        setShowOverview(false);
                      }}
                      className={`text-left p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between min-h-[104px] ${
                        s.theme === 'dark'
                          ? isCurrent
                            ? 'bg-slate-950 text-white border-indigo-500 ring-2 ring-indigo-500/40'
                            : 'bg-slate-900 text-white border-slate-800 hover:border-indigo-400'
                          : isCurrent
                          ? 'bg-indigo-50/70 dark:bg-indigo-950/30 text-slate-900 dark:text-white border-indigo-500 ring-2 ring-indigo-500/30'
                          : 'bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-slate-100 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                      }`}
                    >
                      <span
                        className={`text-[10.5px] font-semibold tabular-nums ${
                          s.theme === 'dark' ? 'text-indigo-300' : 'text-indigo-700 dark:text-indigo-400'
                        }`}
                      >
                        {s.number} · {s.chapterLabel}
                      </span>
                      <p className="text-xs font-bold leading-snug mt-2">{s.title}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default SaasPresentationDeck;
