import React, { useState, useEffect, useContext, createContext, useMemo, memo, useRef, isValidElement } from 'react';
import { createPortal } from 'react-dom';
import jsPDF from 'jspdf';
import { appAlert } from '../utils/appDialogs';
import html2canvas from 'html2canvas';
import { toPng, toJpeg, toBlob } from 'html-to-image';
import { 
  PieChart, Pie, Cell, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar, Legend, LineChart, Line
} from 'recharts';
import { 
  LayoutDashboard, Users, Building2, CreditCard, FileText, Settings, 
  LogOut, ChevronDown, ChevronRight, Plus, Edit, Trash2, Printer, 
  Search, Menu, X, DollarSign, BookOpen, Globe, Calendar, UserCheck, 
  CheckCircle, AlertCircle, ArrowUpCircle, ArrowDownCircle, Filter, MapPin, Briefcase, Heart, GraduationCap, Shield, Download,
  ClipboardList, Gift, PieChart as PieChartIcon, Upload, Image as ImageIcon, Database, Save, RefreshCw, Trash,
  Phone, Mail, Code, Info, Share2, Home, FileBadge, Stamp, Wifi, WifiOff, Star, HeartHandshake, Camera,
  CheckSquare, MessageCircle, Send, PlayCircle, Clock, List, Smartphone, User, UserPlus, Video,
  FileSpreadsheet, CheckCheck, Flag, Smile, Copy, Bold, Italic, Type, Activity, Receipt, RotateCcw, Ban, Archive, Printer as PrinterIcon,
  MoreVertical, Bell, BellRing, Truck, Layers, Lock, ScrollText, Megaphone, Award, FileBarChart, Mic,
  FileCheck, Paperclip, ExternalLink, FileJson, UploadCloud, AlertTriangle, Check, EyeOff, Eye, Tent, Footprints, Zap, ZapOff, Target, Cloud,
  TrendingUp, TrendingDown, PenTool, Book, Droplets, ChevronLeft, Sparkles, Cpu, Palette, Loader2, MessageSquare, Music,
  MousePointer2, Move, Type as TypeIcon, ImagePlus, DownloadCloud, GitBranch, History,
  MonitorPlay, Palette as PaletteIcon, Hash, Printer as PrintIcon, Wallet, Landmark, FileInput, RotateCcw as RestoreIcon,
  LayoutTemplate, MousePointerClick, Image, Baby, HardHat, ShieldCheck, QrCode, UserCircle, Maximize, Minimize,
  Sun, Moon, Package, Flame, Minus, Newspaper, BookOpenText, IdCard, Badge,
  Inbox, Send as SendIcon, Reply, Forward, MoreHorizontal, Key, Headset, Server, Sliders,
  ArrowRightLeft, ShieldAlert, ArrowUpDown, ArrowUp, ArrowDown, HelpCircle, SlidersHorizontal,
  CalendarDays
} from 'lucide-react';

import { 
  getFirestore, collection, doc, addDoc, updateDoc, deleteDoc, 
  setDoc, onSnapshot, query, writeBatch, where, getDocs,
  enableIndexedDbPersistence
} from 'firebase/firestore';

import { preprocessImage, storeMedia, getMedia, clearMedia } from '../lib/indexedDbService';

import {
  ChurchContext, CachedImage, callGeminiAI, resizeImageAndCompress,
  Button, FormInput, FormSelect, BackupModal, ConfirmModal,
  GenericTable, GenericModal, PageBoundaryIndicators, DocumentPreviewModal, PrintSystem,
  AutocompleteRecipient, SharedEmailModule,
  playMenuSound, playNotificationSound, getTodayDate, formatDateLocal, isValidCPF, formatCPF,
  copyToClipboard, generatePixPayload, safeRender, safeText, ICON_MAP, getIcon, THEME_COLORS, REGRA_DOMINGOS, PortalHeader
} from '../App';

import { InteractiveWindow } from './InteractiveWindow';
import { CartaTransferenciaEclesiastica } from './CartaTransferenciaEclesiastica';
import { PainelPulpitoCulto } from './PainelPulpitoCulto';
import { GestaoVisitasPastorais } from './GestaoVisitasPastorais';
import { TermoCautelaManager } from './TermoCautelaPatrimonio';
import ModuleInscricoesEventos from './ModuleInscricoesEventos';

// Exporting component
const ModuleSecretariaIntegrada = () => {
    const { db, collection, dbFirestore, appId, addToast, setPrintMode, setPrintData, setPreviewOpen, setDoc, doc, logAction, deleteItem, openModal, addDoc, deleteDoc, setConfirmDialog } = useContext(ChurchContext);
    const [tab, setTab] = useState('contatos');
    const [selectedMembers, setSelectedMembers] = useState([]);
    const [msgTemplate, setMsgTemplate] = useState('');
    const [loadingAi, setLoadingAi] = useState(false);
    const [viewMode, setViewMode] = useState('kanban'); // NOVO: Controle de visualização (Lista ou Kanban)
    const [congregacaoFilter, setCongregacaoFilter] = useState('todas'); // NOVO: Filtro de Congregação

    // States for Task Reminder Modal
    const [showReminderModal, setShowReminderModal] = useState(false);
    const [selectedTaskForReminder, setSelectedTaskForReminder] = useState<any>(null);
    const [reminderType, setReminderType] = useState('1_hour'); // '1_hour' | '1_day' | 'specific'
    const [reminderSpecificTime, setReminderSpecificTime] = useState('');

    // Form States for Contatos da Secretaria
    const [contactForm, setContactForm] = useState({
        nome: '',
        tipo_contato: 'PF', // PF ou PJ
        categoria: 'Membro', // Categoria de Contato (Membro, Fornecedor, etc.)
        cargo_eclesiastico: '', // PF apenas
        cpf: '', // PF apenas
        rg: '', // PF apenas
        data_nascimento: '', // PF apenas
        tipo_instituicao: '', // PJ apenas (Igreja, Conjunto, Departamento, outro)
        presidente: '', // PJ apenas
        responsaveis: '', // PJ apenas
        cnpj: '', // PJ apenas
        endereco: '',
        cidade: '',
        uf: '',
        cep: '',
        bairro: '',
        telefone: '',
        telefone_outro: '',
        email: '',
        observacoes: ''
    });
    const [editingContactId, setEditingContactId] = useState(null);
    const [showContactModal, setShowContactModal] = useState(false);
    const [selectedReportColumns, setSelectedReportColumns] = useState(['nome', 'tipo_contato', 'cargo_presidente', 'telefone', 'cidade']);
    const [showReportSelector, setShowReportSelector] = useState(false);
    const [contactSearch, setContactSearch] = useState('');
    const [contactTypeFilter, setContactTypeFilter] = useState('all');
    const [contactCategoryFilter, setContactCategoryFilter] = useState('all');
    const [contactColFilters, setContactColFilters] = useState({
        tipo: '',
        nome: '',
        categoria: '',
        cargo: '',
        contato: '',
        cidade: ''
    });

    const [contatosSortConfig, setContatosSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null);
    const [activeTooltipCol, setActiveTooltipCol] = useState<string | null>(null);

    const handleToggleSort = (key: string) => {
        try { playMenuSound(); } catch (e) {}
        setContatosSortConfig(curr => {
            if (!curr || curr.key !== key) return { key, direction: 'asc' };
            if (curr.direction === 'asc') return { key, direction: 'desc' };
            return null;
        });
    };

    const getContatoTooltipInfo = (col: string) => {
        switch (col) {
            case 'tipo':
                return {
                    desc: 'Tipo de contato eclesiástico ou parceiro (Pessoa Física ou Pessoa Jurídica).',
                    impacto: 'Filtre por tipo ou ordene pelas setas (▲/▼) para separar rapidamente empresas de membros e obreiros.'
                };
            case 'nome':
                return {
                    desc: 'Nome civil do membro/obreiro ou Razão Social / Nome Fantasia da instituição cadastrada.',
                    impacto: 'Filtre por trechos do nome. A ordenação alfabética (A-Z ou Z-A) organiza a agenda da secretaria.'
                };
            case 'categoria':
                return {
                    desc: 'Classificação setorial da secretaria (ex: Membro, Obreiro/Líder, Igreja Parceira, Fornecedor, Prestador de Serviços).',
                    impacto: 'Permite filtrar apenas categorias específicas. A ordenação agrupa os contatos por área de atuação.'
                };
            case 'cargo':
                return {
                    desc: 'Cargo ou função ministerial (Pastor, Evangelista, Diácono) ou Representante Legal / Presidente da entidade.',
                    impacto: 'Filtre por função para convocações ministeriais. A ordenação alfabética padroniza listas e atas.'
                };
            case 'contato':
                return {
                    desc: 'Canais oficiais de comunicação rápida: telefone celular com DDD, WhatsApp e e-mail.',
                    impacto: 'Filtre por operadora, prefixo de DDD ou domínio de e-mail para envio de circulares pastorais.'
                };
            case 'cidade':
                return {
                    desc: 'Município e Estado (UF) onde o contato ou entidade reside/está sediada.',
                    impacto: 'Permite localizar contatos por localidade geográfica ou ordenar de A-Z para caravanas e eventos regionais.'
                };
            default:
                return {
                    desc: 'Dados cadastrais da secretaria integrada.',
                    impacto: 'Use os filtros rápidos para restringir dados em tempo real.'
                };
        }
    };

    const myContatos = db.secretaria_contatos || [];

    const handleSaveContact = async (e) => {
        e.preventDefault();
        try {
            const dataObj = {
                ...contactForm,
                updated_at: new Date().toISOString()
            };

            if (editingContactId) {
                await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'secretaria_contatos', editingContactId), dataObj, { merge: true });
                logAction('EDIÇÃO', `Secretaria atualizou contato "${contactForm.nome}"`, 'secretaria_contatos', editingContactId);
                addToast("Contato atualizado com sucesso!", "success");
            } else {
                const docRef = await addDoc(collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'secretaria_contatos'), {
                    ...dataObj,
                    created_at: new Date().toISOString()
                });
                logAction('CADASTRO', `Secretaria cadastrou contato "${contactForm.nome}"`, 'secretaria_contatos', docRef.id);
                addToast("Contato cadastrado com sucesso!", "success");
            }
            setShowContactModal(false);
            resetContactForm();
        } catch (error) {
            console.error(error);
            addToast("Erro ao gravar contato.", "error");
        }
    };

    const resetContactForm = () => {
        setContactForm({
            nome: '',
            tipo_contato: 'PF',
            categoria: 'Membro',
            cargo_eclesiastico: '',
            cpf: '',
            rg: '',
            data_nascimento: '',
            tipo_instituicao: '',
            presidente: '',
            responsaveis: '',
            cnpj: '',
            endereco: '',
            cidade: '',
            uf: '',
            cep: '',
            bairro: '',
            telefone: '',
            telefone_outro: '',
            email: '',
            observacoes: ''
        });
        setEditingContactId(null);
    };

    const handleEditContact = (item) => {
        setContactForm({
            nome: item.nome || '',
            tipo_contato: item.tipo_contato || 'PF',
            categoria: item.categoria || 'Membro',
            cargo_eclesiastico: item.cargo_eclesiastico || '',
            cpf: item.cpf || '',
            rg: item.rg || '',
            data_nascimento: item.data_nascimento || '',
            tipo_instituicao: item.tipo_instituicao || '',
            presidente: item.presidente || '',
            responsaveis: item.responsaveis || '',
            cnpj: item.cnpj || '',
            endereco: item.endereco || '',
            cidade: item.cidade || '',
            uf: item.uf || '',
            cep: item.cep || '',
            bairro: item.bairro || '',
            telefone: item.telefone || '',
            telefone_outro: item.telefone_outro || '',
            email: item.email || '',
            observacoes: item.observacoes || ''
        });
        setEditingContactId(item.id);
        setShowContactModal(true);
    };

    const handleDeleteContact = async (id, name) => {
        setConfirmDialog({
            isOpen: true,
            title: "Confirmar Remoção de Contato",
            message: `Tem certeza que deseja remover o contato "${name}"?`,
            confirmText: "Remover",
            cancelText: "Cancelar",
            variant: "danger",
            onConfirm: async () => {
                try {
                    await deleteDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'secretaria_contatos', id));
                    logAction('EXCLUSÃO', `Secretaria removeu contato "${name}"`, 'secretaria_contatos', id);
                    addToast("Contato removido.", "info");
                } catch (error) {
                    console.error(error);
                    addToast("Erro ao remover contato.", "error");
                }
            }
        });
    };

    const handlePrintFichaContact = (item) => {
        setPrintData({ contato: item });
        setPrintMode('ficha_secretaria_contato');
        setPreviewOpen(true);
    };

    const filteredContatosList = myContatos.filter(c => {
        const nameVal = c.nome || '';
        const telVal = c.telefone || '';
        const emailVal = c.email || '';
        const presVal = c.presidente || '';
        const cargoVal = c.cargo_eclesiastico || '';
        const tipoVal = c.tipo_contato || '';
        const catVal = c.categoria || '';
        const cidVal = c.cidade || '';
        const ufVal = c.uf || '';

        const matchesSearch = nameVal.toLowerCase().includes(contactSearch.toLowerCase()) || 
                              telVal.includes(contactSearch) ||
                              presVal.toLowerCase().includes(contactSearch.toLowerCase()) ||
                              cargoVal.toLowerCase().includes(contactSearch.toLowerCase());
        const matchesType = contactTypeFilter === 'all' || c.tipo_contato === contactTypeFilter;
        const matchesCategory = contactCategoryFilter === 'all' || c.categoria === contactCategoryFilter;

        // Column Filters
        const matchesColTipo = !contactColFilters.tipo || tipoVal.toLowerCase().includes(contactColFilters.tipo.toLowerCase());
        const matchesColNome = !contactColFilters.nome || nameVal.toLowerCase().includes(contactColFilters.nome.toLowerCase());
        const matchesColCategoria = !contactColFilters.categoria || catVal.toLowerCase().includes(contactColFilters.categoria.toLowerCase());
        const matchesColCargo = !contactColFilters.cargo || 
                                cargoVal.toLowerCase().includes(contactColFilters.cargo.toLowerCase()) || 
                                presVal.toLowerCase().includes(contactColFilters.cargo.toLowerCase());
        const matchesColContato = !contactColFilters.contato || 
                                  telVal.toLowerCase().includes(contactColFilters.contato.toLowerCase()) || 
                                  emailVal.toLowerCase().includes(contactColFilters.contato.toLowerCase());
        const matchesColCidade = !contactColFilters.cidade || 
                                 cidVal.toLowerCase().includes(contactColFilters.cidade.toLowerCase()) || 
                                 ufVal.toLowerCase().includes(contactColFilters.cidade.toLowerCase());

        return matchesSearch && matchesType && matchesCategory &&
               matchesColTipo && matchesColNome && matchesColCategoria && matchesColCargo && matchesColContato && matchesColCidade;
    });

    const sortedContatosList = useMemo(() => {
        if (!contatosSortConfig) return filteredContatosList;
        const { key, direction } = contatosSortConfig;

        return [...filteredContatosList].sort((a, b) => {
            let valA = '';
            let valB = '';

            if (key === 'tipo') {
                valA = a.tipo_contato || '';
                valB = b.tipo_contato || '';
            } else if (key === 'nome') {
                valA = a.nome || a.razao_social || '';
                valB = b.nome || b.razao_social || '';
            } else if (key === 'categoria') {
                valA = a.categoria || '';
                valB = b.categoria || '';
            } else if (key === 'cargo') {
                valA = a.cargo_eclesiastico || a.presidente || '';
                valB = b.cargo_eclesiastico || b.presidente || '';
            } else if (key === 'contato') {
                valA = a.telefone || a.email || '';
                valB = b.telefone || b.email || '';
            } else if (key === 'cidade') {
                valA = `${a.cidade || ''} ${a.uf || ''}`;
                valB = `${b.cidade || ''} ${b.uf || ''}`;
            }

            const comp = valA.toLowerCase().localeCompare(valB.toLowerCase(), 'pt-BR');
            return direction === 'asc' ? comp : -comp;
        });
    }, [filteredContatosList, contatosSortConfig]);

    const handlePrintCustomReport = () => {
        if (sortedContatosList.length === 0) {
            addToast("Nenhum contato na lista para gerar relatório.", "warning");
            return;
        }
        setPrintData({ contatos: sortedContatosList, colunasSelecionadas: selectedReportColumns });
        setPrintMode('rel_secretaria_contatos');
        setPreviewOpen(true);
        setShowReportSelector(false);
    };

    // Form States for Liturgia e Série de Sermões (Mapeamento Litúrgico)
    const [liturgiaForm, setLiturgiaForm] = useState({
        data: new Date().toISOString().split('T')[0],
        hora: '',
        titulo: '',
        serie: '',
        dirigente: '',
        pregador: '',
        louvor: '',
        leitura_biblica: '',
        esboco_pregao: ''
    });
    const [editingLiturgiaId, setEditingLiturgiaId] = useState(null);
    const [showLiturgiaModal, setShowLiturgiaModal] = useState(false);
    const [showLiturgiaPreview, setShowLiturgiaPreview] = useState(null);

    const myLiturgias = db.pastor_liturgias || [];

    const handleSaveLiturgia = async (e) => {
        e.preventDefault();
        try {
            const dataObj = {
                ...liturgiaForm,
                updated_at: new Date().toISOString()
            };

            if (editingLiturgiaId) {
                await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'pastor_liturgias', editingLiturgiaId), dataObj, { merge: true });
                logAction('EDIÇÃO', `Secretaria atualizou liturgia do culto "${liturgiaForm.titulo}"`, 'pastor_liturgias', editingLiturgiaId);
                addToast("Planeamento litúrgico atualizado!", "success");
            } else {
                const docRef = await addDoc(collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'pastor_liturgias'), {
                    ...dataObj,
                    created_at: new Date().toISOString()
                });
                logAction('CADASTRO', `Secretaria planeou liturgia do culto "${liturgiaForm.titulo}"`, 'pastor_liturgias', docRef.id);
                addToast("Planeamento litúrgico criado com sucesso!", "success");
            }
            setShowLiturgiaModal(false);
            setLiturgiaForm({
                data: new Date().toISOString().split('T')[0],
                hora: '',
                titulo: '',
                serie: '',
                dirigente: '',
                pregador: '',
                louvor: '',
                leitura_biblica: '',
                esboco_pregao: ''
            });
            setEditingLiturgiaId(null);
        } catch (error) {
            console.error(error);
            addToast("Erro ao gravar planeamento litúrgico.", "error");
        }
    };

    const handleEditLiturgia = (item) => {
        setLiturgiaForm({
            data: item.data || '',
            hora: item.hora || '',
            titulo: item.titulo || '',
            serie: item.serie || '',
            dirigente: item.dirigente || '',
            pregador: item.pregador || '',
            louvor: item.louvor || '',
            leitura_biblica: item.leitura_biblica || '',
            esboco_pregao: item.esboco_pregao || ''
        });
        setEditingLiturgiaId(item.id);
        setShowLiturgiaModal(true);
    };

    const handleDeleteLiturgia = async (id, title) => {
        setConfirmDialog({
            isOpen: true,
            title: "Confirmar Exclusão de Liturgia",
            message: `Tem a certeza que deseja remover o planeamento litúrgico do culto "${title}"?`,
            confirmText: "Remover",
            cancelText: "Cancelar",
            variant: "danger",
            onConfirm: async () => {
                try {
                    await deleteDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'pastor_liturgias', id));
                    logAction('EXCLUSÃO', `Secretaria removeu liturgia do culto "${title}"`, 'pastor_liturgias', id);
                    addToast("Planeamento litúrgico removido.", "info");
                } catch (error) {
                    console.error(error);
                    addToast("Erro ao remover liturgia.", "error");
                }
            }
        });
    };

    // NOVO: Filtragem em tempo real de agendas e tarefas
    const agendaFiltrada = (db.agenda || []).filter(a => congregacaoFilter === 'todas' || a.congregacao_id === congregacaoFilter || (!a.congregacao_id && congregacaoFilter === 'sede'));
    const tarefasFiltradas = (db.tarefas || []).filter(t => congregacaoFilter === 'todas' || t.congregacao_id === congregacaoFilter || (!t.congregacao_id && congregacaoFilter === 'sede'));

    // --- DRAG AND DROP HANDLERS (KANBAN) ---
    const handleDragStart = (e, taskId) => {
        e.dataTransfer.setData('taskId', taskId);
    };

    const handleDragOver = (e) => {
        e.preventDefault(); // Necessário para permitir soltar o elemento
    };

    const handleDrop = async (e, newStatus) => {
        e.preventDefault();
        const taskId = e.dataTransfer.getData('taskId');
        if (!taskId) return;

        const task = db.tarefas.find(t => t.id === taskId);
        if (task && task.status !== newStatus) {
            try {
                // Atualiza o status no banco de dados automaticamente
                await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'tarefas', taskId), { status: newStatus }, { merge: true });
                logAction('EDIÇÃO', `Moveu tarefa "${task.descricao}" para o quadro: ${newStatus}`, 'tarefas', taskId);
                addToast("Status da tarefa atualizado!", "success");
            } catch (err) {
                console.error(err);
                addToast("Erro ao mover a tarefa.", "error");
            }
        }
    };

    const handleSaveReminder = async (e) => {
        if (e) e.preventDefault();
        if (!selectedTaskForReminder) return;

        try {
            const updatedTask = {
                ...selectedTaskForReminder,
                lembrete: {
                    tipo: reminderType,
                    hora_especifica: reminderType === 'specific' ? reminderSpecificTime : ''
                },
                updated_at: new Date().toISOString()
            };

            await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'tarefas', selectedTaskForReminder.id), updatedTask, { merge: true });
            logAction('EDIÇÃO', `Configurou lembrete para a tarefa "${selectedTaskForReminder.descricao}"`, 'tarefas', selectedTaskForReminder.id);
            addToast("Lembrete configurado com sucesso!", "success");
            setShowReminderModal(false);
            setSelectedTaskForReminder(null);
        } catch (error) {
            console.error(error);
            addToast("Erro ao configurar o lembrete.", "error");
        }
    };

    const handleEnableDesktopNotifications = async () => {
        if (!("Notification" in window)) {
            addToast("Este navegador não suporta notificações de desktop.", "error");
            return;
        }

        try {
            if (Notification.permission === "granted") {
                activateTodayNotifications();
            } else if (Notification.permission !== "denied") {
                const permission = await Notification.requestPermission();
                if (permission === "granted") {
                    activateTodayNotifications();
                } else {
                    addToast("Permissão para notificações foi negada.", "error");
                }
            } else {
                addToast("Permissão para notificações foi negada anteriormente. Ative nas configurações do navegador.", "warning");
            }
        } catch (error) {
            console.error("Erro ao solicitar permissão de notificações", error);
            addToast("Não foi possível solicitar permissão para notificações de desktop.", "error");
        }
    };

    const activateTodayNotifications = () => {
        const todayStr = new Date().toISOString().split('T')[0];
        const tasksToday = (db.tarefas || []).filter((t: any) => t.data === todayStr);

        if (tasksToday.length === 0) {
            addToast("Notificações ativas! Nenhuma tarefa vencendo hoje.", "info");
            try {
                new Notification("GIPP - Gestão de Igreja", {
                    body: "Notificações de desktop ativadas com sucesso! Nenhuma tarefa com vencimento para hoje.",
                    icon: "/favicon.ico"
                });
            } catch (e) {
                console.error(e);
            }
        } else {
            addToast(`Notificações ativas! Você possui ${tasksToday.length} tarefa(s) hoje.`, "success");
            try {
                const descricoes = tasksToday.map((t: any) => t.descricao).join(', ');
                new Notification("Tarefas de Hoje - GIPP", {
                    body: `Você tem ${tasksToday.length} tarefa(s) agendada(s) para hoje: ${descricoes}`,
                    icon: "/favicon.ico",
                    requireInteraction: true
                });
            } catch (e) {
                console.error(e);
            }
        }
    };

    const seedAgendaAD = async () => {
        try {
            const padraoAD = [
                { titulo: 'Culto de Doutrina', dia_semana: 2, hora: '19:00', tipo: 'Culto' },
                { titulo: 'Círculo de Oração', dia_semana: 4, hora: '08:00', tipo: 'Reunião' },
                { titulo: 'Culto de Libertação', dia_semana: 5, hora: '19:30', tipo: 'Culto' },
                { titulo: 'Escola Bíblica Dominical', dia_semana: 0, hora: '09:00', tipo: 'Ensino' },
                { titulo: 'Culto da Família', dia_semana: 0, hora: '18:00', tipo: 'Culto' }
            ];
            const hoje = new Date();
            import('firebase/firestore').then(async ({ writeBatch }) => {
                const batch = writeBatch(dbFirestore);
                for(let i=0; i<30; i++) {
                    const dataAtual = new Date(); dataAtual.setDate(hoje.getDate() + i);
                    const eventosDia = padraoAD.filter(p => p.dia_semana === dataAtual.getDay());
                    eventosDia.forEach(evt => {
                         const ref = doc(collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'agenda'));
                         batch.set(ref, { titulo: evt.titulo, data: dataAtual.toISOString().split('T')[0], hora: evt.hora, local: 'Templo Sede', tipo: evt.tipo, created_at: new Date().toISOString() });
                    });
                }
                await batch.commit();
            });
            addToast("Agenda Padrão AD gerada com sucesso!", "success");
        } catch(e) { console.error(e); addToast("Erro ao gerar agenda.", "error"); }
    };

    const templates = [
        { label: "Aniversariante", text: "🎉 Parabéns {nome}! A Paz do Senhor. Desejamos muitas bênçãos neste dia especial! Salmos 91:16. 🎂" },
        { label: "Faltoso EBD", text: "Olá {nome}, sentimos sua falta na EBD hoje! Esperamos você na próxima aula. 🙏" },
        { label: "Escala de Obreiro", text: "A Paz do Senhor, {nome}. Lembrando de sua escala para o próximo culto. Deus abençoe seu ministério! 🛡️" },
        { label: "Convite Santa Ceia", text: "{nome}, Domingo é dia de Santa Ceia! Venha cear conosco. 🍞🍷" }
    ];

    const handleSendWhatsApp = (item) => {
        const text = encodeURIComponent(`📢 *AVISO ECLESIÁSTICO*\n\nEvento: *${item.titulo}*\nData: ${formatDateLocal(item.data)}\nHora: ${item.hora}\nLocal: ${item.local || 'Templo Sede'}\n\nEsperamos por você! 🙏`);
        window.open(`https://wa.me/?text=${text}`, '_blank');
    };

    const handlePrintEvent = (item) => {
        setPrintData({ ...item, igreja: db.igreja });
        setPrintMode('rel_evento_unico');
        setPreviewOpen(true);
    };

    const kanbanColumns = [
        {
            id: 'Pendente',
            label: 'Pendente',
            icon: Clock,
            columnBg: 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-200/70 dark:border-amber-800/40',
            headerBg: 'bg-amber-100/60 dark:bg-amber-950/40 border-amber-200/70 dark:border-amber-800/40',
            titleColor: 'text-amber-900 dark:text-amber-300',
            iconColor: 'text-amber-600 dark:text-amber-400',
            countBadge: 'bg-amber-200/80 dark:bg-amber-500/20 text-amber-900 dark:text-amber-300',
            cardHoverBorder: 'hover:border-amber-400 dark:hover:border-amber-500/60',
            topBar: 'border-t-amber-400 dark:border-t-amber-500',
            avatarBg: 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300',
        },
        {
            id: 'Em Andamento',
            label: 'Em Andamento',
            icon: Activity,
            columnBg: 'bg-blue-50/60 dark:bg-blue-950/20 border-blue-200/70 dark:border-blue-800/40',
            headerBg: 'bg-blue-100/60 dark:bg-blue-950/40 border-blue-200/70 dark:border-blue-800/40',
            titleColor: 'text-blue-900 dark:text-blue-300',
            iconColor: 'text-blue-600 dark:text-blue-400',
            countBadge: 'bg-blue-200/80 dark:bg-blue-500/20 text-blue-900 dark:text-blue-300',
            cardHoverBorder: 'hover:border-blue-400 dark:hover:border-blue-500/60',
            topBar: 'border-t-blue-500 dark:border-t-blue-400',
            avatarBg: 'bg-blue-100 dark:bg-blue-500/20 text-blue-800 dark:text-blue-300',
        },
        {
            id: 'Concluido',
            label: 'Concluído',
            icon: CheckCircle,
            columnBg: 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200/70 dark:border-emerald-800/40',
            headerBg: 'bg-emerald-100/60 dark:bg-emerald-950/40 border-emerald-200/70 dark:border-emerald-800/40',
            titleColor: 'text-emerald-900 dark:text-emerald-300',
            iconColor: 'text-emerald-600 dark:text-emerald-400',
            countBadge: 'bg-emerald-200/80 dark:bg-emerald-500/20 text-emerald-900 dark:text-emerald-300',
            cardHoverBorder: 'hover:border-emerald-400 dark:hover:border-emerald-500/60',
            topBar: 'border-t-emerald-500 dark:border-t-emerald-400',
            avatarBg: 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300',
        }
    ];

    return (
        <div className="h-full flex flex-col space-y-5 animate-entrance">
            <div className="flex flex-wrap justify-between items-center gap-4 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                <div className="flex items-center gap-3.5">
                    <div className="p-3 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 rounded-xl border border-indigo-200/60 dark:border-indigo-500/20 shrink-0">
                        <ClipboardList size={24}/>
                    </div>
                    <div>
                        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight leading-tight">Secretaria Digital</h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">Gestão de Agenda, Tarefas, Liturgias e CRM</p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <select value={congregacaoFilter} onChange={e => setCongregacaoFilter(e.target.value)} className="bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors cursor-pointer">
                        <option value="todas">Filtro: Todas as Filiais</option>
                        <option value="sede">Sede Principal</option>
                        {(db.congregacoes||[]).map(c=><option key={c.id} value={c.id}>{c.nome}</option>)}
                    </select>
                </div>
            </div>
            
            {/* BARRA DE ABAS DA SECRETARIA COM ENQUADRAMENTO TOTAL E BARRA DE ROLAGEM */}
            <div className="w-full max-w-full bg-white dark:bg-slate-900 p-2 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs shrink-0 overflow-hidden">
                <div
                    className="flex items-center gap-1.5 overflow-x-auto pb-1 w-full"
                    style={{
                        scrollbarWidth: 'thin',
                        scrollbarColor: '#6366f1 transparent'
                    }}
                >
                    <button 
                        onClick={()=>setTab('contatos')} 
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer border ${tab==='contatos' ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs' : 'bg-slate-50/70 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200/70 dark:border-slate-700/70 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'}`}
                    >
                        <BookOpen size={15} className="shrink-0" /> Agenda de Contatos
                    </button>
                    <button 
                        onClick={()=>setTab('agenda')} 
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer border ${tab==='agenda' ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs' : 'bg-slate-50/70 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200/70 dark:border-slate-700/70 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'}`}
                    >
                        <Calendar size={15} className="shrink-0" /> Agenda Geral
                    </button>
                    <button 
                        onClick={()=>setTab('tarefas')} 
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer border ${tab==='tarefas' ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs' : 'bg-slate-50/70 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200/70 dark:border-slate-700/70 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'}`}
                    >
                        <CheckSquare size={15} className="shrink-0" /> Tarefas & Kanban
                    </button>
                    <button 
                        onClick={()=>setTab('whatsapp')} 
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer border ${tab==='whatsapp' ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs' : 'bg-slate-50/70 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200/70 dark:border-slate-700/70 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'}`}
                    >
                        <MessageCircle size={15} className="shrink-0" /> Mensagens & Templates
                    </button>
                    <button 
                        onClick={()=>setTab('liturgia')} 
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer border ${tab==='liturgia' ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs' : 'bg-slate-50/70 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200/70 dark:border-slate-700/70 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'}`}
                    >
                        <ScrollText size={15} className="shrink-0" /> Roteiros & Liturgias
                    </button>
                    <button 
                        onClick={()=>setTab('cartas')} 
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer border ${tab==='cartas' ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs' : 'bg-slate-50/70 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200/70 dark:border-slate-700/70 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'}`}
                    >
                        <ArrowRightLeft size={15} className="shrink-0" /> Cartas de Transferência
                    </button>
                    <button 
                        onClick={()=>setTab('visitas')} 
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer border ${tab==='visitas' ? 'bg-rose-600 text-white border-rose-600 shadow-xs' : 'bg-slate-50/70 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200/70 dark:border-slate-700/70 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'}`}
                    >
                        <HeartHandshake size={15} className="shrink-0" /> Visitas Pastorais
                    </button>
                    <button 
                        onClick={()=>setTab('cautela')} 
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer border ${tab==='cautela' ? 'bg-teal-600 text-white border-teal-600 shadow-xs' : 'bg-slate-50/70 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200/70 dark:border-slate-700/70 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'}`}
                    >
                        <ShieldAlert size={15} className="shrink-0" /> Termos de Cautela
                    </button>
                    <button 
                        onClick={()=>setTab('pulpito')} 
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer border ${tab==='pulpito' ? 'bg-gradient-to-r from-amber-500 to-rose-600 text-white border-rose-600 shadow-xs' : 'bg-slate-50/70 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200/70 dark:border-slate-700/70 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'}`}
                    >
                        <Flame size={15} className="shrink-0" /> Painel de Púlpito (Ao Vivo)
                    </button>
                    <button 
                        onClick={()=>setTab('inscricoes')} 
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer border ${tab==='inscricoes' ? 'bg-violet-600 text-white border-violet-600 shadow-xs' : 'bg-slate-50/70 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200/70 dark:border-slate-700/70 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'}`}
                    >
                        <CalendarDays size={15} className="shrink-0" /> Inscrições & Eventos
                    </button>
                </div>
            </div>
            
            <div className="flex-1 overflow-hidden">
                {tab === 'agenda' && (
                    <div className="h-full flex flex-col">
                        <div className="flex justify-end mb-4"><Button onClick={seedAgendaAD} variant="secondary" className="text-xs"><Calendar size={16}/> Gerar Calendário Padrão AD</Button></div>
                        <GenericTable title="Agenda da Igreja" type="agenda" data={agendaFiltrada} columns={[
                            {header:'Evento', key:'titulo'}, 
                            {header:'Data', key:'data', render: d=><span className="tabular-nums">{formatDateLocal(d.data)}</span>}, 
                            {header:'Hora', key:'hora', render: d=><span className="tabular-nums">{d.hora}</span>}, 
                            {header:'Local', key:'local'},
                            {header:'Lembrete Push 24h', key:'lembrete_push_ativo', render: d => d.lembrete_push_ativo ? (
                                <span className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-md border inline-flex items-center gap-1 ${d.push_lembrete_disparado ? 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700' : 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30'}`}>
                                    <Bell size={10} />
                                    {d.push_lembrete_disparado ? 'Enviado' : 'Agendado'}
                                </span>
                            ) : (
                                <span className="text-[10px] font-semibold uppercase bg-slate-50 dark:bg-slate-800/60 text-slate-400 dark:text-slate-500 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700">Inativo</span>
                            )}
                        ]} customActions={(item) => (
                            <div className="flex gap-1.5">
                                <button onClick={() => handlePrintEvent(item)} className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer" title="Imprimir"><Printer size={16}/></button>
                                <button onClick={() => handleSendWhatsApp(item)} className="p-2 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/15 rounded-lg transition-colors border border-emerald-200/70 dark:border-emerald-500/30 bg-white dark:bg-slate-900 cursor-pointer" title="Enviar via WhatsApp"><MessageCircle size={16}/></button>
                            </div>
                        )} />
                    </div>
                )}
                {tab === 'tarefas' && (
                    <div className="h-full flex flex-col">
                        <div className="flex flex-wrap gap-4 justify-between items-center mb-4 bg-white dark:bg-slate-900 px-4 py-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
                                <CheckSquare size={18} className="text-indigo-600 dark:text-indigo-400"/> Gestão Ágil de Tarefas
                            </h3>
                            <div className="flex items-center gap-3">
                                <div className="bg-slate-100 dark:bg-slate-800 p-1 rounded-xl flex gap-1 border border-slate-200/70 dark:border-slate-700/70">
                                    <button onClick={() => setViewMode('lista')} className={`p-2 rounded-lg transition-all cursor-pointer ${viewMode === 'lista' ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'}`} title="Modo Lista (Tabela)"><List size={16}/></button>
                                    <button onClick={() => setViewMode('kanban')} className={`p-2 rounded-lg transition-all cursor-pointer ${viewMode === 'kanban' ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'}`} title="Modo Kanban (Quadro Trello)"><LayoutTemplate size={16}/></button>
                                </div>
                                <Button onClick={() => openModal('tarefa')} variant="primary" className="py-2 px-4 text-xs"><Plus size={16}/> Nova Tarefa</Button>
                            </div>
                        </div>

                        {viewMode === 'lista' ? (
                            <div className="minhas-tarefas-tabela flex flex-col flex-1 h-full gap-4">
                                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-500/25 p-4 rounded-2xl">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2.5 bg-indigo-100 dark:bg-indigo-500/20 rounded-xl text-indigo-600 dark:text-indigo-400 shrink-0">
                                            <BellRing size={18} />
                                        </div>
                                        <div className="text-left">
                                            <p className="text-xs font-bold text-slate-900 dark:text-white">Permissão de Notificações Desktop</p>
                                            <p className="text-[11px] text-slate-600 dark:text-slate-400">Seja alertado sobre as tarefas que vencem hoje diretamente no seu sistema operacional.</p>
                                        </div>
                                    </div>
                                    <button 
                                        onClick={handleEnableDesktopNotifications}
                                        className="w-full sm:w-auto px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer shrink-0"
                                        title="Ativar Notificações Desktop"
                                    >
                                        <Bell size={14}/> Ativar Notificações Desktop
                                    </button>
                                </div>
                                <GenericTable title="" type="tarefa" data={tarefasFiltradas} columns={[{header:'Descrição', key:'descricao'}, {header:'Tipo', key:'categoria', render: c => <span className="text-[10px] uppercase font-semibold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-500/25 px-2 py-0.5 rounded-md">{c.categoria}</span>}, {header:'Equipe', key:'equipe', render: t => (<div className="flex -space-x-2">{(t.equipe || []).slice(0, 4).map((m, i) => (<div key={i} className="w-6 h-6 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-[9px] font-bold text-slate-600 dark:text-slate-300" title={`${m.nome} - ${m.funcao_escala}`}>{m.nome ? m.nome.charAt(0) : '?'}</div>))}{(t.equipe || []).length > 4 && <div className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-[9px] font-bold text-slate-500 dark:text-slate-400">+{t.equipe.length-4}</div>}{(!t.equipe || t.equipe.length === 0) && <span className="text-xs text-slate-400">-</span>}</div>)}, {header:'Data', key:'data', render:d=><span className="tabular-nums">{formatDateLocal(d.data)}</span>}, {header:'Status', key:'status'}, {header:'Lembrete', key:'lembrete', render: d => d.lembrete ? (<span className="text-[10px] font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/15 px-2.5 py-1 rounded-lg border border-indigo-200/70 dark:border-indigo-500/30 inline-flex items-center gap-1.5 tabular-nums"><Bell size={11} className="text-indigo-500 dark:text-indigo-400"/> {d.lembrete.tipo === '1_hour' ? '1h antes' : d.lembrete.tipo === '1_day' ? '1 dia antes' : `${d.lembrete.hora_especifica ? new Date(d.lembrete.hora_especifica).toLocaleString('pt-BR', {dateStyle:'short', timeStyle:'short'}) : 'Específico'}`}</span>) : (<span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium italic">Não configurado</span>)}]} customActions={(item) => (
                                    <div className="flex gap-1.5">
                                         <button onClick={() => {
                                             setSelectedTaskForReminder(item);
                                             setReminderType(item.lembrete?.tipo || '1_hour');
                                             setReminderSpecificTime(item.lembrete?.hora_especifica || '');
                                             setShowReminderModal(true);
                                         }} className="p-2 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/15 rounded-lg transition-colors border border-indigo-200/70 dark:border-indigo-500/30 bg-white dark:bg-slate-900 cursor-pointer" title="Configurar Lembrete"><Bell size={16}/></button>
                                         <button onClick={() => handlePrintEvent(item)} className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer" title="Imprimir"><Printer size={16}/></button>
                                         <button onClick={() => {
                                             const equipeText = (item.equipe || []).map(m => ` - ${m.nome} (${m.funcao_escala})`).join('\n');
                                             const text = encodeURIComponent(`📋 *ESCALA DE TRABALHO*\n\nMissão: *${item.descricao}*\nData: ${formatDateLocal(item.data)}\n\n*EQUIPE:*\n${equipeText}\n\nDeus conte com você! 💪`);
                                             window.open(`https://wa.me/?text=${text}`, '_blank');
                                         }} className="p-2 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/15 rounded-lg transition-colors border border-emerald-200/70 dark:border-emerald-500/30 bg-white dark:bg-slate-900 cursor-pointer" title="Enviar via WhatsApp"><MessageCircle size={16}/></button>
                                    </div>
                                 )} />
                            </div>
                        ) : (
                            <div className="flex-1 flex gap-5 overflow-x-auto custom-scrollbar pb-2 pt-1 items-start h-[calc(100vh-250px)]">
                                {kanbanColumns.map(col => (
                                    <div 
                                        key={col.id} 
                                        className={`w-[340px] shrink-0 h-full flex flex-col rounded-2xl border ${col.columnBg}`}
                                        onDragOver={handleDragOver}
                                        onDrop={(e) => handleDrop(e, col.id)}
                                    >
                                        <div className={`px-4 py-3.5 border-b flex justify-between items-center rounded-t-2xl ${col.headerBg}`}>
                                            <h4 className={`font-bold flex items-center gap-2 tracking-tight text-xs uppercase ${col.titleColor}`}><col.icon size={16} className={col.iconColor}/> {col.label}</h4>
                                            <span className={`text-xs font-bold px-2.5 py-0.5 rounded-lg tabular-nums ${col.countBadge}`}>
                                                {tarefasFiltradas.filter(t => t.status === col.id).length}
                                            </span>
                                        </div>
                                        <div className="p-3.5 flex-1 overflow-y-auto custom-scrollbar space-y-3">
                                            {tarefasFiltradas.filter(t => t.status === col.id).map(task => (
                                                <div 
                                                    key={task.id} 
                                                    draggable 
                                                    onDragStart={(e) => handleDragStart(e, task.id)}
                                                    className={`bg-white dark:bg-slate-900 p-4 rounded-xl shadow-xs border border-slate-200/90 dark:border-slate-800 border-t-2 ${col.topBar} cursor-grab active:cursor-grabbing hover:shadow-md ${col.cardHoverBorder} transition-all group`}
                                                >
                                                    <div className="flex justify-between items-start mb-2.5">
                                                        <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 tracking-wide">{task.categoria}</span>
                                                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                            <button onClick={() => {
                                                                setSelectedTaskForReminder(task);
                                                                setReminderType(task.lembrete?.tipo || '1_hour');
                                                                setReminderSpecificTime(task.lembrete?.hora_especifica || '');
                                                                setShowReminderModal(true);
                                                            }} className="text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/15 p-1.5 rounded-lg transition-colors cursor-pointer" title="Configurar Lembrete"><Bell size={15}/></button>
                                                            <button onClick={() => openModal('tarefa', task)} className="text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/15 p-1.5 rounded-lg transition-colors cursor-pointer" title="Editar"><Edit size={15}/></button>
                                                            <button onClick={() => deleteItem('tarefa', task.id)} className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 p-1.5 rounded-lg transition-colors cursor-pointer" title="Excluir"><Trash2 size={15}/></button>
                                                        </div>
                                                    </div>
                                                    <h5 className="font-semibold text-slate-900 dark:text-slate-100 text-sm mb-4 leading-snug">{task.descricao}</h5>
                                                    <div className="flex justify-between items-end gap-2">
                                                        <div className="flex -space-x-2">
                                                            {(task.equipe || []).slice(0, 3).map((m, i) => (
                                                                <div key={i} className={`w-7 h-7 rounded-full border-2 border-white dark:border-slate-900 flex items-center justify-center text-[10px] font-bold ${col.avatarBg}`} title={`${m.nome} - ${m.funcao_escala}`}>{m.nome ? m.nome.charAt(0) : '?'}</div>
                                                            ))}
                                                            {(task.equipe || []).length > 3 && <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 border-2 border-white dark:border-slate-900 flex items-center justify-center text-[10px] font-bold text-slate-600 dark:text-slate-300">+{task.equipe.length-3}</div>}
                                                            {(!task.equipe || task.equipe.length === 0) && <span className="text-[11px] text-slate-400 dark:text-slate-500 italic">Sem equipe</span>}
                                                        </div>
                                                        <div className="flex flex-col items-end gap-1">
                                                            {task.data && <span className={`text-[10px] font-semibold tabular-nums flex items-center gap-1 px-2 py-0.5 rounded-md border ${new Date(task.data) < new Date() && task.status !== 'Concluido' ? 'bg-rose-50 dark:bg-rose-500/15 border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-400' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'}`}><Calendar size={11}/> {formatDateLocal(task.data)}</span>}
                                                            {task.lembrete && <span className="text-[10px] font-semibold uppercase text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/15 px-2 py-0.5 rounded-md border border-indigo-200/70 dark:border-indigo-500/30 flex items-center gap-1" title={task.lembrete.tipo === '1_hour' ? 'Lembrete: 1h antes' : task.lembrete.tipo === '1_day' ? 'Lembrete: 1 dia antes' : `Lembrete: ${task.lembrete.hora_especifica}`}><Bell size={10}/> {task.lembrete.tipo === '1_hour' ? '1h antes' : task.lembrete.tipo === '1_day' ? '1 dia antes' : 'Configurado'}</span>}
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                            {tarefasFiltradas.filter(t => t.status === col.id).length === 0 && (
                                                <div className="h-24 border-2 border-dashed border-slate-300/70 dark:border-slate-700/70 rounded-xl flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 gap-1.5">
                                                    <Move size={18} className="opacity-60"/>
                                                    <span className="text-[10px] font-bold uppercase tracking-wider opacity-75">Solte aqui</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
                {tab === 'whatsapp' && (
                    <div className="h-full grid grid-cols-1 lg:grid-cols-3 gap-5 overflow-hidden">
                         <div className="lg:col-span-2 h-full flex flex-col"><GenericTable title="Selecione os Membros" type="membro" data={[...(db.membros || [])].sort((a: any, b: any) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR', { sensitivity: 'base' }))} columns={[{header:'Nome', key:'nome'}, {header:'Telefone', key:'telefone', render: m => <span className="tabular-nums">{m.telefone}</span>}]} onSelectionChange={setSelectedMembers} customActions={null} /></div>
                         <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col h-full overflow-y-auto">
                             <div className="mb-5">
                                 <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2 mb-3"><MessageCircle size={18} className="text-emerald-600 dark:text-emerald-400"/> Templates Animados</h3>
                                 <div className="grid grid-cols-1 gap-2">
                                     {templates.map((t, i) => (<button key={i} onClick={()=>setMsgTemplate(t.text)} className="text-left p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/50 dark:bg-slate-800/50 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 hover:border-emerald-300 dark:hover:border-emerald-500/40 transition-colors text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer"><span className="block font-bold text-slate-900 dark:text-white mb-0.5">{t.label}</span><span className="line-clamp-2 opacity-80">{t.text}</span></button>))}
                                 </div>
                             </div>
                             <div className="flex-1 flex flex-col">
                                 <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">Mensagem Final</label>
                                 <textarea className="flex-1 w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-3.5 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none resize-none mb-2.5 uppercase" value={msgTemplate} onChange={e => setMsgTemplate(((e.target.value || "").toUpperCase() || "").toUpperCase())} placeholder="Digite sua mensagem aqui... Use {nome} para personalizar."></textarea>
                                 <div className="flex gap-2 mb-4">
                                     <Button 
                                         onClick={async () => {
                                             if (!msgTemplate) return addToast("Digite uma mensagem primeiro.", "warning");
                                             setLoadingAi(true); addToast("✨ A processar com IA...", "info");
                                             const result = await callGeminiAI(`Melhore a seguinte mensagem de WhatsApp de uma igreja. Estilo: Acolhedor e Animado. Mantenha a variável {nome}. Remova aspas do início e fim. Mensagem original: "${msgTemplate}"`);
                                             setMsgTemplate(result.replace(/^"|"$/g, '').trim());
                                             setLoadingAi(false); addToast("✨ Mensagem aprimorada!", "success");
                                         }} 
                                         disabled={loadingAi} variant="ghost" className="text-xs bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-500/30 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 py-2">
                                         {loadingAi ? <Loader2 size={14} className="animate-spin"/> : <Sparkles size={14}/>} Mais Animado
                                     </Button>
                                     <Button 
                                         onClick={async () => {
                                             if (!msgTemplate) return addToast("Digite uma mensagem primeiro.", "warning");
                                             setLoadingAi(true); addToast("✨ A processar com IA...", "info");
                                             const result = await callGeminiAI(`Melhore a seguinte mensagem de WhatsApp de uma igreja. Estilo: Formal e Respeitoso. Mantenha a variável {nome}. Remova aspas do início e fim. Mensagem original: "${msgTemplate}"`);
                                             setMsgTemplate(result.replace(/^"|"$/g, '').trim());
                                             setLoadingAi(false); addToast("✨ Mensagem aprimorada!", "success");
                                         }} 
                                         disabled={loadingAi} variant="ghost" className="text-xs bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 py-2">
                                         {loadingAi ? <Loader2 size={14} className="animate-spin"/> : <Sparkles size={14}/>} Mais Formal
                                     </Button>
                                 </div>
                                 <div className="bg-slate-50 dark:bg-slate-800/70 p-3.5 rounded-xl mb-4 border border-slate-200 dark:border-slate-700"><p className="text-xs text-slate-700 dark:text-slate-200 font-bold mb-0.5 tabular-nums">{selectedMembers.length} membros selecionados</p><p className="text-[11px] text-slate-500 dark:text-slate-400">O sistema irá gerar links individuais.</p></div>
                                 <Button onClick={() => { if(selectedMembers.length === 0) return appAlert("Selecione pelo menos um membro.", "warning"); selectedMembers.forEach(id => { const m = db.membros.find(x => x.id === id); if (m && m.telefone) { const text = encodeURIComponent(msgTemplate.replace('{nome}', m.nome.split(' ')[0])); const num = m.telefone.replace(/\D/g, ''); window.open(`https://wa.me/55${num}?text=${text}`, '_blank'); } }); }} variant="success" className="w-full"><Send size={16}/> Enviar Mensagens</Button>
                             </div>
                         </div>
                    </div>
                )}

                {tab === 'liturgia' && (
                    <div className="space-y-5">
                        <div className="flex flex-wrap justify-between items-center gap-4 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs animate-entrance">
                            <div>
                                <h3 className="font-bold text-slate-900 dark:text-white text-base sm:text-lg flex items-center gap-2">
                                    <BookOpen size={18} className="text-indigo-600 dark:text-indigo-400" /> Roteiro Litúrgico e Série de Sermões
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Faça o mapeamento completo dos cânticos, leituras e pregações por culto.</p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2.5">
                                <button 
                                    onClick={() => setTab('pulpito')} 
                                    className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-rose-600 hover:from-amber-600 hover:to-rose-700 text-white font-semibold text-xs rounded-xl flex items-center gap-2 transition-all shadow-xs cursor-pointer"
                                >
                                    <Flame size={15}/> Abrir Painel de Púlpito (Ao Vivo)
                                </button>
                                <button onClick={() => { setEditingLiturgiaId(null); setLiturgiaForm({ data: new Date().toISOString().split('T')[0], hora: '', titulo: '', serie: '', dirigente: '', pregador: '', louvor: '', leitura_biblica: '', esboco_pregao: '' }); setShowLiturgiaModal(true); }} className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl flex items-center gap-2 transition-colors shadow-xs cursor-pointer">
                                    <Plus size={15}/> Criar Culto & Roteiro
                                </button>
                            </div>
                        </div>

                        <div className="grid gap-3.5 overflow-y-auto max-h-[calc(100vh-320px)] pr-1 custom-scrollbar">
                            {myLiturgias.length > 0 ? (
                                [...myLiturgias].sort((a,b) => new Date(a.data + 'T' + (a.hora || '00:00')).getTime() - new Date(b.data + 'T' + (b.hora || '00:00')).getTime()).map((item, index) => {
                                    const isPast = new Date(item.data) < new Date(new Date().toISOString().split('T')[0]);
                                    return (
                                        <div key={index} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col xl:flex-row justify-between items-start xl:items-center gap-5 hover:border-indigo-300 dark:hover:border-indigo-500/50 transition-colors group animate-entrance">
                                            <div className="flex items-start gap-4 flex-1 min-w-0 text-left">
                                                <div className={`px-3.5 py-3 rounded-xl text-center min-w-[68px] border shrink-0 tabular-nums ${isPast ? 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400' : 'bg-indigo-50 dark:bg-indigo-500/15 border-indigo-200/60 dark:border-indigo-500/30 text-indigo-700 dark:text-indigo-300'}`}>
                                                    <div className="text-xl font-bold leading-none">{item.data ? item.data.split('-')[2] : '??'}</div>
                                                    <div className="text-[10px] uppercase font-bold mt-1">{item.data ? new Date(item.data + 'T00:00:00').toLocaleString('pt-BR', {month: 'short'}) : 'MÊS'}</div>
                                                </div>
                                                <div className="space-y-1.5 flex-1 min-w-0">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        {item.serie && (
                                                            <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-500/30">
                                                                Série: {item.serie}
                                                            </span>
                                                        )}
                                                        <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold flex items-center gap-1 tabular-nums"><Clock size={12}/> {item.hora || "Sem Horário"}</span>
                                                        {item.dirigente && <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Dirigente: {item.dirigente}</span>}
                                                        {item.pregador && <span className="text-xs text-slate-700 dark:text-slate-200 font-semibold bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">Pregador: {item.pregador}</span>}
                                                    </div>
                                                    <h4 className="font-bold text-slate-900 dark:text-white text-base">{item.titulo}</h4>
                                                    {item.leitura_biblica && (
                                                        <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-1"><strong className="text-slate-700 dark:text-slate-200 uppercase text-[11px]">Texto Base:</strong> {item.leitura_biblica}</p>
                                                    )}
                                                    {item.louvor && (
                                                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 truncate"><strong className="text-slate-600 dark:text-slate-300 uppercase text-[11px]">Música:</strong> {item.louvor.split('\n').join(' • ')}</p>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="flex gap-2 self-end xl:self-center shrink-0">
                                                <button onClick={() => setShowLiturgiaPreview(item)} className="px-3 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 text-indigo-700 dark:text-indigo-300 transition-colors border border-indigo-200/70 dark:border-indigo-500/30 flex items-center gap-1.5 text-xs font-semibold cursor-pointer" title="Visualizar Guia Litúrgico Completo">
                                                    <Eye size={14}/> Visualizar
                                                </button>
                                                <button onClick={() => handleEditLiturgia(item)} className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors border border-slate-200 dark:border-slate-700 cursor-pointer" title="Editar"><Edit size={15}/></button>
                                                <button onClick={() => handleDeleteLiturgia(item.id, item.titulo)} className="p-2 rounded-xl bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 dark:hover:bg-rose-500/25 text-rose-600 dark:text-rose-400 transition-colors border border-rose-200/70 dark:border-rose-500/30 cursor-pointer" title="Excluir"><Trash2 size={15}/></button>
                                            </div>
                                        </div>
                                    );
                                })
                            ) : (
                                <div className="bg-white dark:bg-slate-900 p-12 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700">
                                    <BookOpen className="mx-auto text-slate-300 dark:text-slate-600 mb-3" size={40}/>
                                    <h4 className="font-bold text-slate-700 dark:text-slate-200">Nenhum roteiro litúrgico ou culto planejado</h4>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs mx-auto">Crie agora mesmo um novo compromisso de culto associando cânticos, esboços e séries de sermões para toda a comunidade.</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {tab === 'contatos' && (
                    <div className="space-y-5">
                        <div className="flex flex-wrap justify-between items-center bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs animate-entrance gap-4">
                            <div className="text-left">
                                <h3 className="font-bold text-slate-900 dark:text-white text-base sm:text-lg flex items-center gap-2">
                                    <Users size={18} className="text-indigo-600 dark:text-indigo-400" /> Agenda de Contatos Integrada
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Cadastre pessoas físicas (membros, líderes) e instituições (igrejas, conjuntos, departamentos).</p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2.5">
                                <button 
                                    onClick={() => { setShowReportSelector(true); }}
                                    className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-xl flex items-center gap-2 transition-colors border border-slate-200 dark:border-slate-700 cursor-pointer"
                                >
                                    <Printer size={15}/> Relatório Personalizado
                                </button>
                                <button 
                                    onClick={() => { resetContactForm(); setShowContactModal(true); }} 
                                    className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl flex items-center gap-2 transition-colors shadow-xs cursor-pointer"
                                >
                                    <Plus size={15}/> Novo Contato
                                </button>
                            </div>
                        </div>

                        {/* Search & Filters */}
                        <div className="flex flex-col md:flex-row gap-3 items-center bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs animate-entrance">
                            <div className="relative flex-1 w-full">
                                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input 
                                    type="text" 
                                    placeholder="Buscar por nome, telefone, cargo ou presidente..." 
                                    value={contactSearch}
                                    onChange={e => setContactSearch(e.target.value)}
                                    className="w-full pl-10 pr-4 h-10 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:bg-white dark:focus:bg-slate-800 transition-all uppercase text-slate-800 dark:text-slate-100 placeholder-slate-400"
                                />
                            </div>
                            <div className="w-full md:w-72 flex gap-2">
                                <div className="flex-1">
                                    <select 
                                        value={contactTypeFilter} 
                                        onChange={e => setContactTypeFilter(e.target.value)}
                                        className="w-full h-10 px-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:border-indigo-500 transition-colors cursor-pointer"
                                    >
                                        <option value="all">Todos os Tipos</option>
                                        <option value="PF">Pessoas Físicas</option>
                                        <option value="PJ">Instituições / Igrejas</option>
                                    </select>
                                </div>
                                <div className="flex-1">
                                    <select 
                                        value={contactCategoryFilter} 
                                        onChange={e => setContactCategoryFilter(e.target.value)}
                                        className="w-full h-10 px-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:border-indigo-500 transition-colors cursor-pointer"
                                    >
                                        <option value="all">Categorias (Todas)</option>
                                        <option value="Membro">Membro</option>
                                        <option value="Obreiro / Líder">Obreiro / Líder</option>
                                        <option value="Igreja Parceira">Igreja Parceira</option>
                                        <option value="Fornecedor">Fornecedor</option>
                                        <option value="Prestador de Serviços">Prestador de Serviços</option>
                                        <option value="Outro">Outro</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        {/* Contacts Table Container */}
                        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden animate-entrance">
                            <div className="overflow-x-auto">
                                <table className="gipp-table w-full text-left border-collapse min-w-[800px] text-slate-700 dark:text-slate-200">
                                    <thead>
                                        <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200/80 dark:border-slate-800">
                                            {[
                                                { key: 'tipo' as const, label: 'Tipo', title: 'Ordenar por Tipo (Pessoa Física / PJ)', width: 'w-[120px]' },
                                                { key: 'nome' as const, label: 'Nome / Razão Social', title: 'Ordenar por Nome / Razão Social', width: '' },
                                                { key: 'categoria' as const, label: 'Categoria', title: 'Ordenar por Categoria', width: 'w-[160px]' },
                                                { key: 'cargo' as const, label: 'Cargo / Presidente', title: 'Ordenar por Cargo / Presidente', width: '' },
                                                { key: 'contato' as const, label: 'Contato', title: 'Ordenar por Telefone / Contato', width: '' },
                                                { key: 'cidade' as const, label: 'Cidade / UF', title: 'Ordenar por Cidade / UF', width: '' },
                                            ].map(col => (
                                                <th key={col.key} className={`py-3 px-5 text-[10px] font-bold uppercase tracking-wider relative select-none ${col.width} transition-colors ${
                                                    contatosSortConfig?.key === col.key 
                                                        ? contatosSortConfig.direction === 'asc' ? 'sorted-asc text-emerald-800 dark:text-emerald-400' : 'sorted-desc text-purple-800 dark:text-purple-400'
                                                        : 'text-slate-500 dark:text-slate-400'
                                                }`}>
                                                    <div className="flex flex-col gap-1.5 relative">
                                                        <div className="flex items-center justify-between gap-1">
                                                            <button 
                                                                type="button"
                                                                onClick={() => handleToggleSort(col.key)}
                                                                className="flex items-center gap-1 group/sort cursor-pointer text-left flex-1"
                                                                title={col.title}
                                                            >
                                                                <span className="font-bold truncate">{col.label}</span>
                                                                <span className={`sort-signal-icon shrink-0 inline-flex items-center justify-center p-0.5 rounded ${
                                                                    contatosSortConfig?.key === col.key 
                                                                        ? contatosSortConfig.direction === 'asc' ? 'active-asc text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-500/20' : 'active-desc text-purple-700 dark:text-purple-300 bg-purple-100 dark:bg-purple-500/20'
                                                                        : 'text-slate-400 group-hover/sort:text-slate-600 dark:group-hover/sort:text-slate-200'
                                                                }`}>
                                                                    {contatosSortConfig?.key === col.key ? (
                                                                        contatosSortConfig.direction === 'asc' ? <ArrowUp size={12}/> : <ArrowDown size={12}/>
                                                                    ) : <ArrowUpDown size={11}/>}
                                                                </span>
                                                            </button>
                                                            <div className="relative group/tooltip">
                                                                <button 
                                                                    type="button" 
                                                                    onClick={(e) => { e.stopPropagation(); setActiveTooltipCol(activeTooltipCol === col.key ? null : col.key); }}
                                                                    className="text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 p-0.5 cursor-pointer"
                                                                >
                                                                    <HelpCircle size={12}/>
                                                                </button>
                                                                <div className={`th-tooltip-popover ${activeTooltipCol === col.key ? 'block' : 'hidden group-hover/tooltip:block'}`}>
                                                                    <div className="font-bold text-indigo-300 text-xs mb-1 flex items-center gap-1">
                                                                        <Info size={12}/> Coluna: {col.label}
                                                                    </div>
                                                                    <p className="text-slate-200 text-[11px] mb-2">{getContatoTooltipInfo(col.key).desc}</p>
                                                                    <div className="bg-slate-800 rounded p-1.5 text-[10px] text-slate-300">
                                                                        <span className="text-amber-400 font-bold block mb-0.5">Impacto:</span>
                                                                        {getContatoTooltipInfo(col.key).impacto}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <input 
                                                            type="text" 
                                                            placeholder="Filtrar..." 
                                                            value={contactColFilters[col.key]} 
                                                            onChange={e => setContactColFilters({...contactColFilters, [col.key]: e.target.value})}
                                                            className="px-2 py-1 text-[10px] font-medium border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-indigo-500 w-full tracking-normal normal-case"
                                                        />
                                                    </div>
                                                </th>
                                            ))}
                                            <th className="py-3 px-5 text-right text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 w-[150px] align-top pt-4">Ações</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                                        {sortedContatosList.length > 0 ? (
                                            sortedContatosList.map((item, index) => {
                                                const cat = item.categoria || 'Membro';
                                                let catStyle = 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-500/30';
                                                if (cat === 'Obreiro / Líder') catStyle = 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-200/70 dark:border-indigo-500/30';
                                                else if (cat === 'Igreja Parceira') catStyle = 'bg-purple-50 dark:bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-200/70 dark:border-purple-500/30';
                                                else if (cat === 'Fornecedor') catStyle = 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200/70 dark:border-rose-500/30';
                                                else if (cat === 'Prestador de Serviços') catStyle = 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700';
                                                else if (cat === 'Outro') catStyle = 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700';

                                                return (
                                                    <tr key={item.id || index} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors group">
                                                        <td className="py-3.5 px-5 whitespace-nowrap">
                                                            {item.tipo_contato === 'PJ' ? (
                                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-500/30">
                                                                    <Building2 size={11}/> PJ
                                                                </span>
                                                            ) : (
                                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-500/30">
                                                                    <User size={11}/> PF
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td className="py-3.5 px-5">
                                                            <div className="font-bold text-slate-900 dark:text-white text-xs uppercase tracking-tight line-clamp-1">
                                                                {item.nome}
                                                            </div>
                                                            {item.tipo_contato === 'PJ' && item.tipo_instituicao && (
                                                                <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5 block uppercase">
                                                                    {item.tipo_instituicao}
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td className="py-3.5 px-5 whitespace-nowrap">
                                                            <span className={`px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide rounded-md border ${catStyle}`}>
                                                                {cat}
                                                            </span>
                                                        </td>
                                                        <td className="py-3.5 px-5">
                                                            {item.tipo_contato === 'PF' ? (
                                                                <div className="text-xs text-slate-700 dark:text-slate-300 font-semibold uppercase">
                                                                    {item.cargo_eclesiastico || <span className="text-slate-400 dark:text-slate-600 font-normal">NÃO DEFINIDO</span>}
                                                                </div>
                                                            ) : (
                                                                <div className="text-xs text-slate-700 dark:text-slate-300 font-semibold uppercase line-clamp-1">
                                                                    {item.presidente || <span className="text-slate-400 dark:text-slate-600 font-normal">SEM PRESIDENTE</span>}
                                                                </div>
                                                            )}
                                                        </td>
                                                        <td className="py-3.5 px-5 whitespace-nowrap">
                                                            <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 tabular-nums">
                                                                <Phone size={12} className="text-slate-400" /> {item.telefone || '-'}
                                                            </div>
                                                            {item.email && (
                                                                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1 lowercase">
                                                                    {item.email}
                                                                </div>
                                                            )}
                                                        </td>
                                                        <td className="py-3.5 px-5 whitespace-nowrap">
                                                            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                                                                <MapPin size={12} className="text-slate-400" /> {item.cidade ? `${item.cidade} - ${item.uf || ''}` : '-'}
                                                            </div>
                                                        </td>
                                                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                                                            <div className="flex gap-1.5 justify-end">
                                                                <button 
                                                                    onClick={() => handlePrintFichaContact(item)} 
                                                                    className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 text-indigo-600 dark:text-indigo-400 transition-colors border border-indigo-200/70 dark:border-indigo-500/30 cursor-pointer" 
                                                                    title="Visualizar Ficha Cadastral"
                                                                >
                                                                    <Eye size={14}/>
                                                                </button>
                                                                <button 
                                                                    onClick={() => handleEditContact(item)} 
                                                                    className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors border border-slate-200 dark:border-slate-700 cursor-pointer" 
                                                                    title="Editar"
                                                                >
                                                                    <Edit size={14}/>
                                                                </button>
                                                                <button 
                                                                    onClick={() => handleDeleteContact(item.id, item.nome)} 
                                                                    className="p-2 rounded-lg bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 dark:hover:bg-rose-500/25 text-rose-600 dark:text-rose-400 transition-colors border border-rose-200/70 dark:border-rose-500/30 cursor-pointer" 
                                                                    title="Remover"
                                                                >
                                                                    <Trash2 size={14}/>
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })
                                        ) : (
                                            <tr>
                                                <td colSpan={7} className="py-12 text-center">
                                                    <Users className="mx-auto text-slate-300 dark:text-slate-600 mb-3" size={40}/>
                                                    <h4 className="font-bold text-slate-700 dark:text-slate-200">Nenhum contato encontrado</h4>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs mx-auto">
                                                        Altere os filtros de busca ou cadastre novos contatos administrativos.
                                                    </p>
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}

                {tab === 'cartas' && (
                    <div className="space-y-6">
                        <CartaTransferenciaEclesiastica />
                    </div>
                )}

                {tab === 'visitas' && (
                    <div className="space-y-6">
                        <GestaoVisitasPastorais />
                    </div>
                )}

                {tab === 'cautela' && (
                    <div className="space-y-6">
                        <TermoCautelaManager />
                    </div>
                )}

                {tab === 'pulpito' && (
                    <div className="space-y-6">
                        <PainelPulpitoCulto />
                    </div>
                )}

                {tab === 'inscricoes' && (
                    <div className="h-full overflow-y-auto custom-scrollbar">
                        <ModuleInscricoesEventos initialMode="admin" />
                    </div>
                )}
            </div>

            {showLiturgiaModal && createPortal(
                <div className="fixed inset-0 z-[11000] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-entrance overflow-y-auto no-print text-left">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xl max-w-2xl w-full flex flex-col max-h-[92vh] overflow-hidden relative">
                        {/* Header Banner */}
                        <div className="px-6 py-5 bg-gradient-to-r from-indigo-600 to-indigo-800 text-white shrink-0 relative overflow-hidden flex justify-between items-center">
                            <div className="relative z-10">
                                <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-200">GIPP Mapeamento Litúrgico</span>
                                <h3 className="text-lg md:text-xl font-black mt-0.5 font-['Outfit']">
                                    {editingLiturgiaId ? 'Editar Roteiro Litúrgico' : 'Novo Roteiro Litúrgico'}
                                </h3>
                            </div>
                            <button 
                                type="button"
                                onClick={() => setShowLiturgiaModal(false)}
                                className="bg-white/10 hover:bg-rose-500 p-2 rounded-xl text-white/85 hover:text-white transition-all border border-white/15 relative z-10 cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleSaveLiturgia} className="p-6 overflow-y-auto custom-scrollbar flex-1 space-y-4 text-slate-700 dark:text-slate-200">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Data do Culto</label>
                                    <input type="date" value={liturgiaForm.data} onChange={e=>setLiturgiaForm({...liturgiaForm, data: e.target.value})} required className="w-full h-11 px-3.5 text-xs font-semibold tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 outline-none bg-slate-50/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all text-slate-800 dark:text-slate-100 font-sans" />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Hora</label>
                                    <input type="time" value={liturgiaForm.hora} onChange={e=>setLiturgiaForm({...liturgiaForm, hora: e.target.value})} required className="w-full h-11 px-3.5 text-xs font-semibold tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 outline-none bg-slate-50/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all text-slate-800 dark:text-slate-100 font-sans" />
                                </div>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Tema / Título do Culto</label>
                                    <input type="text" value={liturgiaForm.titulo} onChange={e=>setLiturgiaForm({...liturgiaForm, titulo: e.target.value.toUpperCase()})} required placeholder="Ex: CULTO DE ADORAÇÃO E CELEBRAÇÃO" className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 outline-none text-xs font-semibold bg-slate-50/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all text-slate-800 dark:text-slate-100 uppercase font-sans" />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Série de Sermões (Opcional)</label>
                                    <input type="text" value={liturgiaForm.serie} onChange={e=>setLiturgiaForm({...liturgiaForm, serie: e.target.value.toUpperCase()})} placeholder="Ex: FAMÍLIAS INABALÁVEIS" className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 outline-none text-xs font-semibold bg-slate-50/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all text-slate-800 dark:text-slate-100 uppercase font-sans" />
                                </div>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Dirigente da Liturgia</label>
                                    <input type="text" value={liturgiaForm.dirigente} onChange={e=>setLiturgiaForm({...liturgiaForm, dirigente: e.target.value.toUpperCase()})} placeholder="Ex: COOP. FRANCISCO SOUZA" className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 outline-none text-xs font-semibold bg-slate-50/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all text-slate-800 dark:text-slate-100 uppercase font-sans" />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Pregador (Ministro da Palavra)</label>
                                    <input type="text" value={liturgiaForm.pregador} onChange={e=>setLiturgiaForm({...liturgiaForm, pregador: e.target.value.toUpperCase()})} placeholder="Ex: PR. JOÃO SILVA" className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 outline-none text-xs font-semibold bg-slate-50/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all text-slate-800 dark:text-slate-100 uppercase font-sans" />
                                </div>
                            </div>
                            <div>
                                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Texto Bíblico Oficial (Atos / Passagem)</label>
                                <input type="text" value={liturgiaForm.leitura_biblica} onChange={e=>setLiturgiaForm({...liturgiaForm, leitura_biblica: e.target.value.toUpperCase()})} placeholder="Ex: SALMOS 122:1-9 ou JOÃO 3:16" className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 outline-none text-xs font-semibold bg-slate-50/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all text-slate-800 dark:text-slate-100 uppercase font-sans" />
                            </div>
                            <div>
                                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Playlist de Cânticos (Louvores / Linha por Linha)</label>
                                <textarea value={liturgiaForm.louvor} onChange={e=>setLiturgiaForm({...liturgiaForm, louvor: e.target.value.toUpperCase()})} placeholder="Ex:&#10;1. ATRAÍDO PELO AMOR - HARPA CRISTÃ&#10;2. GRANDE É O SENHOR - REBANHO&#10;3. VENCENDO VEM JESUS" rows={3} className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 outline-none text-xs font-semibold bg-slate-50/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all text-slate-800 dark:text-slate-100 resize-none uppercase font-sans" />
                            </div>
                            <div>
                                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Declaração / Esboço ou Pontos Críticos do Sermão (Aparece ao Membro)</label>
                                <textarea value={liturgiaForm.esboco_pregao} onChange={e=>setLiturgiaForm({...liturgiaForm, esboco_pregao: e.target.value})} placeholder="Pequena síntese ou divisões homiléticas (ex: I. Introdução, II. Desenvolvimento, III. Conclusão) para que os membros possam acompanhar a mensagem e tomar notas..." rows={4} className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 outline-none text-xs font-semibold bg-slate-50/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all text-slate-800 dark:text-slate-100 resize-none font-sans" />
                            </div>
                            <div className="flex gap-3 pt-4 font-sans border-t border-slate-200/80 dark:border-slate-800">
                                <button type="button" onClick={()=>setShowLiturgiaModal(false)} className="flex-1 py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer">Cancelar</button>
                                <button type="submit" className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-sm hover:shadow-indigo-500/20 cursor-pointer">Salvar Roteiro</button>
                            </div>
                        </form>
                    </div>
                </div>,
                document.body
            )}

            {showLiturgiaPreview && createPortal(
                <div className="fixed inset-0 z-[11000] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-entrance overflow-y-auto print:p-0 print:bg-white text-left">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xl max-w-2xl w-full flex flex-col max-h-[92vh] overflow-hidden relative print:border-0 print:shadow-none print:rounded-none print:max-h-none print:overflow-visible">
                        {/* Header Banner */}
                        <div className="px-6 py-4 bg-slate-900 text-white shrink-0 relative overflow-hidden flex justify-between items-center print:hidden">
                            <div className="relative z-10 flex items-center gap-3">
                                <div className="w-10 h-10 bg-amber-500 text-slate-950 rounded-xl flex items-center justify-center font-black shrink-0">
                                    <BookOpen size={20}/>
                                </div>
                                <div>
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">Preview Oficial</span>
                                    <h3 className="text-base font-black mt-0.5 uppercase tracking-wide leading-none">Guia Litúrgico do Culto</h3>
                                </div>
                            </div>
                            <button 
                                type="button"
                                onClick={() => setShowLiturgiaPreview(null)}
                                className="bg-white/10 hover:bg-rose-600 px-3 py-2 text-[11px] font-bold uppercase tracking-wider rounded-xl text-white/85 hover:text-white transition-all duration-200 border border-white/15 relative z-10 cursor-pointer flex items-center gap-1.5"
                            >
                                <X size={14} /> Fechar
                            </button>
                        </div>
                        
                        <div className="p-6 overflow-y-auto flex-1 custom-scrollbar bg-slate-50/70 dark:bg-slate-950/60 print:p-0 print:bg-white print:overflow-visible text-slate-800">
                            <div id="print-liturgia-area" className="p-6 space-y-6 bg-slate-50 rounded-2xl border border-slate-200/80 font-sans text-slate-800 text-left print:p-0 print:bg-white print:border-0 print:rounded-none">
                                <div className="text-center pb-6 border-b border-slate-200/80 font-sans">
                                    <span className="text-[10px] font-black uppercase tracking-widest text-[#FFC500] px-3 py-1 bg-slate-900 rounded-md inline-block mb-3 print:hidden">Guia Litúrgico GIPP</span>
                                    <h2 className="text-2xl font-black text-slate-900 tracking-tight leading-tight uppercase font-sans">{showLiturgiaPreview.titulo}</h2>
                                    <p className="text-xs font-bold text-slate-500 mt-1.5 uppercase flex items-center justify-center gap-1.5 font-sans tabular-nums">
                                        <Calendar size={14} className="text-indigo-600"/> {showLiturgiaPreview.data ? new Date(showLiturgiaPreview.data + 'T00:00:00').toLocaleDateString('pt-BR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) : ''}
                                        {showLiturgiaPreview.hora && <span> • {showLiturgiaPreview.hora}</span>}
                                    </p>
                                </div>

                                {showLiturgiaPreview.serie && (
                                    <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200/70 text-center font-sans">
                                        <span className="text-[10px] font-bold uppercase text-amber-700 tracking-widest block mb-1">Série de Mensagens Ativa</span>
                                        <h3 className="text-lg font-black text-amber-900 leading-tight flex items-center justify-center gap-2 font-sans">
                                            <Award size={18}/> {showLiturgiaPreview.serie}
                                        </h3>
                                    </div>
                                )}

                                <div className="grid md:grid-cols-2 gap-4 font-sans">
                                    <div className="space-y-4 font-sans text-left">
                                        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-xs space-y-1 font-sans">
                                            <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest block font-sans">Direção Litúrgica</span>
                                            <p className="text-xs font-bold text-slate-800 uppercase font-sans">{showLiturgiaPreview.dirigente || "Não Informado"}</p>
                                        </div>
                                        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-xs space-y-1 font-sans">
                                            <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest block font-sans">Ministro da Palavra</span>
                                            <p className="text-xs font-bold text-slate-800 uppercase font-sans">{showLiturgiaPreview.pregador || "Não Informado"}</p>
                                        </div>
                                    </div>

                                    <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-xs space-y-2 font-sans text-left">
                                        <span className="text-[10px] font-black text-[#FFC500] bg-slate-950 px-2 py-0.5 rounded uppercase tracking-widest inline-block font-sans">Leitura Bíblica Oficial</span>
                                        <p className="text-sm font-extrabold text-slate-800 leading-tight uppercase flex items-center gap-1.5 font-sans">
                                            <Book size={16} className="text-amber-500 shrink-0" /> {showLiturgiaPreview.leitura_biblica || "Salmos 122"}
                                        </p>
                                        <p className="text-[11px] text-slate-500 font-medium font-sans">Recomendamos que todos acompanhem a leitura oficial com a Bíblia aberta.</p>
                                    </div>
                                </div>

                                {showLiturgiaPreview.louvor && (
                                    <div className="p-5 bg-white rounded-xl border border-slate-200 shadow-xs space-y-3 font-sans text-left">
                                        <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest block font-sans">Playlist de Cânticos Louvores</span>
                                        <div className="grid gap-2">
                                            {showLiturgiaPreview.louvor.split('\n').filter(Boolean).map((song, idx) => (
                                                <div key={idx} className="flex items-center gap-3 text-xs font-bold text-slate-700 bg-slate-50 p-2.5 rounded-xl border border-slate-200/70 font-sans">
                                                    <Music size={14} className="text-slate-400 shrink-0"/>
                                                    <span className="uppercase font-sans">{song}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {showLiturgiaPreview.esboco_pregao && (
                                    <div className="p-5 bg-white rounded-xl border border-slate-200 shadow-xs space-y-3 font-sans text-left">
                                        <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest block font-sans">Notas de Estudo e Esboço do Sermão</span>
                                        <div className="text-xs text-slate-700 leading-relaxed font-medium whitespace-pre-wrap bg-slate-50 p-4 rounded-xl border border-slate-200/70 max-h-56 overflow-y-auto print:max-h-none print:overflow-visible font-sans text-left">
                                            {showLiturgiaPreview.esboco_pregao}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="px-6 py-4 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 flex gap-3 font-sans text-left shrink-0 print:hidden">
                            <button type="button" onClick={()=>setShowLiturgiaPreview(null)} className="flex-1 py-2.5 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs rounded-xl transition-all cursor-pointer">Fechar Guia</button>
                            <button type="button" onClick={()=>{ window.print(); }} className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-sm flex items-center justify-center gap-1.5 cursor-pointer">
                                <Printer size={15}/> Imprimir Guia Litúrgico
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {showContactModal && createPortal(
                <InteractiveWindow
                    id="secretaria_agenda_contato_modal"
                    title={editingContactId ? 'Editar Contato' : 'Novo Contato'}
                    subtitle="Agenda de Contatos da Secretaria"
                    onClose={() => setShowContactModal(false)}
                    headerBg="from-indigo-600 via-indigo-700 to-indigo-800"
                    defaultWidth={680}
                    defaultHeight={670}
                    footer={
                        <>
                            <button 
                                type="button" 
                                onClick={() => setShowContactModal(false)} 
                                className="px-5 py-2.5 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-200 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
                            >
                                Cancelar
                            </button>
                            <button 
                                type="submit" 
                                form="contact-form-id" 
                                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-sm flex items-center gap-2 transition-all cursor-pointer"
                            >
                                Salvar Contato
                            </button>
                        </>
                    }
                >
                    <form id="contact-form-id" onSubmit={handleSaveContact} className="space-y-5 text-slate-700 dark:text-slate-200">
                        {/* Toggle Type PF vs PJ */}
                        <div>
                            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Tipo de Contato</label>
                            <div className="grid grid-cols-2 gap-1.5 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
                                <button 
                                    type="button" 
                                    onClick={() => setContactForm({ ...contactForm, tipo_contato: 'PF' })} 
                                    className={`py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${contactForm.tipo_contato === 'PF' ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}
                                >
                                    Pessoa Física (PF)
                                </button>
                                <button 
                                    type="button" 
                                    onClick={() => setContactForm({ ...contactForm, tipo_contato: 'PJ' })} 
                                    className={`py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${contactForm.tipo_contato === 'PJ' ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}
                                >
                                    Instituição / Igreja (PJ)
                                </button>
                            </div>
                        </div>

                        {/* Nome */}
                        <div>
                            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Nome Completo / Razão Social</label>
                            <input 
                                type="text" 
                                value={contactForm.nome} 
                                onChange={e => setContactForm({ ...contactForm, nome: e.target.value.toUpperCase() })} 
                                required 
                                placeholder="Ex: ADONIRAM BARBOSA ou SEGUNDA AD SÃO PAULO" 
                                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 outline-none text-xs font-semibold bg-slate-50/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all text-slate-800 dark:text-slate-100 uppercase font-sans" 
                            />
                        </div>

                        {/* Categoria */}
                        <div>
                            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Categoria do Contato</label>
                            <select 
                                value={contactForm.categoria || 'Membro'} 
                                onChange={e => setContactForm({ ...contactForm, categoria: e.target.value })} 
                                required
                                className="w-full h-11 px-3.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 outline-none bg-slate-50/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all text-slate-800 dark:text-slate-100 font-sans cursor-pointer"
                            >
                                <option value="Membro">Membro</option>
                                <option value="Obreiro / Líder">Obreiro / Líder</option>
                                <option value="Igreja Parceira">Igreja Parceira</option>
                                <option value="Fornecedor">Fornecedor</option>
                                <option value="Prestador de Serviços">Prestador de Serviços</option>
                                <option value="Outro">Outro</option>
                            </select>
                        </div>

                        {/* Fields specific to PF */}
                        {contactForm.tipo_contato === 'PF' && (
                            <div className="space-y-4">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Cargo Eclesiástico</label>
                                        <select 
                                            value={contactForm.cargo_eclesiastico} 
                                            onChange={e => setContactForm({ ...contactForm, cargo_eclesiastico: e.target.value })} 
                                            className="w-full h-11 px-3.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 outline-none bg-slate-50/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all text-slate-800 dark:text-slate-100 font-sans cursor-pointer"
                                        >
                                            <option value="">Nenhum / Não informado</option>
                                            <option value="PASTOR">PASTOR</option>
                                            <option value="EVANGELISTA">EVANGELISTA</option>
                                            <option value="PRESBÍTERO">PRESBÍTERO</option>
                                            <option value="DIÁCONO">DIÁCONO</option>
                                            <option value="COOPERADOR">COOPERADOR</option>
                                            <option value="AUXILIAR">AUXILIAR</option>
                                            <option value="MISSIONÁRIO(A)">MISSIONÁRIO(A)</option>
                                            <option value="MEMBRO">MEMBRO</option>
                                            <option value="OUTRO">OUTRO / VISITANTE</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Data de Nascimento</label>
                                        <input 
                                            type="date" 
                                            value={contactForm.data_nascimento} 
                                            onChange={e => setContactForm({ ...contactForm, data_nascimento: e.target.value })} 
                                            className="w-full h-11 px-3.5 text-xs font-semibold tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 outline-none bg-slate-50/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all text-slate-800 dark:text-slate-100 font-sans" 
                                        />
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">CPF</label>
                                        <input 
                                            type="text" 
                                            value={contactForm.cpf} 
                                            onChange={e => setContactForm({ ...contactForm, cpf: formatCPF(e.target.value) })} 
                                            placeholder="000.000.000-00" 
                                            className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 outline-none text-xs font-semibold tabular-nums bg-slate-50/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all text-slate-800 dark:text-slate-100 font-sans" 
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">RG</label>
                                        <input 
                                            type="text" 
                                            value={contactForm.rg} 
                                            onChange={e => setContactForm({ ...contactForm, rg: e.target.value.toUpperCase() })} 
                                            placeholder="Apenas números e letras" 
                                            className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 outline-none text-xs font-semibold tabular-nums bg-slate-50/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all text-slate-800 dark:text-slate-100 uppercase font-sans" 
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Fields specific to PJ */}
                        {contactForm.tipo_contato === 'PJ' && (
                            <div className="space-y-4">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Tipo de Instituição</label>
                                        <select 
                                            value={contactForm.tipo_instituicao} 
                                            onChange={e => setContactForm({ ...contactForm, tipo_instituicao: e.target.value })} 
                                            className="w-full h-11 px-3.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 outline-none bg-slate-50/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all text-slate-800 dark:text-slate-100 font-sans cursor-pointer"
                                        >
                                            <option value="">Selecione...</option>
                                            <option value="IGREJA SEDE">IGREJA SEDE</option>
                                            <option value="CONGREGAÇÃO / FILIAL">CONGREGAÇÃO / FILIAL</option>
                                            <option value="CONJUNTO MUSICAL">CONJUNTO MUSICAL / MINISTÉRIO</option>
                                            <option value="DEPARTAMENTO">DEPARTAMENTO</option>
                                            <option value="OUTRO">OUTRO / PARCEIRO</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">CNPJ (Opcional)</label>
                                        <input 
                                            type="text" 
                                            value={contactForm.cnpj} 
                                            onChange={e => setContactForm({ ...contactForm, cnpj: e.target.value })} 
                                            placeholder="00.000.000/0000-00" 
                                            className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 outline-none text-xs font-semibold tabular-nums bg-slate-50/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all text-slate-800 dark:text-slate-100 font-sans" 
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Presidente / Pastor Responsável</label>
                                    <input 
                                        type="text" 
                                        value={contactForm.presidente} 
                                        onChange={e => setContactForm({ ...contactForm, presidente: e.target.value.toUpperCase() })} 
                                        placeholder="Ex: PR. SAMUEL FERREIRA" 
                                        className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 outline-none text-xs font-semibold bg-slate-50/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all text-slate-800 dark:text-slate-100 uppercase font-sans" 
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Responsáveis / Contatos Adicionais (Vírgula para separar)</label>
                                    <input 
                                        type="text" 
                                        value={contactForm.responsaveis} 
                                        onChange={e => setContactForm({ ...contactForm, responsaveis: e.target.value.toUpperCase() })} 
                                        placeholder="Ex: SECRETÁRIO, TESOUREIRO, LÍDER DE LOUVOR" 
                                        className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 outline-none text-xs font-semibold bg-slate-50/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all text-slate-800 dark:text-slate-100 uppercase font-sans" 
                                    />
                                </div>
                            </div>
                        )}

                        {/* Address details */}
                        <div className="space-y-4 pt-4 border-t border-slate-200/80 dark:border-slate-800">
                            <h4 className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Dados de Endereço</h4>
                            <div>
                                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Logradouro, Nº, Complemento</label>
                                <input 
                                    type="text" 
                                    value={contactForm.endereco} 
                                    onChange={e => setContactForm({ ...contactForm, endereco: e.target.value.toUpperCase() })} 
                                    placeholder="Ex: AV. SÃO JOÃO, 1000 - APTO 12" 
                                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 outline-none text-xs font-semibold bg-slate-50/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all text-slate-800 dark:text-slate-100 uppercase font-sans" 
                                />
                            </div>
                            <div className="grid grid-cols-3 gap-4">
                                <div className="col-span-2">
                                    <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Cidade</label>
                                    <input 
                                        type="text" 
                                        value={contactForm.cidade} 
                                        onChange={e => setContactForm({ ...contactForm, cidade: e.target.value.toUpperCase() })} 
                                        placeholder="Ex: SÃO PAULO" 
                                        className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 outline-none text-xs font-semibold bg-slate-50/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all text-slate-800 dark:text-slate-100 uppercase font-sans" 
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">UF</label>
                                    <input 
                                        type="text" 
                                        maxLength={2} 
                                        value={contactForm.uf} 
                                        onChange={e => setContactForm({ ...contactForm, uf: e.target.value.toUpperCase() })} 
                                        placeholder="SP" 
                                        className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 outline-none text-xs font-semibold bg-slate-50/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all text-slate-800 dark:text-slate-100 uppercase font-sans" 
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">CEP</label>
                                    <input 
                                        type="text" 
                                        value={contactForm.cep} 
                                        onChange={e => setContactForm({ ...contactForm, cep: e.target.value })} 
                                        placeholder="00000-000" 
                                        className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 outline-none text-xs font-semibold tabular-nums bg-slate-50/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all text-slate-800 dark:text-slate-100 font-sans" 
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Bairro</label>
                                    <input 
                                        type="text" 
                                        value={contactForm.bairro} 
                                        onChange={e => setContactForm({ ...contactForm, bairro: e.target.value.toUpperCase() })} 
                                        placeholder="Ex: CENTRO" 
                                        className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 outline-none text-xs font-semibold bg-slate-50/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all text-slate-800 dark:text-slate-100 uppercase font-sans" 
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Contact Info */}
                        <div className="space-y-4 pt-4 border-t border-slate-200/80 dark:border-slate-800">
                            <h4 className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Contatos de Comunicação</h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Telefone Celular</label>
                                    <input 
                                        type="text" 
                                        value={contactForm.telefone} 
                                        onChange={e => setContactForm({ ...contactForm, telefone: e.target.value })} 
                                        required 
                                        placeholder="(00) 00000-0000" 
                                        className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 outline-none text-xs font-semibold tabular-nums bg-slate-50/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all text-slate-800 dark:text-slate-100 font-sans" 
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Telefone Fixo / Outro</label>
                                    <input 
                                        type="text" 
                                        value={contactForm.telefone_outro} 
                                        onChange={e => setContactForm({ ...contactForm, telefone_outro: e.target.value })} 
                                        placeholder="(00) 0000-0000" 
                                        className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 outline-none text-xs font-semibold tabular-nums bg-slate-50/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all text-slate-800 dark:text-slate-100 font-sans" 
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Endereço de E-mail</label>
                                <input 
                                    type="email" 
                                    value={contactForm.email} 
                                    onChange={e => setContactForm({ ...contactForm, email: e.target.value.toLowerCase() })} 
                                    placeholder="exemplo@email.com" 
                                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 outline-none text-xs font-semibold bg-slate-50/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all text-slate-800 dark:text-slate-100 font-sans" 
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Observações de Cadastro</label>
                                <textarea 
                                    value={contactForm.observacoes} 
                                    onChange={e => setContactForm({ ...contactForm, observacoes: e.target.value })} 
                                    placeholder="Anote dados importantes como histórico ministerial, recomendações e contatos extras..." 
                                    rows={3} 
                                    className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 outline-none text-xs font-semibold bg-slate-50/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all text-slate-800 dark:text-slate-100 resize-none font-sans" 
                                />
                            </div>
                        </div>
                    </form>
                </InteractiveWindow>,
                document.body
            )}

            {showReportSelector && createPortal(
                <InteractiveWindow
                    id="secretaria_relatorio_colunas_modal"
                    title="Configurar Colunas"
                    subtitle="Relatório Personalizado"
                    onClose={() => setShowReportSelector(false)}
                    headerBg="from-slate-800 via-slate-900 to-slate-950"
                    defaultWidth={450}
                    defaultHeight={600}
                    footer={
                        <button 
                            type="button"
                            onClick={handlePrintCustomReport}
                            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                        >
                            <Printer size={15}/> Gerar Relatório de Impressão
                        </button>
                    }
                >
                    <div className="space-y-4 text-left text-slate-700 dark:text-slate-200">
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">Marque as colunas que deseja exibir no relatório:</p>
                        <div className="grid grid-cols-1 gap-2">
                            {[
                                { key: 'nome', label: 'Nome / Razão Social' },
                                { key: 'tipo_contato', label: 'Tipo (PF / PJ)' },
                                { key: 'cargo_presidente', label: 'Cargo Eclesiástico ou Presidente' },
                                { key: 'telefone', label: 'Telefone Celular' },
                                { key: 'endereco', label: 'Endereço Completo' },
                                { key: 'cidade', label: 'Cidade / UF' },
                                { key: 'email', label: 'E-mail' },
                                { key: 'cpf_cnpj', label: 'CPF / CNPJ' }
                            ].map(col => {
                                const isSelected = selectedReportColumns.includes(col.key);
                                return (
                                    <label key={col.key} className={`flex items-center justify-between p-3.5 rounded-xl border cursor-pointer transition-all ${isSelected ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-300 dark:border-indigo-700' : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'}`}>
                                        <span className="text-xs font-bold text-slate-800 dark:text-slate-100">{col.label}</span>
                                        <input 
                                            type="checkbox" 
                                            checked={isSelected}
                                            onChange={() => {
                                                if (isSelected) {
                                                    setSelectedReportColumns(selectedReportColumns.filter(x => x !== col.key));
                                                } else {
                                                    setSelectedReportColumns([...selectedReportColumns, col.key]);
                                                }
                                            }}
                                            className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4 cursor-pointer"
                                        />
                                    </label>
                                );
                            })}
                        </div>
                    </div>
                </InteractiveWindow>,
                document.body
            )}

            {showReminderModal && createPortal(
                <InteractiveWindow
                    id="secretaria_tarefa_lembrete_modal"
                    title="Configurar Lembrete"
                    subtitle={selectedTaskForReminder?.descricao || "Tarefa"}
                    onClose={() => {
                        setShowReminderModal(false);
                        setSelectedTaskForReminder(null);
                    }}
                    headerBg="from-indigo-600 via-indigo-700 to-indigo-800"
                    defaultWidth={480}
                    defaultHeight={500}
                    footer={
                        <>
                            <button 
                                type="button" 
                                onClick={() => {
                                    setShowReminderModal(false);
                                    setSelectedTaskForReminder(null);
                                }} 
                                className="px-5 py-2.5 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-200 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
                            >
                                Cancelar
                            </button>
                            <button 
                                type="button" 
                                onClick={handleSaveReminder} 
                                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-sm flex items-center gap-2 transition-all cursor-pointer"
                            >
                                <Save size={15}/> Salvar Lembrete
                            </button>
                        </>
                    }
                >
                    <div className="space-y-5 text-left text-slate-700 dark:text-slate-200 p-1">
                        <div className="bg-slate-50 dark:bg-slate-800/70 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">Tarefa Selecionada</p>
                            <p className="text-sm font-bold text-slate-900 dark:text-white mb-2">{selectedTaskForReminder?.descricao}</p>
                            <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                                <span className="flex items-center gap-1.5"><Calendar size={14} className="text-indigo-500"/> Data: {formatDateLocal(selectedTaskForReminder?.data)}</span>
                                <span className="flex items-center gap-1.5"><CheckCircle size={14} className="text-emerald-500"/> Status: {selectedTaskForReminder?.status}</span>
                            </div>
                        </div>

                        <div>
                            <p className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider mb-2.5">Escolha o Momento do Lembrete</p>
                            <div className="grid grid-cols-1 gap-2.5">
                                {[
                                    { key: '1_hour', label: '1 hora antes', desc: 'Disparar notificação 1 hora antes do início previsto.' },
                                    { key: '1_day', label: '1 dia antes', desc: 'Disparar notificação no dia anterior.' },
                                    { key: 'specific', label: 'Horário específico', desc: 'Defina uma data e horário exatos para disparar.' }
                                ].map(option => (
                                    <label 
                                        key={option.key} 
                                        className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${reminderType === option.key ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-300 dark:border-indigo-700 shadow-xs' : 'bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                                    >
                                        <input 
                                            type="radio" 
                                            name="reminder_type"
                                            checked={reminderType === option.key}
                                            onChange={() => setReminderType(option.key)}
                                            className="mt-0.5 text-indigo-600 focus:ring-indigo-500 h-4 w-4 cursor-pointer"
                                        />
                                        <div>
                                            <p className="text-xs font-bold text-slate-800 dark:text-slate-100">{option.label}</p>
                                            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">{option.desc}</p>
                                        </div>
                                    </label>
                                ))}
                            </div>
                        </div>

                        {reminderType === 'specific' && (
                            <div className="animate-entrance">
                                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">Selecione Data e Hora Específica</label>
                                <input 
                                    type="datetime-local" 
                                    value={reminderSpecificTime}
                                    onChange={e => setReminderSpecificTime(e.target.value)}
                                    className="w-full h-11 px-3.5 rounded-xl text-xs font-semibold tabular-nums bg-slate-50/70 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all text-slate-800 dark:text-slate-100"
                                    required
                                />
                            </div>
                        )}
                    </div>
                </InteractiveWindow>,
                document.body
            )}
        </div>
    );
};

export default ModuleSecretariaIntegrada;
