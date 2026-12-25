import React, { useState, useContext, useEffect, useMemo } from 'react';
import {
  User,
  Users,
  MapPin,
  Church,
  KeyRound,
  Camera,
  Upload,
  Trash2,
  Search,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  FileText,
  DollarSign,
  Calendar,
  CheckSquare,
  BookOpen,
  Globe,
  Package,
  Landmark,
  Truck,
  Building2,
  HeartHandshake,
  Share2,
  Plus,
  X,
  Paperclip,
  Loader2,
  Shield,
  Receipt,
} from 'lucide-react';
import { ChurchContext } from '../context/ChurchContext';
import {
  FormInput,
  FormSelect,
  formatCPF,
  isValidCPF,
  resizeImageAndCompress,
  getTodayDate,
} from '../utils/sharedHelpers';
import { DEFAULT_PORTAL_PERMISSIONS } from '../constants/portalPermissions';
import { InteractiveWindow } from './InteractiveWindow';
import {
  CATEGORIA_TIPO_OPTIONS,
  getActiveCategoryNames,
} from '../data/categoriasData';
import { LocationPickerMap } from './LocationPickerMap';
import { lookupBrazilianCep } from '../utils/churchLocationHelpers';

interface GenericModalProps {
  isOpen: boolean;
  onClose: () => void;
  type?: string | null;
  data?: Record<string, any>;
  setData?: (next: any) => void;
  onSave?: (e?: any) => void;
  title?: string;
  children?: React.ReactNode;
}

const CARGOS_ECLESIASTICOS = [
  'Membro',
  'Congregado',
  'Cooperador(a)',
  'Auxiliar',
  'Diácono',
  'Diaconisa',
  'Presbítero',
  'Evangelista',
  'Missionário(a)',
  'Pastor',
  'Pastora',
  'Pastor Presidente',
  'Pastor Auxiliar',
  'Líder',
  'Visitante',
];

const FUNCOES_ADMINISTRATIVAS = Object.keys(DEFAULT_PORTAL_PERMISSIONS);

const ESTADOS_BR = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS',
  'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC',
  'SP', 'SE', 'TO',
];

const CATEGORIAS_ENTRADA = [
  'Dízimo',
  'Oferta',
  'Oferta de Culto',
  'Oferta de Missões',
  'Oferta Especial',
  'Campanha',
  'Construção / Reforma',
  'Doação',
  'Eventos / Inscrições',
  'Cantina / Livraria',
  'Outros',
];

const CATEGORIAS_SAIDA = [
  'Energia / Água / Internet',
  'Aluguel / Condomínio',
  'Manutenção / Reforma',
  'Prebenda / Ajuda de Custo',
  'Salários / Encargos',
  'Missões',
  'Material de Limpeza / Expediente',
  'Equipamentos / Som / Mídia',
  'Eventos / Congressos',
  'Ação Social',
  'Impostos / Taxas / Contabilidade',
  'Transporte / Combustível',
  'Outros',
];

const FORMAS_PAGAMENTO = [
  'PIX',
  'Dinheiro',
  'Cartão Débito',
  'Cartão Crédito',
  'Transferência / TED',
  'Boleto',
  'Cheque',
  'Débito Automático',
];

const CATEGORIAS_PATRIMONIO = [
  'Mobiliário',
  'Som e Áudio',
  'Vídeo e Projeção',
  'Informática',
  'Instrumentos Musicais',
  'Climatização',
  'Eletrodomésticos / Cozinha',
  'Imóveis',
  'Veículos',
  'Ferramentas / Manutenção',
  'Outros',
];

const getModalMeta = (type: string, isEditing: boolean) => {
  const prefix = isEditing ? 'Editar' : 'Novo';
  switch (type) {
    case 'membro':
      return {
        title: isEditing ? 'Editar Cadastro de Membro' : 'Incluir Novo Membro',
        subtitle: 'Rol Oficial de Membros • Secretaria Eclesiástica',
        icon: Users,
        headerBg: 'from-indigo-600 via-indigo-700 to-slate-900',
        width: 820,
        height: 700,
      };
    case 'visitante':
      return {
        title: isEditing ? 'Editar Visitante' : 'Cadastrar Novo Visitante',
        subtitle: 'Recepção & Funil de Consolidação',
        icon: HeartHandshake,
        headerBg: 'from-rose-600 via-rose-700 to-slate-900',
        width: 700,
        height: 620,
      };
    case 'entrada':
    case 'fin_entrada_novo':
      return {
        title: isEditing ? 'Editar Entrada Financeira' : 'Nova Entrada (Receita)',
        subtitle: 'Tesouraria & Fluxo de Caixa',
        icon: DollarSign,
        headerBg: 'from-emerald-600 via-emerald-700 to-slate-900',
        width: 720,
        height: 640,
      };
    case 'saida':
    case 'fin_saida_novo':
    case 'gestao_despesa':
      return {
        title: isEditing ? 'Editar Despesa / Saída' : 'Nova Despesa (Saída)',
        subtitle: 'Tesouraria & Contas a Pagar',
        icon: DollarSign,
        headerBg: 'from-rose-600 via-rose-700 to-slate-900',
        width: 720,
        height: 660,
      };
    case 'missoes_financeiro':
      return {
        title: isEditing ? 'Editar Lançamento de Missões' : 'Novo Lançamento — Missões',
        subtitle: 'Caixa Missionário',
        icon: Globe,
        headerBg: 'from-rose-600 via-indigo-700 to-slate-900',
        width: 700,
        height: 620,
      };
    case 'carne':
    case 'carne_novo':
      return {
        title: isEditing ? 'Editar Carnê' : 'Gerar Novo Carnê',
        subtitle: 'Campanhas, Dízimos e Parcelas',
        icon: Receipt,
        headerBg: 'from-indigo-600 via-blue-700 to-slate-900',
        width: 680,
        height: 580,
      };
    case 'congregacao':
      return {
        title: isEditing ? 'Editar Congregação / Filial' : 'Nova Congregação / Filial',
        subtitle: 'Estrutura Eclesiástica',
        icon: Building2,
        headerBg: 'from-indigo-600 via-slate-700 to-slate-900',
        width: 720,
        height: 640,
      };
    case 'celula':
      return {
        title: isEditing ? 'Editar Célula' : 'Nova Célula / Pequeno Grupo',
        subtitle: 'Gestão de Células',
        icon: Share2,
        headerBg: 'from-purple-600 via-indigo-700 to-slate-900',
        width: 700,
        height: 600,
      };
    case 'celula_membro':
      return {
        title: 'Vincular Integrante à Célula',
        subtitle: 'Membros & Visitantes da Célula',
        icon: Users,
        headerBg: 'from-purple-600 via-indigo-700 to-slate-900',
        width: 620,
        height: 500,
      };
    case 'celula_evento':
      return {
        title: 'Agendar Evento da Célula',
        subtitle: 'Programações & Reuniões',
        icon: Calendar,
        headerBg: 'from-purple-600 via-indigo-700 to-slate-900',
        width: 640,
        height: 540,
      };
    case 'celula_relatorio':
      return {
        title: isEditing ? 'Editar Relatório de Célula' : 'Novo Relatório de Célula',
        subtitle: 'Acompanhamento Semanal',
        icon: FileText,
        headerBg: 'from-purple-600 via-indigo-700 to-slate-900',
        width: 700,
        height: 620,
      };
    case 'ministerio':
    case 'departamento':
      return {
        title: isEditing ? 'Editar Ministério / Departamento' : 'Novo Ministério / Departamento',
        subtitle: 'Departamentos & Equipes',
        icon: Users,
        headerBg: 'from-indigo-600 via-blue-700 to-slate-900',
        width: 680,
        height: 560,
      };
    case 'ministerio_membro':
      return {
        title: 'Adicionar Integrante ao Ministério',
        subtitle: 'Escala & Equipes',
        icon: Users,
        headerBg: 'from-indigo-600 via-blue-700 to-slate-900',
        width: 620,
        height: 480,
      };
    case 'ministerio_evento':
      return {
        title: 'Novo Evento do Ministério',
        subtitle: 'Agenda Ministerial',
        icon: Calendar,
        headerBg: 'from-indigo-600 via-blue-700 to-slate-900',
        width: 620,
        height: 500,
      };
    case 'agenda':
      return {
        title: isEditing ? 'Editar Evento da Agenda' : 'Novo Evento na Agenda',
        subtitle: 'Calendário Oficial da Igreja',
        icon: Calendar,
        headerBg: 'from-indigo-600 via-blue-700 to-slate-900',
        width: 720,
        height: 640,
      };
    case 'tarefa':
      return {
        title: isEditing ? 'Editar Tarefa / Escala' : 'Nova Tarefa / Escala',
        subtitle: 'Gestão Ágil & Escalas Ministeriais',
        icon: CheckSquare,
        headerBg: 'from-indigo-600 via-slate-700 to-slate-900',
        width: 760,
        height: 680,
      };
    case 'ebd_turma':
      return {
        title: isEditing ? 'Editar Classe / Turma EBD' : 'Nova Classe / Turma EBD',
        subtitle: 'Escola Bíblica Dominical',
        icon: BookOpen,
        headerBg: 'from-blue-600 via-indigo-700 to-slate-900',
        width: 700,
        height: 600,
      };
    case 'ebd_aluno':
      return {
        title: isEditing ? 'Editar Matrícula de Aluno' : 'Matricular Novo Aluno EBD',
        subtitle: 'Escola Bíblica Dominical',
        icon: BookOpen,
        headerBg: 'from-blue-600 via-indigo-700 to-slate-900',
        width: 680,
        height: 580,
      };
    case 'ebd_licao':
      return {
        title: isEditing ? 'Editar Lição / Revista EBD' : 'Nova Lição / Revista EBD',
        subtitle: 'Currículo & Subsídios EBD',
        icon: BookOpen,
        headerBg: 'from-blue-600 via-indigo-700 to-slate-900',
        width: 820,
        height: 700,
      };
    case 'ebd_escala':
      return {
        title: isEditing ? 'Editar Escala EBD' : 'Nova Escala de Professor EBD',
        subtitle: 'Escola Bíblica Dominical',
        icon: Calendar,
        headerBg: 'from-blue-600 via-indigo-700 to-slate-900',
        width: 640,
        height: 520,
      };
    case 'missionario':
      return {
        title: isEditing ? 'Editar Missionário' : 'Cadastrar Novo Missionário',
        subtitle: 'Departamento de Missões',
        icon: Globe,
        headerBg: 'from-teal-600 via-indigo-700 to-slate-900',
        width: 780,
        height: 680,
      };
    case 'agencia_missoes':
      return {
        title: isEditing ? 'Editar Agência Missionária' : 'Nova Agência Missionária',
        subtitle: 'Departamento de Missões',
        icon: Globe,
        headerBg: 'from-teal-600 via-indigo-700 to-slate-900',
        width: 760,
        height: 660,
      };
    case 'missoes_colaborador':
      return {
        title: isEditing ? 'Editar Colaborador / Parceiro' : 'Novo Colaborador de Missões',
        subtitle: 'Mantenedores & Intercessores',
        icon: HeartHandshake,
        headerBg: 'from-teal-600 via-indigo-700 to-slate-900',
        width: 760,
        height: 660,
      };
    case 'missoes_agenda':
      return {
        title: isEditing ? 'Editar Compromisso de Missões' : 'Novo Registro na Agenda Missionária',
        subtitle: 'Departamento de Missões',
        icon: Calendar,
        headerBg: 'from-teal-600 via-indigo-700 to-slate-900',
        width: 740,
        height: 640,
      };
    case 'centro_custo':
      return {
        title: isEditing ? 'Editar Centro de Custo' : 'Novo Centro de Custo',
        subtitle: 'Utilitários Financeiros',
        icon: Landmark,
        headerBg: 'from-indigo-600 via-slate-700 to-slate-900',
        width: 640,
        height: 540,
      };
    case 'categoria':
      return {
        title: isEditing ? 'Editar Categoria' : 'Nova Categoria',
        subtitle: 'Utilitários • Plano de Categorias do Sistema',
        icon: FileText,
        headerBg: 'from-indigo-600 via-slate-700 to-slate-900',
        width: 660,
        height: 560,
      };
    case 'fornecedor':
      return {
        title: isEditing ? 'Editar Fornecedor' : 'Novo Fornecedor',
        subtitle: 'Utilitários Financeiros',
        icon: Truck,
        headerBg: 'from-indigo-600 via-slate-700 to-slate-900',
        width: 700,
        height: 620,
      };
    case 'patrimonio':
      return {
        title: isEditing ? 'Editar Bem Patrimonial' : 'Cadastrar Bem no Patrimônio',
        subtitle: 'Inventário & Controle de Ativos',
        icon: Package,
        headerBg: 'from-indigo-600 via-slate-700 to-slate-900',
        width: 760,
        height: 660,
      };
    case 'usuario':
      return {
        title: isEditing ? 'Editar Operador / Usuário' : 'Novo Operador / Usuário',
        subtitle: 'Controle de Acesso',
        icon: Shield,
        headerBg: 'from-indigo-600 via-slate-800 to-slate-900',
        width: 680,
        height: 600,
      };
    default:
      return {
        title: `${prefix} ${(type || 'Registro').replace(/_/g, ' ')}`,
        subtitle: 'Formulário do Sistema GIPP',
        icon: FileText,
        headerBg: 'from-indigo-600 via-slate-700 to-slate-900',
        width: 700,
        height: 600,
      };
  }
};

export const GenericModal: React.FC<GenericModalProps> = ({
  isOpen,
  onClose,
  type = '',
  data: rawData = {},
  setData,
  onSave,
  title,
  children,
}) => {
  const data: Record<string, any> = rawData || {};
  const ctx = useContext(ChurchContext) as any;
  const db = ctx?.db || {};
  const addToast = ctx?.addToast;

  const modalType = type || '';
  const isEditing = Boolean(data && data.id);

  // Local UI state for tabbed member form, CEP lookup, password reveal, team builder
  const [memberTab, setMemberTab] = useState<'pessoal' | 'endereco' | 'eclesiastico' | 'portal'>('pessoal');
  const [loadingCep, setLoadingCep] = useState(false);
  const [showPortalPass, setShowPortalPass] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedTeamMemberId, setSelectedTeamMemberId] = useState('');
  const [selectedTeamRole, setSelectedTeamRole] = useState('');

  // Reset tab whenever a different modal opens
  useEffect(() => {
    if (isOpen) {
      setMemberTab('pessoal');
      setShowPortalPass(false);
      setSelectedTeamMemberId('');
      setSelectedTeamRole('');
    }
  }, [isOpen, modalType, data?.id]);

  const isDataEmpty = !data || Object.keys(data).length === 0;

  // Apply sensible defaults for brand-new records without clobbering existing values
  useEffect(() => {
    if (!isOpen || !setData || !modalType) return;
    const patch: Record<string, any> = {};

    if (modalType === 'membro') {
      if (!data.status) patch.status = 'Ativo';
      if (!data.cargo) patch.cargo = 'Membro';
      if (!data.congregacao_id) patch.congregacao_id = 'sede';
      if (!data.funcao_administrativa) patch.funcao_administrativa = 'NENHUMA';
      if (!data.procedencia) patch.procedencia = 'batismo';
      if (!data.nacionalidade) patch.nacionalidade = 'BRASILEIRA';
    } else if (modalType === 'visitante') {
      if (!data.status) patch.status = '1ª Visita';
      if (!data.data_visita) patch.data_visita = getTodayDate();
      if (!data.congregacao_id) patch.congregacao_id = 'sede';
    } else if (modalType === 'entrada' || modalType === 'fin_entrada_novo') {
      if (!data.tipo) patch.tipo = 'entrada';
      if (!data.status) patch.status = 'pago';
      if (!data.data_competencia) patch.data_competencia = getTodayDate();
      if (!data.forma_pagamento) patch.forma_pagamento = 'PIX';
      if (!data.categoria) patch.categoria = 'Dízimo';
      if (!data.congregacao_id) patch.congregacao_id = 'sede';
    } else if (modalType === 'saida' || modalType === 'fin_saida_novo' || modalType === 'gestao_despesa') {
      if (!data.tipo) patch.tipo = 'saida';
      if (!data.status) patch.status = 'pendente';
      if (!data.data_vencimento) patch.data_vencimento = getTodayDate();
      if (!data.data_competencia) patch.data_competencia = getTodayDate();
      if (!data.forma_pagamento) patch.forma_pagamento = 'PIX';
      if (!data.congregacao_id) patch.congregacao_id = 'sede';
    } else if (modalType === 'missoes_financeiro') {
      if (!data.tipo) patch.tipo = 'entrada';
      if (!data.categoria) patch.categoria = 'Missões';
      if (!data.data_competencia) patch.data_competencia = getTodayDate();
      if (!data.status) patch.status = 'pago';
      if (!data.forma_pagamento) patch.forma_pagamento = 'PIX';
      if (!data.congregacao_id) patch.congregacao_id = 'sede';
    } else if (modalType === 'carne' || modalType === 'carne_novo') {
      if (!data.qtd_parcelas) patch.qtd_parcelas = 12;
      if (!data.primeiro_vencimento) patch.primeiro_vencimento = getTodayDate();
      if (!data.congregacao_id) patch.congregacao_id = 'sede';
    } else if (modalType === 'agenda') {
      if (!data.data) patch.data = getTodayDate();
      if (!data.hora) patch.hora = '19:30';
      if (!data.categoria) patch.categoria = 'Culto';
      if (!data.congregacao_id) patch.congregacao_id = 'sede';
    } else if (modalType === 'tarefa') {
      if (!data.data) patch.data = getTodayDate();
      if (!data.status) patch.status = 'Pendente';
      if (!data.categoria) patch.categoria = 'Secretaria';
      if (data.progresso === undefined) patch.progresso = 0;
      if (!data.congregacao_id) patch.congregacao_id = 'sede';
    } else if (modalType === 'celula_membro') {
      if (!data.tipo_integrante) patch.tipo_integrante = 'membro';
      if (!data.funcao) patch.funcao = 'Membro';
    } else if (modalType === 'celula_evento' || modalType === 'ministerio_evento') {
      if (!data.data) patch.data = getTodayDate();
      if (!data.hora) patch.hora = '19:30';
    } else if (modalType === 'celula_relatorio') {
      if (!data.data) patch.data = getTodayDate();
    } else if (modalType === 'patrimonio') {
      if (!data.estado) patch.estado = 'Bom';
      if (!data.categoria) patch.categoria = 'Som e Áudio';
      if (!data.congregacao_id) patch.congregacao_id = 'sede';
    } else if (modalType === 'fornecedor') {
      if (!data.status) patch.status = 'Ativo';
    } else if (modalType === 'categoria') {
      if (!data.tipo) patch.tipo = 'entrada';
      if (!data.status) patch.status = 'Ativo';
    } else if (modalType === 'missionario') {
      if (!data.status) patch.status = 'No Campo';
      if (!data.congregacao_id) patch.congregacao_id = 'sede';
    } else if (modalType === 'missoes_colaborador') {
      if (!data.tipo_pessoa) patch.tipo_pessoa = 'pf';
      if (!data.tipo) patch.tipo = 'Financeiro';
    } else if (modalType === 'missoes_agenda') {
      if (!data.data) patch.data = getTodayDate();
      if (!data.status) patch.status = 'Pendente';
      if (!data.tipo) patch.tipo = 'Reunião';
    } else if (modalType === 'ebd_aluno' || modalType === 'ebd_turma' || modalType === 'congregacao' || modalType === 'celula' || modalType === 'ministerio' || modalType === 'departamento') {
      if (!data.status) patch.status = 'Ativo';
      if (modalType !== 'congregacao' && !data.congregacao_id) patch.congregacao_id = 'sede';
    }

    if (Object.keys(patch).length > 0) {
      setData((prev: any) => ({ ...patch, ...(prev || {}) }));
    }
  }, [isOpen, modalType, isDataEmpty]);

  const membrosOptions = useMemo(() => {
    const list = Array.isArray(db.membros) ? db.membros : [];
    return [...list]
      .filter((m: any) => !m.deleted)
      .sort((a: any, b: any) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR', { sensitivity: 'base' }))
      .map((m: any) => ({ value: m.id, label: m.nome || 'Sem nome' }));
  }, [db.membros]);

  const visitantesOptions = useMemo(() => {
    const list = Array.isArray(db.visitantes) ? db.visitantes : [];
    return [...list]
      .filter((v: any) => !v.deleted)
      .sort((a: any, b: any) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR', { sensitivity: 'base' }))
      .map((v: any) => ({ value: v.id, label: v.nome || 'Sem nome' }));
  }, [db.visitantes]);

  const congregacoesOptions = useMemo(() => {
    const list = Array.isArray(db.congregacoes) ? db.congregacoes : [];
    return [
      { value: 'sede', label: 'Sede Principal' },
      ...list.filter((c: any) => !c.deleted).map((c: any) => ({ value: c.id, label: c.nome || 'Congregação' })),
    ];
  }, [db.congregacoes]);

  const celulasOptions = useMemo(() => {
    const list = Array.isArray(db.celulas) ? db.celulas : [];
    return list.filter((c: any) => !c.deleted).map((c: any) => ({ value: c.id, label: c.nome || 'Célula' }));
  }, [db.celulas]);

  const departamentosOptions = useMemo(() => {
    const list = Array.isArray(db.departamentos) ? db.departamentos : [];
    return list.filter((d: any) => !d.deleted).map((d: any) => ({ value: d.id, label: d.nome || 'Ministério' }));
  }, [db.departamentos]);

  const fornecedoresOptions = useMemo(() => {
    const list = Array.isArray(db.fornecedores) ? db.fornecedores : [];
    return list.filter((f: any) => !f.deleted).map((f: any) => ({ value: f.id, label: f.nome || 'Fornecedor' }));
  }, [db.fornecedores]);

  const centroCustoOptions = useMemo(() => {
    const list = Array.isArray(db.centro_custo) ? db.centro_custo : [];
    return list.filter((cc: any) => !cc.deleted).map((cc: any) => ({ value: cc.id, label: cc.nome || 'Centro de Custo' }));
  }, [db.centro_custo]);

  const ebdTurmasOptions = useMemo(() => {
    const list = Array.isArray(db.ebd?.turmas) ? db.ebd.turmas : [];
    return list.filter((t: any) => !t.deleted).map((t: any) => ({ value: t.id, label: t.nome || 'Turma' }));
  }, [db.ebd?.turmas]);

  if (!isOpen) return null;

  const meta = getModalMeta(modalType, isEditing);

  const updateField = (key: string, val: any) => {
    if (!setData) return;
    setData((prev: any) => ({ ...(prev || {}), [key]: val }));
  };

  const updateFields = (patch: Record<string, any>) => {
    if (!setData) return;
    setData((prev: any) => ({ ...(prev || {}), ...patch }));
  };

  const handleImageUpload = (field: string, maxW = 400, maxH = 400) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      addToast?.('O arquivo deve ter no máximo 10MB.', 'error');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const raw = ev.target?.result as string;
        if (!raw) return;
        if (file.type.startsWith('image/')) {
          const targetW = field === 'foto_fachada' ? Math.min(maxW, 760) : maxW;
          const targetH = field === 'foto_fachada' ? Math.min(maxH, 480) : maxH;
          const compressed = await resizeImageAndCompress(raw, targetW, targetH, 0.72);
          updateField(field, compressed);
          if (field === 'foto_fachada') {
            addToast?.('Foto da fachada carregada! Clique em Salvar para confirmar.', 'success');
          }
        } else {
          updateField(field, raw);
        }
      } catch {
        addToast?.('Erro ao processar o arquivo selecionado.', 'error');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleBuscarCep = async () => {
    const cleanCep = String(data.cep || '').replace(/\D/g, '');
    if (cleanCep.length !== 8) {
      addToast?.('Informe um CEP válido com 8 dígitos.', 'warning');
      return;
    }
    setLoadingCep(true);
    try {
      const res = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`);
      const json = await res.json();
      if (json.erro) {
        addToast?.('CEP não encontrado.', 'warning');
      } else {
        updateFields({
          endereco: (json.logradouro || data.endereco || '').toUpperCase(),
          bairro: (json.bairro || data.bairro || '').toUpperCase(),
          cidade: (json.localidade || data.cidade || '').toUpperCase(),
          uf: (json.uf || data.uf || '').toUpperCase(),
        });
        addToast?.('Endereço preenchido automaticamente pelo CEP!', 'success');
      }
    } catch {
      addToast?.('Não foi possível consultar o CEP no momento.', 'error');
    } finally {
      setLoadingCep(false);
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!onSave) return;

    // Client-side guardrails to prevent empty/invalid saves
    if (modalType === 'membro') {
      if (!String(data.nome || '').trim()) {
        setMemberTab('pessoal');
        addToast?.('Por favor, preencha o Nome Completo do membro.', 'warning');
        return;
      }
      if (data.cpf && String(data.cpf).replace(/\D/g, '').length > 0 && !isValidCPF(data.cpf)) {
        setMemberTab('pessoal');
        addToast?.('O CPF informado é inválido. Verifique os dígitos ou deixe em branco.', 'error');
        return;
      }
    } else if (modalType === 'visitante' && !String(data.nome || '').trim()) {
      addToast?.('Informe o nome do visitante.', 'warning');
      return;
    } else if (
      (modalType === 'entrada' ||
        modalType === 'fin_entrada_novo' ||
        modalType === 'saida' ||
        modalType === 'fin_saida_novo' ||
        modalType === 'gestao_despesa' ||
        modalType === 'missoes_financeiro') &&
      (!String(data.descricao || '').trim() || !data.valor)
    ) {
      addToast?.('Preencha a descrição e o valor do lançamento.', 'warning');
      return;
    } else if ((modalType === 'carne' || modalType === 'carne_novo') && (!String(data.titulo || '').trim() || !data.valor_total)) {
      addToast?.('Preencha o título da campanha e o valor total do carnê.', 'warning');
      return;
    } else if (modalType === 'tarefa' && !String(data.descricao || '').trim()) {
      addToast?.('Informe a descrição da tarefa.', 'warning');
      return;
    } else if (modalType === 'agenda' && !String(data.titulo || '').trim()) {
      addToast?.('Informe o título do evento.', 'warning');
      return;
    } else if (modalType === 'patrimonio' && !String(data.nome || '').trim()) {
      addToast?.('Informe o nome do bem patrimonial.', 'warning');
      return;
    }

    setIsSaving(true);
    try {
      await Promise.resolve(onSave(e));
    } finally {
      setIsSaving(false);
    }
  };

  // Helper to toggle multi-role funcoes_administrativas for members
  const currentFuncoesList: string[] = Array.isArray(data.funcoes_administrativas)
    ? data.funcoes_administrativas
    : data.funcao_administrativa && data.funcao_administrativa !== 'NENHUMA'
    ? String(data.funcao_administrativa)
        .split(/[,/|;]+/)
        .map((s) => s.trim().toUpperCase())
        .filter((s) => s && s !== 'NENHUMA')
    : [];

  const toggleFuncaoAdicional = (role: string) => {
    const exists = currentFuncoesList.includes(role);
    const nextList = exists
      ? currentFuncoesList.filter((r) => r !== role)
      : [...currentFuncoesList, role];
    updateFields({
      funcoes_administrativas: nextList,
      funcao_administrativa: nextList.length > 0 ? nextList[0] : 'NENHUMA',
    });
  };

  // Team builder helper for `tarefa` and `missoes_agenda`
  const renderEquipeBuilder = () => {
    const equipe: any[] = Array.isArray(data.equipe) ? data.equipe : [];
    const handleAddToEquipe = () => {
      if (!selectedTeamMemberId) return;
      const member = (db.membros || []).find((m: any) => m.id === selectedTeamMemberId);
      if (!member) return;
      if (equipe.some((e) => e.id === member.id)) {
        addToast?.('Este membro já está na equipe.', 'info');
        return;
      }
      updateField('equipe', [
        ...equipe,
        {
          id: member.id,
          nome: member.nome,
          telefone: member.telefone || '',
          funcao_escala: (selectedTeamRole || 'INTEGRANTE').toUpperCase(),
          status_presenca: 'pendente',
        },
      ]);
      setSelectedTeamMemberId('');
      setSelectedTeamRole('');
    };

    const handleRemoveFromEquipe = (idx: number) => {
      updateField(
        'equipe',
        equipe.filter((_, i) => i !== idx)
      );
    };

    return (
      <div className="mt-2 p-4 rounded-xl border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900/70 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-600 dark:text-slate-300">
            Equipe Escalada ({equipe.length})
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
          <div className="sm:col-span-6">
            <FormSelect
              label="Membro"
              value={selectedTeamMemberId}
              onChange={setSelectedTeamMemberId}
              options={membrosOptions}
              className="!mb-0"
            />
          </div>
          <div className="sm:col-span-4">
            <FormInput
              label="Função na Escala"
              value={selectedTeamRole}
              onChange={setSelectedTeamRole}
              placeholder="Ex: Recepção, Som"
              className="!mb-0"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="button"
              onClick={handleAddToEquipe}
              className="w-full py-2.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer transition-colors"
            >
              <Plus size={14} /> Add
            </button>
          </div>
        </div>
        {equipe.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {equipe.map((m, idx) => (
              <span
                key={`${m.id || idx}`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-800 text-xs font-semibold text-indigo-700 dark:text-indigo-300"
              >
                <span>{m.nome}</span>
                {m.funcao_escala && (
                  <span className="text-[10px] text-indigo-500 dark:text-indigo-400">· {m.funcao_escala}</span>
                )}
                <button
                  type="button"
                  onClick={() => handleRemoveFromEquipe(idx)}
                  className="text-indigo-400 hover:text-rose-600 cursor-pointer ml-0.5"
                >
                  <X size={12} />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>
    );
  };

  // Financial support block shared by missionario / agencia_missoes / missoes_colaborador
  const renderApoioFinanceiroBlock = (labelPrefix = 'Ajuda Financeira Programada') => (
    <div className="p-4 rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-emerald-50/40 dark:bg-emerald-950/20 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider">
          {labelPrefix}
        </span>
        <select
          value={data.ajuda_financeira_ativa || 'nao'}
          onChange={(e) => updateField('ajuda_financeira_ativa', e.target.value)}
          className="px-3 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100"
        >
          <option value="nao">Desativado</option>
          <option value="sim">Ativar Lançamento Automático</option>
        </select>
      </div>
      {data.ajuda_financeira_ativa === 'sim' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <FormInput
            label="Valor (R$)"
            type="number"
            step="0.01"
            value={data.ajuda_financeira_valor}
            onChange={(v: any) => updateField('ajuda_financeira_valor', v)}
            placeholder="0.00"
            className="!mb-0"
          />
          <FormSelect
            label="Periodicidade"
            value={data.ajuda_financeira_periodo || 'Mensal'}
            onChange={(v: any) => updateField('ajuda_financeira_periodo', v)}
            options={['Mensal', 'Trimestral', 'Semestral', 'Anual', 'Único']}
            className="!mb-0"
          />
          <FormInput
            label="1º Vencimento"
            type="date"
            value={data.ajuda_financeira_vencimento}
            onChange={(v: any) => updateField('ajuda_financeira_vencimento', v)}
            className="!mb-0"
          />
          <FormInput
            label="Qtd. Parcelas"
            type="number"
            min="1"
            max="60"
            value={data.ajuda_financeira_qtd || '12'}
            onChange={(v: any) => updateField('ajuda_financeira_qtd', v)}
            className="!mb-0"
          />
        </div>
      )}
    </div>
  );

  // Attachment uploader block (comprovante / carta_recomendacao / capa / imagem)
  const renderFileUploadBox = (
    field: string,
    label: string,
    accept = 'image/*,application/pdf',
    isImagePreview = false
  ) => (
    <div className="p-3.5 rounded-xl border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900/80 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        {isImagePreview && data[field] ? (
          <img
            src={data[field]}
            alt={label}
            className="w-12 h-12 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
          />
        ) : (
          <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 flex items-center justify-center shrink-0">
            <Paperclip size={18} />
          </div>
        )}
        <div className="min-w-0">
          <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">{label}</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {data[field] ? 'Arquivo anexado com sucesso' : 'Nenhum arquivo selecionado (imagem ou PDF)'}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 text-xs font-semibold border border-indigo-200/80 dark:border-indigo-800 cursor-pointer transition-colors">
          <Upload size={14} />
          {data[field] ? 'Trocar' : 'Anexar'}
          <input
            type="file"
            accept={accept}
            className="hidden"
            onChange={handleImageUpload(field, 900, 900)}
          />
        </label>
        {data[field] && (
          <button
            type="button"
            onClick={() => updateField(field, '')}
            className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 border border-rose-200/80 dark:border-rose-800/60 cursor-pointer transition-colors"
            title="Remover anexo"
          >
            <Trash2 size={14} />
          </button>
        )}
      </div>
    </div>
  );

  // ============================================================================
  // RENDERERS BY MODAL TYPE
  // ============================================================================
  const renderFormBody = () => {
    if (children) return children;

    // 1. MEMBRO (COMPLETO EM 4 ABAS)
    if (modalType === 'membro') {
      const cpfClean = String(data.cpf || '').replace(/\D/g, '');
      const cpfStatus =
        cpfClean.length === 0 ? 'empty' : cpfClean.length === 11 && isValidCPF(data.cpf) ? 'valid' : 'invalid';

      const cargoOptions =
        data.cargo && !CARGOS_ECLESIASTICOS.includes(data.cargo)
          ? [data.cargo, ...CARGOS_ECLESIASTICOS]
          : CARGOS_ECLESIASTICOS;

      return (
        <div className="space-y-5">
          {/* Segmented Tabs */}
          <div className="flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-slate-200/70 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80">
            {[
              { id: 'pessoal', label: 'Dados Pessoais', icon: User },
              { id: 'endereco', label: 'Endereço', icon: MapPin },
              { id: 'eclesiastico', label: 'Vida Eclesiástica', icon: Church },
              { id: 'portal', label: 'Portal & Obs.', icon: KeyRound },
            ].map((t) => {
              const TabIcon = t.icon;
              const active = memberTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setMemberTab(t.id as any)}
                  className={`flex-1 min-w-[130px] flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-all duration-150 cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs border border-slate-200/70 dark:border-slate-700'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <TabIcon size={14} />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* ABA 1: DADOS PESSOAIS & FOTO */}
          {memberTab === 'pessoal' && (
            <div className="space-y-5">
              {/* Foto 3x4 + Nome/Matrícula/Status */}
              <div className="flex flex-col sm:flex-row gap-5 items-start bg-white dark:bg-slate-900/80 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800">
                <div className="flex flex-col items-center gap-2 shrink-0 mx-auto sm:mx-0">
                  <div className="w-24 h-28 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden flex items-center justify-center relative group">
                    {data.foto || data.foto_url ? (
                      <img
                        src={data.foto || data.foto_url}
                        alt="Foto do Membro"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center text-slate-400">
                        <Camera size={24} />
                        <span className="text-[10px] font-semibold mt-1">Foto 3x4</span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <label className="px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 text-[11px] font-semibold border border-indigo-200/80 dark:border-indigo-800 cursor-pointer flex items-center gap-1 transition-colors">
                      <Upload size={12} /> Enviar
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleImageUpload('foto', 400, 480)}
                      />
                    </label>
                    {(data.foto || data.foto_url) && (
                      <button
                        type="button"
                        onClick={() => updateFields({ foto: '', foto_url: '' })}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 border border-rose-200/80 dark:border-rose-800 cursor-pointer"
                        title="Remover foto"
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-12">
                    <FormInput
                      label="Nome Completo"
                      required
                      value={data.nome}
                      onChange={(v: any) => updateField('nome', v)}
                      placeholder="Ex: JOÃO DA SILVA"
                      className="!mb-0"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <FormInput
                      label="Nº Registro / Rol"
                      value={data.numero_registro}
                      onChange={(v: any) => updateField('numero_registro', v)}
                      placeholder="Ex: 00142"
                      className="!mb-0"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <FormSelect
                      label="Status no Rol"
                      value={data.status || 'Ativo'}
                      onChange={(v: any) => updateField('status', v)}
                      options={['Ativo', 'Inativo', 'Transferido', 'Disciplinado', 'Afastado', 'Falecido']}
                      className="!mb-0"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <FormSelect
                      label="Sexo"
                      value={data.sexo}
                      onChange={(v: any) => updateField('sexo', v)}
                      options={['Masculino', 'Feminino']}
                      className="!mb-0"
                    />
                  </div>
                </div>
              </div>

              {/* Documentos & Contato */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <FormInput
                    label="CPF"
                    value={data.cpf}
                    onChange={(v: any) => updateField('cpf', formatCPF(v))}
                    placeholder="000.000.000-00"
                    maxLength={14}
                    className="!mb-0"
                    error={cpfStatus === 'invalid' ? 'CPF inválido' : ''}
                    helperText={cpfStatus === 'valid' ? 'CPF válido ✓' : ''}
                  />
                </div>
                <FormInput
                  label="RG / Identidade"
                  value={data.rg}
                  onChange={(v: any) => updateField('rg', v)}
                  placeholder="00.000.000-0"
                  className="!mb-0"
                />
                <FormInput
                  label="Data de Nascimento"
                  type="date"
                  value={data.data_nascimento || data.dataNascimento}
                  onChange={(v: any) => updateFields({ data_nascimento: v, dataNascimento: v })}
                  className="!mb-0"
                />
                <FormInput
                  label="Telefone / WhatsApp"
                  value={data.telefone}
                  onChange={(v: any) => updateField('telefone', v)}
                  placeholder="(00) 90000-0000"
                  className="!mb-0"
                />
                <FormInput
                  label="E-mail"
                  type="email"
                  preserveCase
                  value={data.email}
                  onChange={(v: any) => updateField('email', v)}
                  placeholder="membro@email.com"
                  className="!mb-0"
                />
                <FormSelect
                  label="Tipo Sanguíneo"
                  value={data.tipo_sanguineo}
                  onChange={(v: any) => updateField('tipo_sanguineo', v)}
                  options={['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']}
                  className="!mb-0"
                />
              </div>

              {/* Estado Civil & Filiação */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <FormSelect
                  label="Estado Civil"
                  value={data.estado_civil}
                  onChange={(v: any) => updateField('estado_civil', v)}
                  options={['Solteiro(a)', 'Casado(a)', 'Viúvo(a)', 'Divorciado(a)', 'União Estável']}
                  className="!mb-0"
                />
                <FormInput
                  label="Cônjuge"
                  value={data.conjuge}
                  onChange={(v: any) => updateField('conjuge', v)}
                  placeholder="Nome do(a) cônjuge"
                  className="!mb-0"
                />
                <FormInput
                  label="Data de Casamento"
                  type="date"
                  value={data.data_casamento}
                  onChange={(v: any) => updateField('data_casamento', v)}
                  className="!mb-0"
                />
                <FormInput
                  label="Nome do Pai"
                  value={data.nome_pai}
                  onChange={(v: any) => updateField('nome_pai', v)}
                  className="!mb-0"
                />
                <FormInput
                  label="Nome da Mãe"
                  value={data.nome_mae}
                  onChange={(v: any) => updateField('nome_mae', v)}
                  className="!mb-0"
                />
                <FormInput
                  label="Profissão"
                  value={data.profissao}
                  onChange={(v: any) => updateField('profissao', v)}
                  className="!mb-0"
                />
                <FormInput
                  label="Escolaridade"
                  value={data.escolaridade}
                  onChange={(v: any) => updateField('escolaridade', v)}
                  placeholder="Ex: Ensino Superior"
                  className="!mb-0"
                />
                <FormInput
                  label="Naturalidade (Cidade/UF)"
                  value={data.naturalidade}
                  onChange={(v: any) => updateField('naturalidade', v)}
                  className="!mb-0"
                />
                <FormInput
                  label="Nacionalidade"
                  value={data.nacionalidade}
                  onChange={(v: any) => updateField('nacionalidade', v)}
                  className="!mb-0"
                />
              </div>
            </div>
          )}

          {/* ABA 2: ENDEREÇO */}
          {memberTab === 'endereco' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
                <div className="sm:col-span-4">
                  <FormInput
                    label="CEP"
                    value={data.cep}
                    onChange={(v: any) => updateField('cep', v)}
                    placeholder="00000-000"
                    className="!mb-0"
                  />
                </div>
                <div className="sm:col-span-4">
                  <button
                    type="button"
                    onClick={handleBuscarCep}
                    disabled={loadingCep}
                    className="w-full py-2.5 px-4 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50"
                  >
                    {loadingCep ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />}
                    {loadingCep ? 'Buscando CEP...' : 'Buscar Endereço por CEP'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                <div className="sm:col-span-9">
                  <FormInput
                    label="Logradouro / Endereço"
                    value={data.endereco}
                    onChange={(v: any) => updateField('endereco', v)}
                    placeholder="Rua, Avenida, Travessa..."
                    className="!mb-0"
                  />
                </div>
                <div className="sm:col-span-3">
                  <FormInput
                    label="Número"
                    value={data.numero}
                    onChange={(v: any) => updateField('numero', v)}
                    placeholder="Nº"
                    className="!mb-0"
                  />
                </div>
                <div className="sm:col-span-5">
                  <FormInput
                    label="Complemento"
                    value={data.complemento}
                    onChange={(v: any) => updateField('complemento', v)}
                    placeholder="Apto, Bloco, Casa..."
                    className="!mb-0"
                  />
                </div>
                <div className="sm:col-span-7">
                  <FormInput
                    label="Bairro"
                    value={data.bairro}
                    onChange={(v: any) => updateField('bairro', v)}
                    className="!mb-0"
                  />
                </div>
                <div className="sm:col-span-8">
                  <FormInput
                    label="Cidade"
                    value={data.cidade}
                    onChange={(v: any) => updateField('cidade', v)}
                    className="!mb-0"
                  />
                </div>
                <div className="sm:col-span-4">
                  <FormSelect
                    label="Estado (UF)"
                    value={data.uf}
                    onChange={(v: any) => updateField('uf', v)}
                    options={ESTADOS_BR}
                    className="!mb-0"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ABA 3: VIDA ECLESIÁSTICA & PROCEDÊNCIA */}
          {memberTab === 'eclesiastico' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <FormSelect
                  label="Congregação / Filial"
                  value={data.congregacao_id || 'sede'}
                  onChange={(v: any) => updateField('congregacao_id', v)}
                  options={congregacoesOptions}
                  className="!mb-0"
                />
                <FormSelect
                  label="Cargo Eclesiástico"
                  value={data.cargo || 'Membro'}
                  onChange={(v: any) => updateField('cargo', v)}
                  options={cargoOptions}
                  className="!mb-0"
                />
                <FormSelect
                  label="Função Administrativa Principal"
                  value={data.funcao_administrativa || 'NENHUMA'}
                  onChange={(v: any) => {
                    const nextMain = v || 'NENHUMA';
                    const nextArr =
                      nextMain === 'NENHUMA'
                        ? []
                        : Array.from(new Set([nextMain, ...currentFuncoesList.filter((r) => r !== nextMain)]));
                    updateFields({
                      funcao_administrativa: nextMain,
                      funcoes_administrativas: nextArr,
                    });
                  }}
                  options={FUNCOES_ADMINISTRATIVAS}
                  className="!mb-0"
                />
              </div>

              {/* Funções Administrativas Múltiplas */}
              <div className="p-4 rounded-xl border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900/70 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-600 dark:text-slate-300">
                    Funções Adicionais no Portal (Opcional)
                  </span>
                  <span className="text-[11px] text-slate-400 font-medium">
                    {currentFuncoesList.length} selecionada(s)
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto custom-scrollbar pr-1">
                  {FUNCOES_ADMINISTRATIVAS.filter((f) => f !== 'NENHUMA').map((role) => {
                    const checked = currentFuncoesList.includes(role);
                    return (
                      <button
                        key={role}
                        type="button"
                        onClick={() => toggleFuncaoAdicional(role)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider border transition-colors cursor-pointer ${
                          checked
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-300'
                        }`}
                      >
                        {role.replace(/_/g, ' ')}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Datas Eclesiásticas */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <FormInput
                  label="Data de Conversão"
                  type="date"
                  value={data.data_conversao}
                  onChange={(v: any) => updateField('data_conversao', v)}
                  className="!mb-0"
                />
                <FormInput
                  label="Batismo nas Águas"
                  type="date"
                  value={data.data_batismo}
                  onChange={(v: any) => updateField('data_batismo', v)}
                  className="!mb-0"
                />
                <FormInput
                  label="Batismo no Esp. Santo"
                  type="date"
                  value={data.data_batismo_espirito_santo}
                  onChange={(v: any) => updateField('data_batismo_espirito_santo', v)}
                  className="!mb-0"
                />
                <FormInput
                  label="Data de Admissão"
                  type="date"
                  value={data.data_admissao || data.dataAdmissao}
                  onChange={(v: any) => updateFields({ data_admissao: v, dataAdmissao: v })}
                  className="!mb-0"
                />
              </div>

              {/* Procedência & Carta de Recomendação */}
              <div className="p-4 rounded-xl border border-indigo-200/80 dark:border-indigo-800/60 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormSelect
                    label="Procedência / Forma de Ingresso"
                    value={data.procedencia || 'batismo'}
                    onChange={(v: any) => updateField('procedencia', v)}
                    options={[
                      { value: 'batismo', label: 'Batismo nas Águas (Igreja Local)' },
                      { value: 'outra_igreja', label: 'Transferência / Carta de Outra Igreja' },
                      { value: 'reconciliacao', label: 'Reconciliação' },
                      { value: 'aclamacao', label: 'Aclamação' },
                    ]}
                    className="!mb-0"
                  />
                  {data.procedencia === 'outra_igreja' && (
                    <FormInput
                      label="Igreja de Origem"
                      value={data.igreja_origem}
                      onChange={(v: any) => updateField('igreja_origem', v)}
                      placeholder="Ex: AD Ministério Belém"
                      className="!mb-0"
                    />
                  )}
                </div>
                {data.procedencia === 'outra_igreja' &&
                  renderFileUploadBox('carta_recomendacao', 'Carta de Recomendação / Mudança (Anexo)', 'image/*,application/pdf')}
              </div>
            </div>
          )}

          {/* ABA 4: PORTAL DO MEMBRO & OBSERVAÇÕES */}
          {memberTab === 'portal' && (
            <div className="space-y-5">
              <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900/80 space-y-4">
                <label className="flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      Liberar Acesso ao Portal do Membro
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Permite que este membro acesse carteirinha digital, agenda, escalas, EBD e dízimos.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(data.acesso_portal_liberado)}
                    onChange={(e) => updateField('acesso_portal_liberado', e.target.checked)}
                    className="w-5 h-5 accent-indigo-600 rounded cursor-pointer"
                  />
                </label>

                <div className="relative">
                  <FormInput
                    label="Senha do Portal do Membro"
                    type={showPortalPass ? 'text' : 'password'}
                    preserveCase
                    value={data.senha_portal}
                    onChange={(v: any) => updateField('senha_portal', v)}
                    placeholder="Defina ou deixe em branco para o membro criar no 1º Acesso"
                    className="!mb-0"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPortalPass((p) => !p)}
                    className="absolute right-3 top-8 p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                    title={showPortalPass ? 'Ocultar senha' : 'Mostrar senha'}
                  >
                    {showPortalPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-[0.08em] mb-1.5 ml-0.5">
                  Observações Gerais / Anotações Pastorais
                </label>
                <textarea
                  rows={5}
                  value={data.observacoes || ''}
                  onChange={(e) => updateField('observacoes', e.target.value)}
                  placeholder="Histórico complementar, talentos, ministérios de interesse, observações da secretaria..."
                  className="w-full bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-700/90 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 transition-all"
                />
              </div>
            </div>
          )}
        </div>
      );
    }

    // 2. VISITANTE
    if (modalType === 'visitante') {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <FormInput
              label="Nome do Visitante"
              required
              value={data.nome}
              onChange={(v: any) => updateField('nome', v)}
              placeholder="Nome completo"
              className="!mb-0"
            />
          </div>
          <FormInput
            label="Telefone / WhatsApp"
            value={data.telefone}
            onChange={(v: any) => updateField('telefone', v)}
            placeholder="(00) 90000-0000"
            className="!mb-0"
          />
          <FormInput
            label="E-mail"
            type="email"
            preserveCase
            value={data.email}
            onChange={(v: any) => updateField('email', v)}
            className="!mb-0"
          />
          <FormInput
            label="Data da Visita"
            type="date"
            value={data.data_visita}
            onChange={(v: any) => updateField('data_visita', v)}
            className="!mb-0"
          />
          <FormSelect
            label="Etapa do Funil"
            value={data.status || '1ª Visita'}
            onChange={(v: any) => updateField('status', v)}
            options={['1ª Visita', 'Contato Feito', 'Em Discipulado', 'Integrado']}
            className="!mb-0"
          />
          <FormSelect
            label="Congregação"
            value={data.congregacao_id || 'sede'}
            onChange={(v: any) => updateField('congregacao_id', v)}
            options={congregacoesOptions}
            className="!mb-0"
          />
          <FormInput
            label="Bairro"
            value={data.bairro}
            onChange={(v: any) => updateField('bairro', v)}
            className="!mb-0"
          />
          <FormInput
            label="Endereço"
            value={data.endereco}
            onChange={(v: any) => updateField('endereco', v)}
            className="!mb-0"
          />
          <FormInput
            label="Quem Convidou"
            value={data.quem_convidou}
            onChange={(v: any) => updateField('quem_convidou', v)}
            className="!mb-0"
          />
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-[0.08em] mb-1.5 ml-0.5">
              Pedido de Oração / Observações
            </label>
            <textarea
              rows={3}
              value={data.obs || data.observacoes || ''}
              onChange={(e) => updateField('obs', e.target.value)}
              placeholder="Anotações da recepção, pedidos de oração..."
              className="w-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
            />
          </div>
        </div>
      );
    }

    // 3. FINANCEIRO (ENTRADAS, SAÍDAS, GESTÃO DE DESPESA, MISSÕES FINANCEIRO)
    if (
      modalType === 'entrada' ||
      modalType === 'fin_entrada_novo' ||
      modalType === 'saida' ||
      modalType === 'fin_saida_novo' ||
      modalType === 'gestao_despesa' ||
      modalType === 'missoes_financeiro' ||
      modalType === 'financeiro'
    ) {
      const isEntrada =
        modalType === 'entrada' ||
        modalType === 'fin_entrada_novo' ||
        (modalType === 'missoes_financeiro' && (data.tipo || 'entrada') === 'entrada') ||
        (modalType === 'financeiro' && data.tipo === 'entrada');

      const categories = getActiveCategoryNames(
        db,
        isEntrada ? 'entrada' : 'saida',
        data.categoria
      );

      return (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(modalType === 'missoes_financeiro' || modalType === 'financeiro') && (
              <FormSelect
                label="Tipo de Movimentação"
                value={data.tipo || 'entrada'}
                onChange={(v: any) => updateField('tipo', v)}
                options={[
                  { value: 'entrada', label: 'Entrada (Receita)' },
                  { value: 'saida', label: 'Saída (Despesa)' },
                ]}
                className="!mb-0"
              />
            )}
            <div className={modalType === 'missoes_financeiro' || modalType === 'financeiro' ? '' : 'sm:col-span-2'}>
              <FormInput
                label="Descrição do Lançamento"
                required
                value={data.descricao}
                onChange={(v: any) => updateField('descricao', v)}
                placeholder={isEntrada ? 'Ex: Dízimo / Oferta Culto Domingo' : 'Ex: Conta de Energia / Aluguel'}
                className="!mb-0"
              />
            </div>
            <FormInput
              label="Valor (R$)"
              type="number"
              step="0.01"
              required
              value={data.valor}
              onChange={(v: any) => updateField('valor', v)}
              placeholder="0.00"
              className="!mb-0"
            />
            <FormSelect
              label="Categoria"
              value={data.categoria}
              onChange={(v: any) => updateField('categoria', v)}
              options={
                data.categoria && !categories.includes(data.categoria)
                  ? [data.categoria, ...categories]
                  : categories
              }
              className="!mb-0"
            />
            <FormInput
              label="Data de Competência"
              type="date"
              value={data.data_competencia}
              onChange={(v: any) => updateField('data_competencia', v)}
              className="!mb-0"
            />
            {!isEntrada && (
              <FormInput
                label="Data de Vencimento"
                type="date"
                value={data.data_vencimento}
                onChange={(v: any) => updateField('data_vencimento', v)}
                className="!mb-0"
              />
            )}
            {!isEntrada && (
              <FormSelect
                label="Status"
                value={data.status || 'pendente'}
                onChange={(v: any) => updateField('status', v)}
                options={[
                  { value: 'pago', label: 'Pago / Recebido' },
                  { value: 'pendente', label: 'Pendente' },
                ]}
                className="!mb-0"
              />
            )}
            <FormSelect
              label="Forma de Pagamento"
              value={data.forma_pagamento || 'PIX'}
              onChange={(v: any) => updateField('forma_pagamento', v)}
              options={FORMAS_PAGAMENTO}
              className="!mb-0"
            />
            {isEntrada ? (
              <FormSelect
                label="Membro / Contribuinte (Opcional)"
                value={data.membro_id}
                onChange={(v: any) => {
                  const found = (db.membros || []).find((m: any) => m.id === v);
                  updateFields({ membro_id: v, membro_nome: found?.nome || '' });
                }}
                options={membrosOptions}
                className="!mb-0"
              />
            ) : (
              <FormSelect
                label="Fornecedor (Opcional)"
                value={data.fornecedor_id}
                onChange={(v: any) => updateField('fornecedor_id', v)}
                options={fornecedoresOptions}
                className="!mb-0"
              />
            )}
            {!isEntrada && (
              <FormSelect
                label="Centro de Custo"
                value={data.centro_custo_id}
                onChange={(v: any) => updateField('centro_custo_id', v)}
                options={centroCustoOptions}
                className="!mb-0"
              />
            )}
            <FormSelect
              label="Congregação / Filial"
              value={data.congregacao_id || 'sede'}
              onChange={(v: any) => updateField('congregacao_id', v)}
              options={congregacoesOptions}
              className="!mb-0"
            />
          </div>

          {renderFileUploadBox('comprovante', 'Comprovante / Recibo / Nota Fiscal', 'image/*,application/pdf')}

          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-[0.08em] mb-1.5 ml-0.5">
              Observações
            </label>
            <textarea
              rows={2}
              value={data.observacoes || ''}
              onChange={(e) => updateField('observacoes', e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
            />
          </div>
        </div>
      );
    }

    // 4. CARNÊS
    if (modalType === 'carne' || modalType === 'carne_novo') {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <FormInput
              label="Título da Campanha / Carnê"
              required
              value={data.titulo}
              onChange={(v: any) => updateField('titulo', v)}
              placeholder="Ex: Carnê de Missões 2026 / Reforma do Templo"
              className="!mb-0"
            />
          </div>
          <FormSelect
            label="Membro / Contribuinte"
            required
            value={data.membro_id}
            onChange={(v: any) => updateField('membro_id', v)}
            options={membrosOptions}
            className="!mb-0"
          />
          <FormSelect
            label="Congregação"
            value={data.congregacao_id || 'sede'}
            onChange={(v: any) => updateField('congregacao_id', v)}
            options={congregacoesOptions}
            className="!mb-0"
          />
          <FormInput
            label="Valor Total (R$)"
            type="number"
            step="0.01"
            required
            value={data.valor_total}
            onChange={(v: any) => updateField('valor_total', v)}
            className="!mb-0"
          />
          {!isEditing && (
            <>
              <FormInput
                label="Qtd. Parcelas"
                type="number"
                min="1"
                max="60"
                required
                value={data.qtd_parcelas || 12}
                onChange={(v: any) => updateField('qtd_parcelas', Number(v))}
                className="!mb-0"
              />
              <FormInput
                label="Primeiro Vencimento"
                type="date"
                required
                value={data.primeiro_vencimento}
                onChange={(v: any) => updateField('primeiro_vencimento', v)}
                className="!mb-0"
              />
            </>
          )}
        </div>
      );
    }

    // 5. CONGREGAÇÃO
    if (modalType === 'congregacao') {
      const handleBuscarCepCongregacao = async () => {
        const cepDigits = String(data.cep || '').replace(/\D/g, '');
        if (cepDigits.length !== 8) {
          addToast?.('Informe um CEP válido com 8 dígitos.', 'warning');
          return;
        }
        setLoadingCep(true);
        try {
          const found = await lookupBrazilianCep(cepDigits);
          if (!found) {
            addToast?.('CEP não encontrado.', 'warning');
            return;
          }
          updateFields({
            endereco: found.logradouro || data.endereco || '',
            bairro: found.bairro || data.bairro || '',
            cidade: found.localidade || data.cidade || '',
            uf: found.uf || data.uf || '',
          });
          addToast?.('Endereço preenchido pelo CEP!', 'success');
        } finally {
          setLoadingCep(false);
        }
      };

      return (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {renderFileUploadBox('logo', 'Brasão / Logo da Congregação', 'image/*', true)}
            {renderFileUploadBox('foto_fachada', 'Foto da Fachada (Mapa do Portal)', 'image/*', true)}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <FormInput
                label="Nome da Congregação / Filial"
                required
                value={data.nome}
                onChange={(v: any) => updateField('nome', v)}
                placeholder="Ex: Congregação Jardim das Oliveiras"
                className="!mb-0"
              />
            </div>
            <FormSelect
              label="Dirigente / Pastor Local"
              value={data.dirigente_id}
              onChange={(v: any) => updateField('dirigente_id', v)}
              options={membrosOptions}
              className="!mb-0"
            />
            <FormInput
              label="Data de Abertura"
              type="date"
              value={data.data_abertura}
              onChange={(v: any) => updateField('data_abertura', v)}
              className="!mb-0"
            />
            <FormInput
              label="Telefone"
              value={data.telefone}
              onChange={(v: any) => updateField('telefone', v)}
              placeholder="(00) 0000-0000"
              className="!mb-0"
            />
            <FormInput
              label="WhatsApp da Congregação"
              value={data.whatsapp}
              onChange={(v: any) => updateField('whatsapp', v)}
              placeholder="(00) 90000-0000"
              className="!mb-0"
            />
            <div className="sm:col-span-2">
              <FormInput
                label="E-mail"
                type="email"
                preserveCase
                value={data.email}
                onChange={(v: any) => updateField('email', v)}
                className="!mb-0"
              />
            </div>

            <div className="sm:col-span-2 pt-2 border-t border-slate-200/80 dark:border-slate-700/80">
              <p className="text-xs font-bold text-indigo-700 dark:text-indigo-400 flex items-center gap-1.5">
                <MapPin size={14} /> Endereço e Localização no Mapa
              </p>
            </div>

            <div className="flex items-end gap-2">
              <div className="flex-1">
                <FormInput
                  label="CEP"
                  value={data.cep}
                  onChange={(v: any) => updateField('cep', v)}
                  placeholder="00000-000"
                  className="!mb-0"
                />
              </div>
              <button
                type="button"
                onClick={handleBuscarCepCongregacao}
                disabled={loadingCep}
                className="h-11 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
              >
                {loadingCep ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
                CEP
              </button>
            </div>

            <FormInput
              label="Número"
              value={data.numero}
              onChange={(v: any) => updateField('numero', v)}
              placeholder="Ex: 420"
              className="!mb-0"
            />

            <div className="sm:col-span-2">
              <FormInput
                label="Logradouro / Endereço"
                value={data.endereco}
                onChange={(v: any) => updateField('endereco', v)}
                placeholder="Rua, Avenida, Travessa..."
                className="!mb-0"
              />
            </div>

            <FormInput
              label="Bairro"
              value={data.bairro}
              onChange={(v: any) => updateField('bairro', v)}
              className="!mb-0"
            />

            <FormInput
              label="Ponto de Referência / Complemento"
              value={data.ponto_referencia}
              onChange={(v: any) => updateField('ponto_referencia', v)}
              placeholder="Ex: Em frente à escola municipal"
              className="!mb-0"
            />

            <FormInput
              label="Cidade"
              value={data.cidade}
              onChange={(v: any) => updateField('cidade', v)}
              className="!mb-0"
            />

            <FormInput
              label="UF (Estado)"
              value={data.uf}
              onChange={(v: any) => updateField('uf', String(v || '').slice(0, 2).toUpperCase())}
              placeholder="Ex: SP, RJ, MG"
              className="!mb-0"
            />

            <div className="sm:col-span-2 space-y-1.5">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Horários dos Cultos
              </label>
              <textarea
                value={data.horarios_cultos || ''}
                onChange={(e) => updateField('horarios_cultos', e.target.value)}
                rows={2}
                placeholder="Ex: Domingos 18h30 • Terças 19h30 (Oração) • Quintas 19h30 (Doutrina)"
                className="w-full rounded-xl p-3 text-xs font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400 bg-slate-50/70 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 focus:border-indigo-500 outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <LocationPickerMap
                latitude={data.latitude}
                longitude={data.longitude}
                endereco={data.endereco}
                numero={data.numero}
                bairro={data.bairro}
                cidade={data.cidade}
                uf={data.uf}
                cep={data.cep}
                title="Localização GPS da Congregação"
                isSede={false}
                onCoordsChange={(lat, lng) => updateFields({ latitude: lat, longitude: lng })}
                onNotify={(msg, type) => addToast?.(msg, type || 'info')}
              />
            </div>

            <FormInput
              label="Latitude"
              value={data.latitude ?? ''}
              onChange={(v: any) => updateField('latitude', v)}
              placeholder="-23.550520"
              className="!mb-0"
            />
            <FormInput
              label="Longitude"
              value={data.longitude ?? ''}
              onChange={(v: any) => updateField('longitude', v)}
              placeholder="-46.633308"
              className="!mb-0"
            />

            <label className="sm:col-span-2 flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/50 cursor-pointer">
              <div>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-100 block">
                  Exibir no Mapa do Portal de Membros
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Permite que os membros visualizem esta congregação e tracem rotas até ela
                </span>
              </div>
              <input
                type="checkbox"
                checked={data.ativa_mapa !== false}
                onChange={(e) => updateField('ativa_mapa', e.target.checked)}
                className="w-4 h-4 accent-emerald-600 rounded"
              />
            </label>
          </div>
        </div>
      );
    }

    // 6. CÉLULAS
    if (modalType === 'celula') {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <FormInput
              label="Nome da Célula"
              required
              value={data.nome}
              onChange={(v: any) => updateField('nome', v)}
              className="!mb-0"
            />
          </div>
          <FormSelect
            label="Líder Principal"
            value={data.lider1_id}
            onChange={(v: any) => updateField('lider1_id', v)}
            options={membrosOptions}
            className="!mb-0"
          />
          <FormSelect
            label="Líder Auxiliar (Líder 2)"
            value={data.lider2_id}
            onChange={(v: any) => updateField('lider2_id', v)}
            options={membrosOptions}
            className="!mb-0"
          />
          <FormInput
            label="Anfitrião"
            value={data.anfitriao}
            onChange={(v: any) => updateField('anfitriao', v)}
            className="!mb-0"
          />
          <FormInput
            label="Dia e Horário"
            value={data.horario}
            onChange={(v: any) => updateField('horario', v)}
            placeholder="Ex: Quinta-feira às 20h"
            className="!mb-0"
          />
          <div className="sm:col-span-2">
            <FormInput
              label="Endereço da Célula"
              value={data.endereco}
              onChange={(v: any) => updateField('endereco', v)}
              className="!mb-0"
            />
          </div>
          <FormSelect
            label="Congregação"
            value={data.congregacao_id || 'sede'}
            onChange={(v: any) => updateField('congregacao_id', v)}
            options={congregacoesOptions}
            className="!mb-0"
          />
          <FormSelect
            label="Status"
            value={data.status || 'Ativo'}
            onChange={(v: any) => updateField('status', v)}
            options={['Ativo', 'Inativo', 'Em Multiplicação']}
            className="!mb-0"
          />
        </div>
      );
    }

    if (modalType === 'celula_membro') {
      const isVisitante = data.tipo_integrante === 'visitante';
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <FormSelect
              label="Célula"
              required
              value={data.celula_id}
              onChange={(v: any) => updateField('celula_id', v)}
              options={celulasOptions}
              className="!mb-0"
            />
          </div>
          <FormSelect
            label="Tipo de Integrante"
            value={data.tipo_integrante || 'membro'}
            onChange={(v: any) => updateFields({ tipo_integrante: v, integrante_id: '' })}
            options={[
              { value: 'membro', label: 'Membro' },
              { value: 'visitante', label: 'Visitante' },
            ]}
            className="!mb-0"
          />
          <FormSelect
            label={isVisitante ? 'Selecionar Visitante' : 'Selecionar Membro'}
            required
            value={data.integrante_id}
            onChange={(v: any) => updateField('integrante_id', v)}
            options={isVisitante ? visitantesOptions : membrosOptions}
            className="!mb-0"
          />
          <div className="sm:col-span-2">
            <FormInput
              label="Função na Célula"
              value={data.funcao}
              onChange={(v: any) => updateField('funcao', v)}
              placeholder="Ex: Membro, Líder em Treinamento, Anfitrião"
              className="!mb-0"
            />
          </div>
        </div>
      );
    }

    if (modalType === 'celula_evento') {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <FormSelect
              label="Célula"
              required
              value={data.celula_id}
              onChange={(v: any) => updateField('celula_id', v)}
              options={celulasOptions}
              className="!mb-0"
            />
          </div>
          <div className="sm:col-span-2">
            <FormInput
              label="Título da Programação"
              required
              value={data.titulo}
              onChange={(v: any) => updateField('titulo', v)}
              className="!mb-0"
            />
          </div>
          <FormInput
            label="Data"
            type="date"
            value={data.data}
            onChange={(v: any) => updateField('data', v)}
            className="!mb-0"
          />
          <FormInput
            label="Horário"
            type="time"
            value={data.hora}
            onChange={(v: any) => updateField('hora', v)}
            className="!mb-0"
          />
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-[0.08em] mb-1.5 ml-0.5">
              Mensagem Convite WhatsApp (Opcional)
            </label>
            <textarea
              rows={3}
              value={data.whatsapp_msg || ''}
              onChange={(e) => updateField('whatsapp_msg', e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
            />
          </div>
        </div>
      );
    }

    if (modalType === 'celula_relatorio') {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormSelect
            label="Célula"
            required
            value={data.celula_id}
            onChange={(v: any) => updateField('celula_id', v)}
            options={celulasOptions}
            className="!mb-0"
          />
          <FormInput
            label="Data da Reunião"
            type="date"
            required
            value={data.data}
            onChange={(v: any) => updateField('data', v)}
            className="!mb-0"
          />
          <FormInput
            label="Qtd. Membros Presentes"
            type="number"
            value={data.qtd_membros}
            onChange={(v: any) => updateField('qtd_membros', v)}
            className="!mb-0"
          />
          <FormInput
            label="Qtd. Visitantes"
            type="number"
            value={data.qtd_visitantes}
            onChange={(v: any) => updateField('qtd_visitantes', v)}
            className="!mb-0"
          />
          <FormInput
            label="Tema / Estudo Ministrado"
            value={data.tema_estudo}
            onChange={(v: any) => updateField('tema_estudo', v)}
            className="!mb-0"
          />
          <FormInput
            label="Oferta (R$)"
            type="number"
            step="0.01"
            value={data.oferta}
            onChange={(v: any) => updateField('oferta', v)}
            className="!mb-0"
          />
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-[0.08em] mb-1.5 ml-0.5">
              Resumo / Relatório da Reunião
            </label>
            <textarea
              rows={4}
              value={data.relatorio || ''}
              onChange={(e) => updateField('relatorio', e.target.value)}
              placeholder="Descreva decisões, testemunhos, pedidos de oração e observações..."
              className="w-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
            />
          </div>
        </div>
      );
    }

    // 7. MINISTÉRIOS / DEPARTAMENTOS
    if (modalType === 'ministerio' || modalType === 'departamento') {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <FormInput
              label="Nome do Ministério / Departamento"
              required
              value={data.nome}
              onChange={(v: any) => updateField('nome', v)}
              className="!mb-0"
            />
          </div>
          <FormSelect
            label="Líder Principal"
            value={data.lider1_id}
            onChange={(v: any) => updateField('lider1_id', v)}
            options={membrosOptions}
            className="!mb-0"
          />
          <FormSelect
            label="Vice-Líder / Auxiliar"
            value={data.lider2_id}
            onChange={(v: any) => updateField('lider2_id', v)}
            options={membrosOptions}
            className="!mb-0"
          />
          <FormSelect
            label="Congregação"
            value={data.congregacao_id || 'sede'}
            onChange={(v: any) => updateField('congregacao_id', v)}
            options={congregacoesOptions}
            className="!mb-0"
          />
          <FormSelect
            label="Status"
            value={data.status || 'Ativo'}
            onChange={(v: any) => updateField('status', v)}
            options={['Ativo', 'Inativo']}
            className="!mb-0"
          />
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-[0.08em] mb-1.5 ml-0.5">
              Descrição / Finalidade
            </label>
            <textarea
              rows={3}
              value={data.descricao || ''}
              onChange={(e) => updateField('descricao', e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
            />
          </div>
        </div>
      );
    }

    if (modalType === 'ministerio_membro') {
      return (
        <div className="grid grid-cols-1 gap-4">
          <FormSelect
            label="Ministério / Departamento"
            required
            value={data.departamento_id}
            onChange={(v: any) => updateField('departamento_id', v)}
            options={departamentosOptions}
            className="!mb-0"
          />
          <FormSelect
            label="Membro"
            required
            value={data.membro_id}
            onChange={(v: any) => updateField('membro_id', v)}
            options={membrosOptions}
            className="!mb-0"
          />
          <FormInput
            label="Função no Ministério"
            value={data.funcao}
            onChange={(v: any) => updateField('funcao', v)}
            placeholder="Ex: Vocal, Instrumentista, Diácono, Professor"
            className="!mb-0"
          />
        </div>
      );
    }

    if (modalType === 'ministerio_evento') {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <FormSelect
              label="Ministério / Departamento"
              required
              value={data.departamento_id}
              onChange={(v: any) => updateField('departamento_id', v)}
              options={departamentosOptions}
              className="!mb-0"
            />
          </div>
          <div className="sm:col-span-2">
            <FormInput
              label="Título do Evento"
              required
              value={data.titulo}
              onChange={(v: any) => updateField('titulo', v)}
              className="!mb-0"
            />
          </div>
          <FormInput
            label="Data"
            type="date"
            value={data.data}
            onChange={(v: any) => updateField('data', v)}
            className="!mb-0"
          />
          <FormInput
            label="Hora"
            type="time"
            value={data.hora}
            onChange={(v: any) => updateField('hora', v)}
            className="!mb-0"
          />
        </div>
      );
    }

    // 8. AGENDA
    if (modalType === 'agenda') {
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <FormInput
                label="Título do Evento / Culto"
                required
                value={data.titulo}
                onChange={(v: any) => updateField('titulo', v)}
                className="!mb-0"
              />
            </div>
            <FormInput
              label="Data"
              type="date"
              required
              value={data.data}
              onChange={(v: any) => updateField('data', v)}
              className="!mb-0"
            />
            <FormInput
              label="Horário"
              type="time"
              value={data.hora}
              onChange={(v: any) => updateField('hora', v)}
              className="!mb-0"
            />
            <FormInput
              label="Local"
              value={data.local}
              onChange={(v: any) => updateField('local', v)}
              placeholder="Ex: Templo Sede"
              className="!mb-0"
            />
            <FormSelect
              label="Categoria"
              value={data.categoria || 'Culto'}
              onChange={(v: any) => updateField('categoria', v)}
              options={getActiveCategoryNames(db, 'agenda', data.categoria)}
              className="!mb-0"
            />
            <FormSelect
              label="Congregação"
              value={data.congregacao_id || 'sede'}
              onChange={(v: any) => updateField('congregacao_id', v)}
              options={congregacoesOptions}
              className="!mb-0"
            />
            <div className="flex items-center">
              <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 w-full cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(data.lembrete_push_ativo)}
                  onChange={(e) => updateField('lembrete_push_ativo', e.target.checked)}
                  className="w-4 h-4 accent-indigo-600 rounded"
                />
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Ativar Lembrete Push 24h antes
                </span>
              </label>
            </div>
          </div>

          {renderFileUploadBox('imagem', 'Arte / Banner do Evento (Opcional)', 'image/*', true)}

          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-[0.08em] mb-1.5 ml-0.5">
              Descrição / Detalhes
            </label>
            <textarea
              rows={3}
              value={data.descricao || ''}
              onChange={(e) => updateField('descricao', e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
            />
          </div>
        </div>
      );
    }

    // 9. TAREFA / ESCALA
    if (modalType === 'tarefa') {
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <FormInput
                label="Descrição da Tarefa / Escala"
                required
                value={data.descricao}
                onChange={(v: any) => updateField('descricao', v)}
                className="!mb-0"
              />
            </div>
            <FormSelect
              label="Categoria / Departamento"
              value={data.categoria || 'Secretaria'}
              onChange={(v: any) => updateField('categoria', v)}
              options={[
                'Secretaria',
                'Louvor',
                'Mídia',
                'Diaconato',
                'Recepção',
                'EBD',
                'Infantil',
                'Limpeza',
                'Manutenção',
                'Pastoral',
                'Outro',
              ]}
              className="!mb-0"
            />
            <FormSelect
              label="Status"
              value={data.status || 'Pendente'}
              onChange={(v: any) => updateField('status', v)}
              options={['Pendente', 'Em Andamento', 'Concluido']}
              className="!mb-0"
            />
            <FormInput
              label="Data"
              type="date"
              value={data.data}
              onChange={(v: any) => updateField('data', v)}
              className="!mb-0"
            />
            <FormInput
              label="Hora"
              type="time"
              value={data.hora}
              onChange={(v: any) => updateField('hora', v)}
              className="!mb-0"
            />
            <FormSelect
              label="Congregação"
              value={data.congregacao_id || 'sede'}
              onChange={(v: any) => updateField('congregacao_id', v)}
              options={congregacoesOptions}
              className="!mb-0"
            />
            <FormInput
              label="Progresso (%)"
              type="number"
              min="0"
              max="100"
              value={data.progresso ?? 0}
              onChange={(v: any) => updateField('progresso', Number(v))}
              className="!mb-0"
            />
          </div>
          {renderEquipeBuilder()}
        </div>
      );
    }

    // 10. EBD (TURMA, ALUNO, LIÇÃO, ESCALA)
    if (modalType === 'ebd_turma') {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormInput
            label="Nome da Turma / Classe"
            required
            value={data.nome}
            onChange={(v: any) => updateField('nome', v)}
            placeholder="Ex: Adultos, Jovens, Adolescentes"
            className="!mb-0"
          />
          <FormInput
            label="Sala / Local"
            value={data.sala}
            onChange={(v: any) => updateField('sala', v)}
            placeholder="Ex: Templo Principal / Sala 02"
            className="!mb-0"
          />
          <FormInput
            label="Faixa Etária"
            value={data.faixa_etaria}
            onChange={(v: any) => updateField('faixa_etaria', v)}
            placeholder="Ex: 18+ anos"
            className="!mb-0"
          />
          <FormSelect
            label="Congregação"
            value={data.congregacao_id || 'sede'}
            onChange={(v: any) => updateField('congregacao_id', v)}
            options={congregacoesOptions}
            className="!mb-0"
          />
          <FormSelect
            label="Professor Titular (1)"
            value={data.prof1_id}
            onChange={(v: any) => updateField('prof1_id', v)}
            options={membrosOptions}
            className="!mb-0"
          />
          <FormSelect
            label="Professor Auxiliar (2)"
            value={data.prof2_id}
            onChange={(v: any) => updateField('prof2_id', v)}
            options={membrosOptions}
            className="!mb-0"
          />
          <FormSelect
            label="Professor Substituto (3)"
            value={data.prof3_id}
            onChange={(v: any) => updateField('prof3_id', v)}
            options={membrosOptions}
            className="!mb-0"
          />
          <FormSelect
            label="Status"
            value={data.status || 'Ativo'}
            onChange={(v: any) => updateField('status', v)}
            options={['Ativo', 'Inativo']}
            className="!mb-0"
          />
        </div>
      );
    }

    if (modalType === 'ebd_aluno') {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <FormSelect
              label="Vincular a um Membro Cadastrado (Opcional)"
              value={data.membro_id}
              onChange={(v: any) => {
                const mem = (db.membros || []).find((m: any) => m.id === v);
                if (mem) {
                  updateFields({
                    membro_id: v,
                    nome: mem.nome || data.nome || '',
                    telefone: mem.telefone || data.telefone || '',
                    data_nascimento: mem.data_nascimento || data.data_nascimento || '',
                    congregacao_id: mem.congregacao_id || data.congregacao_id || 'sede',
                  });
                } else {
                  updateField('membro_id', v);
                }
              }}
              options={membrosOptions}
              className="!mb-0"
            />
          </div>
          <div className="sm:col-span-2">
            <FormInput
              label="Nome do Aluno"
              required
              value={data.nome}
              onChange={(v: any) => updateField('nome', v)}
              className="!mb-0"
            />
          </div>
          <FormSelect
            label="Turma / Classe"
            required
            value={data.turma_id}
            onChange={(v: any) => updateField('turma_id', v)}
            options={ebdTurmasOptions}
            className="!mb-0"
          />
          <FormInput
            label="Telefone"
            value={data.telefone}
            onChange={(v: any) => updateField('telefone', v)}
            className="!mb-0"
          />
          <FormInput
            label="Data de Nascimento"
            type="date"
            value={data.data_nascimento}
            onChange={(v: any) => updateField('data_nascimento', v)}
            className="!mb-0"
          />
          <FormSelect
            label="Congregação"
            value={data.congregacao_id || 'sede'}
            onChange={(v: any) => updateField('congregacao_id', v)}
            options={congregacoesOptions}
            className="!mb-0"
          />
        </div>
      );
    }

    if (modalType === 'ebd_licao') {
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <FormInput
                label="Nome da Revista"
                required
                value={data.revista}
                onChange={(v: any) => updateField('revista', v)}
                className="!mb-0"
              />
            </div>
            <FormInput
              label="Trimestre"
              value={data.trimestre}
              onChange={(v: any) => updateField('trimestre', v)}
              placeholder="Ex: 2º Trimestre 2026"
              className="!mb-0"
            />
            <div className="sm:col-span-2">
              <FormInput
                label="Subtítulo da Revista"
                value={data.subtitulo}
                onChange={(v: any) => updateField('subtitulo', v)}
                className="!mb-0"
              />
            </div>
            <FormInput
              label="Editora"
              value={data.editora}
              onChange={(v: any) => updateField('editora', v)}
              placeholder="CPAD"
              className="!mb-0"
            />
            <FormSelect
              label="Turma"
              value={data.turma_id}
              onChange={(v: any) => updateField('turma_id', v)}
              options={ebdTurmasOptions}
              className="!mb-0"
            />
            <FormInput
              label="Nº da Lição"
              value={data.numero_licao}
              onChange={(v: any) => updateField('numero_licao', v)}
              placeholder="Ex: 1"
              className="!mb-0"
            />
            <FormInput
              label="Data da Aula"
              type="date"
              value={data.data}
              onChange={(v: any) => updateField('data', v)}
              className="!mb-0"
            />
            <div className="sm:col-span-2">
              <FormInput
                label="Título da Lição"
                required
                value={data.titulo_licao || data.tema}
                onChange={(v: any) => updateFields({ titulo_licao: v, tema: v })}
                className="!mb-0"
              />
            </div>
            <FormInput
              label="Comentarista / Autor"
              value={data.autor}
              onChange={(v: any) => updateField('autor', v)}
              className="!mb-0"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput
              label="Texto Áureo"
              preserveCase
              value={data.texto_aureo}
              onChange={(v: any) => updateField('texto_aureo', v)}
              className="!mb-0"
            />
            <FormInput
              label="Verdade Prática"
              preserveCase
              value={data.verdade_pratica}
              onChange={(v: any) => updateField('verdade_pratica', v)}
              className="!mb-0"
            />
            <div className="sm:col-span-2">
              <FormInput
                label="Leitura Bíblica em Classe"
                preserveCase
                value={data.leitura_biblica}
                onChange={(v: any) => updateField('leitura_biblica', v)}
                className="!mb-0"
              />
            </div>
          </div>

          {renderFileUploadBox('capa', 'Capa da Revista (Imagem)', 'image/*', true)}

          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-[0.08em] mb-1.5 ml-0.5">
              Conteúdo / Esboço da Lição
            </label>
            <textarea
              rows={4}
              value={data.conteudo || ''}
              onChange={(e) => updateField('conteudo', e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
            />
          </div>
        </div>
      );
    }

    if (modalType === 'ebd_escala') {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormSelect
            label="Turma"
            required
            value={data.turma_id}
            onChange={(v: any) => updateField('turma_id', v)}
            options={ebdTurmasOptions}
            className="!mb-0"
          />
          <FormSelect
            label="Professor"
            required
            value={data.professor_id}
            onChange={(v: any) => updateField('professor_id', v)}
            options={membrosOptions}
            className="!mb-0"
          />
          <FormInput
            label="Data da Aula"
            type="date"
            value={data.data}
            onChange={(v: any) => updateField('data', v)}
            className="!mb-0"
          />
          <FormInput
            label="Lição"
            value={data.licao}
            onChange={(v: any) => updateField('licao', v)}
            className="!mb-0"
          />
        </div>
      );
    }

    // 11. MISSÕES (MISSIONÁRIO, AGÊNCIA, COLABORADOR, AGENDA)
    if (modalType === 'missionario') {
      return (
        <div className="space-y-4">
          {renderFileUploadBox('foto', 'Foto do Missionário', 'image/*', true)}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <FormInput
                label="Nome Completo"
                required
                value={data.nome}
                onChange={(v: any) => updateField('nome', v)}
                className="!mb-0"
              />
            </div>
            <FormInput
              label="Campo / País"
              value={data.campo}
              onChange={(v: any) => updateField('campo', v)}
              className="!mb-0"
            />
            <FormInput
              label="Agência Missionária"
              value={data.agencia}
              onChange={(v: any) => updateField('agencia', v)}
              className="!mb-0"
            />
            <FormSelect
              label="Status"
              value={data.status || 'No Campo'}
              onChange={(v: any) => updateField('status', v)}
              options={['No Campo', 'Em Preparação', 'De Férias', 'Aposentado', 'Ativo']}
              className="!mb-0"
            />
            <FormInput
              label="Telefone / WhatsApp"
              value={data.telefone}
              onChange={(v: any) => updateField('telefone', v)}
              className="!mb-0"
            />
            <FormInput
              label="E-mail"
              type="email"
              preserveCase
              value={data.email}
              onChange={(v: any) => updateField('email', v)}
              className="!mb-0"
            />
            <FormSelect
              label="Estado Civil"
              value={data.estado_civil}
              onChange={(v: any) => updateField('estado_civil', v)}
              options={['Solteiro(a)', 'Casado(a)', 'Viúvo(a)']}
              className="!mb-0"
            />
            <FormInput
              label="Cônjuge"
              value={data.conjuge_nome}
              onChange={(v: any) => updateField('conjuge_nome', v)}
              className="!mb-0"
            />
            <FormSelect
              label="Congregação Mantenedora"
              value={data.congregacao_id || 'sede'}
              onChange={(v: any) => updateField('congregacao_id', v)}
              options={congregacoesOptions}
              className="!mb-0"
            />
          </div>
          {renderApoioFinanceiroBlock('Sustento / Ajuda Financeira Programada')}
        </div>
      );
    }

    if (modalType === 'agencia_missoes') {
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput
              label="Nome da Agência"
              required
              value={data.nome}
              onChange={(v: any) => updateField('nome', v)}
              className="!mb-0"
            />
            <FormInput
              label="Sigla"
              value={data.sigla}
              onChange={(v: any) => updateField('sigla', v)}
              placeholder="Ex: SEMAD"
              className="!mb-0"
            />
            <FormInput
              label="Responsável"
              value={data.responsavel}
              onChange={(v: any) => updateField('responsavel', v)}
              className="!mb-0"
            />
            <FormInput
              label="Telefone / Contato"
              value={data.contato}
              onChange={(v: any) => updateField('contato', v)}
              className="!mb-0"
            />
            <FormInput
              label="E-mail"
              type="email"
              preserveCase
              value={data.email}
              onChange={(v: any) => updateField('email', v)}
              className="!mb-0"
            />
            <FormInput
              label="Regiões / Países de Atuação"
              value={data.paises_atuacao}
              onChange={(v: any) => updateField('paises_atuacao', v)}
              className="!mb-0"
            />
          </div>
          {renderApoioFinanceiroBlock('Repasse Financeiro Programado à Agência')}
        </div>
      );
    }

    if (modalType === 'missoes_colaborador') {
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <FormInput
                label="Nome / Razão Social"
                required
                value={data.nome}
                onChange={(v: any) => updateField('nome', v)}
                className="!mb-0"
              />
            </div>
            <FormSelect
              label="Tipo de Pessoa"
              value={data.tipo_pessoa || 'pf'}
              onChange={(v: any) => updateField('tipo_pessoa', v)}
              options={[
                { value: 'pf', label: 'Pessoa Física (PF)' },
                { value: 'pj', label: 'Pessoa Jurídica (PJ)' },
              ]}
              className="!mb-0"
            />
            <FormInput
              label="CPF / CNPJ"
              value={data.documento}
              onChange={(v: any) => updateField('documento', v)}
              className="!mb-0"
            />
            <FormInput
              label="Telefone / WhatsApp"
              value={data.telefone}
              onChange={(v: any) => updateField('telefone', v)}
              className="!mb-0"
            />
            <FormSelect
              label="Tipo de Apoio"
              value={data.tipo || 'Financeiro'}
              onChange={(v: any) => updateField('tipo', v)}
              options={['Financeiro', 'Oração', 'Ambos', 'Voluntário']}
              className="!mb-0"
            />
          </div>
          {renderApoioFinanceiroBlock('Contribuição Recorrente do Parceiro')}
        </div>
      );
    }

    if (modalType === 'missoes_agenda') {
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <FormInput
                label="Título / Descrição"
                required
                value={data.titulo}
                onChange={(v: any) => updateField('titulo', v)}
                className="!mb-0"
              />
            </div>
            <FormSelect
              label="Tipo"
              value={data.tipo || 'Reunião'}
              onChange={(v: any) => updateField('tipo', v)}
              options={['Reunião', 'Culto de Missões', 'Evangelismo', 'Viagem Missionária', 'Campanha', 'Oração']}
              className="!mb-0"
            />
            <FormSelect
              label="Status"
              value={data.status || 'Pendente'}
              onChange={(v: any) => updateField('status', v)}
              options={['Pendente', 'Em Andamento', 'Concluido']}
              className="!mb-0"
            />
            <FormInput
              label="Data"
              type="date"
              value={data.data}
              onChange={(v: any) => updateField('data', v)}
              className="!mb-0"
            />
            <FormInput
              label="Hora"
              type="time"
              value={data.hora}
              onChange={(v: any) => updateField('hora', v)}
              className="!mb-0"
            />
          </div>
          {renderEquipeBuilder()}
        </div>
      );
    }

    // 12. CENTRO DE CUSTO, FORNECEDOR, PATRIMÔNIO, USUÁRIO
    if (modalType === 'centro_custo') {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <FormInput
              label="Nome do Centro de Custo"
              required
              value={data.nome}
              onChange={(v: any) => updateField('nome', v)}
              placeholder="Ex: Templo Sede, Missões, Construção, Departamento Infantil"
              className="!mb-0"
            />
          </div>
          <FormInput
            label="Responsável"
            value={data.responsavel}
            onChange={(v: any) => updateField('responsavel', v)}
            className="!mb-0"
          />
          <FormInput
            label="Orçamento Mensal Previsto (R$)"
            type="number"
            step="0.01"
            value={data.orcamento_mensal}
            onChange={(v: any) => updateField('orcamento_mensal', v)}
            className="!mb-0"
          />
          <FormSelect
            label="Congregação"
            value={data.congregacao_id || 'sede'}
            onChange={(v: any) => updateField('congregacao_id', v)}
            options={congregacoesOptions}
            className="!mb-0"
          />
          <FormSelect
            label="Status"
            value={data.status || 'Ativo'}
            onChange={(v: any) => updateField('status', v)}
            options={['Ativo', 'Inativo']}
            className="!mb-0"
          />
        </div>
      );
    }

    if (modalType === 'categoria') {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <FormInput
              label="Nome da Categoria"
              required
              value={data.nome}
              onChange={(v: any) => updateField('nome', v)}
              placeholder="Ex: Dízimo, Energia / Água / Internet, Equipamentos de Som"
              className="!mb-0"
            />
          </div>
          <FormSelect
            label="Módulo / Tipo de Uso"
            value={data.tipo || 'entrada'}
            onChange={(v: any) => updateField('tipo', v)}
            options={CATEGORIA_TIPO_OPTIONS.map((opt) => ({ value: opt.value, label: opt.label }))}
            className="!mb-0"
          />
          <FormInput
            label="Código / Plano de Contas (Opcional)"
            value={data.codigo}
            onChange={(v: any) => updateField('codigo', v)}
            placeholder="Ex: 1.05, 2.10"
            className="!mb-0"
          />
          <FormSelect
            label="Status"
            value={data.status || 'Ativo'}
            onChange={(v: any) => updateField('status', v)}
            options={['Ativo', 'Inativo']}
            className="!mb-0"
          />
          <div className="sm:col-span-2">
            <FormInput
              label="Descrição / Finalidade (Opcional)"
              value={data.descricao}
              onChange={(v: any) => updateField('descricao', v)}
              placeholder="Breve orientação sobre quando utilizar esta categoria"
              className="!mb-0"
            />
          </div>
        </div>
      );
    }

    if (modalType === 'fornecedor') {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <FormInput
              label="Razão Social / Nome"
              required
              value={data.nome}
              onChange={(v: any) => updateField('nome', v)}
              className="!mb-0"
            />
          </div>
          <FormInput
            label="CNPJ / CPF"
            value={data.cnpj}
            onChange={(v: any) => updateField('cnpj', v)}
            className="!mb-0"
          />
          <FormInput
            label="Telefone / Contato"
            value={data.telefone}
            onChange={(v: any) => updateField('telefone', v)}
            className="!mb-0"
          />
          <FormInput
            label="E-mail"
            type="email"
            preserveCase
            value={data.email}
            onChange={(v: any) => updateField('email', v)}
            className="!mb-0"
          />
          <FormInput
            label="Chave PIX"
            preserveCase
            value={data.chave_pix}
            onChange={(v: any) => updateField('chave_pix', v)}
            className="!mb-0"
          />
          <FormInput
            label="Endereço"
            value={data.endereco}
            onChange={(v: any) => updateField('endereco', v)}
            className="!mb-0"
          />
          <FormSelect
            label="Status"
            value={data.status || 'Ativo'}
            onChange={(v: any) => updateField('status', v)}
            options={['Ativo', 'Inativo']}
            className="!mb-0"
          />
        </div>
      );
    }

    if (modalType === 'patrimonio') {
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput
              label="Nº de Tombo / Patrimônio"
              value={data.tombo}
              onChange={(v: any) => updateField('tombo', v)}
              placeholder="Ex: PAT-001"
              className="!mb-0"
            />
            <FormInput
              label="Nome do Bem / Equipamento"
              required
              value={data.nome}
              onChange={(v: any) => updateField('nome', v)}
              className="!mb-0"
            />
            <FormSelect
              label="Categoria"
              value={data.categoria}
              onChange={(v: any) => updateField('categoria', v)}
              options={getActiveCategoryNames(db, 'patrimonio', data.categoria)}
              className="!mb-0"
            />
            <FormInput
              label="Localização Física"
              value={data.localizacao}
              onChange={(v: any) => updateField('localizacao', v)}
              placeholder="Ex: Nave Principal / Sala de Som"
              className="!mb-0"
            />
            <FormSelect
              label="Estado de Conservação"
              value={data.estado || 'Bom'}
              onChange={(v: any) => updateField('estado', v)}
              options={['Novo', 'Bom', 'Regular', 'Ruim', 'Em Manutenção']}
              className="!mb-0"
            />
            <FormInput
              label="Valor Estimado (R$)"
              type="number"
              step="0.01"
              value={data.valor}
              onChange={(v: any) => updateField('valor', v)}
              className="!mb-0"
            />
            <FormInput
              label="Data de Aquisição"
              type="date"
              value={data.data_aquisicao}
              onChange={(v: any) => updateField('data_aquisicao', v)}
              className="!mb-0"
            />
            <FormSelect
              label="Congregação"
              value={data.congregacao_id || 'sede'}
              onChange={(v: any) => updateField('congregacao_id', v)}
              options={congregacoesOptions}
              className="!mb-0"
            />
          </div>
          {renderFileUploadBox('comprovante', 'Nota Fiscal / Foto do Bem', 'image/*,application/pdf')}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-[0.08em] mb-1.5 ml-0.5">
              Observações / Número de Série
            </label>
            <textarea
              rows={2}
              value={data.observacoes || ''}
              onChange={(e) => updateField('observacoes', e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
            />
          </div>
        </div>
      );
    }

    if (modalType === 'usuario') {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormInput
            label="Nome Completo"
            required
            value={data.nome}
            onChange={(v: any) => updateField('nome', v)}
            className="!mb-0"
          />
          <FormInput
            label="Login de Usuário"
            required
            preserveCase
            value={data.usuario}
            onChange={(v: any) => updateField('usuario', v)}
            className="!mb-0"
          />
          <FormInput
            label="Senha"
            type="password"
            preserveCase
            value={data.senha}
            onChange={(v: any) => updateField('senha', v)}
            className="!mb-0"
          />
          <FormInput
            label="E-mail"
            type="email"
            preserveCase
            value={data.email}
            onChange={(v: any) => updateField('email', v)}
            className="!mb-0"
          />
          <FormSelect
            label="Nível de Acesso"
            value={data.nivel || 'operador'}
            onChange={(v: any) => updateField('nivel', v)}
            options={[
              { value: 'operador', label: 'Operador' },
              { value: 'master', label: 'Administrador Master' },
            ]}
            className="!mb-0"
          />
          <FormSelect
            label="Função Administrativa"
            value={data.funcao_administrativa || 'NENHUMA'}
            onChange={(v: any) => updateField('funcao_administrativa', v)}
            options={FUNCOES_ADMINISTRATIVAS}
            className="!mb-0"
          />
          <FormSelect
            label="Congregação"
            value={data.congregacao_id || 'sede'}
            onChange={(v: any) => updateField('congregacao_id', v)}
            options={congregacoesOptions}
            className="!mb-0"
          />
          <FormSelect
            label="Status"
            value={data.status || 'Ativo'}
            onChange={(v: any) => updateField('status', v)}
            options={['Ativo', 'Inativo']}
            className="!mb-0"
          />
        </div>
      );
    }

    // FALLBACK GENÉRICO PARA QUALQUER OUTRO TYPE
    const editableEntries = Object.entries(data || {}).filter(
      ([key, val]) =>
        key !== 'id' &&
        (typeof val === 'string' || typeof val === 'number' || val === null || val === undefined)
    );

    if (editableEntries.length === 0) {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormInput
            label="Nome / Título"
            required
            value={data.nome}
            onChange={(v: any) => updateField('nome', v)}
            className="!mb-0"
          />
          <FormInput
            label="Descrição"
            value={data.descricao}
            onChange={(v: any) => updateField('descricao', v)}
            className="!mb-0"
          />
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {editableEntries.map(([key, val]) => (
          <FormInput
            key={key}
            label={key.replace(/_/g, ' ')}
            value={val ?? ''}
            onChange={(v: any) => updateField(key, v)}
            className="!mb-0"
          />
        ))}
      </div>
    );
  };

  return (
    <InteractiveWindow
      id={`generic_modal_${modalType || 'default'}`}
      title={title || meta.title}
      subtitle={meta.subtitle}
      icon={meta.icon}
      headerBg={meta.headerBg}
      defaultWidth={meta.width}
      defaultHeight={meta.height}
      onClose={onClose}
      onSave={onSave ? () => handleSubmit() : undefined}
      saveLabel={isSaving ? 'Salvando...' : isEditing ? 'Salvar Alterações' : 'Salvar Cadastro'}
      isSaving={isSaving}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {renderFormBody()}
      </form>
    </InteractiveWindow>
  );
};

export default GenericModal;
