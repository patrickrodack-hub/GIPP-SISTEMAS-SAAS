import React, { useState, useEffect, useContext, createContext, useMemo, memo, useRef, isValidElement } from 'react';
import { createPortal } from 'react-dom';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import * as XLSX from 'xlsx';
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
  MoreVertical, Bell, Truck, Layers, Lock, ScrollText, Megaphone, Award, FileBarChart, Mic,
  FileCheck, Paperclip, ExternalLink, FileJson, UploadCloud, AlertTriangle, Check, EyeOff, Eye, Tent, Footprints, Zap, ZapOff, Target, Cloud,
  TrendingUp, TrendingDown, PenTool, Book, Droplets, ChevronLeft, Sparkles, Cpu, Palette, Loader2, MessageSquare, Music,
  MousePointer2, Move, Type as TypeIcon, ImagePlus, DownloadCloud, GitBranch, History,
  MonitorPlay, Palette as PaletteIcon, Hash, Printer as PrintIcon, Wallet, Landmark, FileInput, RotateCcw as RestoreIcon,
  LayoutTemplate, MousePointerClick, Image, Baby, HardHat, ShieldCheck, QrCode, UserCircle, Maximize, Minimize,
  Sun, Moon, Package, Flame, Minus, Newspaper, BookOpenText, IdCard, Badge,
  Inbox, Send as SendIcon, Reply, Forward, MoreHorizontal, Key, Headset, Server, Sliders, Bookmark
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
import { MapaEstatisticoConvencional } from './MapaEstatisticoConvencional';
import { isLancamentoValidado } from '../utils/financialAudit';

// Helper para formatar / resolver valores de campos em formato legível
const resolveFieldValue = (item: any, key: string, db: any) => {
    if (!item) return '-';
    let val = item[key];
    
    // Mapeamento de IDs de Congregação
    if (key === 'congregacao_id' || key === 'congregacao') {
        if (val === 'sede' || val === 'SEDE' || !val) return 'Sede Principal';
        const c = (db.congregacoes || []).find((x: any) => x.id === val);
        return c ? c.nome : (val || 'Sede Principal');
    }

    // Mapeamento de Turmas da EBD
    if (key === 'turma_id') {
        const turma = (db.ebd?.turmas || []).find((t: any) => t.id === val);
        return turma ? turma.nome : (val || 'Classe Geral');
    }

    // Mapeamento de Datas
    if (key === 'data' || key === 'data_nascimento' || key === 'data_visita' || key === 'data_batismo' || key === 'data_admissao' || key === 'vencimento') {
        return val ? formatDateLocal(val) : '-';
    }

    if (val === undefined || val === null || val === '') return '-';
    if (typeof val === 'boolean') return val ? 'SIM' : 'NÃO';
    return String(val);
};

// Dicionário de Módulos e Campos Disponíveis para o Construtor Dinâmico
const MODULE_DATASETS = [
    {
        id: 'membros',
        label: 'Membros & Obreiros',
        desc: 'Cadastro geral do rol de membros, cargos, congregações e contatos',
        icon: Users,
        color: 'pink',
        getData: (db: any) => db.membros || [],
        fields: [
            { key: 'nome', label: 'Nome do Membro', isNumeric: false, defaultSelected: true },
            { key: 'cpf', label: 'CPF', isNumeric: false, defaultSelected: true },
            { key: 'cargo', label: 'Cargo Eclesiástico', isNumeric: false, defaultSelected: true },
            { key: 'status', label: 'Status', isNumeric: false, defaultSelected: true },
            { key: 'data_nascimento', label: 'Data de Nascimento', isNumeric: false, defaultSelected: false },
            { key: 'telefone', label: 'Telefone / WhatsApp', isNumeric: false, defaultSelected: true },
            { key: 'email', label: 'E-mail', isNumeric: false, defaultSelected: false },
            { key: 'congregacao_id', label: 'Congregação / Filial', isNumeric: false, defaultSelected: true },
            { key: 'data_batismo', label: 'Data do Batismo', isNumeric: false, defaultSelected: false },
            { key: 'data_admissao', label: 'Data de Admissão', isNumeric: false, defaultSelected: false },
            { key: 'sexo', label: 'Sexo', isNumeric: false, defaultSelected: false },
            { key: 'estado_civil', label: 'Estado Civil', isNumeric: false, defaultSelected: false },
            { key: 'profissao', label: 'Profissão', isNumeric: false, defaultSelected: false },
            { key: 'endereco', label: 'Endereço Residencial', isNumeric: false, defaultSelected: false }
        ]
    },
    {
        id: 'financeiro',
        label: 'Financeiro (Fluxo de Caixa)',
        desc: 'Lançamentos de dízimos, ofertas, receitas e despesas',
        icon: DollarSign,
        color: 'emerald',
        getData: (db: any) => db.financeiro || [],
        fields: [
            { key: 'descricao', label: 'Descrição da Transação', isNumeric: false, defaultSelected: true },
            { key: 'tipo', label: 'Tipo (Entrada/Saída)', isNumeric: false, defaultSelected: true },
            { key: 'valor', label: 'Valor (R$)', isNumeric: true, defaultSelected: true },
            { key: 'categoria', label: 'Categoria', isNumeric: false, defaultSelected: true },
            { key: 'data', label: 'Data da Operação', isNumeric: false, defaultSelected: true },
            { key: 'congregacao_id', label: 'Congregação', isNumeric: false, defaultSelected: true },
            { key: 'forma_pagamento', label: 'Forma de Pagamento', isNumeric: false, defaultSelected: false },
            { key: 'conciliado', label: 'Status Conciliação', isNumeric: false, defaultSelected: false }
        ]
    },
    {
        id: 'ebd_alunos',
        label: 'EBD (Escola Bíblica)',
        desc: 'Matrículas de alunos, turmas, frequências e professores',
        icon: BookOpen,
        color: 'blue',
        getData: (db: any) => db.ebd?.alunos || [],
        fields: [
            { key: 'nome', label: 'Nome do Aluno', isNumeric: false, defaultSelected: true },
            { key: 'turma_id', label: 'Turma / Classe', isNumeric: false, defaultSelected: true },
            { key: 'frequencia', label: 'Frequência (%)', isNumeric: true, defaultSelected: true },
            { key: 'status', label: 'Status do Aluno', isNumeric: false, defaultSelected: true },
            { key: 'telefone', label: 'Telefone Contato', isNumeric: false, defaultSelected: true },
            { key: 'responsavel', label: 'Responsável', isNumeric: false, defaultSelected: false },
            { key: 'batizado', label: 'Batizado', isNumeric: false, defaultSelected: false }
        ]
    },
    {
        id: 'missoes',
        label: 'Missões & Evangelismo',
        desc: 'Missionários mantidos, campos, ofertas e projetos',
        icon: Globe,
        color: 'indigo',
        getData: (db: any) => db.missoes?.missionarios || [],
        fields: [
            { key: 'nome', label: 'Nome do Missionário', isNumeric: false, defaultSelected: true },
            { key: 'projeto', label: 'Campo / Projeto', isNumeric: false, defaultSelected: true },
            { key: 'localizacao', label: 'País / Região', isNumeric: false, defaultSelected: true },
            { key: 'oferta_mensal', label: 'Prebenda / Oferta Mensal (R$)', isNumeric: true, defaultSelected: true },
            { key: 'status', label: 'Status no Campo', isNumeric: false, defaultSelected: true },
            { key: 'contato', label: 'Contato do Campo', isNumeric: false, defaultSelected: false }
        ]
    },
    {
        id: 'patrimonio',
        label: 'Patrimônio & Inventário',
        desc: 'Bens materiais, equipamentos, estado de conservação e localização',
        icon: Package,
        color: 'amber',
        getData: (db: any) => db.patrimonio || [],
        fields: [
            { key: 'nome', label: 'Descrição do Item', isNumeric: false, defaultSelected: true },
            { key: 'categoria', label: 'Categoria do Bem', isNumeric: false, defaultSelected: true },
            { key: 'quantidade', label: 'Quantidade', isNumeric: true, defaultSelected: true },
            { key: 'valor_estimado', label: 'Valor Estimado (R$)', isNumeric: true, defaultSelected: true },
            { key: 'conservacao', label: 'Estado de Conservação', isNumeric: false, defaultSelected: true },
            { key: 'localizacao', label: 'Local / Congregação', isNumeric: false, defaultSelected: true },
            { key: 'codigo_patrimonio', label: 'Código Patrimonial', isNumeric: false, defaultSelected: false }
        ]
    },
    {
        id: 'visitantes',
        label: 'Visitantes Registrados',
        desc: 'Pessoas atendidas, pedidos de oração, telefones e consolidador',
        icon: HeartHandshake,
        color: 'teal',
        getData: (db: any) => db.visitantes || [],
        fields: [
            { key: 'nome', label: 'Nome do Visitante', isNumeric: false, defaultSelected: true },
            { key: 'data_visita', label: 'Data da Visita', isNumeric: false, defaultSelected: true },
            { key: 'telefone', label: 'Telefone / WhatsApp', isNumeric: false, defaultSelected: true },
            { key: 'congregacao_id', label: 'Congregação Visitada', isNumeric: false, defaultSelected: true },
            { key: 'pedido_oracao', label: 'Pedido de Oração / Intenção', isNumeric: false, defaultSelected: true },
            { key: 'consolidador', label: 'Irmão Consolidador', isNumeric: false, defaultSelected: false }
        ]
    },
    {
        id: 'carnes',
        label: 'Carnês & Contribuições',
        desc: 'Controle de carnes de construção, eventos e compromissos',
        icon: CreditCard,
        color: 'purple',
        getData: (db: any) => db.carnes || [],
        fields: [
            { key: 'membro_nome', label: 'Nome do Contribuinte', isNumeric: false, defaultSelected: true },
            { key: 'tipo', label: 'Campanha / Finalidade', isNumeric: false, defaultSelected: true },
            { key: 'valor_mensal', label: 'Valor Mensal (R$)', isNumeric: true, defaultSelected: true },
            { key: 'status', label: 'Status do Carnê', isNumeric: false, defaultSelected: true },
            { key: 'vencimento', label: 'Dia de Vencimento', isNumeric: false, defaultSelected: false }
        ]
    },
    {
        id: 'departamentos',
        label: 'Departamentos & Ministérios',
        desc: 'Grupos e equipes da igreja, lideranças e total de integrantes',
        icon: Layers,
        color: 'stone',
        getData: (db: any) => db.departamentos || [],
        fields: [
            { key: 'nome', label: 'Nome do Departamento', isNumeric: false, defaultSelected: true },
            { key: 'lider', label: 'Líder Responsável', isNumeric: false, defaultSelected: true },
            { key: 'vice_lider', label: 'Vice-Líder', isNumeric: false, defaultSelected: true },
            { key: 'integrantes_count', label: 'Total Integrantes', isNumeric: true, defaultSelected: true },
            { key: 'dia_reuniao', label: 'Dia dos Encontros', isNumeric: false, defaultSelected: false }
        ]
    }
];

// Modelos pré-configurados para carregamento rápido
const PRESET_TEMPLATES = [
    {
        id: 'preset_1',
        nome: '📞 Contatos de Membros com WhatsApp',
        moduloId: 'membros',
        fields: ['nome', 'cargo', 'telefone', 'email', 'congregacao_id', 'status'],
        statusFilter: 'Ativo'
    },
    {
        id: 'preset_2',
        nome: '💰 Balancete Financeiro Detalhado',
        moduloId: 'financeiro',
        fields: ['data', 'descricao', 'categoria', 'tipo', 'valor', 'congregacao_id'],
        statusFilter: 'todos'
    },
    {
        id: 'preset_3',
        nome: '📦 Inventário de Bens por Conservação',
        moduloId: 'patrimonio',
        fields: ['nome', 'categoria', 'quantidade', 'valor_estimado', 'conservacao', 'localizacao'],
        statusFilter: 'todos'
    },
    {
        id: 'preset_4',
        nome: '🤝 Relação de Visitantes e Pedidos',
        moduloId: 'visitantes',
        fields: ['nome', 'data_visita', 'telefone', 'pedido_oracao', 'congregacao_id'],
        statusFilter: 'todos'
    }
];

// Subcomponente Construtor de Relatórios Dinâmico
const ConstrutorRelatoriosDinamicos = ({ db, setPrintMode, setPrintData, setPreviewOpen, addToast, user }: any) => {
    const [selectedModuleId, setSelectedModuleId] = useState<string>('membros');
    const [selectedFields, setSelectedFields] = useState<{ [key: string]: boolean }>({
        nome: true,
        cpf: true,
        cargo: true,
        status: true,
        telefone: true,
        congregacao_id: true
    });
    const [columnLabels, setColumnLabels] = useState<{ [key: string]: string }>({});
    const [customTitle, setCustomTitle] = useState<string>('Relatório Consolidado de Membros');
    const [congregacaoFilter, setCongregacaoFilter] = useState<string>('todas');
    const [statusFilter, setStatusFilter] = useState<string>('todos');
    const [dateStart, setDateStart] = useState<string>('');
    const [dateEnd, setDateEnd] = useState<string>('');
    const [searchTerm, setSearchTerm] = useState<string>('');
    const [sortBy, setSortBy] = useState<string>('nome');
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
    
    // Pagination
    const [currentPage, setCurrentPage] = useState<number>(1);
    const pageSize = 15;

    // Custom templates stored locally
    const [savedTemplates, setSavedTemplates] = useState<any[]>(() => {
        try {
            const stored = localStorage.getItem('gipp_custom_reports_v1');
            return stored ? JSON.parse(stored) : [];
        } catch {
            return [];
        }
    });
    const [templateNameInput, setTemplateNameInput] = useState<string>('');
    const [showSaveTemplateModal, setShowSaveTemplateModal] = useState<boolean>(false);

    // Current dataset definition
    const currentModule = useMemo(() => {
        return MODULE_DATASETS.find(m => m.id === selectedModuleId) || MODULE_DATASETS[0];
    }, [selectedModuleId]);

    // Initialize labels & defaults on module change
    const handleModuleChange = (modId: string) => {
        setSelectedModuleId(modId);
        setCurrentPage(1);
        const mod = MODULE_DATASETS.find(m => m.id === modId) || MODULE_DATASETS[0];
        const newSelected: { [key: string]: boolean } = {};
        const newLabels: { [key: string]: string } = {};
        mod.fields.forEach(f => {
            newSelected[f.key] = f.defaultSelected;
            newLabels[f.key] = f.label;
        });
        setSelectedFields(newSelected);
        setColumnLabels(newLabels);
        setCustomTitle(`Relatório Consolidado - ${mod.label}`);
        setSortBy(mod.fields[0].key);
    };

    // Toggle field selection
    const toggleField = (key: string) => {
        setSelectedFields(prev => ({ ...prev, [key]: !prev[key] }));
    };

    const selectAllFields = () => {
        const newSelected: { [key: string]: boolean } = {};
        currentModule.fields.forEach(f => { newSelected[f.key] = true; });
        setSelectedFields(newSelected);
    };

    const clearAllFields = () => {
        const newSelected: { [key: string]: boolean } = {};
        currentModule.fields.forEach(f => { newSelected[f.key] = false; });
        setSelectedFields(newSelected);
    };

    // Selected fields list
    const selectedFieldsList = useMemo(() => {
        return currentModule.fields.filter(f => selectedFields[f.key]);
    }, [currentModule, selectedFields]);

    // Raw data from current module
    const rawData = useMemo(() => {
        return currentModule.getData(db);
    }, [currentModule, db]);

    // Filtered and Sorted Data
    const filteredData = useMemo(() => {
        let list = [...rawData];

        // Filter by Congregação
        if (congregacaoFilter !== 'todas') {
            list = list.filter(item => {
                const cId = item.congregacao_id || item.localizacao || item.congregacao;
                if (congregacaoFilter === 'sede') {
                    return cId === 'sede' || cId === 'SEDE' || !cId;
                }
                return cId === congregacaoFilter;
            });
        }

        // Filter by Status if field exists
        if (statusFilter !== 'todos') {
            list = list.filter(item => {
                if (!item.status && !item.tipo) return true;
                const s = (item.status || item.tipo || '').toLowerCase();
                return s === statusFilter.toLowerCase();
            });
        }

        // Filter by Date range
        if (dateStart || dateEnd) {
            list = list.filter(item => {
                const itemDateStr = item.data || item.data_nascimento || item.data_visita || item.data_admissao || item.vencimento;
                if (!itemDateStr) return true;
                let pass = true;
                if (dateStart && itemDateStr < dateStart) pass = false;
                if (dateEnd && itemDateStr > dateEnd) pass = false;
                return pass;
            });
        }

        // Filter by Search term
        if (searchTerm.trim()) {
            const term = searchTerm.toLowerCase();
            list = list.filter(item => {
                return Object.values(item).some(v => {
                    if (v === null || v === undefined) return false;
                    return String(v).toLowerCase().includes(term);
                });
            });
        }

        // Sort
        list.sort((a, b) => {
            let valA = a[sortBy];
            let valB = b[sortBy];
            if (valA === undefined || valA === null) valA = '';
            if (valB === undefined || valB === null) valB = '';

            if (typeof valA === 'number' && typeof valB === 'number') {
                return sortOrder === 'asc' ? valA - valB : valB - valA;
            }
            const strA = String(valA).toLowerCase();
            const strB = String(valB).toLowerCase();
            if (strA < strB) return sortOrder === 'asc' ? -1 : 1;
            if (strA > strB) return sortOrder === 'asc' ? 1 : -1;
            return 0;
        });

        return list;
    }, [rawData, congregacaoFilter, statusFilter, dateStart, dateEnd, searchTerm, sortBy, sortOrder]);

    // Paginated list for table view
    const paginatedData = useMemo(() => {
        const start = (currentPage - 1) * pageSize;
        return filteredData.slice(start, start + pageSize);
    }, [filteredData, currentPage, pageSize]);

    const totalPages = Math.ceil(filteredData.length / pageSize) || 1;

    // Calculate totals for numeric fields
    const calculatedTotals = useMemo(() => {
        const totals: { [label: string]: number } = {};
        selectedFieldsList.forEach(col => {
            if (col.isNumeric) {
                const label = columnLabels[col.key] || col.label;
                const sum = filteredData.reduce((acc, item) => {
                    const val = Number(item[col.key]);
                    return acc + (isNaN(val) ? 0 : val);
                }, 0);
                totals[label] = sum;
            }
        });
        return totals;
    }, [selectedFieldsList, columnLabels, filteredData]);

    // Save custom template
    const handleSaveTemplate = () => {
        if (!templateNameInput.trim()) {
            addToast("Digite um nome para o modelo de relatório.", "warning");
            return;
        }
        const newTemplate = {
            id: `tmpl_${Date.now()}`,
            nome: templateNameInput.trim(),
            moduloId: selectedModuleId,
            selectedFields,
            columnLabels,
            customTitle,
            congregacaoFilter,
            statusFilter,
            dateStart,
            dateEnd,
            sortBy,
            sortOrder,
            criadoEm: new Date().toLocaleDateString('pt-BR')
        };
        const updated = [newTemplate, ...savedTemplates];
        setSavedTemplates(updated);
        try {
            localStorage.setItem('gipp_custom_reports_v1', JSON.stringify(updated));
        } catch (e) { console.error(e); }
        addToast("Modelo de relatório salvo com sucesso!", "success");
        setTemplateNameInput('');
        setShowSaveTemplateModal(false);
    };

    // Load template or preset
    const loadTemplate = (tmpl: any) => {
        setSelectedModuleId(tmpl.moduloId);
        setCurrentPage(1);
        if (tmpl.fields) {
            const newSel: { [key: string]: boolean } = {};
            tmpl.fields.forEach((k: string) => { newSel[k] = true; });
            setSelectedFields(newSel);
        } else if (tmpl.selectedFields) {
            setSelectedFields(tmpl.selectedFields);
        }
        if (tmpl.columnLabels) setColumnLabels(tmpl.columnLabels);
        if (tmpl.nome) setCustomTitle(tmpl.nome);
        if (tmpl.congregacaoFilter) setCongregacaoFilter(tmpl.congregacaoFilter);
        if (tmpl.statusFilter) setStatusFilter(tmpl.statusFilter);
        if (tmpl.dateStart) setDateStart(tmpl.dateStart);
        if (tmpl.dateEnd) setDateEnd(tmpl.dateEnd);
        if (tmpl.sortBy) setSortBy(tmpl.sortBy);
        if (tmpl.sortOrder) setSortOrder(tmpl.sortOrder);
        addToast(`Modelo "${tmpl.nome || tmpl.titulo || 'Personalizado'}" carregado!`, "info");
    };

    const deleteSavedTemplate = (id: string) => {
        const updated = savedTemplates.filter(t => t.id !== id);
        setSavedTemplates(updated);
        try {
            localStorage.setItem('gipp_custom_reports_v1', JSON.stringify(updated));
        } catch (e) { console.error(e); }
        addToast("Modelo removido.", "info");
    };

    // Export Excel (.XLSX)
    const exportToExcel = () => {
        if (filteredData.length === 0) {
            addToast("Nenhum dado para exportar com os filtros atuais.", "warning");
            return;
        }
        const excelRows = filteredData.map(row => {
            const formattedRow: any = {};
            selectedFieldsList.forEach(col => {
                const headerLabel = columnLabels[col.key] || col.label;
                const rawVal = row[col.key];
                if (col.isNumeric && typeof rawVal === 'number') {
                    formattedRow[headerLabel] = rawVal;
                } else {
                    formattedRow[headerLabel] = resolveFieldValue(row, col.key, db);
                }
            });
            return formattedRow;
        });

        const worksheet = XLSX.utils.json_to_sheet(excelRows);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Relatorio");
        const filename = `${customTitle || currentModule.label}_${getTodayDate()}.xlsx`.toLowerCase().replace(/\s+/g, '_');
        XLSX.writeFile(workbook, filename);
        addToast("Relatório Excel (.xlsx) baixado com sucesso!", "success");
    };

    // Export CSV (.CSV)
    const exportToCSV = () => {
        if (filteredData.length === 0) {
            addToast("Nenhum dado para exportar.", "warning");
            return;
        }
        const headers = selectedFieldsList.map(col => columnLabels[col.key] || col.label);
        const rows = filteredData.map(row => {
            return selectedFieldsList.map(col => {
                const rawVal = row[col.key];
                if (col.isNumeric && typeof rawVal === 'number') {
                    return rawVal;
                }
                return resolveFieldValue(row, col.key, db);
            });
        });

        const csvContent = "\uFEFF" + [
            headers.join(';'),
            ...rows.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(';'))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `${customTitle || currentModule.label}_${getTodayDate()}.csv`.toLowerCase().replace(/\s+/g, '_'));
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        addToast("Arquivo CSV baixado com sucesso!", "success");
    };

    // Export PDF via jsPDF
    const exportToPDF = () => {
        if (filteredData.length === 0) {
            addToast("Nenhum dado para exportar em PDF.", "warning");
            return;
        }
        const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
        const churchName = db.igreja?.nome || 'IGREJA EVANGÉLICA ASSEMBLEIA DE DEUS';
        const reportTitle = customTitle || `Relatório Consolidado - ${currentModule.label}`;

        // Header Bar
        doc.setFillColor(15, 23, 42);
        doc.rect(0, 0, 297, 20, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.text(churchName.toUpperCase(), 14, 12);

        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.text(`Emitido em: ${new Date().toLocaleString('pt-BR')}`, 280, 12, { align: 'right' });

        // Title & Metadata
        doc.setTextColor(15, 23, 42);
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text(reportTitle, 14, 30);

        doc.setFontSize(9);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100, 116, 139);
        doc.text(`Total: ${filteredData.length} registros | Módulo: ${currentModule.label} | Congregação: ${congregacaoFilter === 'todas' ? 'Todas' : congregacaoFilter}`, 14, 36);

        // Headers
        const headers = selectedFieldsList.map(f => columnLabels[f.key] || f.label);
        let startY = 44;
        const colWidth = Math.max(15, Math.min(268 / Math.max(1, headers.length), 65));

        // Table Header
        doc.setFillColor(241, 245, 249);
        doc.rect(14, startY, 269, 8, 'F');
        doc.setTextColor(15, 23, 42);
        doc.setFontSize(8);
        doc.setFont('helvetica', 'bold');

        headers.forEach((h, i) => {
            doc.text(String(h).substring(0, 20), 16 + (i * colWidth), startY + 5.5);
        });

        startY += 10;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(51, 65, 85);

        filteredData.forEach((row, rIdx) => {
            if (startY > 185) {
                doc.addPage();
                doc.setFillColor(15, 23, 42);
                doc.rect(0, 0, 297, 12, 'F');
                doc.setTextColor(255, 255, 255);
                doc.setFontSize(8);
                doc.text(`${reportTitle} - Continuação`, 14, 8);

                startY = 20;
                doc.setFillColor(241, 245, 249);
                doc.rect(14, startY, 269, 8, 'F');
                doc.setTextColor(15, 23, 42);
                doc.setFont('helvetica', 'bold');
                headers.forEach((h, i) => {
                    doc.text(String(h).substring(0, 20), 16 + (i * colWidth), startY + 5.5);
                });
                startY += 10;
                doc.setFont('helvetica', 'normal');
                doc.setTextColor(51, 65, 85);
            }

            if (rIdx % 2 === 1) {
                doc.setFillColor(248, 250, 252);
                doc.rect(14, startY - 4, 269, 7, 'F');
            }

            selectedFieldsList.forEach((col, cIdx) => {
                const rawVal = row[col.key];
                let formattedVal = resolveFieldValue(row, col.key, db);
                if (col.isNumeric && typeof rawVal === 'number') {
                    formattedVal = `R$ ${rawVal.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                }
                doc.text(String(formattedVal).substring(0, 22), 16 + (cIdx * colWidth), startY);
            });

            startY += 7;
        });

        // Totals Footer
        if (Object.keys(calculatedTotals).length > 0 && startY < 185) {
            startY += 3;
            doc.setFillColor(241, 245, 249);
            doc.rect(14, startY - 4, 269, 9, 'F');
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(15, 23, 42);
            const totalsText = "SOMAS: " + Object.entries(calculatedTotals).map(([k, v]) => `${k}: R$ ${Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`).join(' | ');
            doc.text(totalsText, 16, startY + 2);
        }

        doc.save(`${reportTitle.toLowerCase().replace(/\s+/g, '_')}_${getTodayDate()}.pdf`);
        addToast("PDF exportado com sucesso!", "success");
    };

    // Official Print System
    const handlePrintSystem = () => {
        if (filteredData.length === 0) {
            addToast("Nenhum registro para imprimir.", "warning");
            return;
        }
        const columnsFormatted = selectedFieldsList.map(col => ({
            key: col.key,
            label: columnLabels[col.key] || col.label,
            isNumeric: col.isNumeric
        }));

        const rowsFormatted = filteredData.map(row => {
            const rObj: any = {};
            selectedFieldsList.forEach(col => {
                const val = row[col.key];
                if (col.isNumeric && typeof val === 'number') {
                    rObj[col.key] = val;
                } else {
                    rObj[col.key] = resolveFieldValue(row, col.key, db);
                }
            });
            return rObj;
        });

        setPrintMode('rel_dinamico');
        setPrintData({
            titulo: customTitle || `Relatório Consolidado - ${currentModule.label}`,
            subtitulo: `Total: ${filteredData.length} Registros Consolidado(s) | Congregação: ${congregacaoFilter === 'todas' ? 'Todas' : congregacaoFilter}`,
            moduloNome: currentModule.label,
            colunas: columnsFormatted,
            registros: rowsFormatted,
            totais: calculatedTotals,
            dataGeracao: new Date().toLocaleString('pt-BR'),
            usuarioNome: user?.nome,
            igreja: db.igreja
        });
        setPreviewOpen(true);
    };

    const modColorMap: Record<string, string> = {
        indigo: 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400',
        emerald: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400',
        blue: 'bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400',
        amber: 'bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400',
        purple: 'bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400',
        rose: 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400',
        pink: 'bg-pink-50 dark:bg-pink-950/50 text-pink-600 dark:text-pink-400',
        teal: 'bg-teal-50 dark:bg-teal-950/50 text-teal-600 dark:text-teal-400',
        orange: 'bg-orange-50 dark:bg-orange-950/50 text-orange-600 dark:text-orange-400',
        cyan: 'bg-cyan-50 dark:bg-cyan-950/50 text-cyan-600 dark:text-cyan-400',
        slate: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
    };

    return (
        <div className="space-y-6 animate-entrance">
            {/* INTRO BANNER */}
            <div className="p-6 rounded-2xl bg-slate-900 dark:bg-slate-950 text-white shadow-sm relative overflow-hidden border border-slate-800">
                <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
                    <div>
                        <div className="flex items-center gap-2 mb-2">
                            <span className="bg-amber-400 text-amber-950 font-bold text-[10px] px-2.5 py-0.5 rounded-md uppercase tracking-wider flex items-center gap-1">
                                <Sparkles size={11} /> Exclusivo Secretaria
                            </span>
                            <span className="bg-indigo-500/20 text-indigo-300 font-semibold text-xs px-2.5 py-0.5 rounded-md border border-indigo-500/30">
                                Versão Dinâmica Pro
                            </span>
                        </div>
                        <h3 className="text-xl md:text-2xl font-bold text-white tracking-tight">Construtor Personalizado de Relatórios</h3>
                        <p className="text-xs md:text-sm text-slate-300 mt-1 max-w-2xl leading-relaxed">
                            Selecione qualquer módulo e os campos exatos que deseja visualizar. Filtre, ordene e exporte instantaneamente para Excel (.xlsx), CSV, PDF ou Imprima com o timbre oficial da igreja.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                        <Button
                            onClick={() => setShowSaveTemplateModal(true)}
                            variant="ghost"
                            className="bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-semibold py-2.5 px-4 rounded-xl flex items-center gap-2"
                        >
                            <Save size={15} /> Salvar Configuração
                        </Button>
                    </div>
                </div>
            </div>

            {/* PRESET QUICK LOAD TEMPLATES */}
            <div className="p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
                <div className="flex items-center justify-between mb-4">
                    <h4 className="font-bold text-xs text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-2">
                        <Bookmark size={16} className="text-indigo-600 dark:text-indigo-400"/> Modelos e Atalhos Rápidos
                    </h4>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold uppercase tabular-nums">{savedTemplates.length} Modelos Salvos</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {PRESET_TEMPLATES.map(p => (
                        <button
                            key={p.id}
                            onClick={() => loadTemplate(p)}
                            className="p-3.5 text-left rounded-xl bg-slate-50/80 dark:bg-slate-800/60 hover:bg-indigo-50/70 dark:hover:bg-indigo-950/30 border border-slate-200/80 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors cursor-pointer group"
                        >
                            <p className="font-semibold text-xs text-slate-900 dark:text-slate-100 group-hover:text-indigo-700 dark:group-hover:text-indigo-300 truncate">{p.nome}</p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium mt-0.5 uppercase tracking-wider">Atalho Padrão</p>
                        </button>
                    ))}

                    {savedTemplates.map(st => (
                        <div
                            key={st.id}
                            className="p-3.5 text-left rounded-xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/60 flex items-center justify-between group hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors"
                        >
                            <button
                                onClick={() => loadTemplate(st)}
                                className="flex-1 min-w-0 text-left cursor-pointer"
                            >
                                <p className="font-semibold text-xs text-indigo-950 dark:text-indigo-200 truncate">{st.nome}</p>
                                <p className="text-[10px] text-indigo-600/80 dark:text-indigo-400 font-medium mt-0.5 tabular-nums">Criado em {st.criadoEm}</p>
                            </button>
                            <button
                                onClick={() => deleteSavedTemplate(st.id)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors ml-2 cursor-pointer"
                                title="Excluir Modelo"
                            >
                                <Trash2 size={14} />
                            </button>
                        </div>
                    ))}
                </div>
            </div>

            {/* PASSO 1: SELEÇÃO DE MÓDULO */}
            <div className="p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-5">
                <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                    <span className="w-8 h-8 rounded-xl bg-indigo-600 text-white font-bold text-sm flex items-center justify-center shadow-xs shrink-0">1</span>
                    <div>
                        <h4 className="font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100 tracking-tight">Selecione o Módulo / Fonte de Dados</h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Escolha de qual setor da igreja os registros serão consolidados</p>
                    </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
                    {MODULE_DATASETS.map(mod => {
                        const Icon = mod.icon;
                        const isSelected = mod.id === selectedModuleId;
                        const dataCount = mod.getData(db).length;

                        return (
                            <button
                                key={mod.id}
                                onClick={() => handleModuleChange(mod.id)}
                                className={`p-3.5 rounded-xl text-center transition-all cursor-pointer border relative flex flex-col items-center justify-center gap-2 ${
                                    isSelected
                                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm ring-2 ring-indigo-500/25'
                                        : 'bg-slate-50/80 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300 border-slate-200/80 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700'
                                }`}
                            >
                                <div className={`p-2 rounded-lg ${isSelected ? 'bg-white/20 text-white' : (modColorMap[mod.color] || modColorMap.indigo)}`}>
                                    <Icon size={18} />
                                </div>
                                <span className="font-bold text-xs leading-tight block truncate w-full">{mod.label.split(' ')[0]}</span>
                                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md tabular-nums ${isSelected ? 'bg-white/20 text-white' : 'bg-slate-200/80 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                                    {dataCount} recs
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* PASSO 2: SELEÇÃO DE CAMPOS E RÓTULOS */}
            <div className="p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
                    <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-xl bg-indigo-600 text-white font-bold text-sm flex items-center justify-center shadow-xs shrink-0">2</span>
                        <div>
                            <h4 className="font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100 tracking-tight tabular-nums">Campos Disponíveis ({selectedFieldsList.length} Selecionados)</h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400">Marque quais colunas deverão constar no relatório e edite seus títulos se desejar</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            onClick={selectAllFields}
                            className="px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 rounded-xl transition-colors cursor-pointer"
                        >
                            Selecionar Todos
                        </button>
                        <button
                            onClick={clearAllFields}
                            className="px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
                        >
                            Limpar Seleção
                        </button>
                    </div>
                </div>

                {/* FIELDS CHECKBOX GRID WITH CUSTOM LABEL INPUT */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                    {currentModule.fields.map(field => {
                        const isChecked = !!selectedFields[field.key];
                        return (
                            <div
                                key={field.key}
                                className={`p-3 rounded-xl border transition-all flex flex-col justify-between gap-2 ${
                                    isChecked
                                        ? 'bg-indigo-50/60 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-800/60 shadow-xs'
                                        : 'bg-slate-50/50 dark:bg-slate-800/40 border-slate-200/80 dark:border-slate-700/80 opacity-75 hover:opacity-100'
                                }`}
                            >
                                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                                    <input
                                        type="checkbox"
                                        checked={isChecked}
                                        onChange={() => toggleField(field.key)}
                                        className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500 border-slate-300 dark:border-slate-600 cursor-pointer"
                                    />
                                    <span className={`text-xs font-semibold ${isChecked ? 'text-indigo-950 dark:text-indigo-200' : 'text-slate-600 dark:text-slate-400'}`}>
                                        {field.label}
                                    </span>
                                    {field.isNumeric && (
                                        <span className="ml-auto text-[9px] bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 font-bold px-1.5 py-0.5 rounded uppercase">
                                            R$ Soma
                                        </span>
                                    )}
                                </label>

                                {isChecked && (
                                    <input
                                        type="text"
                                        value={columnLabels[field.key] ?? field.label}
                                        onChange={e => setColumnLabels({ ...columnLabels, [field.key]: e.target.value })}
                                        placeholder="Título da Coluna..."
                                        className="w-full bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-700 focus:border-indigo-500 rounded-lg px-2.5 py-1 text-[11px] font-medium text-slate-900 dark:text-slate-100 outline-none"
                                        title="Personalize o rótulo da coluna"
                                    />
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* PASSO 3: FILTROS & ORDENAÇÃO */}
            <div className="p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-5">
                <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                    <span className="w-8 h-8 rounded-xl bg-indigo-600 text-white font-bold text-sm flex items-center justify-center shadow-xs shrink-0">3</span>
                    <div>
                        <h4 className="font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100 tracking-tight">Filtros de Abrangência & Ordenação</h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Refine por Congregação, período de datas, pesquisa textual e ordenação de colunas</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                        <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 block">Título Personalizado do Relatório</label>
                        <FormInput
                            label="Título do Relatório"
                            value={customTitle}
                            onChange={v => setCustomTitle(v)}
                            placeholder="Ex: Relação de Membros para Círculo de Oração"
                        />
                    </div>

                    <div>
                        <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 block">Filtrar por Congregação</label>
                        <select
                            value={congregacaoFilter}
                            onChange={e => setCongregacaoFilter(e.target.value)}
                            className="w-full bg-slate-50/80 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-indigo-500 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-900 dark:text-slate-100 outline-none"
                        >
                            <option value="todas">-- Todas as Congregações --</option>
                            <option value="sede">Sede Principal</option>
                            {(db.congregacoes || []).map((c: any) => (
                                <option key={c.id} value={c.id}>{c.nome}</option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 block">Data Inicial</label>
                        <input
                            type="date"
                            value={dateStart}
                            onChange={e => setDateStart(e.target.value)}
                            className="w-full bg-slate-50/80 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100 outline-none tabular-nums"
                        />
                    </div>

                    <div>
                        <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 block">Data Final</label>
                        <input
                            type="date"
                            value={dateEnd}
                            onChange={e => setDateEnd(e.target.value)}
                            className="w-full bg-slate-50/80 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100 outline-none tabular-nums"
                        />
                    </div>

                    <div>
                        <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 block">Buscar Palavra-Chave</label>
                        <div className="relative">
                            <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                                placeholder="Filtrar por qualquer palavra..."
                                className="w-full bg-slate-50/80 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-indigo-500 rounded-xl pl-9 pr-3 py-2 text-xs font-medium text-slate-900 dark:text-slate-100 outline-none"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 block">Ordenar Por Coluna</label>
                        <select
                            value={sortBy}
                            onChange={e => setSortBy(e.target.value)}
                            className="w-full bg-slate-50/80 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-indigo-500 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-900 dark:text-slate-100 outline-none"
                        >
                            {currentModule.fields.map(f => (
                                <option key={f.key} value={f.key}>{columnLabels[f.key] || f.label}</option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 block">Direção da Ordenação</label>
                        <select
                            value={sortOrder}
                            onChange={e => setSortOrder(e.target.value as 'asc' | 'desc')}
                            className="w-full bg-slate-50/80 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-indigo-500 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-900 dark:text-slate-100 outline-none"
                        >
                            <option value="asc">Crescente (A-Z / 0-9)</option>
                            <option value="desc">Decrescente (Z-A / 9-0)</option>
                        </select>
                    </div>

                    <div className="flex items-end">
                        <Button
                            onClick={() => {
                                setCongregacaoFilter('todas');
                                setStatusFilter('todos');
                                setDateStart('');
                                setDateEnd('');
                                setSearchTerm('');
                                addToast("Filtros resetados.", "info");
                            }}
                            variant="ghost"
                            className="w-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold py-2.5 rounded-xl border border-slate-200 dark:border-slate-700"
                        >
                            Limpar Filtros
                        </Button>
                    </div>
                </div>
            </div>

            {/* PASSO 4: CONSOLIDAÇÃO & AÇÕES DE EXPORTAÇÃO */}
            <div className="p-5 sm:p-6 rounded-2xl border border-indigo-200/80 dark:border-indigo-800/60 bg-indigo-50/40 dark:bg-indigo-950/20 shadow-xs space-y-5">
                <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5 border-b border-indigo-200/60 dark:border-indigo-800/40 pb-5">
                    <div>
                        <h4 className="font-bold text-base sm:text-lg text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
                            <FileSpreadsheet size={20} className="text-indigo-600 dark:text-indigo-400"/> Dados Consolidados Prontos
                        </h4>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 tabular-nums">
                            Foram consolidados <strong className="text-slate-900 dark:text-slate-100">{filteredData.length} registros</strong> de um total de {rawData.length} itens do módulo {currentModule.label}.
                        </p>
                    </div>

                    {/* METRIC CARDS */}
                    <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
                        <div className="bg-white dark:bg-slate-900 px-4 py-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center gap-3">
                            <Users size={17} className="text-indigo-600 dark:text-indigo-400" />
                            <div>
                                <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase">Total Registros</p>
                                <p className="text-base font-bold text-slate-900 dark:text-slate-100 leading-none tabular-nums">{filteredData.length}</p>
                            </div>
                        </div>

                        {Object.entries(calculatedTotals).map(([lbl, val]) => (
                            <div key={lbl} className="bg-emerald-50 dark:bg-emerald-950/40 px-4 py-2.5 rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 shadow-xs flex items-center gap-3">
                                <DollarSign size={17} className="text-emerald-600 dark:text-emerald-400" />
                                <div>
                                    <p className="text-[10px] font-semibold text-emerald-800 dark:text-emerald-300 uppercase truncate max-w-[120px]">{lbl}</p>
                                    <p className="text-base font-bold text-emerald-900 dark:text-emerald-200 leading-none font-mono tabular-nums">
                                        R$ {Number(val).toLocaleString('pt-BR')}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* EXPORT BUTTONS ROW */}
                <div className="flex flex-wrap items-center gap-2.5">
                    <Button
                        onClick={exportToExcel}
                        variant="primary"
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs py-2.5 px-4 rounded-xl shadow-xs flex items-center gap-2"
                    >
                        <FileSpreadsheet size={16} /> Exportar Excel (.XLSX)
                    </Button>

                    <Button
                        onClick={exportToCSV}
                        variant="ghost"
                        className="bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center gap-2"
                    >
                        <Download size={16} /> Exportar CSV (.CSV)
                    </Button>

                    <Button
                        onClick={exportToPDF}
                        variant="ghost"
                        className="bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 font-semibold text-xs py-2.5 px-4 rounded-xl border border-rose-200/80 dark:border-rose-800/60 flex items-center gap-2"
                    >
                        <FileText size={16} /> Baixar PDF (A4)
                    </Button>

                    <Button
                        onClick={handlePrintSystem}
                        variant="primary"
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs py-2.5 px-5 rounded-xl shadow-xs flex items-center gap-2 ml-auto"
                    >
                        <Printer size={16} /> Imprimir Timbrado no Sistema
                    </Button>
                </div>
            </div>

            {/* PASSO 5: TABELA DE PRÉ-VISUALIZAÇÃO DA PLANILHA / RELATÓRIO */}
            <div className="p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <h4 className="font-bold text-xs text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-2">
                        <Eye size={16} className="text-indigo-600 dark:text-indigo-400" /> Pré-visualização da Tabela Consolidada
                    </h4>

                    {/* PAGINATION CONTROLS */}
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-400 tabular-nums">
                        <span>Página {currentPage} de {totalPages}</span>
                        <button
                            disabled={currentPage === 1}
                            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                            <ChevronLeft size={16} />
                        </button>
                        <button
                            disabled={currentPage === totalPages}
                            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                            <ChevronRight size={16} />
                        </button>
                    </div>
                </div>

                {/* TABLE RENDER */}
                <div className="overflow-x-auto border border-slate-200/80 dark:border-slate-800 rounded-xl">
                    <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800">
                        <thead className="bg-slate-50 dark:bg-slate-800/80">
                            <tr>
                                {selectedFieldsList.map(col => (
                                    <th
                                        key={col.key}
                                        className={`px-4 py-3 text-left text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider ${
                                            col.isNumeric ? 'text-right' : ''
                                        }`}
                                    >
                                        {columnLabels[col.key] || col.label}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
                            {paginatedData.map((row, rIdx) => (
                                <tr key={rIdx} className={rIdx % 2 === 0 ? 'bg-white dark:bg-slate-900' : 'bg-slate-50/50 dark:bg-slate-800/30'}>
                                    {selectedFieldsList.map(col => {
                                        const rawVal = row[col.key];
                                        const isNum = col.isNumeric && typeof rawVal === 'number';
                                        const displayVal = isNum
                                            ? `R$ ${rawVal.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                                            : resolveFieldValue(row, col.key, db);

                                        return (
                                            <td
                                                key={col.key}
                                                className={`px-4 py-3 text-xs font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap ${
                                                    isNum ? 'text-right font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums' : ''
                                                }`}
                                            >
                                                {displayVal}
                                            </td>
                                        );
                                    })}
                                </tr>
                            ))}

                            {filteredData.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={Math.max(1, selectedFieldsList.length)}
                                        className="px-4 py-12 text-center text-xs text-slate-500 dark:text-slate-400 italic"
                                    >
                                        Nenhum registro encontrado para os filtros selecionados. Altere a congregação, datas ou módulo.
                                    </td>
                                </tr>
                            )}
                        </tbody>

                        {/* TOTALS FOOTER ROW IF NUMERIC FIELDS */}
                        {Object.keys(calculatedTotals).length > 0 && (
                            <tfoot className="bg-slate-50 dark:bg-slate-800/80 border-t-2 border-slate-200 dark:border-slate-700 font-bold">
                                <tr>
                                    {selectedFieldsList.map((col, idx) => {
                                        const label = columnLabels[col.key] || col.label;
                                        const hasTotal = calculatedTotals[label] !== undefined;
                                        return (
                                            <td
                                                key={col.key}
                                                className={`px-4 py-3 text-xs text-slate-900 dark:text-slate-100 ${col.isNumeric ? 'text-right font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums' : ''}`}
                                            >
                                                {idx === 0 && !hasTotal ? 'SOMA DOS VALORES:' : ''}
                                                {hasTotal && `R$ ${calculatedTotals[label].toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
                                            </td>
                                        );
                                    })}
                                </tr>
                            </tfoot>
                        )}
                    </table>
                </div>
            </div>

            {/* SAVE TEMPLATE MODAL */}
            {showSaveTemplateModal && createPortal(
                <div className="fixed inset-0 bg-slate-950/75 z-[11000] flex items-center justify-center p-4 backdrop-blur-xs animate-entrance">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-md p-6 border border-slate-200 dark:border-slate-800">
                        <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
                            <h3 className="font-bold text-base text-slate-900 dark:text-slate-100 flex items-center gap-2">
                                <Save size={17} className="text-indigo-600 dark:text-indigo-400" /> Salvar Modelo do Relatório
                            </h3>
                            <button
                                onClick={() => setShowSaveTemplateModal(false)}
                                className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 rounded-xl cursor-pointer transition-colors"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="space-y-4">
                            <p className="text-xs text-slate-600 dark:text-slate-400">
                                Salve essa estrutura de campos, filtros e rótulos para poder reexecutá-la em 1 clique no futuro.
                            </p>

                            <FormInput
                                label="Nome do Modelo"
                                value={templateNameInput}
                                onChange={v => setTemplateNameInput(v)}
                                placeholder="Ex: Relatório Semanal de Dizimistas Ativos"
                            />

                            <div className="flex justify-end gap-2 pt-2">
                                <Button variant="ghost" onClick={() => setShowSaveTemplateModal(false)}>Cancelar</Button>
                                <Button onClick={handleSaveTemplate} variant="primary" className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold">
                                    Salvar Modelo
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
};

// Exporting component
const ModuleRelatorios = memo(() => {
    const { db, setPrintMode, setPrintData, setPreviewOpen, addToast, user } = useContext(ChurchContext); 
    const [configModal, setConfigModal] = useState({ open: false, type: null });
    const [inputs, setInputs] = useState({});
    const [loadingAiAta, setLoadingAiAta] = useState(false);
    const [activeTab, setActiveTab] = useState<'oficiais' | 'construtor' | 'mapa_convencional'>('oficiais');

    // AI Query States
    const [aiQuery, setAiQuery] = useState('');
    const [aiResult, setAiResult] = useState('');
    const [aiLoading, setAiLoading] = useState(false);
    const [aiError, setAiError] = useState('');

    // Predefined prompt helpers for rapid access
    const suggestPrompt = (text: string) => {
        setAiQuery(text);
    };

    // AI Analysis call
    const executeAiReportAnalysis = async () => {
        if (!aiQuery.trim()) {
            addToast("Por favor, digite sua pergunta para o Assistente AI.", "warning");
            return;
        }
        setAiLoading(true);
        setAiError('');
        setAiResult('');
        
        try {
            // Filter and extract compact member details safely
            const compactMembros = (db.membros || []).map(m => ({
                nome: m.nome,
                sexo: m.sexo,
                cargo: m.cargo || 'Membro',
                status: m.status || 'Ativo',
                data_admissao: m.data_admissao || '',
                data_nascimento: m.data_nascimento || '',
                congregacao: m.congregacao || 'Sede'
            }));

            // Filter and extract compact financial transaction details safely
            const compactFinanceiro = (db.financeiro || []).map(f => ({
                tipo: f.tipo, // Receita / Despesa
                categoria: f.categoria,
                valor: f.valor || 0,
                data: f.data || '',
                congregacao: f.congregacao || 'Sede'
            }));

            const prompt = `Você é o Assistente Analítico Oficial do GIPP (Gestão Integrada de Portais Pentecostais).
Sua missão é realizar cálculos exatos e responder com 100% de exatidão analítica às perguntas do usuário usando estritamente as listas abaixo da nossa igreja.

[LISTA DE MEMBROS (${compactMembros.length} cadastrados)]
${JSON.stringify(compactMembros)}

[LISTA DE TRANSAÇÕES FINANCEIRAS (${compactFinanceiro.length} registradas)]
${JSON.stringify(compactFinanceiro)}

[PERGUNTA DO USUÁRIO]
"${aiQuery}"

[INSTRUÇÕES MANDATÓRIAS]
1. Se o usuário pedir para listar membros ou obreiros com base em critérios complexos (ex: obreiros, idade, sexo, data de admissão), filtre a lista fornecida, faça as contas corretas e apresente os membros encontrados em uma tabela Markdown limpa e organizada com colunas apropriadas.
2. Se o usuário pedir para resumir tendências financeiras, analise as receitas e despesas, calcule o saldo geral, some as categorias mais recorrentes, identifique picos e tendências de entrada/saída, e apresente os resultados com números reais.
3. Use tabelas Markdown sempre que listar múltiplos itens, valores ou estatísticas.
4. Conclua com uma análise administrativa e pastoral didática e encorajadora.
5. Escreva estritamente em português, de forma muito clara, respeitosa e refinada.`;

            const response = await callGeminiAI(prompt);
            setAiResult(response || '');
            addToast("Análise analítica concluída com sucesso!", "success");
        } catch (err: any) {
            console.error(err);
            setAiError("Não foi possível processar a consulta de IA neste momento. Verifique as credenciais de rede ou tente novamente.");
            addToast("Falha na consulta da IA", "error");
        } finally {
            setAiLoading(false);
        }
    };

    // Beautiful custom parser and visual renderer for markdown
    const renderMarkdown = (text: string) => {
        if (!text) return null;
        
        const lines = text.split('\n');
        const renderedElements: React.ReactNode[] = [];
        let keyCounter = 0;
        
        let inTable = false;
        let tableHeader: string[] = [];
        let tableRows: string[][] = [];
        
        const flushTable = () => {
            if (tableHeader.length > 0 || tableRows.length > 0) {
                renderedElements.push(
                    <div key={`table-${keyCounter++}`} className="overflow-x-auto my-4 border border-slate-200/80 dark:border-slate-700 rounded-xl shadow-xs bg-white dark:bg-slate-900">
                        <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800">
                            <thead className="bg-slate-50 dark:bg-slate-800/80">
                                <tr>
                                    {tableHeader.map((th, i) => (
                                        <th key={i} className="px-4 py-2.5 text-left text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">{th.trim()}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
                                {tableRows.map((row, rIndex) => (
                                    <tr key={rIndex} className={rIndex % 2 === 0 ? 'bg-white dark:bg-slate-900' : 'bg-slate-50/50 dark:bg-slate-800/30'}>
                                        {row.map((cell, cIndex) => (
                                            <td key={cIndex} className="px-4 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 tabular-nums">{cell.trim()}</td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                );
                tableHeader = [];
                tableRows = [];
                inTable = false;
            }
        };

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            
            if (line.startsWith('|')) {
                inTable = true;
                const parts = line.split('|').map(x => x.trim()).filter((x, idx, arr) => idx > 0 && idx < arr.length - 1);
                
                if (parts.every(p => p.startsWith('-') || p.includes('---'))) {
                    continue;
                }
                
                if (tableHeader.length === 0) {
                    tableHeader = parts;
                } else {
                    tableRows.push(parts);
                }
                continue;
            } else {
                if (inTable) {
                    flushTable();
                }
            }

            if (line.startsWith('###')) {
                renderedElements.push(<h4 key={keyCounter++} className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider mt-5 mb-2">{line.replace('###', '').trim()}</h4>);
            } else if (line.startsWith('##')) {
                renderedElements.push(<h3 key={keyCounter++} className="text-sm font-bold text-indigo-950 dark:text-indigo-200 uppercase mt-5 mb-2.5 border-b border-indigo-100 dark:border-indigo-800/60 pb-1.5 flex items-center gap-1.5"><Sparkles size={14} className="text-indigo-500"/> {line.replace('##', '').trim()}</h3>);
            } else if (line.startsWith('#')) {
                renderedElements.push(<h2 key={keyCounter++} className="text-base font-bold text-slate-900 dark:text-slate-100 border-b border-slate-200 dark:border-slate-800 pb-2 mb-3">{line.replace('#', '').trim()}</h2>);
            } else if (line.startsWith('-') || line.startsWith('*')) {
                renderedElements.push(
                    <div key={keyCounter++} className="flex items-start gap-2 my-1.5 pl-1">
                        <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full mt-1.5 shrink-0"></span>
                        <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{line.substring(1).trim()}</p>
                    </div>
                );
            } else if (line !== '') {
                renderedElements.push(<p key={keyCounter++} className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed my-2">{line}</p>);
            }
        }
        
        if (inTable) {
            flushTable();
        }
        
        return <div className="space-y-1">{renderedElements}</div>;
    };

    // Helper para gerar o rascunho de carta padrão com dados reais do membro
    const updateLetterText = (mId, docType, destIgreja, motivo) => {
        const m = db.membros.find(x => x.id === mId);
        let text = '';
        const nome = m ? m.nome : '[NOME DO MEMBRO]';
        const cpf = m ? (m.cpf || '[CPF DO MEMBRO]') : '[CPF DO MEMBRO]';
        const numReg = m ? (m.numero_registro || '[MATRÍCULA]') : '[MATRÍCULA]';
        const cargo = m ? (m.cargo || 'MEMBRO') : 'MEMBRO';
        const dataBatismo = m && m.data_batismo ? formatDateLocal(m.data_batismo) : '[DATA DE BATISMO]';
        const dataAdmissao = m && m.data_admissao ? formatDateLocal(m.data_admissao) : '[DATA DE ADMISSÃO]';
        const destino = destIgreja || '[IGREJA DESTINO]';
        const motivoText = motivo || 'TRANSFERÊNCIA PARA CONGREGAÇÃO COIRMÃ';
        
        if (docType === 'recomendacao') {
            text = `PELO PRESENTE INSTRUMENTO, RECOMENDAMOS À VOSSA COMUNHÃO E AMOR FRATERNAL O(A) NOSSO(A) AMADO(A) IRMÃO(Ã) ${nome.toUpperCase()}, PORTADOR(A) DO CPF Nº ${cpf}, REGISTRADO(A) SOB A MATRÍCULA Nº ${numReg} E INTEGRANTE DO CORPO DE MEMBROS NO CARGO DE ${cargo.toUpperCase()} NESTE MINISTÉRIO.

O(A) REFERIDO(A) É MEMBRO(A) EM PLENA COMUNHÃO ESPIRITUAL DE NOSSA IGREJA, BATIZADO(A) EM ÁGUAS EM ${dataBatismo} E ADMITIDO(A) EM ${dataAdmissao}. DECLARAMOS QUE DURANTE O PERÍODO DE SUA CONVIVÊNCIA CONOSCO, DEMONSTROU CONDUTA CRISTÃ EXEMPLAR, PAUTADA NOS PRINCÍPIOS E ENSINAMENTOS BÍBLICOS, COOPERANDO DE FORMA VOLUNTÁRIA E EDIFICANTE EM TODAS AS ATIVIDADES, NADA HAVENDO QUE O(A) DESABONE ECLESIÁSTICA OU CIVILMENTE.

PORTANTO, SOLICITAMOS ÀS LIDERANÇAS DA ${destino.toUpperCase()} QUE O(A) ACOLHAM COM AMOR FRATERNAL E O(A) AUXILIEM EM SUAS ATIVIDADES ESPIRITUAIS E MINISTERIAIS, PARA O QUAL O RECOMENDAMOS COM GRANDE APREÇO.`;
        } else {
            text = `CERTIFICAMOS E DECLARAMOS PARA OS DEVIDOS FINS LEGAIS E ECLESIÁSTICOS QUE O(A) IRMÃO(Ã) ${nome.toUpperCase()}, PORTADOR(A) DO CPF Nº ${cpf}, DE QUANTES MEMBRO ATIVO DESTE MINISTÉRIO, REGISTRADO(A) SOB A MATRÍCULA Nº ${numReg} NO CARGO DE ${cargo.toUpperCase()}, SOLICITOU FORMALMENTE O SEU DESLIGAMENTO E EXCLUSÃO DO NOSSO ROL DE MEMBROS POR MOTIVO DE: ${motivoText.toUpperCase()}.

ATESTAMOS QUE O(A) REFERIDO(A) MEMBRO ESTEVE EM COMUNHÃO REGULAR E CONDUTA COMPATÍVEL COM OS PRINCÍPIOS ÉTICOS DA IGREJA DURANTE SUA PERMANÊNCIA CONOSCO, SENDO AMPARADO(A) COM A PRESENTE DECLARAÇÃO QUE OFICIALIZA SUA DESFILIAÇÃO DO QUADRO ECLESIÁSTICO DA NOSSA IGREJA.

RESSALTAMOS QUE, A PARTIR DA PRESENTE DATA, O(A) MESMO(A) FICA DESLIGADO(A) DE QUAISQUER ATRIBUIÇÕES, RESPONSABILIDADES OU REPRESENTAÇÕES JUNTO A ESTE MINISTÉRIO.`;
        }
        return text.toUpperCase();
    };

    // Os 11 relatórios requeridos + Aniversariantes + Planejamento + Recomendação/Desligamento
    const reportTypes = [ 
        { id: 'rel_fluxo', label: '1. Fluxo de Caixa', desc: 'Controle Financeiro Geral', icon: DollarSign, color: 'emerald' }, 
        { id: 'rel_ebd', label: '2. Relatório EBD', desc: 'Turmas, Profs e Alunos', icon: BookOpen, color: 'blue' }, 
        { id: 'rel_missoes', label: '3. Missões', desc: 'Fluxo, Agências e Missionários', icon: Globe, color: 'indigo' }, 
        { id: 'rel_carnes', label: '4. Carnês', desc: 'Encontro de Contas/Contribu.', icon: CreditCard, color: 'purple' }, 
        { id: 'rel_igreja', label: '5. Cadastro Igreja', desc: 'Ficha Completa Institucional', icon: Building2, color: 'slate' }, 
        { id: 'rel_membros', label: '6. Membros', desc: 'Listagem ou Ficha Individual', icon: Users, color: 'pink' },
        { id: 'rel_carta_convite', label: '7. Carta Convite', desc: 'Gerador de Convite Oficial', icon: Mail, color: 'amber' },
        { id: 'rel_ministerios', label: '8. Ministérios', desc: 'Apresentação de Departamentos', icon: Layers, color: 'teal' },
        { id: 'rel_corpo_ministerial', label: '9. Corpo Ministerial', desc: 'Pastores, Obreiros, Diáconos', icon: Shield, color: 'rose' },
        { id: 'rel_contador', label: '10. P/ Contador', desc: 'Financeiro Detalhado p/ Auditoria', icon: FileSpreadsheet, color: 'cyan' },
        { id: 'rel_ata_reuniao', label: '11. Ata de Reunião', desc: 'Documento Padrão AD', icon: ScrollText, color: 'stone' },
        { id: 'rel_aniversariantes', label: '12. Aniversariantes', desc: 'Listagem de Membros por Mês', icon: Gift, color: 'pink' },
        { id: 'rel_planejamento_anual', label: '13. Planejamento Anual', desc: 'Metas vs Realizado / Orçamentos', icon: Target, color: 'emerald' },
        { id: 'rel_carta_desligamento_recomendacao', label: '14. Recomendação / Desligamento', desc: 'Carta do Membro com Texto Oficial', icon: ScrollText, color: 'indigo' }
    ];

    const openReportConfig = (type) => { 
        if (type === 'rel_carta_desligamento_recomendacao') {
            setInputs({
                documento_tipo: 'recomendacao',
                membro_id: '',
                igreja_destino: '', 
                motivo_desligamento: 'TRANSFERÊNCIA PARA CONGREGAÇÃO COIRMÃ',
                texto_carta: ''
            });
        } else {
            setInputs({}); // Reset inputs on open
        }
        setConfigModal({ open: true, type }); 
    };

    const handleGenerateReport = () => { 
        const type = configModal.type; 
        let payload = {}; 
        const financeiroValidado = (db.financeiro || []).filter((f: any) => isLancamentoValidado(f));
        
        switch(type) { 
            case 'rel_fluxo': 
                payload = { financeiro: financeiroValidado, data_inicio: inputs.data_inicio, data_fim: inputs.data_fim, congregacao_id: inputs.congregacao_id || 'todas' }; 
                break; 
            case 'rel_ebd': 
                payload = { turmas: db.ebd.turmas, alunos: db.ebd.alunos, membros: db.membros }; 
                break; 
            case 'rel_missoes': 
                payload = { ...db.missoes, financeiro: financeiroValidado.filter(f=>f.categoria==='Missões'), data_inicio: inputs.data_inicio, data_fim: inputs.data_fim, congregacao_id: inputs.congregacao_id || 'todas' }; 
                break; 
            case 'rel_carnes': 
                payload = { carnes: db.carnes, membros: db.membros }; 
                break; 
            case 'rel_igreja': 
                payload = { igreja: db.igreja }; 
                break; 
            case 'rel_membros': 
                if (inputs.membro_tipo === 'ficha') {
                     setPrintMode('rel_ficha_membro');
                     payload = { membro: inputs.membro_id ? db.membros.find(m => m.id === inputs.membro_id) : null };
                } else {
                     setPrintMode('rel_membros_lista');
                     payload = { membros: db.membros };
                }
                break; 
            case 'rel_carta_convite':
                payload = { config: inputs };
                break;
            case 'rel_carta_desligamento_recomendacao':
                payload = { 
                    config: inputs, 
                    membro: inputs.membro_id ? db.membros.find(m => m.id === inputs.membro_id) : null 
                };
                break;
            case 'rel_ministerios':
                payload = { ministerios: db.departamentos, membros: db.membros };
                break;
            case 'rel_corpo_ministerial':
                payload = { membros: db.membros.filter(m => ['Auxiliar', 'Diácono', 'Presbítero', 'Evangelista', 'Pastor', 'Missionário'].includes(m.cargo)) };
                break;
            case 'rel_contador':
                payload = { financeiro: financeiroValidado, fornecedores: db.fornecedores, centro_custo: db.centro_custo, data_inicio: inputs.data_inicio, data_fim: inputs.data_fim, congregacao_id: inputs.congregacao_id || 'todas' };
                break;
            case 'rel_ata_reuniao':
                payload = { config: inputs };
                break;
            case 'rel_aniversariantes':
                payload = { membros: db.membros, mes: inputs.mes_aniversario };
                break;
            case 'rel_planejamento_anual':
                payload = { 
                    orcamentos: db.orcamentos || [], 
                    centro_custo: db.centro_custo || [], 
                    financeiro: financeiroValidado,
                    filtro_tipo: inputs.filtro_tipo || 'ano', 
                    ano: inputs.ano || new Date().getFullYear(),
                    mes: inputs.mes || '',
                    data_inicio: inputs.data_inicio || '',
                    data_fim: inputs.data_fim || '1'
                };
                break;
        } 
        
        if (type !== 'rel_membros') {
            setPrintMode(type); 
        }
        
        setPrintData({ ...payload, igreja: db.igreja }); 
        setPreviewOpen(true); 
        setConfigModal({open: false, type: null}); 
    };

    const reportColorMap: Record<string, string> = {
        emerald: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-200/70 dark:border-emerald-800/50',
        blue: 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-200/70 dark:border-blue-800/50',
        indigo: 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 border-indigo-200/70 dark:border-indigo-800/50',
        purple: 'bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 border-purple-200/70 dark:border-purple-800/50',
        slate: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200/70 dark:border-slate-700',
        pink: 'bg-pink-50 dark:bg-pink-950/40 text-pink-600 dark:text-pink-400 border-pink-200/70 dark:border-pink-800/50',
        amber: 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-200/70 dark:border-amber-800/50',
        rose: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-200/70 dark:border-rose-800/50',
        teal: 'bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 border-teal-200/70 dark:border-teal-800/50',
        orange: 'bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 border-orange-200/70 dark:border-orange-800/50',
        stone: 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 border-stone-200/70 dark:border-stone-700',
        cyan: 'bg-cyan-50 dark:bg-cyan-950/40 text-cyan-600 dark:text-cyan-400 border-cyan-200/70 dark:border-cyan-800/50',
        violet: 'bg-violet-50 dark:bg-violet-950/40 text-violet-600 dark:text-violet-400 border-violet-200/70 dark:border-violet-800/50'
    };

    return (
        <div className="space-y-6 animate-entrance">
            {/* Header & Segmented Tab Bar */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-200/70 dark:border-indigo-800/60 flex items-center justify-center shrink-0">
                        <FileText size={24}/>
                    </div>
                    <div>
                        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">Central de Relatórios</h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Gere relatórios impressos, cartas oficiais ou construa relatórios dinâmicos consolidados.</p>
                    </div>
                </div>

                {/* Tab Switcher */}
                <div className="bg-slate-100/90 dark:bg-slate-800/80 p-1.5 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 flex overflow-x-auto custom-scrollbar gap-1.5 shrink-0 self-start lg:self-auto max-w-full">
                    <button
                        onClick={() => setActiveTab('oficiais')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer border whitespace-nowrap shrink-0 ${
                            activeTab === 'oficiais'
                                ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs border-slate-200/80 dark:border-slate-700'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border-transparent'
                        }`}
                    >
                        <FileText size={14} /> Relatórios Oficiais & IA
                    </button>
                    <button
                        onClick={() => setActiveTab('construtor')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer border whitespace-nowrap shrink-0 ${
                            activeTab === 'construtor'
                                ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs border-slate-200/80 dark:border-slate-700'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border-transparent'
                        }`}
                    >
                        <Sliders size={14} /> Construtor Dinâmico
                        <span className="bg-amber-400 text-amber-950 font-bold text-[9px] px-1.5 py-0.5 rounded uppercase tracking-wider">NOVO</span>
                    </button>
                    <button
                        onClick={() => setActiveTab('mapa_convencional')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer border whitespace-nowrap shrink-0 ${
                            activeTab === 'mapa_convencional'
                                ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs border-slate-200/80 dark:border-slate-700'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border-transparent'
                        }`}
                    >
                        <Landmark size={14} /> Mapa Estatístico Convencional
                        <span className="bg-emerald-500 text-white font-bold text-[9px] px-1.5 py-0.5 rounded uppercase tracking-wider">CGADB</span>
                    </button>
                </div>
            </div>

            {activeTab === 'mapa_convencional' ? (
                <MapaEstatisticoConvencional />
            ) : activeTab === 'construtor' ? (
                <ConstrutorRelatoriosDinamicos
                    db={db}
                    setPrintMode={setPrintMode}
                    setPrintData={setPrintData}
                    setPreviewOpen={setPreviewOpen}
                    addToast={addToast}
                    user={user}
                />
            ) : (
                <>

            {/* AI ANALYTICS CONSOLE */}
            <div className="p-5 sm:p-6 rounded-2xl border border-indigo-200/80 dark:border-indigo-800/60 bg-white dark:bg-slate-900 shadow-xs">
                <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 bg-indigo-600 text-white rounded-xl flex items-center justify-center shrink-0">
                        <Cpu size={18}/>
                    </div>
                    <div>
                        <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100 tracking-tight">Assistente Analítico GIPP (Gemini AI)</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Peça em linguagem natural para analisar tendências financeiras ou listar membros com filtros avançados</p>
                    </div>
                </div>

                <div className="space-y-4">
                    {/* Prompt input row */}
                    <div className="flex flex-col md:flex-row gap-2.5">
                        <input
                            type="text"
                            value={aiQuery}
                            onChange={e => setAiQuery(e.target.value)}
                            onKeyDown={e => { if (e.key === 'Enter') executeAiReportAnalysis(); }}
                            placeholder="Ex: Resumir tendências financeiras ou Listar todos os obreiros ativos do sexo masculino..."
                            className="flex-1 bg-slate-50/80 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 rounded-xl px-4 py-3 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 outline-none transition-all"
                        />
                        <Button 
                            onClick={executeAiReportAnalysis} 
                            disabled={aiLoading} 
                            variant="primary" 
                            className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs uppercase tracking-wider py-3 px-5 rounded-xl transition-colors shadow-xs shrink-0 flex items-center justify-center gap-2"
                        >
                            {aiLoading ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />} 
                            {aiLoading ? "Analisando..." : "Consultar IA"}
                        </Button>
                    </div>

                    {/* Quick prompts suggestions */}
                    <div className="flex flex-wrap items-center gap-2 text-xs select-none">
                        <span className="text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider mr-1 text-[10px]">Sugestões:</span>
                        <button 
                            onClick={() => suggestPrompt("Resumir tendências financeiras da igreja de forma detalhada, mostrando totais de dízimos vs despesas e saldo líquido")}
                            className="px-3 py-1.5 bg-slate-100/80 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-slate-700 dark:text-slate-300 hover:text-indigo-700 dark:hover:text-indigo-300 border border-slate-200/80 dark:border-slate-700 rounded-lg transition-colors cursor-pointer font-medium"
                        >
                            Tendências Financeiras
                        </button>
                        <button 
                            onClick={() => suggestPrompt("Listar os obreiros ordenados (Pastores, Presbíteros, Diáconos, Evangelistas) em comunhão, agrupados por congregação")}
                            className="px-3 py-1.5 bg-slate-100/80 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-slate-700 dark:text-slate-300 hover:text-indigo-700 dark:hover:text-indigo-300 border border-slate-200/80 dark:border-slate-700 rounded-lg transition-colors cursor-pointer font-medium"
                        >
                            Listar Corpo Ministerial
                        </button>
                        <button 
                            onClick={() => suggestPrompt("Encontrar todos os membros do sexo feminino com mais de 30 anos e cargo ativo, ordenando por nome")}
                            className="px-3 py-1.5 bg-slate-100/80 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-slate-700 dark:text-slate-300 hover:text-indigo-700 dark:hover:text-indigo-300 border border-slate-200/80 dark:border-slate-700 rounded-lg transition-colors cursor-pointer font-medium"
                        >
                            Membros Femininos {">"} 30
                        </button>
                        <button 
                            onClick={() => {
                                setAiQuery('');
                                setAiResult('');
                                setAiError('');
                            }}
                            className="px-3 py-1.5 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/50 border border-rose-200/80 dark:border-rose-800/60 rounded-lg transition-colors cursor-pointer font-semibold ml-auto"
                            title="Limpar Console"
                        >
                            Limpar
                        </button>
                    </div>

                    {/* Loading State Animation */}
                    {aiLoading && (
                        <div className="bg-indigo-50/50 dark:bg-indigo-950/25 rounded-xl p-6 border border-indigo-200/70 dark:border-indigo-800/60 flex flex-col items-center justify-center text-center">
                            <Loader2 size={28} className="text-indigo-600 dark:text-indigo-400 animate-spin mb-3"/>
                            <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">Processando Base de Dados GIPP</h4>
                            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-md leading-relaxed">
                                O Google Gemini está lendo os registros cadastrais de membros e o histórico do fluxo de caixa financeiro para formular uma resposta exata...
                            </p>
                        </div>
                    )}

                    {/* Error State */}
                    {aiError && (
                        <div className="bg-rose-50 dark:bg-rose-950/30 rounded-xl p-4 border border-rose-200 dark:border-rose-800/60 flex items-start gap-3 text-rose-800 dark:text-rose-300">
                            <AlertTriangle size={18} className="shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                            <div className="text-xs">
                                <h4 className="font-bold uppercase tracking-wider">Falha de Comunicação</h4>
                                <p className="font-medium mt-1 leading-relaxed">{aiError}</p>
                            </div>
                        </div>
                    )}

                    {/* Results Container */}
                    {aiResult && (
                        <div className="bg-slate-50/80 dark:bg-slate-800/50 rounded-xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-700 animate-fadeIn text-left">
                            <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-slate-700 pb-3 mb-4 select-none flex-wrap gap-2">
                                <div className="flex items-center gap-2">
                                    <Sparkles size={15} className="text-indigo-600 dark:text-indigo-400" />
                                    <h4 className="font-bold text-xs text-slate-900 dark:text-slate-100 uppercase tracking-wider">Relatório Analítico de Inteligência Artificial</h4>
                                </div>
                                <span className="text-[10px] bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold px-2 py-0.5 rounded-md uppercase tracking-wider">Processado via Gemini API</span>
                            </div>
                            
                            <div className="max-w-none">
                                {renderMarkdown(aiResult)}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {reportTypes.map(item => (
                    <button key={item.id} onClick={() => openReportConfig(item.id)} className="bg-white dark:bg-slate-900 p-5 rounded-2xl text-left hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-md transition-all group border border-slate-200/80 dark:border-slate-800 shadow-xs cursor-pointer flex flex-col">
                        <div className={`w-11 h-11 rounded-xl border flex items-center justify-center mb-4 transition-transform group-hover:scale-105 ${reportColorMap[item.color] || reportColorMap.indigo}`}><item.icon size={20}/></div>
                        <h3 className="font-bold text-base text-slate-900 dark:text-slate-100 mb-1 leading-tight tracking-tight">{item.label}</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{item.desc}</p>
                    </button>
                ))}
            </div>

            {configModal.open && createPortal(
                <div className="fixed inset-0 bg-slate-950/75 z-[11000] flex items-center justify-center p-4 backdrop-blur-xs animate-entrance">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden border border-slate-200 dark:border-slate-800">
                        <div className="px-6 py-4 border-b border-slate-200/80 dark:border-slate-800 flex justify-between items-center bg-slate-50/80 dark:bg-slate-800/50">
                            <h3 className="font-bold text-lg text-slate-900 dark:text-slate-100 flex items-center gap-2"><Settings size={18} className="text-indigo-600 dark:text-indigo-400"/> Configurar Relatório</h3>
                            <button onClick={()=>setConfigModal({open:false})} className="p-1.5 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-xl transition-colors cursor-pointer"><X size={18}/></button>
                        </div>
                        
                        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto custom-scrollbar">
                            {/* Formulários dinâmicos baseados no tipo do relatório */}
                            {configModal.type === 'rel_membros' && (
                                <>
                                    <FormSelect label="Tipo de Relatório de Membros" value={inputs.membro_tipo || 'lista'} onChange={v => setInputs({...inputs, membro_tipo: v})} options={[{label:'Listagem Geral (com destaque p/ aniversariantes)', value:'lista'}, {label:'Ficha Cadastral', value:'ficha'}]} />
                                    {inputs.membro_tipo === 'ficha' && (
                                        <div className="bg-amber-50/80 dark:bg-amber-950/30 p-4 border border-amber-200/80 dark:border-amber-800/60 rounded-xl">
                                            <p className="text-xs text-amber-800 dark:text-amber-300 font-semibold mb-3"><Info size={14} className="inline mr-1"/> Deixe vazio para gerar uma ficha em branco pronta para impressão e preenchimento manual.</p>
                                            <FormSelect label="Selecionar Membro" value={inputs.membro_id || ''} onChange={v => setInputs({...inputs, membro_id: v})} options={[{label:'-- GERAR FICHA EM BRANCO --', value:''}, ...db.membros.map(m=>({label:m.nome, value:m.id}))]} />
                                        </div>
                                    )}
                                </>
                            )}

                            {configModal.type === 'rel_carta_desligamento_recomendacao' && (() => {
                                const updateText = (newInputs) => {
                                    const merged = { ...inputs, ...newInputs };
                                    const text = updateLetterText(
                                        merged.membro_id,
                                        merged.documento_tipo,
                                        merged.igreja_destino,
                                        merged.motivo_desligamento
                                    );
                                    setInputs({ ...merged, texto_carta: text });
                                };

                                return (
                                    <div className="space-y-4">
                                        <div className="bg-indigo-50/70 dark:bg-indigo-950/30 p-4 rounded-xl border border-indigo-200/80 dark:border-indigo-800/60 flex items-start gap-3">
                                            <ScrollText className="text-indigo-600 dark:text-indigo-400 mt-0.5 shrink-0" size={20}/>
                                            <div>
                                                <h4 className="font-bold text-xs text-indigo-950 dark:text-indigo-200 uppercase leading-normal">Gerador de Recomendações & Desligamentos</h4>
                                                <p className="text-xs text-indigo-800/90 dark:text-indigo-300/80 mt-1 leading-relaxed">
                                                    Selecione o membro do cadastro para extrair seus dados oficiais. Escolha o tipo de documento, preencha os dados e revise o texto do documento oficial antes de mandar para o motor de impressão.
                                                </p>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div>
                                                <FormSelect 
                                                    label="Selecionar Membro Oficial" 
                                                    value={inputs.membro_id || ''} 
                                                    onChange={v => updateText({ membro_id: v })} 
                                                    options={[{label: '-- SELECIONAR MEMBRO CADASTRADO --', value: ''}, ...db.membros.map(m=>({label: `${m.nome} (${m.cargo || 'Membro'})`, value: m.id}))]} 
                                                />
                                            </div>
                                            <div>
                                                <FormSelect 
                                                    label="Tipo de Documento" 
                                                    value={inputs.documento_tipo || 'recomendacao'} 
                                                    onChange={v => updateText({ documento_tipo: v })} 
                                                    options={[
                                                        {label: 'Carta de Recomendação Oficial', value: 'recomendacao'},
                                                        {label: 'Carta de Desligamento / Transferência', value: 'desligamento'}
                                                    ]} 
                                                />
                                            </div>
                                        </div>

                                        {inputs.documento_tipo === 'recomendacao' ? (
                                            <div>
                                                <FormInput 
                                                    label="Igreja de Destino (Para Recomendação)" 
                                                    value={inputs.igreja_destino || ''} 
                                                    onChange={v => updateText({ igreja_destino: v })} 
                                                    placeholder="Ex: Assembleia de Deus Central em São Paulo"
                                                />
                                            </div>
                                        ) : (
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                <div>
                                                    <FormSelect 
                                                        label="Motivo do Desligamento" 
                                                        value={inputs.motivo_desligamento || 'TRANSFERÊNCIA PARA CONGREGAÇÃO COIRMÃ'} 
                                                        onChange={v => updateText({ motivo_desligamento: v })} 
                                                        options={[
                                                            {label: 'Transferência para Congregação Coirmã', value: 'TRANSFERÊNCIA PARA CONGREGAÇÃO COIRMÃ'},
                                                            {label: 'A Pedido por Motivos Pessoais', value: 'A PEDIDO POR MOTIVOS PESSOAIS'},
                                                            {label: 'Decisão Administrativo / Conselho', value: 'DECISÃO ADMINISTRATIVO / CONSELHO'},
                                                            {label: 'Outro Motivo Específico', value: 'OUTROS MOTIVOS CADASTRAIS'}
                                                        ]} 
                                                    />
                                                </div>
                                                <div>
                                                    <FormInput 
                                                        label="Igreja Coirmã Destinatária (Opcional)" 
                                                        value={inputs.igreja_destino || ''} 
                                                        onChange={v => updateText({ igreja_destino: v })} 
                                                        placeholder="Ex: Assembleia de Deus Belém"
                                                    />
                                                </div>
                                            </div>
                                        )}

                                        <div className="space-y-2">
                                            <div className="flex justify-between items-center">
                                                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider ml-1">Corpo da Carta Oficial (Editável)</label>
                                                <Button 
                                                    type="button" 
                                                    onClick={() => {
                                                        const text = updateLetterText(inputs.membro_id, inputs.documento_tipo, inputs.igreja_destino, inputs.motivo_desligamento);
                                                        setInputs({ ...inputs, texto_carta: text });
                                                        addToast("Texto restaurado para o padrão oficial!", "info");
                                                    }} 
                                                    variant="ghost" 
                                                    className="text-xs bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 py-1 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700"
                                                >
                                                    <RotateCcw size={12} className="inline mr-1"/> Restaurar Padrão
                                                </Button>
                                            </div>
                                            <textarea 
                                                className="w-full bg-slate-50/80 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl p-4 text-xs h-48 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none resize-y leading-relaxed uppercase" 
                                                value={inputs.texto_carta || ''} 
                                                onChange={e => setInputs({...inputs, texto_carta: (e.target.value || '').toUpperCase()})} 
                                                placeholder="Selecione um membro e o tipo de documento para gerar o rascunho oficial..."
                                            />
                                        </div>
                                    </div>
                                );
                            })()}

                            {configModal.type === 'rel_carta_convite' && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="sm:col-span-2 bg-indigo-50/70 dark:bg-indigo-950/30 p-3.5 rounded-xl border border-indigo-200/80 dark:border-indigo-800/60">
                                        <p className="text-xs font-semibold text-indigo-800 dark:text-indigo-300 uppercase">Preencha os dados do convite</p>
                                    </div>
                                    <FormInput label="Igreja / Congregação Convidada" value={inputs.igreja_convidada} onChange={v => setInputs({...inputs, igreja_convidada:v})} className="sm:col-span-2" placeholder="Ex: Assembleia de Deus Congregação Betel"/>
                                    <FormInput label="Pastor Dirigente Convidado" value={inputs.pastor_convidado} onChange={v => setInputs({...inputs, pastor_convidado:v})} placeholder="Ex: Pr. João Silva"/>
                                    <FormInput label="Conjunto / Departamento" value={inputs.conjunto} onChange={v => setInputs({...inputs, conjunto:v})} placeholder="Ex: Círculo de Oração Monte Sinai" />
                                    <FormInput label="Preletor(a) / Cantor(a)" value={inputs.preletor} onChange={v => setInputs({...inputs, preletor:v})} placeholder="Ex: Ev. Marcos"/>
                                    <FormInput label="Data e Hora do Evento" value={inputs.data_evento} onChange={v => setInputs({...inputs, data_evento:v})} placeholder="Ex: 15 de Novembro às 19h"/>
                                    <FormInput label="Tema / Versículo Base" value={inputs.tema} onChange={v => setInputs({...inputs, tema:v})} className="sm:col-span-2" placeholder="Ex: Desperta tu que dormes (Ef 5:14)"/>
                                </div>
                            )}

                            {configModal.type === 'rel_ata_reuniao' && (
                                <div className="space-y-4">
                                     <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200/80 dark:border-slate-700 flex items-start gap-3">
                                         <Info className="text-slate-500 dark:text-slate-400 mt-0.5 shrink-0" size={18}/>
                                         <p className="text-xs font-medium text-slate-600 dark:text-slate-300">O cabeçalho formal (nome da igreja, CNPJ, endereço) e a área de assinaturas do Pastor Presidente e Secretário serão gerados automaticamente no PDF. Escreva apenas o corpo da ATA abaixo.</p>
                                     </div>
                                     <div className="flex justify-between items-end mb-2 gap-2 flex-wrap">
                                         <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider ml-1">Texto da ATA / Rascunho</label>
                                         <Button type="button" onClick={async () => {
                                             if(!inputs.texto_ata) return addToast("Digite os tópicos ou rascunho primeiro.", "warning");
                                             setLoadingAiAta(true);
                                             addToast("Formatando Ata com IA...", "info");
                                             const prompt = `Transforme o seguinte rascunho de anotações em um corpo de texto de Ata de Reunião Eclesiástica extremamente formal e coeso, em português, usando linguagem apropriada para documentos legais da igreja. Rascunho da reunião: "${inputs.texto_ata}"`;
                                             const res = await callGeminiAI(prompt);
                                             setInputs({...inputs, texto_ata: res.replace(/^"|"$/g, '').trim()});
                                             setLoadingAiAta(false);
                                             addToast("Ata formatada com sucesso!", "success");
                                         }} disabled={loadingAiAta} variant="ghost" className="bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/60 py-1.5 px-3 text-xs hover:bg-indigo-100 dark:hover:bg-indigo-900/50 rounded-xl flex items-center gap-1.5">
                                             {loadingAiAta ? <Loader2 size={14} className="animate-spin"/> : <Sparkles size={14}/>} Redigir Formalmente com IA
                                         </Button>
                                     </div>
                                     <textarea className="w-full bg-slate-50/80 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl p-4 text-sm h-64 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none resize-y leading-loose uppercase" value={inputs.texto_ata || ''} onChange={e => setInputs({...inputs, texto_ata: ((e.target.value || "").toUpperCase() || "").toUpperCase()})} placeholder={`Pode digitar apenas tópicos rápidos e a IA fará o resto. Ex: Reunião iniciou às 19h, aprovamos compra do telão, pastor João orou no fim...`}></textarea>
                                </div>
                            )}

                            {configModal.type === 'rel_aniversariantes' && (
                                <div className="bg-pink-50/70 dark:bg-pink-950/25 p-5 rounded-xl border border-pink-200/80 dark:border-pink-800/60">
                                    <p className="text-sm font-bold text-pink-900 dark:text-pink-300 mb-4 flex items-center gap-2"><Gift size={17}/> Filtrar por Mês</p>
                                    <FormSelect label="Selecione o Mês" value={inputs.mes_aniversario || ''} onChange={v => setInputs({...inputs, mes_aniversario:v})} options={[
                                        {label: '-- Todos os Meses --', value: ''},
                                        {label: 'Janeiro', value: '1'},
                                        {label: 'Fevereiro', value: '2'},
                                        {label: 'Março', value: '3'},
                                        {label: 'Abril', value: '4'},
                                        {label: 'Maio', value: '5'},
                                        {label: 'Junho', value: '6'},
                                        {label: 'Julho', value: '7'},
                                        {label: 'Agosto', value: '8'},
                                        {label: 'Setembro', value: '9'},
                                        {label: 'Outubro', value: '10'},
                                        {label: 'Novembro', value: '11'},
                                        {label: 'Dezembro', value: '12'}
                                    ]} />
                                </div>
                            )}

                            {configModal.type === 'rel_planejamento_anual' && (
                                <div className="bg-emerald-50/70 dark:bg-emerald-950/25 p-5 rounded-xl border border-emerald-200/80 dark:border-emerald-800/60">
                                    <p className="text-sm font-bold text-emerald-900 dark:text-emerald-300 mb-4 flex items-center gap-2"><Target size={17}/> Opções do Planejamento Anual</p>
                                    
                                    <div className="mb-4">
                                        <FormSelect 
                                            label="Abrangência do Filtro" 
                                            value={inputs.filtro_tipo || 'ano'} 
                                            onChange={v => setInputs({...inputs, filtro_tipo: v})} 
                                            options={[
                                                {label: 'Exercício Anual Completo (Padrão)', value: 'ano'},
                                                {label: 'Referência Mensal Específica', value: 'mes'},
                                                {label: 'Período Customizado (Datas)', value: 'periodo'}
                                            ]} 
                                        />
                                    </div>

                                    {(inputs.filtro_tipo === 'ano' || inputs.filtro_tipo === 'mes' || !inputs.filtro_tipo) && (
                                        <div className="mb-4">
                                            <FormInput 
                                                label="Ano do Exercício" 
                                                type="number" 
                                                value={inputs.ano || new Date().getFullYear().toString()} 
                                                onChange={v => setInputs({...inputs, ano: parseInt(v) || new Date().getFullYear()})} 
                                            />
                                        </div>
                                    )}

                                    {inputs.filtro_tipo === 'mes' && (
                                        <div className="mb-4">
                                            <FormSelect 
                                                label="Selecione o Mês" 
                                                value={inputs.mes || '1'} 
                                                onChange={v => setInputs({...inputs, mes: v})} 
                                                options={[
                                                    {label: 'Janeiro', value: '1'},
                                                    {label: 'Fevereiro', value: '2'},
                                                    {label: 'Março', value: '3'},
                                                    {label: 'Abril', value: '4'},
                                                    {label: 'Maio', value: '5'},
                                                    {label: 'Junho', value: '6'},
                                                    {label: 'Julho', value: '7'},
                                                    {label: 'Agosto', value: '8'},
                                                    {label: 'Setembro', value: '9'},
                                                    {label: 'Outubro', value: '10'},
                                                    {label: 'Novembro', value: '11'},
                                                    {label: 'Dezembro', value: '12'}
                                                ]} 
                                            />
                                        </div>
                                    )}

                                    {inputs.filtro_tipo === 'periodo' && (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <FormInput 
                                                label="Data Inicial" 
                                                type="date" 
                                                value={inputs.data_inicio || ''} 
                                                onChange={v => setInputs({...inputs, data_inicio: v})} 
                                            />
                                            <FormInput 
                                                label="Data Final" 
                                                type="date" 
                                                value={inputs.data_fim || ''} 
                                                onChange={v => setInputs({...inputs, data_fim: v})} 
                                            />
                                        </div>
                                    )}
                                </div>
                            )}

                            {['rel_fluxo', 'rel_missoes', 'rel_contador'].includes(configModal.type) && (
                                <div className="bg-emerald-50/70 dark:bg-emerald-950/25 p-5 rounded-xl border border-emerald-200/80 dark:border-emerald-800/60">
                                    <p className="text-sm font-bold text-emerald-900 dark:text-emerald-300 mb-4">Filtrar por Período e Local (Opcional)</p>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                                        <FormInput label="Data Inicial" type="date" value={inputs.data_inicio || ''} onChange={v => setInputs({...inputs, data_inicio:v})} />
                                        <FormInput label="Data Final" type="date" value={inputs.data_fim || ''} onChange={v => setInputs({...inputs, data_fim:v})} />
                                    </div>
                                    <FormSelect label="Congregação / Filial" value={inputs.congregacao_id || 'todas'} onChange={v => setInputs({...inputs, congregacao_id:v})} options={[{label: 'Matriz e Filiais', value: 'todas'}, {label: 'Sede Principal', value: 'sede'}, ...db.congregacoes.map(c=>({label: c.nome, value: c.id}))]} />
                                    <p className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-2">Deixe em branco para extrair todo o período registrado.</p>
                                </div>
                            )}

                            {['rel_ebd', 'rel_carnes', 'rel_igreja', 'rel_ministerios', 'rel_corpo_ministerial', 'rel_aniversariantes', 'rel_planejamento_anual'].includes(configModal.type) && (
                                <div className="text-center py-6">
                                    <div className="w-16 h-16 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 rounded-2xl flex items-center justify-center mx-auto mb-3"><CheckCheck size={32} className="text-emerald-600 dark:text-emerald-400"/></div>
                                    <h4 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-1">Pronto para gerar</h4>
                                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">O sistema irá compilar os dados automaticamente no formato PDF/Impressão.</p>
                                </div>
                            )}

                            {['rel_fluxo', 'rel_missoes', 'rel_contador'].includes(configModal.type) && (
                                <div className="text-center py-4">
                                    <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 rounded-xl flex items-center justify-center mx-auto mb-2"><CheckCheck size={24} className="text-emerald-600 dark:text-emerald-400"/></div>
                                    <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm">Pronto para gerar</h4>
                                </div>
                            )}
                        </div>

                        <div className="px-6 py-4 bg-slate-50/80 dark:bg-slate-800/50 border-t border-slate-200/80 dark:border-slate-800 flex justify-end gap-2.5">
                            <Button variant="ghost" onClick={()=>setConfigModal({open:false})} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200">Cancelar</Button>
                            <Button onClick={handleGenerateReport} variant="primary" className="bg-indigo-600 hover:bg-indigo-700 shadow-xs flex items-center gap-2 justify-center px-6">
                                <Printer size={17}/> Gerar Documento
                            </Button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
            </>
            )}
        </div>
    );
});

const BOLETIM_COLOR_MAP: Record<string, { badge: string; text: string }> = {
    amber: {
        badge: 'bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-200/70 dark:border-amber-500/25',
        text: 'text-amber-700 dark:text-amber-400',
    },
    emerald: {
        badge: 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-200/70 dark:border-emerald-500/25',
        text: 'text-emerald-700 dark:text-emerald-400',
    },
    pink: {
        badge: 'bg-pink-50 dark:bg-pink-500/15 text-pink-600 dark:text-pink-400 border-pink-200/70 dark:border-pink-500/25',
        text: 'text-pink-700 dark:text-pink-400',
    },
    blue: {
        badge: 'bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-200/70 dark:border-blue-500/25',
        text: 'text-blue-700 dark:text-blue-400',
    },
    purple: {
        badge: 'bg-purple-50 dark:bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-200/70 dark:border-purple-500/25',
        text: 'text-purple-700 dark:text-purple-400',
    },
    orange: {
        badge: 'bg-orange-50 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-200/70 dark:border-orange-500/25',
        text: 'text-orange-700 dark:text-orange-400',
    },
};

// --- NOVO: PORTAL DO MEMBRO - BOLETIM DIGITAL EXCLUSIVO ---
const PortalBoletim = ({ db, user }) => {
    const { addToast, dbFirestore, appId, collection, addDoc } = useContext(ChurchContext);
    const [showForm, setShowForm] = useState(false);
    const [avisoData, setAvisoData] = useState({ tipo: 'Agradecimento', titulo: '', mensagem: '' });
    const [isSaving, setIsSaving] = useState(false);

    const defaultEventos = [
        { titulo: 'Santa Ceia', regra: '2º Domingo', desc: '"Fazei isto em memória de mim." Culto de comunhão com o corpo de Cristo e renovação da aliança.', hora: '09:00', icon: 'Droplets', color: 'amber' },
        { titulo: 'Missões', regra: '3º Domingo', desc: 'Momento focado em orar pelas nações, conhecer relatórios do campo e contribuir para a expansão do Reino.', hora: '18:00', icon: 'Globe', color: 'emerald' },
        { titulo: 'Família', regra: 'Últ. Domingo', desc: 'Traga o seu lar para o altar do Senhor no encerramento de mais um mês. Culto voltado para a bênção dos lares.', hora: '18:00', icon: 'Heart', color: 'pink' }
    ];
    const defaultProg = [
        { titulo: 'Oração Matutina', dia: 'Segunda a Sexta', hora: '07:30', icon: 'Sun', color: 'amber' },
        { titulo: 'Culto de Doutrina', dia: 'Toda Terça-feira', hora: '19:00', icon: 'Book', color: 'blue' },
        { titulo: 'Adoração e Louvor', dia: 'Toda Quinta-feira', hora: '19:00', icon: 'Mic', color: 'purple' },
        { titulo: 'Consagração', dia: 'Todo Sábado', hora: '09:00', icon: 'Flame', color: 'orange' },
        { titulo: 'Escola Bíblica (EBD)', dia: 'Todo Domingo', hora: '09:00', icon: 'BookOpen', color: 'emerald' }
    ];

    const eventosList = db.igreja?.boletim_eventos || defaultEventos;
    const progList = db.igreja?.boletim_programacao || defaultProg;

    const handleSubmitAviso = async (e) => {
        e.preventDefault();
        if (!avisoData.titulo || !avisoData.mensagem) return addToast("Preencha todos os campos.", "warning");
        setIsSaving(true);
        try {
            await addDoc(collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'solicitacoes'), {
                membro_id: user?.id,
                nome: user?.nome,
                tipo: 'Anúncio Boletim',
                categoria_anuncio: avisoData.tipo,
                obs: `TÍTULO: ${avisoData.titulo}\n\nMENSAGEM: ${avisoData.mensagem}`,
                status: 'Pendente',
                data_solicitacao: new Date().toISOString(),
                created_at: new Date().toISOString()
            });
            addToast("Pedido de anúncio enviado com sucesso! A secretaria irá analisar.", "success");
            setShowForm(false);
            setAvisoData({ tipo: 'Agradecimento', titulo: '', mensagem: '' });
        } catch(e) {
            console.error(e);
            addToast("Erro ao enviar o pedido.", "error");
        }
        setIsSaving(false);
    };

    return (
        <div className="space-y-6 animate-entrance pb-12">
            <PortalHeader title="Boletim Digital" subtitle="Avisos e Programação Oficial" icon={Newspaper} gradientTo="#f97316">
                <button onClick={() => setShowForm(!showForm)} className="flex items-center gap-2 text-xs font-semibold text-white hover:bg-black/30 bg-black/20 backdrop-blur-md px-5 py-2.5 rounded-xl border border-white/20 transition-colors cursor-pointer whitespace-nowrap shrink-0">
                    {showForm ? <><X size={16}/> Voltar ao Boletim</> : <><Megaphone size={16}/> Enviar Anúncio</>}
                </button>
            </PortalHeader>
            
            {showForm ? (
                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xs border border-slate-200/80 dark:border-slate-800 p-6 md:p-8 animate-entrance">
                    <div className="flex items-center gap-3.5 mb-6 border-b border-slate-200 dark:border-slate-800 pb-4">
                        <div className="w-11 h-11 bg-orange-50 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400 border border-orange-200/70 dark:border-orange-500/25 rounded-xl flex items-center justify-center shrink-0">
                            <Megaphone size={20}/>
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Solicitar Publicação no Boletim</h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Envie o seu aviso, convite, testemunho ou agradecimento para análise da secretaria.</p>
                        </div>
                    </div>
                    
                    <form onSubmit={handleSubmitAviso} className="space-y-5">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div>
                                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5 block">Categoria do Anúncio</label>
                                <select 
                                    value={avisoData.tipo} 
                                    onChange={e => setAvisoData({...avisoData, tipo: e.target.value})}
                                    className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl py-3 px-4 text-slate-900 dark:text-slate-100 text-sm focus:border-orange-500 focus:ring-2 focus:ring-orange-500/30 outline-none cursor-pointer transition-colors"
                                >
                                    <option value="Agradecimento">Agradecimento / Testemunho</option>
                                    <option value="Convite">Convite (Casamento, Aniversário)</option>
                                    <option value="Aviso">Aviso Geral / Nota</option>
                                    <option value="Pedido de Oração">Pedido de Oração Especial</option>
                                </select>
                            </div>
                            <div>
                                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5 block">Título Curto</label>
                                <input 
                                    type="text" 
                                    value={avisoData.titulo} 
                                    onChange={e => setAvisoData({...avisoData, titulo: e.target.value})}
                                    placeholder="Ex: Convite de Casamento"
                                    className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl py-3 px-4 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 text-sm focus:border-orange-500 focus:ring-2 focus:ring-orange-500/30 outline-none transition-colors"
                                    required
                                />
                            </div>
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5 block">Mensagem (Texto a ser publicado)</label>
                            <textarea 
                                value={avisoData.mensagem} 
                                onChange={e => setAvisoData({...avisoData, mensagem: e.target.value})}
                                placeholder="Descreva de forma clara e objetiva o que deseja comunicar no boletim..."
                                className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-4 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 text-sm focus:border-orange-500 focus:ring-2 focus:ring-orange-500/30 outline-none resize-none min-h-[120px] transition-colors"
                                required
                            ></textarea>
                        </div>
                        
                        <div className="bg-orange-50/70 dark:bg-orange-500/10 border border-orange-200/70 dark:border-orange-500/20 p-4 rounded-xl flex items-start gap-3">
                            <Info size={16} className="text-orange-600 dark:text-orange-400 shrink-0 mt-0.5"/>
                            <p className="text-xs text-slate-700 dark:text-orange-200/90 leading-relaxed">Os anúncios enviados através deste formulário serão recebidos pela secretaria da igreja na aba "Solicitações" e, caso aprovados, serão introduzidos na pauta de avisos do culto e no boletim impresso/digital.</p>
                        </div>

                        <div className="flex justify-end pt-4 border-t border-slate-200 dark:border-slate-800">
                            <button 
                                type="submit" 
                                disabled={isSaving}
                                className="bg-orange-600 hover:bg-orange-700 text-white font-semibold text-sm py-3 px-6 rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50 w-full sm:w-auto cursor-pointer whitespace-nowrap shrink-0"
                            >
                                {isSaving ? <Loader2 size={16} className="animate-spin"/> : <Send size={16}/>}
                                {isSaving ? 'A Enviar...' : 'Enviar para Secretaria'}
                            </button>
                        </div>
                    </form>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-entrance">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xs border border-slate-200/80 dark:border-slate-800 p-6">
                        <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-5 flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3.5">
                            <Star size={20} className="text-orange-500"/> Eventos Especiais
                        </h3>
                        <div className="space-y-3.5">
                            {eventosList.map((evt, idx) => {
                                const IconComponent = getIcon(evt.icon);
                                const tone = BOLETIM_COLOR_MAP[evt.color || 'blue'] || BOLETIM_COLOR_MAP.blue;
                                return (
                                    <div key={idx} className="bg-slate-50/70 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200/80 dark:border-slate-700/70 flex flex-col sm:flex-row items-start gap-4 hover:border-orange-300 dark:hover:border-orange-500/40 transition-colors">
                                        <div className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${tone.badge}`}>
                                            <IconComponent size={20}/>
                                        </div>
                                        <div className="flex-1 w-full">
                                            <div className="flex flex-wrap justify-between items-baseline gap-2 mb-1">
                                                <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm leading-tight">{evt.titulo}</h4>
                                                <span className={`text-xs font-semibold tabular-nums ${tone.text}`}>{evt.regra} · {evt.hora}</span>
                                            </div>
                                            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{evt.desc}</p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xs border border-slate-200/80 dark:border-slate-800 p-6">
                        <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-5 flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3.5">
                            <Clock size={20} className="text-blue-500"/> Programação Semanal
                        </h3>
                        <div className="space-y-3">
                            {progList.map((culto, idx) => {
                                const IconComponent = getIcon(culto.icon);
                                const tone = BOLETIM_COLOR_MAP[culto.color || 'blue'] || BOLETIM_COLOR_MAP.blue;
                                return (
                                    <div key={idx} className="flex justify-between items-center bg-slate-50/70 dark:bg-slate-800/50 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-700/70 hover:border-blue-300 dark:hover:border-blue-500/40 transition-colors gap-3">
                                        <div className="flex items-center gap-3.5 min-w-0">
                                            <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${tone.badge}`}>
                                                <IconComponent size={18}/>
                                            </div>
                                            <div className="min-w-0">
                                                <p className="font-bold text-slate-900 dark:text-slate-100 text-sm leading-tight truncate">{culto.titulo}</p>
                                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{culto.dia}</p>
                                            </div>
                                        </div>
                                        <span className="font-mono font-bold text-xs tabular-nums text-slate-700 dark:text-slate-200 shrink-0">
                                            {culto.hora}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};


export default ModuleRelatorios;
