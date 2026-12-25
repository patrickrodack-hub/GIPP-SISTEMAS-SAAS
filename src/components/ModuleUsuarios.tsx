import React, { useState, useEffect, useContext, useMemo, memo } from 'react';
import { createPortal } from 'react-dom';
import { 
  Shield, Search, Plus, Edit, Trash2, Loader2, Check, X, Info, 
  MapPin, User, Key, Users, BookOpen, Layers, Lock, AlertTriangle, ArrowUpDown,
  Camera, Upload, Image as ImageIcon, Music, Video, Heart, Baby, Globe,
  DollarSign, CreditCard, Activity, FileCheck, FileSpreadsheet, FileText,
  Newspaper, Mail, Sparkles, Award, IdCard, Badge, Database, Palette,
  Settings, ShieldCheck, Book, Car, FileCode
} from 'lucide-react';
import { doc, setDoc, addDoc, collection } from 'firebase/firestore';
import { ChurchContext } from '../context/ChurchContext';

// Categorias organizadas de permissão com 100% dos módulos do sistema GIPP
const CATEGORIAS_PERMISSOES = [
  {
    titulo: "Administrativo & Cadastros",
    desc: "Cadastro de pessoas, visitantes, filiais, patrimônio e frotas",
    icon: Users,
    opcoes: [
      { id: 'access_membros', label: 'Membros (Rol & Fichas)' },
      { id: 'access_acessos_portal', label: 'Acessos do Portal de Membros' },
      { id: 'access_visitantes', label: 'Visitantes & CRM' },
      { id: 'access_igreja', label: 'Sede & Congregações' },
      { id: 'access_patrimonio', label: 'Patrimônio & Bens' },
      { id: 'access_frotas', label: 'Controle de Frotas & Veículos' },
      { id: 'access_loja_virtual', label: 'Loja Virtual, DAV & Retaguarda Comercial' },
      { id: 'access_celulas', label: 'Células & Pequenos Grupos' },
      { id: 'access_ministerios', label: 'Departamentos & Ministérios Gerais' }
    ]
  },
  {
    titulo: "Ministérios Específicos & Cuidado",
    desc: "Louvor, Mídia, Família, Salinha Kids e Missões",
    icon: Heart,
    opcoes: [
      { id: 'access_ministerio_louvor', label: 'Ministério de Louvor, Repertório & Cifras (Auto-Scroll/Metrônomo/Modo Palco)' },
      { id: 'access_ministerio_midia', label: 'Ministério de Mídia (Equipamentos/Escalas)' },
      { id: 'access_ministerio_familia', label: 'Ministério da Família & Aconselhamento' },
      { id: 'access_salinha_kids', label: 'Salinha Kids & Berçário (Check-In)' },
      { id: 'access_missoes', label: 'Departamento de Missões & Projetos' }
    ]
  },
  {
    titulo: "Google Workspace & Nuvem Oficial",
    desc: "Google Meet, Sheets, Docs, Tasks, Calendar, Gmail, Forms e Classroom",
    icon: Globe,
    opcoes: [
      { id: 'access_google_meet', label: 'Google Meet (Salas Virtuais & Videoconferências)' },
      { id: 'access_google_sheets', label: 'Google Sheets (Planilhas Eclesiásticas na Nuvem)' },
      { id: 'access_google_docs', label: 'Google Docs (Documentos e Ofícios Oficiais)' },
      { id: 'access_google_tasks', label: 'Google Tasks (Metas e Checklist da Igreja)' },
      { id: 'access_google_calendar', label: 'Google Calendar (Agenda Oficial Integrada)' },
      { id: 'access_gmail_oficial', label: 'Gmail Eclesiástico Oficial' },
      { id: 'access_google_forms', label: 'Google Forms (Formulários & Enquetes no Drive)' },
      { id: 'access_google_classroom', label: 'Google Classroom (Classes de Discipulado & EAD)' }
    ]
  },
  {
    titulo: "Financeiro, RH & Tesouraria",
    desc: "Dízimos, despesas, conciliações, DRE, carnês e folha de pagamento",
    icon: Layers,
    opcoes: [
      { id: 'access_fin_entradas', label: 'Receitas (Dízimos & Ofertas)' },
      { id: 'access_fin_saidas', label: 'Despesas (Saídas & Pagamentos)' },
      { id: 'access_fin_analise', label: 'DRE Gerencial & Balancetes' },
      { id: 'access_fin_conciliacao', label: 'Conciliação Bancária & DDA' },
      { id: 'access_fin_carnes', label: 'Carnês de Dizimistas & Campanhas' },
      { id: 'access_fin_cadastros', label: 'Fornecedores & Centros de Custo' },
      { id: 'access_dp_contabilidade', label: 'Recursos Humanos (RH) & D.P.' }
    ]
  },
  {
    titulo: "Secretaria & Relatórios Oficiais",
    desc: "Agenda, Atas, Certificados, Carteirinhas e Relatórios Oficiais",
    icon: FileText,
    opcoes: [
      { id: 'access_sec_agenda', label: 'Secretaria & Agenda de Tarefas' },
      { id: 'access_sec_livro_atas', label: 'Livro Oficial de Atas' },
      { id: 'access_sec_certificados', label: 'Emissão de Certificados' },
      { id: 'access_certificados_layouts', label: 'Modelos & Layouts de Certificados (Visualizar / Alterar Padrão)' },
      { id: 'access_carteirinha_studio', label: 'Estúdio de Carteirinhas' },
      { id: 'access_credencial_lote', label: 'Credenciais em Lote' },
      { id: 'access_sec_relatorios', label: 'Central de Relatórios Oficiais (PDF)' }
    ]
  },
  {
    titulo: "Estudos e Capacitações",
    desc: "EAD Cursos de Capacitação, Formação de Obreiros e Teologia Básica",
    icon: BookOpen,
    opcoes: [
      { id: 'access_gestao_cursos', label: 'EAD Cursos de Capacitação' },
      { id: 'access_teologia', label: 'Estudo de Teologia Básico GIPP & Formação de Obreiros' },
      { id: 'access_ebd', label: 'Escola Bíblica (EBD) - Turmas/Chamadas' },
      { id: 'access_biblia', label: 'Bíblia de Estudos & Comentários' }
    ]
  },
  {
    titulo: "Comunicação, Escritório & IA Pastoral",
    desc: "Estúdio de artes, editores DOCs/Planilhas, boletins e inteligência artificial",
    icon: Sparkles,
    opcoes: [
      { id: 'access_midia', label: 'Estúdio de Artes & Mídia' },
      { id: 'access_docs_editor', label: 'GIPP DOCs (Editor de Documentos)' },
      { id: 'access_sheets_editor', label: 'GIPP Planilhas (Editor de Tabelas)' },
      { id: 'access_boletim', label: 'Boletim Informativo Semanal' },
      { id: 'access_email', label: 'Webmail Direto Integrado' },
      { id: 'access_ia', label: 'Assistente Pastoral IA & Sermões' },
      { id: 'access_interativo', label: 'Módulo Interativo & Gamificação' }
    ]
  },
  {
    titulo: "Configurações Globais, Proteção & Governança",
    desc: "Ajustes de sistema, backup, auditoria, lixeira e amparo jurídico",
    icon: Lock,
    opcoes: [
      { id: 'access_config_sistema', label: 'Configurações Gerais do Sistema' },
      { id: 'access_config_visual', label: 'Personalização Visual & Temas' },
      { id: 'access_config_backup', label: 'Backup Geral de Dados (Local/Nuvem)' },
      { id: 'access_auditoria', label: 'Auditoria & Logs de Segurança' },
      { id: 'access_lixeira', label: 'Lixeira Virtual do Sistema' },
      { id: 'access_manual', label: 'Manual do Usuário GIPP' },
      { id: 'access_amparo_legal', label: 'Amparo Constitucional & Jurídico' },
      { id: 'access_registro_software', label: 'Registro do Software & Licença' }
    ]
  }
];

const TOTAL_PERMISSOES_DISPONIVEIS = CATEGORIAS_PERMISSOES.reduce(
  (acc, cat) => acc + cat.opcoes.length,
  0
);

const ModuleUsuarios = memo(() => {
  const { db, dbFirestore, appId, addToast, logAction, user, setUser, setConfirmDialog } = useContext(ChurchContext);

  // Estados locais para pesquisa e filtragem
  const [searchTerm, setSearchTerm] = useState('');
  const [filterNivel, setFilterNivel] = useState('all');
  const [filterCongregacao, setFilterCongregacao] = useState('all');
  const [userColFilters, setUserColFilters] = useState({
    nome: '',
    nivel: '',
    congregacao: '',
    permissoes: ''
  });

  // Estados locais para o Modal de Edição/Criação
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  
  const [formData, setFormData] = useState<any>({
    nome: '',
    usuario: '',
    senha: '',
    fotoUrl: '',
    congregacao_id: 'sede',
    nivel: 'restrito',
    funcao_administrativa: '',
    permissoes: [],
    bloqueado: false
  });

  // Handler para upload da foto do operador
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      addToast('Por favor selecione um arquivo de imagem válido.', 'warning');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      addToast('A imagem deve ter no máximo 2MB.', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) {
        setFormData((prev: any) => ({ ...prev, fotoUrl: result }));
        addToast('Foto anexada com sucesso!', 'success');
      }
    };
    reader.readAsDataURL(file);
  };

  // Filtra operadores válidos (excluindo os excluídos logicamente)
  const usersList = useMemo(() => {
    if (!db.usuarios) return [];
    return db.usuarios.filter((u: any) => !u.deleted);
  }, [db.usuarios]);

  // Aplica filtros de pesquisa, nível e congregação
  const filteredUsers = useMemo(() => {
    return usersList.filter((u: any) => {
      const matchSearch = 
        u.nome?.toLowerCase().includes(searchTerm.toLowerCase()) || 
        u.usuario?.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchNivel = filterNivel === 'all' ? true : u.nivel === filterNivel;
      
      const matchCong = filterCongregacao === 'all' 
        ? true 
        : (filterCongregacao === 'sede' ? (!u.congregacao_id || u.congregacao_id === 'sede') : u.congregacao_id === filterCongregacao);

      // Column filters
      const congName = u.congregacao_id === 'sede' || !u.congregacao_id
        ? 'Sede Principal'
        : db.congregacoes?.find((c: any) => c.id === u.congregacao_id)?.nome || 'Outra';

      const matchColNome = !userColFilters.nome || 
        (u.nome || '').toLowerCase().includes(userColFilters.nome.toLowerCase()) ||
        (u.usuario || '').toLowerCase().includes(userColFilters.nome.toLowerCase());
      
      const matchColNivel = !userColFilters.nivel || 
        (u.nivel || '').toLowerCase().includes(userColFilters.nivel.toLowerCase());
      
      const matchColCong = !userColFilters.congregacao || 
        congName.toLowerCase().includes(userColFilters.congregacao.toLowerCase());

      const permissoesStr = Array.isArray(u.permissoes) ? u.permissoes.join(', ') : '';
      const matchColPerm = !userColFilters.permissoes || 
        permissoesStr.toLowerCase().includes(userColFilters.permissoes.toLowerCase()) ||
        (u.nivel === 'master' && 'todos tudo irrestrito'.includes(userColFilters.permissoes.toLowerCase()));

      return matchSearch && matchNivel && matchCong && matchColNome && matchColNivel && matchColCong && matchColPerm;
    });
  }, [usersList, searchTerm, filterNivel, filterCongregacao, userColFilters, db.congregacoes]);

  // Abre form para adicionar usuário
  const handleOpenAdd = () => {
    setEditingUser(null);
    setFormData({
      nome: '',
      usuario: '',
      senha: '',
      fotoUrl: '',
      congregacao_id: 'sede',
      nivel: 'restrito',
      funcao_administrativa: '',
      permissoes: ['access_manual'], // padrão ativa o manual do usuário
      bloqueado: false
    });
    setIsModalOpen(true);
  };

  // Abre form para editar usuário
  const handleOpenEdit = (operator: any) => {
    setEditingUser(operator);
    setFormData({
      nome: operator.nome || '',
      usuario: operator.usuario || '',
      senha: operator.senha || '',
      fotoUrl: operator.fotoUrl || operator.foto || '',
      congregacao_id: operator.congregacao_id || 'sede',
      nivel: operator.nivel || 'restrito',
      funcao_administrativa: operator.funcao_administrativa || '',
      permissoes: Array.isArray(operator.permissoes) ? [...operator.permissoes] : [],
      bloqueado: !!operator.bloqueado
    });
    setIsModalOpen(true);
  };

  // Preenche permissões recomendadas de acordo com a função escolhida
  const handleFuncaoChange = (val: string) => {
    let perms = [...(formData.permissoes || [])];
    if (val === 'PASTOR PRESIDENTE' || val === 'PASTOR AUXILIAR') {
      perms = [
        'access_membros', 'access_acessos_portal', 'access_visitantes', 'access_igreja', 'access_patrimonio', 'access_celulas', 
        'access_ministerios', 'access_ministerio_louvor', 'access_ministerio_midia', 'access_ministerio_familia',
        'access_sec_agenda', 'access_sec_livro_atas', 'access_sec_certificados', 'access_carteirinha_studio', 'access_credencial_lote',
        'access_ebd', 'access_salinha_kids', 'access_gestao_cursos', 'access_teologia', 'access_biblia', 'access_ia', 'access_boletim', 
        'access_sec_relatorios', 'access_missoes', 'access_manual', 'access_amparo_legal', 'access_registro_software', 'access_frotas', 
        'access_interativo', 'access_docs_editor', 'access_sheets_editor', 'access_midia', 'access_email'
      ];
    } else if (val === 'SECRETARIO') {
      perms = [
        'access_membros', 'access_acessos_portal', 'access_visitantes', 'access_igreja', 'access_celulas', 'access_sec_agenda', 
        'access_sec_livro_atas', 'access_sec_certificados', 'access_carteirinha_studio', 'access_credencial_lote',
        'access_ebd', 'access_salinha_kids', 'access_gestao_cursos', 'access_teologia', 'access_biblia', 'access_boletim', 
        'access_sec_relatorios', 'access_manual', 'access_amparo_legal', 'access_registro_software', 'access_interativo',
        'access_docs_editor', 'access_sheets_editor', 'access_email'
      ];
    } else if (val === 'TESOUREIRO' || val === 'CONTADOR') {
      perms = [
        'access_fin_entradas', 'access_fin_saidas', 'access_fin_analise', 'access_fin_conciliacao', 'access_fin_carnes', 
        'access_fin_cadastros', 'access_dp_contabilidade', 'access_patrimonio', 'access_sec_relatorios', 'access_manual',
        'access_docs_editor', 'access_sheets_editor'
      ];
    } else if (val === 'ADMINISTRADOR') {
      perms = [
        'access_membros', 'access_acessos_portal', 'access_visitantes', 'access_igreja', 'access_patrimonio', 'access_celulas', 
        'access_ministerios', 'access_ministerio_louvor', 'access_ministerio_midia', 'access_ministerio_familia',
        'access_sec_agenda', 'access_sec_livro_atas', 'access_sec_certificados', 'access_carteirinha_studio', 'access_credencial_lote',
        'access_ebd', 'access_salinha_kids', 'access_gestao_cursos', 'access_teologia', 'access_biblia', 'access_boletim', 'access_midia', 
        'access_sec_relatorios', 'access_fin_entradas', 'access_fin_saidas', 'access_fin_analise', 'access_fin_conciliacao', 
        'access_fin_carnes', 'access_fin_cadastros', 'access_dp_contabilidade', 'access_config_sistema', 'access_config_visual', 
        'access_config_backup', 'access_auditoria', 'access_lixeira', 'access_manual', 'access_amparo_legal', 'access_registro_software', 
        'access_frotas', 'access_interativo', 'access_docs_editor', 'access_sheets_editor', 'access_missoes', 'access_email', 'access_ia'
      ];
    } else if (val === 'ADVOGADO') {
      perms = ['access_igreja', 'access_patrimonio', 'access_sec_relatorios', 'access_manual', 'access_amparo_legal', 'access_registro_software', 'access_docs_editor'];
    } else if (val === 'LIDER DE DEPARTAMENTO') {
      perms = ['access_ministerios', 'access_ministerio_louvor', 'access_ministerio_midia', 'access_ministerio_familia', 'access_sec_agenda', 'access_manual'];
    } else if (val === 'AUXILIAR') {
      perms = ['access_sec_agenda', 'access_ebd', 'access_gestao_cursos', 'access_manual', 'access_interativo'];
    } else if (val === 'MUSICO') {
      perms = ['access_ministerio_louvor', 'access_manual', 'access_interativo'];
    }
    setFormData({ ...formData, funcao_administrativa: val, permissoes: perms });
  };

  // Liga/desliga permissão individual
  const handleTogglePermission = (id: string) => {
    const current = formData.permissoes || [];
    const updated = current.includes(id) ? current.filter((item: string) => item !== id) : [...current, id];
    setFormData({ ...formData, permissoes: updated });
  };

  // Seleciona tudo de um grupo
  const handleSelectAllGroup = (cat: any) => {
    const current = formData.permissoes || [];
    const grpIds = cat.opcoes.map((o: any) => o.id);
    const filtered = current.filter((id: string) => !grpIds.includes(id));
    setFormData({ ...formData, permissoes: [...filtered, ...grpIds] });
  };

  // Limpa tudo de um grupo
  const handleClearGroup = (cat: any) => {
    const current = formData.permissoes || [];
    const grpIds = cat.opcoes.map((o: any) => o.id);
    setFormData({ ...formData, permissoes: current.filter((id: string) => !grpIds.includes(id)) });
  };

  // Deleta usuário (Exclusão lógica marcando deleted: true!)
  const handleDeleteUser = (uId: string, uName: string) => {
    setConfirmDialog({
      isOpen: true,
      title: "Desativar Operador",
      message: `Tem certeza que deseja bloquear e remover o acesso do usuário "${uName}"? Esta ação é imediata.`,
      onConfirm: async () => {
        try {
          await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'usuarios', uId), { deleted: true }, { merge: true });
          logAction('EXCLUSÃO_USUARIO', `Desativou o operador: ${uName}`, 'usuarios', uId);
          addToast(`Operador ${uName} foi desativado com sucesso.`, "success");
        } catch (err) {
          addToast("Erro ao desativar o usuário no servidor.", "error");
        }
      }
    });
  };

  // Submissão do Formulário de Usuário
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nome.trim()) return addToast("Preencha o Nome Completo.", "warning");
    if (!formData.usuario.trim()) return addToast("Preencha o Usuário (Login).", "warning");
    if (!formData.senha.trim()) return addToast("Preencha a Senha de Acesso.", "warning");

    // Validação preventiva de Login Duplicado
    const cleanLogin = formData.usuario.trim().toLowerCase();
    const isLoginUsed = usersList.some((u: any) => 
      u.usuario?.trim().toLowerCase() === cleanLogin && 
      u.id !== editingUser?.id
    );
    if (isLoginUsed) {
      return addToast(`Erro: O login de usuário "${formData.usuario}" já está em uso por outro operador!`, "error");
    }

    setIsSaving(true);
    try {
      const payload = {
        nome: formData.nome.trim(),
        usuario: formData.usuario.trim(),
        senha: formData.senha.trim(),
        fotoUrl: formData.fotoUrl || '',
        foto: formData.fotoUrl || '',
        congregacao_id: formData.congregacao_id,
        nivel: formData.nivel,
        funcao_administrativa: formData.funcao_administrativa,
        permissoes: formData.nivel === 'master' ? [] : formData.permissoes,
        bloqueado: !!formData.bloqueado,
        updatedAt: new Date().toISOString()
      };

      if (editingUser) {
        // Atualiza operador existente
        await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'usuarios', editingUser.id), payload, { merge: true });
        logAction('EDICAO_USUARIO', `Atualizou regras de acesso para o operador: ${payload.nome}`, 'usuarios', editingUser.id);
        addToast("Operador atualizado com sucesso!", "success");
      } else {
        // Cria novo operador
        const newDocRef = await addDoc(collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'usuarios'), {
          ...payload,
          createdAt: new Date().toISOString()
        });
        logAction('CRIACAO_USUARIO', `Cadastrou o novo operador: ${payload.nome}`, 'usuarios', newDocRef.id);
        addToast("Novo operador cadastrado com sucesso!", "success");
      }

      // Se o usuário editado é o operador atualmente conectado, atualiza o perfil em tempo real
      if (user && setUser && (user.id === editingUser?.id || user.usuario === payload.usuario)) {
        setUser((prev: any) => ({ ...prev, ...payload }));
      }

      setIsModalOpen(false);
    } catch (err) {
      console.error(err);
      addToast("Erro ao salvar operador. Verifique sua conexão.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="h-full flex flex-col space-y-5 animate-entrance">
      {/* Cabeçalho do Painel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-800/60 flex items-center justify-center shrink-0">
            <Shield size={24}/>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">Usuários & Níveis</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              Gestão e refinamento de permissões do sistema · {filteredUsers.length} {filteredUsers.length === 1 ? 'operador' : 'operadores'}
            </p>
          </div>
        </div>
        <button 
          onClick={handleOpenAdd}
          className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus size={16}/> Novo Operador
        </button>
      </div>

      {/* Barra de Filtros e Pesquisa */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-wrap gap-3 items-center justify-between">
        <div className="relative flex-1 min-w-[260px]">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input 
            type="text" 
            placeholder="Pesquisar operadores..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-indigo-500 transition-colors placeholder:text-slate-400 bg-slate-50/80 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 text-slate-900 dark:text-slate-100"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <select 
            value={filterNivel}
            onChange={(e) => setFilterNivel(e.target.value)}
            className="border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs font-semibold bg-slate-50/80 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 text-slate-700 dark:text-slate-200 outline-none focus:border-indigo-500 transition-colors cursor-pointer"
          >
            <option value="all">Nível: Todos</option>
            <option value="master">Nível: MASTER (Irrestrito)</option>
            <option value="restrito">Nível: RESTRITO (Modulado)</option>
          </select>

          <select 
            value={filterCongregacao}
            onChange={(e) => setFilterCongregacao(e.target.value)}
            className="border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs font-semibold bg-slate-50/80 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 text-slate-700 dark:text-slate-200 outline-none focus:border-indigo-500 transition-colors cursor-pointer"
          >
            <option value="all">Congregação: Todas</option>
            <option value="sede">Sede Principal</option>
            {db.congregacoes?.filter((c: any) => !c.deleted).map((c: any) => (
              <option key={c.id} value={c.id}>{c.nome}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Listagem de Operadores */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden flex-1 flex flex-col">
        {filteredUsers.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
            <Shield size={42} className="text-slate-300 dark:text-slate-600 mb-3" />
            <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">Nenhum operador encontrado</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Experimente ajustar seus termos de busca ou filtros.</p>
          </div>
        ) : (
          <div className="overflow-x-auto gipp-table-container">
            <table className="w-full text-left border-collapse gipp-table">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200/80 dark:border-slate-700">
                <tr>
                  <th 
                    className="p-3 text-xs font-bold text-slate-600 dark:text-slate-300"
                    data-tooltip="Nome do Operador e login: Identificação cadastral e credencial de acesso ao painel do sistema."
                  >
                    <div className="flex flex-col gap-1.5">
                      <span>Nome do Operador / Login</span>
                      <input 
                        type="text" 
                        placeholder="Filtrar..." 
                        value={userColFilters.nome} 
                        onChange={e => setUserColFilters({...userColFilters, nome: e.target.value})}
                        className="px-2.5 py-1 text-[11px] font-medium border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 w-full"
                      />
                    </div>
                  </th>
                  <th 
                    className="p-3 text-xs font-bold text-slate-600 dark:text-slate-300"
                    data-tooltip="Nível de Acesso: Define a autoridade do operador (Master, Administrador, Operador, etc.)."
                  >
                    <div className="flex flex-col gap-1.5">
                      <span>Nível</span>
                      <input 
                        type="text" 
                        placeholder="Filtrar..." 
                        value={userColFilters.nivel} 
                        onChange={e => setUserColFilters({...userColFilters, nivel: e.target.value})}
                        className="px-2.5 py-1 text-[11px] font-medium border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 w-full"
                      />
                    </div>
                  </th>
                  <th 
                    className="p-3 text-xs font-bold text-slate-600 dark:text-slate-300"
                    data-tooltip="Filial / Congregação: Vinculação territorial deste operador à sede principal ou filial."
                  >
                    <div className="flex flex-col gap-1.5">
                      <span>Filial / Congregação</span>
                      <input 
                        type="text" 
                        placeholder="Filtrar..." 
                        value={userColFilters.congregacao} 
                        onChange={e => setUserColFilters({...userColFilters, congregacao: e.target.value})}
                        className="px-2.5 py-1 text-[11px] font-medium border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 w-full"
                      />
                    </div>
                  </th>
                  <th 
                    className="p-3 text-xs font-bold text-slate-600 dark:text-slate-300"
                    data-tooltip="Permissões Habilitadas: Filtre pelo nome de módulos específicos para auditar operadores autorizados."
                  >
                    <div className="flex flex-col gap-1.5">
                      <span>Permissões Habilitadas</span>
                      <input 
                        type="text" 
                        placeholder="Filtrar..." 
                        value={userColFilters.permissoes} 
                        onChange={e => setUserColFilters({...userColFilters, permissoes: e.target.value})}
                        className="px-2.5 py-1 text-[11px] font-medium border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 w-full"
                      />
                    </div>
                  </th>
                  <th 
                    className="p-3 text-xs font-bold text-slate-600 dark:text-slate-300 text-right align-top pt-3.5 gipp-col-actions"
                    data-tooltip="Ações Operacionais: Edição e desativação de operadores. Coluna fixa à direita."
                  >
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredUsers.map((operator: any) => {
                  const congName = operator.congregacao_id === 'sede' || !operator.congregacao_id
                    ? 'Sede Principal'
                    : db.congregacoes?.find((c: any) => c.id === operator.congregacao_id)?.nome || 'Outra';

                  return (
                    <tr
                      key={operator.id}
                      onDoubleClick={(e) => {
                        const target = e.target as HTMLElement;
                        if (target.closest('button, a, input, select, textarea, label')) return;
                        handleOpenEdit(operator);
                      }}
                      title="Clique duas vezes para editar este operador"
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
                    >
                      <td className="p-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center font-bold text-xs border border-slate-200 dark:border-slate-700 overflow-hidden shrink-0">
                            {operator.fotoUrl || operator.foto ? (
                              <img src={operator.fotoUrl || operator.foto} alt={operator.nome} className="w-full h-full object-cover" />
                            ) : (
                              operator.nome?.charAt(0).toUpperCase()
                            )}
                          </div>
                          <div>
                            <div className="font-semibold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2 leading-tight">
                              <span>{operator.nome}</span>
                              {operator.bloqueado && (
                                <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                                  · Bloqueado
                                </span>
                              )}
                            </div>
                            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 block mt-0.5">@{operator.usuario}</span>
                          </div>
                        </div>
                      </td>
                      <td className="p-3.5">
                        {operator.nivel === 'master' ? (
                          <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-400">
                            Master
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                            Restrito
                          </span>
                        )}
                      </td>
                      <td className="p-3.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                        <span className="flex items-center gap-1.5">
                          <MapPin size={14} className="text-indigo-500 dark:text-indigo-400 shrink-0"/> {congName}
                        </span>
                      </td>
                      <td className="p-3.5">
                        {operator.nivel === 'master' ? (
                          <span className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold">
                            Acesso Pleno (Geral)
                          </span>
                        ) : (
                          <span className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                            <strong className="text-slate-900 dark:text-slate-100">{operator.permissoes?.length || 0} de {TOTAL_PERMISSOES_DISPONIVEIS}</strong> módulos concedidos
                          </span>
                        )}
                      </td>
                      <td className="p-3.5 text-right gipp-col-actions">
                        <div className="inline-flex gap-1.5">
                          <button 
                            onClick={() => handleOpenEdit(operator)}
                            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-indigo-400 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition-colors cursor-pointer"
                            title="Editar Operador"
                          >
                            <Edit size={15}/>
                          </button>
                          <button 
                            onClick={() => handleDeleteUser(operator.id, operator.nome)}
                            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-rose-400 text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                            title="Desativar Operador"
                          >
                            <Trash2 size={15}/>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL COGNITIVO CUSTOMIZADO: EDIÇÃO & PERMISSÕES EM GRID */}
      {isModalOpen && createPortal(
        <div className="fixed inset-0 z-[11000] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs animate-entrance print:hidden">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-5xl w-full overflow-hidden flex flex-col h-[90vh] border border-slate-200 dark:border-slate-800">
            
            {/* Modal Header */}
            <div className="px-6 py-5 bg-slate-900 dark:bg-slate-950 flex justify-between items-center shrink-0 border-b border-slate-800">
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-12 h-12 bg-indigo-500/20 border border-indigo-400/30 rounded-xl flex items-center justify-center text-indigo-300 shrink-0">
                  <Shield size={24}/>
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-400">
                    Segurança & Controle · Operadores
                  </p>
                  <h3 className="font-bold text-xl tracking-tight text-white truncate">
                    {editingUser ? 'Atualizar Operador' : 'Novo Operador de Acesso'}
                  </h3>
                </div>
              </div>
              <button 
                onClick={() => setIsModalOpen(false)} 
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors shrink-0 ml-3 cursor-pointer"
                aria-label="Fechar modal"
              >
                <X size={20}/>
              </button>
            </div>

            {/* Modal Content Board */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar bg-slate-50/70 dark:bg-slate-950/40">
              
              <form onSubmit={handleSubmit} id="operator-form" className="space-y-6">
                
                {/* Form Inputs Grid */}
                <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-5">
                  <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400">Informações de Credenciais & Perfil</h4>
                  
                  {/* Anexo de Foto do Usuário */}
                  <div className="bg-slate-50/80 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200/80 dark:border-slate-700/80 flex flex-col sm:flex-row items-center gap-5">
                    <div className="relative group shrink-0">
                      <div className="w-20 h-20 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center overflow-hidden text-slate-400">
                        {formData.fotoUrl ? (
                          <img src={formData.fotoUrl} alt="Foto do Usuário" className="w-full h-full object-cover" />
                        ) : (
                          <User size={34} className="text-slate-300 dark:text-slate-600" />
                        )}
                      </div>
                      {formData.fotoUrl && (
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, fotoUrl: '' })}
                          className="absolute -top-2 -right-2 p-1 rounded-full bg-rose-600 text-white shadow-sm hover:bg-rose-700 transition-colors cursor-pointer"
                          title="Remover Foto"
                        >
                          <X size={12} />
                        </button>
                      )}
                    </div>
                    
                    <div className="flex-1 w-full space-y-2">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                        <Camera size={14} className="text-indigo-500 dark:text-indigo-400" /> Foto de Perfil do Operador
                      </label>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        Anexe a imagem do operador. Ela será exibida quando o usuário estiver conectado ao sistema e nos menus do portal.
                      </p>
                      
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs transition-colors whitespace-nowrap shrink-0">
                          <Upload size={14} /> Anexar Foto
                          <input 
                            type="file" 
                            accept="image/*" 
                            onChange={handlePhotoUpload} 
                            className="hidden" 
                          />
                        </label>

                        <span className="text-xs text-slate-400 font-medium">ou</span>

                        <input 
                          type="url" 
                          placeholder="URL da foto (http://...)" 
                          value={formData.fotoUrl} 
                          onChange={(e) => setFormData({ ...formData, fotoUrl: e.target.value })} 
                          className="flex-1 min-w-[200px] px-3 py-2 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-indigo-500 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400" 
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    
                    <div>
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5"><User size={13} className="text-indigo-500 dark:text-indigo-400"/> Nome Completo</label>
                      <input 
                        type="text"
                        required
                        value={formData.nome}
                        onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                        className="w-full px-3.5 py-2.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-indigo-500 transition-colors bg-slate-50/70 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                        placeholder="Ex: João da Silva"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5"><User size={13} className="text-indigo-500 dark:text-indigo-400"/> Usuário (Login)</label>
                      <input 
                        type="text"
                        required
                        value={formData.usuario}
                        onChange={(e) => setFormData({ ...formData, usuario: e.target.value.toLowerCase().replace(/\s/g, "") })}
                        className="w-full px-3.5 py-2.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-indigo-500 transition-colors bg-slate-50/70 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                        placeholder="Ex: joaosilva"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5"><Key size={13} className="text-indigo-500 dark:text-indigo-400"/> Senha de Acesso</label>
                      <input 
                        type={user?.id === 'dev' ? "text" : "password"}
                        required
                        value={formData.senha}
                        onChange={(e) => setFormData({ ...formData, senha: e.target.value })}
                        className="w-full px-3.5 py-2.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-indigo-500 transition-colors bg-slate-50/70 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                        placeholder="Ex: d123m456"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5"><MapPin size={13} className="text-indigo-500 dark:text-indigo-400"/> Congregação</label>
                      <select 
                        value={formData.congregacao_id}
                        onChange={(e) => setFormData({ ...formData, congregacao_id: e.target.value })}
                        className="w-full px-3.5 py-2.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-indigo-500 transition-colors bg-slate-50/70 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 text-slate-900 dark:text-slate-100 cursor-pointer"
                      >
                        <option value="sede">Sede Principal</option>
                        {db.congregacoes?.filter((c: any) => !c.deleted).map((c: any) => (
                          <option key={c.id} value={c.id}>{c.nome}</option>
                        ))}
                      </select>
                    </div>

                  </div>

                  {/* Campo de Status da Conta */}
                  <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h5 className="text-xs font-bold text-slate-800 dark:text-slate-200">Status de Operabilidade da Conta</h5>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Se bloqueado, o operador perderá o acesso instantaneamente às credenciais e painéis do GIPP.</p>
                    </div>
                    <label className="inline-flex items-center cursor-pointer select-none">
                      <input 
                        type="checkbox"
                        checked={!!formData.bloqueado}
                        onChange={(e) => setFormData({ ...formData, bloqueado: e.target.checked })}
                        className="sr-only peer"
                      />
                      <div className="relative w-11 h-6 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-rose-600"></div>
                      <span className="ms-3 text-xs font-bold">
                        {formData.bloqueado ? (
                          <span className="text-rose-600 dark:text-rose-400">Bloqueado</span>
                        ) : (
                          <span className="text-emerald-600 dark:text-emerald-400">Ativo (Permitido)</span>
                        )}
                      </span>
                    </label>
                  </div>

                </div>

                {/* Níveis de Segurança */}
                <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800">
                  <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-4">Nível de Permissão Fundamental</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
                    
                    <label className={`flex items-start gap-3.5 p-4 rounded-xl cursor-pointer border transition-colors ${formData.nivel === 'master' ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-400 dark:border-indigo-700' : 'bg-slate-50/50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'}`}>
                      <input 
                        type="radio" 
                        name="nivel" 
                        value="master" 
                        checked={formData.nivel === 'master'} 
                        onChange={() => setFormData({ ...formData, nivel: 'master', funcao_administrativa: '' })}
                        className="mt-1 accent-indigo-600"
                      />
                      <div>
                        <span className="font-bold text-sm text-slate-900 dark:text-slate-100 block leading-snug mb-1">Nível MASTER</span>
                        <span className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed block">Acesso total e irrestrito ao sistema. Ignora as caixas de seleção de permissão abaixo.</span>
                      </div>
                    </label>

                    <label className={`flex items-start gap-3.5 p-4 rounded-xl cursor-pointer border transition-colors ${formData.nivel === 'restrito' ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-400 dark:border-indigo-700' : 'bg-slate-50/50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'}`}>
                      <input 
                        type="radio" 
                        name="nivel" 
                        value="restrito" 
                        checked={formData.nivel === 'restrito'} 
                        onChange={() => setFormData({ ...formData, nivel: 'restrito' })}
                        className="mt-1 accent-indigo-600"
                      />
                      <div>
                        <span className="font-bold text-sm text-slate-900 dark:text-slate-100 block leading-snug mb-1">Nível RESTRITO (Modulado)</span>
                        <span className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed block">As restrições de menu e operações serão baseadas estritamente nas caixas de seleção marcadas abaixo.</span>
                      </div>
                    </label>

                  </div>

                  {formData.nivel === 'restrito' && (
                    <div className="border-t border-slate-100 dark:border-slate-800 pt-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div>
                        <h5 className="text-xs font-bold text-indigo-700 dark:text-indigo-400">Módulo de Governança Administrativa</h5>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">Importe um conjunto recomendado de permissões ao selecionar uma governança administrativa:</p>
                      </div>
                      <select 
                        value={formData.funcao_administrativa}
                        onChange={(e) => handleFuncaoChange(e.target.value)}
                        className="border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs font-semibold bg-slate-50/80 dark:bg-slate-800 text-slate-700 dark:text-slate-200 outline-none focus:border-indigo-500 transition-colors cursor-pointer"
                      >
                        <option value="">Nenhuma (Personalizado do Zero)</option>
                        <option value="PASTOR PRESIDENTE">Operador: Pastor Presidente / Auxiliar</option>
                        <option value="SECRETARIO">Operador: Secretário Geral</option>
                        <option value="TESOUREIRO">Operador: Tesoureiro / Contador / Auditor</option>
                        <option value="ADMINISTRADOR">Operador: Administrador Geral</option>
                        <option value="ADVOGADO">Operador: Jurídico / Advogado</option>
                        <option value="LIDER DE DEPARTAMENTO">Operador: Líder de Ministério</option>
                        <option value="MUSICO">Operador: Músico / Ministério de Louvor</option>
                        <option value="AUXILIAR">Operador: Auxiliar / Apoio Voluntário</option>
                      </select>
                    </div>
                  )}
                </div>

                {/* Grid das Permissões (Exibido apenas em nível restrito!) */}
                {formData.nivel === 'master' ? (
                  <div className="bg-indigo-50/80 dark:bg-indigo-950/40 p-5 rounded-2xl border border-indigo-200/70 dark:border-indigo-800/60 flex items-start gap-3.5">
                    <Info size={20} className="text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5"/>
                    <div>
                      <h4 className="font-bold text-indigo-900 dark:text-indigo-200 text-sm mb-1">Acesso Irrestrito Ativado</h4>
                      <p className="text-xs text-indigo-800 dark:text-indigo-300 leading-relaxed">Os operadores pertencentes ao nível <strong>MASTER</strong> têm permissão irrestrita para visualizar dados e gerir registros em todos os módulos e filiais.</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <Lock size={15} className="text-indigo-600 dark:text-indigo-400"/>
                      <h4 className="text-xs font-bold text-slate-600 dark:text-slate-300">Painel Modular de Permissões de Acesso (Todos os Módulos do Sistema)</h4>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-4">
                      {CATEGORIAS_PERMISSOES.map((cat, idx) => (
                        <div key={idx} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex flex-col h-full">
                          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800 gap-2">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="p-2 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 rounded-xl shrink-0"><cat.icon size={17}/></div>
                              <div className="min-w-0">
                                <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 tracking-tight truncate">{cat.titulo}</h4>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">{cat.desc}</p>
                              </div>
                            </div>
                            <div className="flex gap-1.5 shrink-0">
                              <button 
                                type="button" 
                                onClick={() => handleSelectAllGroup(cat)} 
                                className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                              >
                                Tudo
                              </button>
                              <button 
                                type="button" 
                                onClick={() => handleClearGroup(cat)} 
                                className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                              >
                                Limpar
                              </button>
                            </div>
                          </div>
                          
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1">
                            {cat.opcoes.map(opt => {
                              const isChecked = formData.permissoes?.includes(opt.id);
                              return (
                                <label 
                                  key={opt.id} 
                                  className={`flex items-center gap-2.5 p-2.5 rounded-xl cursor-pointer transition-colors border ${isChecked ? 'bg-indigo-50/60 dark:bg-indigo-950/40 border-indigo-300 dark:border-indigo-700 text-slate-900 dark:text-slate-100' : 'bg-slate-50/40 dark:bg-slate-800/40 border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                                >
                                  <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${isChecked ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600'}`}>
                                    {isChecked && <Check size={11} strokeWidth={3}/>}
                                  </div>
                                  <input 
                                    type="checkbox" 
                                    className="hidden" 
                                    checked={isChecked || false}
                                    onChange={() => handleTogglePermission(opt.id)}
                                  />
                                  <span className="text-xs font-medium leading-tight select-none">{opt.label}</span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              </form>

            </div>

            {/* Modal Actions Footer */}
            <div className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-6 py-4 flex items-center justify-between shrink-0">
              <button 
                type="button" 
                onClick={() => setIsModalOpen(false)}
                className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 font-semibold text-xs transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              
              <button 
                type="submit" 
                form="operator-form"
                disabled={isSaving}
                className="flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {isSaving ? <Loader2 size={15} className="animate-spin"/> : <Check size={15}/>} 
                {isSaving ? 'Salvando configurações...' : 'Salvar Regras de Acesso'}
              </button>
            </div>

          </div>
        </div>,
        document.body
      )}

    </div>
  );
});

export default ModuleUsuarios;
