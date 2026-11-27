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
  MoreVertical, Bell, Truck, Layers, Lock, ScrollText, Megaphone, Award, FileBarChart, Mic,
  FileCheck, Paperclip, ExternalLink, FileJson, UploadCloud, AlertTriangle, Check, EyeOff, Eye, Tent, Footprints, Zap, ZapOff, Target, Cloud,
  TrendingUp, TrendingDown, PenTool, Book, Droplets, ChevronLeft, Sparkles, Cpu, Palette, Loader2, MessageSquare, Music,
  MousePointer2, Move, Type as TypeIcon, ImagePlus, DownloadCloud, GitBranch, History,
  MonitorPlay, Palette as PaletteIcon, Hash, Printer as PrintIcon, Wallet, Landmark, FileInput, RotateCcw as RestoreIcon,
  LayoutTemplate, MousePointerClick, Image, Baby, HardHat, ShieldCheck, QrCode, UserCircle, Maximize, Minimize,
  Sun, Moon, Package, Flame, Minus, Newspaper, BookOpenText, IdCard, Badge,
  Inbox, Send as SendIcon, Reply, Forward, MoreHorizontal, Key, Headset, Server, Sliders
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

// Exporting component
const ModuleMissoes = () => {
    const { db, openModal, setDoc, doc, dbFirestore, appId, addToast, logAction, deleteItem, setPrintMode, setPrintData, setPreviewOpen, user } = useContext(ChurchContext);
    const [tab, setTab] = useState(1);
    const [selectedMissionarioProf, setSelectedMissionarioProf] = useState(null);
    const [selectedAgenciaProf, setSelectedAgenciaProf] = useState(null);
    const [subTab, setSubTab] = useState('eventos');
    const [viewModeKanban, setViewModeKanban] = useState('kanban');
    const [msgTemplate, setMsgTemplate] = useState('');
    const [selectedContacts, setSelectedContacts] = useState([]);
    const [externalContacts, setExternalContacts] = useState([]);
    const [newExtName, setNewExtName] = useState('');
    const [newExtPhone, setNewExtPhone] = useState('');
    const [loadingAi, setLoadingAi] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [congregacaoFilter, setCongregacaoFilter] = useState('todas');

    // --- CARNÊ DE MISSÕES MODERN MANAGEMENTS ---
    const [selectedCampaign, setSelectedCampaign] = useState('');
    const [isBulkCreating, setIsBulkCreating] = useState(false);
    const [bulkCampaignTitle, setBulkCampaignTitle] = useState('CARNÊ DE MISSÕES ' + new Date().getFullYear());
    const [bulkValue, setBulkValue] = useState(50);
    const [bulkInstallments, setBulkInstallments] = useState(12);
    const [bulkFirstDue, setBulkFirstDue] = useState(() => {
        const d = new Date();
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        return `${y}-${m}-10`;
    });
    const [bulkSelectedMembers, setBulkSelectedMembers] = useState([]);
    const [bulkSearch, setBulkSearch] = useState('');

    const filterByCong = (item) => congregacaoFilter === 'todas' || item.congregacao_id === congregacaoFilter || (!item.congregacao_id && congregacaoFilter === 'sede');

    // --- CAIXA MISSÕES FILTRO DE DATA E PERÍODO ---
    const [finStartDate, setFinStartDate] = useState('');
    const [finEndDate, setFinEndDate] = useState('');
    const [finPeriod, setFinPeriod] = useState('todos');
    const [finSubTab, setFinSubTab] = useState('caixa');

    const handlePeriodChange = (val: string) => {
        setFinPeriod(val);
        const today = new Date();
        const todayStr = today.toISOString().split('T')[0];
        if (val === 'todos') {
            setFinStartDate('');
            setFinEndDate('');
        } else if (val === 'hoje') {
            setFinStartDate(todayStr);
            setFinEndDate(todayStr);
        } else if (val === '7dias') {
            const past = new Date();
            past.setDate(today.getDate() - 7);
            setFinStartDate(past.toISOString().split('T')[0]);
            setFinEndDate(todayStr);
        } else if (val === '30dias') {
            const past = new Date();
            past.setDate(today.getDate() - 30);
            setFinStartDate(past.toISOString().split('T')[0]);
            setFinEndDate(todayStr);
        } else if (val === 'este_mes') {
            const first = new Date(today.getFullYear(), today.getMonth(), 1);
            const last = new Date(today.getFullYear(), today.getMonth() + 1, 0);
            setFinStartDate(first.toISOString().split('T')[0]);
            setFinEndDate(last.toISOString().split('T')[0]);
        } else if (val === 'este_ano') {
            const first = new Date(today.getFullYear(), 0, 1);
            const last = new Date(today.getFullYear(), 11, 31);
            setFinStartDate(first.toISOString().split('T')[0]);
            setFinEndDate(last.toISOString().split('T')[0]);
        }
    };

    const handleStartDateChange = (val: string) => {
        setFinStartDate(val);
        setFinPeriod('personalizado');
    };

    const handleEndDateChange = (val: string) => {
        setFinEndDate(val);
        setFinPeriod('personalizado');
    };

    const financeiroMissoes = db.financeiro.filter(f => f.categoria === 'Missões').filter(filterByCong);

    const filteredFinanceiroMissoes = useMemo(() => {
        let list = [...financeiroMissoes];
        
        const parseDate = (dStr: string) => {
            if (!dStr) return null;
            return new Date(dStr + 'T00:00:00');
        };
        
        const start = finStartDate ? parseDate(finStartDate) : null;
        const end = finEndDate ? parseDate(finEndDate) : null;
        
        if (start || end) {
            list = list.filter(item => {
                if (!item.data_competencia) return false;
                const itemDate = parseDate(item.data_competencia);
                if (!itemDate) return false;
                if (start && itemDate < start) return false;
                if (end && itemDate > end) return false;
                return true;
            });
        }
        
        return list;
    }, [financeiroMissoes, finStartDate, finEndDate]);

    const filteredStats = useMemo(() => {
        let entradas = 0;
        let saidas = 0;
        filteredFinanceiroMissoes.forEach(item => {
            const val = parseFloat(item.valor) || 0;
            const t = (item.tipo || '').toLowerCase();
            if (t === 'entrada' || t === 'receita') {
                entradas += val;
            } else if (t === 'saída' || t === 'saida' || t === 'despesa') {
                saidas += val;
            }
        });
        return {
            entradas,
            saidas,
            saldo: entradas - saidas
        };
    }, [filteredFinanceiroMissoes]);

    const missionariosList = (db.missoes.missionarios || []).filter(filterByCong);
    const agenciasList = (db.missoes.agencias || []).filter(filterByCong);
    const colaboradoresList = (db.missoes.colaboradores || []).filter(filterByCong);
    
    // Extracted Unique campaign titles
    const campaigns = useMemo(() => {
        const list = db.carnes || [];
        return Array.from(new Set(list.map(c => c.titulo || '').filter(Boolean)));
    }, [db.carnes]);

    // Auto-select a missions related campaign as default
    useEffect(() => {
        if (campaigns.length > 0 && !selectedCampaign) {
            const match = campaigns.find(c => c.toLowerCase().includes('miss'));
            if (match) setSelectedCampaign(match);
            else setSelectedCampaign(campaigns[0]);
        }
    }, [campaigns, selectedCampaign]);

    const campaignCarnes = useMemo(() => {
        return (db.carnes || []).filter(c => c.titulo === selectedCampaign).filter(filterByCong);
    }, [db.carnes, selectedCampaign, congregacaoFilter]);

    // General campaign calculations
    const campaignStats = useMemo(() => {
        const total = campaignCarnes.length;
        let totalPrometido = campaignCarnes.reduce((acc, c) => acc + (parseFloat(c.valor_total) || 0), 0);
        let totalPago = 0;
        let totalAtrasado = 0;
        const hoje = new Date().toISOString().split('T')[0];

        campaignCarnes.forEach(c => {
            (c.parcelas || []).forEach(p => {
                const val = parseFloat(p.valor) || 0;
                if (p.status === 'pago') {
                    totalPago += val;
                } else if (p.vencimento < hoje) {
                    totalAtrasado += val;
                }
            });
        });

        const adimplencia = totalPrometido > 0 ? ((totalPago / totalPrometido) * 100).toFixed(1) : '100';

        return {
            total,
            prometido: totalPrometido,
            pago: totalPago,
            atrasado: totalAtrasado,
            adimplencia
        };
    }, [campaignCarnes]);

    // Handler logic for inline installment clicks
    const handleToggleInstallment = async (carne, parcela) => {
        if (!carne || !parcela) return;
        const novasParcelas = (carne.parcelas || []).map(p => {
            if (p.numero === parcela.numero) {
                const novoStatus = p.status === 'pago' ? 'pendente' : 'pago';
                return {
                    ...p,
                    status: novoStatus,
                    data_pagamento: novoStatus === 'pago' ? new Date().toISOString().split('T')[0] : null
                };
            }
            return p;
        });

        try {
            await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'carnes', carne.id), { 
                parcelas: novasParcelas 
            }, { merge: true });
            
            const mNome = db.membros.find(m => m.id === carne.membro_id)?.nome || 'Membro';
            logAction('BAIXA_CARNE', `Alterou status da parcela ${parcela.numero} do carnê ${carne.titulo} de ${mNome}`, 'carnes', carne.id);
            addToast(`Parcela ${parcela.numero} de ${mNome} atualizada!`, "success");
            if (playNotificationSound) playNotificationSound();
        } catch (err) {
            addToast("Erro ao atualizar status da parcela.", "error");
        }
    };

    // Handler for billing message to WhatsApp
    const handleSendReminder = (membro, carne, p = null) => {
        const primeiroNome = miembroName(membro.id).split(' ')[0];
        const contato = membro.telefone || membro.contato || '';
        
        if (!contato) {
            addToast("Membro não possui telefone de contato cadastrado.", "warning");
            return;
        }

        let msg = '';
        if (p) {
            msg = `Olá ${primeiroNome}, a Paz do Senhor! Lembramos do seu voto de carinho com a Obra Missionária na campanha "${carne.titulo}". Segue o lembrete da parcela de R$ ${parseFloat(p.valor).toFixed(2)} com vencimento em ${formatDateLocal(p.vencimento)}. Que Deus multiplique a sua generosidade e sustento! Chave Pix da Igreja se preferir pagamento digital. 🙌🌍`;
        } else {
            msg = `Olá ${primeiroNome}, a Paz do Senhor! Queremos agradecer e abençoar a sua vida por apoiar ativamente o Departamento de Missões na campanha "${carne.titulo}". Seu voto mensal nos ajuda a sustentar famílias em campos transculturais. Caso queira consultar suas parcelas pendentes ou realizar contribuição, fale com nossa tesouraria. Obrigado por semear! 🌍🛡️`;
        }
        
        window.open(`https://wa.me/55${contato.replace(/\D/g,'')}?text=${encodeURIComponent(msg)}`, '_blank');
    };

    // Assistant helpers
    const miembroName = (id) => db.membros.find(m => m.id === id)?.nome || 'Membro';
    const hasActiveInstallments = (carne) => carne.parcelas && carne.parcelas.length > 0;

    const membersEligibleForBulk = useMemo(() => {
        const list = (db.membros || []).filter(m => m.status !== 'Inativo').filter(filterByCong);
        const alreadyCampaignMemberIds = new Set(
            (db.carnes || [])
                .filter(c => c.titulo === bulkCampaignTitle)
                .map(c => c.membro_id)
        );
        return list.filter(m => !alreadyCampaignMemberIds.has(m.id));
    }, [db.membros, db.carnes, bulkCampaignTitle, congregacaoFilter]);

    const filteredEligibleMembers = useMemo(() => {
        return membersEligibleForBulk.filter(m => 
            m.nome?.toLowerCase().includes((bulkSearch || '').toLowerCase())
        );
    }, [membersEligibleForBulk, bulkSearch]);

    const handleBulkCreateCarnes = async () => {
        if (bulkSelectedMembers.length === 0) {
            return addToast("Selecione pelo menos um membro.", "warning");
        }
        if (!bulkCampaignTitle.trim()) {
            return addToast("Digite o título da campanha.", "warning");
        }
        if (bulkValue <= 0) {
            return addToast("Defina um valor mensal válido.", "warning");
        }
        
        setIsBulkCreating(true);
        addToast(`Gerando ${bulkSelectedMembers.length} carnês em lote...`, "info");
        
        try {
            let count = 0;
            for (let mId of bulkSelectedMembers) {
                const pList = [];
                const base = new Date(bulkFirstDue + 'T12:00:00');
                const valorTotal = bulkValue * bulkInstallments;
                
                for (let i = 0; i < bulkInstallments; i++) {
                    const d = new Date(base);
                    d.setMonth(d.getMonth() + i);
                    pList.push({
                        numero: i + 1,
                        valor: bulkValue,
                        vencimento: d.toISOString().split('T')[0],
                        status: 'pendente'
                    });
                }
                
                await addDoc(collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'carnes'), {
                    titulo: bulkCampaignTitle.trim(),
                    membro_id: mId,
                    valor_total: valorTotal,
                    parcelas: pList,
                    congregacao_id: congregacaoFilter === 'todas' ? 'sede' : congregacaoFilter,
                    data_criacao: new Date().toISOString()
                });
                count++;
            }
            
            logAction('CRIAÇÃO_LOTADA', `Criou ${count} carnês da campanha "${bulkCampaignTitle}" em lote`, 'carnes', 'lote');
            addToast(`${count} carnês de Missões gerados com sucesso!`, "success");
            setBulkSelectedMembers([]);
            setBulkSearch('');
        } catch (err) {
            console.error("Erro ao gerar carnês em massa:", err);
            addToast("Erro ao gerar registros em massa.", "error");
        } finally {
            setIsBulkCreating(false);
        }
    };
    
    const menuItems = [
        {id: 1, label: 'Dashboard', icon: LayoutDashboard}, 
        {id: 2, label: 'Missionários', icon: Users}, 
        {id: 3, label: 'Agências', icon: Building2}, 
        {id: 4, label: 'Colaboradores e Parceiros', icon: HeartHandshake}, 
        {id: 6, label: 'Carnê de Missões', icon: CreditCard},
        {id: 5, label: 'Financeiro', icon: DollarSign}, 
        {id: 7, label: 'Agenda & Tarefas', icon: Calendar}
    ];
    
    const TabButton: any = ({ item }) => (
        <button
            type="button"
            onClick={() => setTab(item.id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all font-bold text-xs sm:text-sm whitespace-nowrap cursor-pointer ${
                tab === item.id
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-indigo-600 dark:hover:text-indigo-400'
            }`}
        >
            <item.icon size={16}/> {item.label}
        </button>
    );


    // Dashboard Calculations
    const totalMissionarios = missionariosList.length;
    const totalAgencias = agenciasList.length;
    const totalMembros = (db.membros || []).filter(filterByCong).length;
    const totalColaboradores = colaboradoresList.length;
    const participantesCarne = new Set((db.carnes || []).filter(filterByCong).map(c => c.membro_id)).size;

    const pLineForMonth = (carne, monthIdx) => {
        const parcelas = carne.parcelas || [];
        return parcelas.find(p => {
            if (!p.vencimento) return false;
            try {
                const date = new Date(p.vencimento + 'T12:00:00');
                return date.getMonth() === monthIdx;
            } catch {
                return false;
            }
        });
    };

    const nextPendingInstallment = (carne) => {
        const parcelas = carne.parcelas || [];
        const hoje = new Date().toISOString().split('T')[0];
        const pending = parcelas.filter(p => p.status !== 'pago');
        if (pending.length === 0) return null;
        const overdue = pending.find(p => p.vencimento < hoje);
        if (overdue) return overdue;
        return pending[0];
    };

    // Agenda & Tarefas Lógica
    const agendaGeral = (db.missoes.agenda || []).filter(filterByCong).sort((a,b) => new Date(a.data || '9999-12-31').getTime() - new Date(b.data || '9999-12-31').getTime());
    const totalAgenda = agendaGeral.length;
    const eventosList = agendaGeral.filter(a => a.tipo === 'Evento' || !a.tipo); // Compatibilidade com antigos
    const tarefasList = agendaGeral.filter(a => a.tipo === 'Tarefa' || a.tipo === 'Escala Missionária' || a.tipo === 'Lembrete');

    const allContacts = useMemo(() => {
        return [
            ...(db.missoes.missionarios || []).map(m => ({ ...m, source: 'Missionário' })),
            ...(db.missoes.colaboradores || []).map(m => ({ ...m, source: 'Colaborador', telefone: m.contato || m.telefone })),
            ...(db.membros || []).map(m => ({ ...m, source: 'Membro' })),
            ...externalContacts
        ].filter(c => c.telefone);
    }, [db.missoes, db.membros, externalContacts]);

    const filteredContacts = allContacts.filter(c => c.nome.toLowerCase().includes(searchTerm.toLowerCase()) || c.telefone.includes(searchTerm));

    const handleAddExternal = () => {
        if(!newExtName || !newExtPhone) return addToast("Preencha nome e telefone.", "warning");
        setExternalContacts([...externalContacts, { id: 'ext_'+Date.now(), nome: newExtName, telefone: newExtPhone, source: 'Contato Externo' }]);
        setNewExtName(''); setNewExtPhone('');
        addToast("Contato externo adicionado à lista temporária.", "success");
    };

    const handleNotifyEquipe = (item) => {
        let contacts = [];
        if (item.equipe) contacts.push(...item.equipe.filter(m => m.telefone));
        if (item.numero_whatsapp) contacts.push({ nome: 'Contato Externo', telefone: item.numero_whatsapp });
        
        if (contacts.length === 0) return addToast("Nenhum contato com telefone na equipe deste evento.", "warning");
        
        contacts.forEach(c => {
            const msg = encodeURIComponent(`Olá ${c.nome.split(' ')[0]}!\n\nLembrete de Missões: *${item.titulo}*\nData: ${formatDateLocal(item.data)} às ${item.hora || '--:--'}\nStatus: ${item.status || 'Agendado'}\n${item.descricao ? `\nDetalhes: ${item.descricao}` : ''}`);
            window.open(`https://wa.me/${c.telefone.replace(/\D/g,'')}?text=${msg}`, '_blank');
        });
        addToast("Mensagens abertas no WhatsApp!", "success");
    };

    const handleDragStartMissoes = (e, id) => { e.dataTransfer.setData('taskId', id); };
    const handleDragOverMissoes = (e) => { e.preventDefault(); };
    const handleDropMissoes = async (e, newStatus) => {
        e.preventDefault();
        const id = e.dataTransfer.getData('taskId');
        if (!id) return;
        const task = db.missoes.agenda.find(t => t.id === id);
        if (task && task.status !== newStatus) {
            try {
                await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'missoes_agenda', id), { status: newStatus }, { merge: true });
                logAction('EDIÇÃO', `Moveu tarefa missionária "${task.titulo}" para: ${newStatus}`, 'missoes_agenda', id);
                addToast("Status atualizado!", "success");
            } catch (err) { addToast("Erro ao mover a tarefa.", "error"); }
        }
    };

    const kanbanColumns = [
        {
            id: 'Pendente',
            label: 'Pendente',
            icon: Clock,
            colBg: 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-200/70 dark:border-amber-800/50',
            headerBg: 'bg-amber-100/60 dark:bg-amber-950/40 border-amber-200/70 dark:border-amber-800/50',
            titleText: 'text-amber-800 dark:text-amber-300',
            iconText: 'text-amber-600 dark:text-amber-400',
            badge: 'bg-amber-200/80 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200',
            cardBorderHover: 'hover:border-amber-400 dark:hover:border-amber-600',
            accentBar: 'bg-amber-400',
            avatarBg: 'bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200',
        },
        {
            id: 'Em Andamento',
            label: 'Em Andamento',
            icon: Activity,
            colBg: 'bg-blue-50/60 dark:bg-blue-950/20 border-blue-200/70 dark:border-blue-800/50',
            headerBg: 'bg-blue-100/60 dark:bg-blue-950/40 border-blue-200/70 dark:border-blue-800/50',
            titleText: 'text-blue-800 dark:text-blue-300',
            iconText: 'text-blue-600 dark:text-blue-400',
            badge: 'bg-blue-200/80 dark:bg-blue-900/60 text-blue-900 dark:text-blue-200',
            cardBorderHover: 'hover:border-blue-400 dark:hover:border-blue-600',
            accentBar: 'bg-blue-500',
            avatarBg: 'bg-blue-100 dark:bg-blue-900/60 text-blue-800 dark:text-blue-200',
        },
        {
            id: 'Concluido',
            label: 'Concluído',
            icon: CheckCircle,
            colBg: 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200/70 dark:border-emerald-800/50',
            headerBg: 'bg-emerald-100/60 dark:bg-emerald-950/40 border-emerald-200/70 dark:border-emerald-800/50',
            titleText: 'text-emerald-800 dark:text-emerald-300',
            iconText: 'text-emerald-600 dark:text-emerald-400',
            badge: 'bg-emerald-200/80 dark:bg-emerald-900/60 text-emerald-900 dark:text-emerald-200',
            cardBorderHover: 'hover:border-emerald-400 dark:hover:border-emerald-600',
            accentBar: 'bg-emerald-500',
            avatarBg: 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200',
        },
    ];

    return (
        <div className="h-full flex flex-col space-y-5 animate-entrance">
            <div className="flex flex-wrap gap-4 justify-between items-center bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 rounded-xl border border-rose-200/70 dark:border-rose-800/60 flex items-center justify-center shrink-0">
                        <Globe size={24}/>
                    </div>
                    <div>
                        <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">Departamento de Missões</h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold mt-0.5 uppercase tracking-wider">Gestão de missionários, agências e apoio transcultural</p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <select value={congregacaoFilter} onChange={e => setCongregacaoFilter(e.target.value)} className="bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 cursor-pointer">
                        <option value="todas">Filtro: Todas as Filiais</option>
                        <option value="sede">Sede Principal</option>
                        {(db.congregacoes||[]).map(c=><option key={c.id} value={c.id}>{c.nome}</option>)}
                    </select>
                </div>
            </div>
            <div className="bg-white dark:bg-slate-900 p-2 rounded-2xl flex overflow-x-auto custom-scrollbar gap-1.5 border border-slate-200/80 dark:border-slate-800 shadow-xs shrink-0">
                {menuItems.map(item => <TabButton key={item.id} item={item} />)}
            </div>
            <div className="flex-1 overflow-hidden">
                {tab === 1 && (
                    <div className="space-y-6 h-full overflow-y-auto custom-scrollbar pr-1 pb-6">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl flex items-center justify-between border border-slate-200/80 dark:border-slate-800 shadow-xs">
                                <div>
                                    <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Missionários</p>
                                    <h3 className="text-3xl font-black text-indigo-600 dark:text-indigo-400 tracking-tight tabular-nums mt-1">{totalMissionarios}</h3>
                                </div>
                                <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/60 dark:border-indigo-800/50 text-indigo-600 dark:text-indigo-400 rounded-xl flex items-center justify-center"><Globe size={24} /></div>
                            </div>
                            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl flex items-center justify-between border border-slate-200/80 dark:border-slate-800 shadow-xs">
                                <div>
                                    <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Agências</p>
                                    <h3 className="text-3xl font-black text-blue-600 dark:text-blue-400 tracking-tight tabular-nums mt-1">{totalAgencias}</h3>
                                </div>
                                <div className="w-12 h-12 bg-blue-50 dark:bg-blue-950/60 border border-blue-200/60 dark:border-blue-800/50 text-blue-600 dark:text-blue-400 rounded-xl flex items-center justify-center"><Building2 size={24} /></div>
                            </div>
                            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl flex items-center justify-between border border-slate-200/80 dark:border-slate-800 shadow-xs">
                                <div>
                                    <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Programações</p>
                                    <h3 className="text-3xl font-black text-amber-600 dark:text-amber-400 tracking-tight tabular-nums mt-1">{totalAgenda}</h3>
                                </div>
                                <div className="w-12 h-12 bg-amber-50 dark:bg-amber-950/60 border border-amber-200/60 dark:border-amber-800/50 text-amber-600 dark:text-amber-400 rounded-xl flex items-center justify-center"><Calendar size={24} /></div>
                            </div>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                                <h4 className="font-bold text-slate-800 dark:text-slate-100 mb-5 flex items-center gap-2 text-base"><HeartHandshake size={18} className="text-emerald-500"/> Parceiros & Colaboradores</h4>
                                <div className="flex justify-between items-end mb-3">
                                    <div>
                                        <span className="text-3xl font-black text-emerald-600 dark:text-emerald-400 block tabular-nums">{totalColaboradores}</span>
                                        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">Colaboradores & Parceiros</span>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-2xl font-black text-slate-700 dark:text-slate-300 block tabular-nums">{totalMembros}</span>
                                        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">Igreja Toda</span>
                                    </div>
                                </div>
                                <div className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex">
                                    <div className="h-full bg-emerald-500 transition-all duration-700 rounded-full" style={{width: `${totalMembros > 0 ? Math.min(100, (totalColaboradores/totalMembros)*100) : 0}%`}}></div>
                                </div>
                                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-4 text-center bg-slate-50 dark:bg-slate-800/70 py-2.5 rounded-xl border border-slate-200/60 dark:border-slate-700/60 tabular-nums">Representa <span className="font-bold text-emerald-600 dark:text-emerald-400">{totalMembros > 0 ? ((totalColaboradores/totalMembros)*100).toFixed(1) : 0}%</span> dos membros cadastrados.</p>
                            </div>

                            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                                <h4 className="font-bold text-slate-800 dark:text-slate-100 mb-5 flex items-center gap-2 text-base"><CreditCard size={18} className="text-pink-500"/> Contribuintes em Carnês</h4>
                                <div className="flex justify-between items-end mb-3">
                                    <div>
                                        <span className="text-3xl font-black text-pink-600 dark:text-pink-400 block tabular-nums">{participantesCarne}</span>
                                        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">Contribuintes</span>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-2xl font-black text-slate-700 dark:text-slate-300 block tabular-nums">{totalMembros}</span>
                                        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">Igreja Toda</span>
                                    </div>
                                </div>
                                <div className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex">
                                    <div className="h-full bg-pink-500 transition-all duration-700 rounded-full" style={{width: `${totalMembros > 0 ? Math.min(100, (participantesCarne/totalMembros)*100) : 0}%`}}></div>
                                </div>
                                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-4 text-center bg-slate-50 dark:bg-slate-800/70 py-2.5 rounded-xl border border-slate-200/60 dark:border-slate-700/60 tabular-nums">Participação financeira de <span className="font-bold text-pink-600 dark:text-pink-400">{totalMembros > 0 ? ((participantesCarne/totalMembros)*100).toFixed(1) : 0}%</span> da igreja.</p>
                            </div>
                        </div>
                    </div>
                )}
                {tab === 2 && (
                    <GenericTable 
                        title="Missionários" 
                        type="missionario" 
                        data={missionariosList} 
                        columns={[
                            { header: 'Foto', key: 'foto' },
                            { header: 'Nome Completo', key: 'nome' },
                            { header: 'Campo / País', key: 'campo' },
                            { header: 'Agência', key: 'agencia' },
                            { header: 'Status', key: 'status' },
                            { header: 'Contato', key: 'telefone' }
                        ]} 
                        customActions={(item) => (
                            <button 
                                type="button"
                                onClick={() => setSelectedMissionarioProf(item)} 
                                className="p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60 rounded-xl transition-all bg-white dark:bg-slate-800 border border-blue-200/80 dark:border-blue-800/60 flex items-center justify-center cursor-pointer" 
                                title="Visualizar Perfil Completo"
                            >
                                <Eye size={16}/>
                            </button>
                        )}
                    />
                )}
                {tab === 3 && (
                    <GenericTable 
                        title="Agências de Missões" 
                        type="agencia_missoes" 
                        data={agenciasList} 
                        columns={[
                            { header: 'Nome da Agência', key: 'nome' },
                            { header: 'Sigla', key: 'sigla' },
                            { header: 'Responsável', key: 'responsavel' },
                            { header: 'E-mail', key: 'email' },
                            { header: 'Telefone', key: 'contato' },
                            { header: 'Regiões de Atuação', key: 'paises_atuacao' }
                        ]} 
                        customActions={(item) => (
                            <button 
                                type="button"
                                onClick={() => setSelectedAgenciaProf(item)} 
                                className="p-2 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 rounded-xl transition-all bg-white dark:bg-slate-800 border border-indigo-200/80 dark:border-indigo-800/60 flex items-center justify-center cursor-pointer" 
                                title="Visualizar Detalhes"
                            >
                                <Eye size={16}/>
                            </button>
                        )}
                    />
                )}
                {tab === 4 && (
                    <GenericTable 
                        title="Colaboradores e Parceiros" 
                        type="missoes_colaborador" 
                        data={colaboradoresList} 
                        columns={[
                            { header: 'Nome / Razão Social', key: 'nome', render: d => <div className="font-bold text-slate-800 dark:text-slate-100">{d.nome}</div> },
                            { header: 'Tipo Pessoa', key: 'tipo_pessoa', render: d => d.tipo_pessoa === 'pj' ? <span className="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 text-[10px] font-bold uppercase border border-amber-200 dark:border-amber-800/70">PJ</span> : <span className="px-2 py-0.5 rounded-md bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 text-[10px] font-bold uppercase border border-sky-200 dark:border-sky-800/70">PF</span> },
                            { header: 'Documento', key: 'documento', render: d => <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300 font-semibold text-xs">{d.documento || d.cpf || d.cnpj || '-'}</span> },
                            { header: 'Contato', key: 'telefone', render: d => <span className="text-slate-600 dark:text-slate-300 tabular-nums">{d.telefone || d.contato || d.whatsapp || '-'}</span> },
                            { header: 'Tipo Apoio', key: 'tipo', render: d => <span className="text-indigo-700 dark:text-indigo-300 uppercase text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950/50 px-2 py-0.5 rounded-md border border-indigo-200/70 dark:border-indigo-800/60">{d.tipo || 'Oração'}</span> },
                            { header: 'Ajuda Recorrente', key: 'ajuda_financeira_ativa', render: d => d.ajuda_financeira_ativa === 'sim' ? <span className="text-emerald-600 dark:text-emerald-400 font-bold tabular-nums">Sim (R$ {parseFloat(d.ajuda_financeira_valor || 0).toFixed(2)})</span> : <span className="text-slate-400 font-semibold">Não</span> },
                            { header: 'Periodicidade', key: 'ajuda_financeira_periodo', render: d => d.ajuda_financeira_ativa === 'sim' ? <span className="text-slate-600 dark:text-slate-300 font-medium">{d.ajuda_financeira_periodo || 'Mensal'}</span> : '-' },
                            { header: 'Planejado', key: 'ajuda_financeira_qtd', render: d => d.ajuda_financeira_ativa === 'sim' ? <span className="text-slate-600 dark:text-slate-300 font-bold tabular-nums">{d.ajuda_financeira_qtd || 12}x</span> : '-' }
                        ]} 
                    />
                )}
                {tab === 5 && (
                    <div className="h-full flex flex-col space-y-5 overflow-y-auto custom-scrollbar pr-1 pb-16">
                        {/* Seletor de Sub-Abas do Financeiro */}
                        <div className="inline-flex gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 rounded-xl w-fit self-center sm:self-start shrink-0">
                            <button
                                type="button"
                                onClick={() => setFinSubTab('caixa')}
                                className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer ${
                                    finSubTab === 'caixa' 
                                        ? "bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-xs" 
                                        : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                                }`}
                            >
                                <Landmark size={14} /> Caixa de Missões
                            </button>
                            <button
                                type="button"
                                onClick={() => setFinSubTab('ajudas')}
                                className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer ${
                                    finSubTab === 'ajudas' 
                                        ? "bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-xs" 
                                        : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                                }`}
                            >
                                <Activity size={14} /> Ajudas & Repasses Agendados
                            </button>
                        </div>

                        {finSubTab === 'caixa' ? (
                            <>
                                {/* Painel de Filtros */}
                                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col md:flex-row gap-4 items-end justify-between">
                                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-4 w-full">
                                        <div className="text-left">
                                            <label className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider block mb-1.5">Período / Atalhos</label>
                                            <select
                                                value={finPeriod}
                                                onChange={e => handlePeriodChange(e.target.value)}
                                                className="w-full h-10 px-3.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 cursor-pointer"
                                            >
                                                <option value="todos">Todo o Período</option>
                                                <option value="hoje">Hoje</option>
                                                <option value="7dias">Últimos 7 dias</option>
                                                <option value="30dias">Últimos 30 dias</option>
                                                <option value="este_mes">Este Mês</option>
                                                <option value="este_ano">Este Ano</option>
                                                <option value="personalizado">Personalizado</option>
                                            </select>
                                        </div>
                                        <div className={`text-left ${finPeriod === 'personalizado' ? "opacity-100" : "opacity-80"}`}>
                                            <label className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider block mb-1.5">Data Inicial</label>
                                            <input
                                                type="date"
                                                value={finStartDate}
                                                onChange={e => handleStartDateChange(e.target.value)}
                                                className="w-full h-10 px-3.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-200 focus:outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
                                            />
                                        </div>
                                        <div className={`text-left ${finPeriod === 'personalizado' ? "opacity-100" : "opacity-80"}`}>
                                            <label className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider block mb-1.5">Data Final</label>
                                            <input
                                                type="date"
                                                value={finEndDate}
                                                onChange={e => handleEndDateChange(e.target.value)}
                                                className="w-full h-10 px-3.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-200 focus:outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
                                            />
                                        </div>
                                    </div>
                                    
                                    {(finPeriod !== 'todos' || finStartDate || finEndDate) && (
                                        <button
                                            type="button"
                                            onClick={() => handlePeriodChange('todos')}
                                            className="h-10 px-4 bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/50 border border-slate-200 dark:border-slate-700 hover:border-rose-300 dark:hover:border-rose-800 rounded-xl text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 tracking-wider transition-all flex items-center gap-1.5 self-center md:self-end cursor-pointer"
                                        >
                                            <RotateCcw size={13} /> Limpar
                                        </button>
                                    )}
                                </div>

                                {/* Badges de Métricas Financeiras Filtradas */}
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 shrink-0">
                                    <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between">
                                        <div className="text-left">
                                            <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider leading-none">Total Entradas</p>
                                            <h3 className="text-2xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight tabular-nums mt-1.5">R$ {filteredStats.entradas.toFixed(2)}</h3>
                                            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium block mt-0.5">no período selecionado</span>
                                        </div>
                                        <div className="w-11 h-11 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/60 dark:border-emerald-800/50 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center"><TrendingUp size={20} /></div>
                                    </div>

                                    <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between">
                                        <div className="text-left">
                                            <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider leading-none">Total Saídas</p>
                                            <h3 className="text-2xl font-black text-rose-600 dark:text-rose-400 tracking-tight tabular-nums mt-1.5">R$ {filteredStats.saidas.toFixed(2)}</h3>
                                            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium block mt-0.5">no período selecionado</span>
                                        </div>
                                        <div className="w-11 h-11 bg-rose-50 dark:bg-rose-950/60 border border-rose-200/60 dark:border-rose-800/50 text-rose-600 dark:text-rose-400 rounded-xl flex items-center justify-center"><TrendingDown size={20} /></div>
                                    </div>

                                    <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between">
                                        <div className="text-left">
                                            <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider leading-none">Saldo Líquido</p>
                                            <h3 className={`text-2xl font-black tracking-tight tabular-nums mt-1.5 ${filteredStats.saldo >= 0 ? "text-indigo-600 dark:text-indigo-400" : "text-rose-600 dark:text-rose-400"}`}>
                                                R$ {filteredStats.saldo.toFixed(2)}
                                            </h3>
                                            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium block mt-0.5">sobra em caixa</span>
                                        </div>
                                        <div className={`w-11 h-11 rounded-xl border flex items-center justify-center ${filteredStats.saldo >= 0 ? "bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200/60 dark:border-indigo-800/50 text-indigo-600 dark:text-indigo-400" : "bg-rose-50 dark:bg-rose-950/60 border-rose-200/60 dark:border-rose-800/50 text-rose-600 dark:text-rose-400"}`}><Landmark size={20} /></div>
                                    </div>
                                </div>

                                {/* Tabela do Caixa de Missões */}
                                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden flex flex-col h-full">
                                    <GenericTable 
                                        title="Caixa Missões" 
                                        type="missoes_financeiro" 
                                        data={filteredFinanceiroMissoes} 
                                        columns={[
                                            {header:'Data', key:'data_competencia', render: d=>formatDateLocal(d.data_competencia)}, 
                                            {header:'Descrição', key:'descricao'}, 
                                            {header:'Valor', key:'valor', render: v=>`R$ ${parseFloat(v.valor).toFixed(2)}`}, 
                                            {header:'Tipo', key:'tipo'}
                                        ]} 
                                    />
                                </div>
                            </>
                        ) : (
                            <div className="space-y-5 flex-1 flex flex-col h-full animate-entrance">
                                {/* Widgets das Ajudas */}
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 shrink-0">
                                    <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between">
                                        <div className="text-left">
                                            <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider leading-none">Total de Ajudas Planejadas</p>
                                            <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight tabular-nums mt-1.5">
                                                R$ {db.financeiro.filter(f => f.missoes_relacionado_id).filter(filterByCong).reduce((sum, item) => sum + (parseFloat(item.valor) || 0), 0).toFixed(2)}
                                            </h3>
                                        </div>
                                        <div className="w-11 h-11 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl flex items-center justify-center"><Layers size={20} /></div>
                                    </div>

                                    <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between">
                                        <div className="text-left">
                                            <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider leading-none">Total Auxílio Pago / Baixado</p>
                                            <h3 className="text-2xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight tabular-nums mt-1.5">
                                                R$ {db.financeiro.filter(f => f.missoes_relacionado_id && f.status === 'pago').filter(filterByCong).reduce((sum, item) => sum + (parseFloat(item.valor) || 0), 0).toFixed(2)}
                                            </h3>
                                        </div>
                                        <div className="w-11 h-11 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/60 dark:border-emerald-800/50 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center"><TrendingUp size={20} /></div>
                                    </div>

                                    <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between">
                                        <div className="text-left">
                                            <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider leading-none">Pendente de Confirmação</p>
                                            <h3 className="text-2xl font-black text-amber-600 dark:text-amber-400 tracking-tight tabular-nums mt-1.5">
                                                R$ {db.financeiro.filter(f => f.missoes_relacionado_id && f.status !== 'pago').filter(filterByCong).reduce((sum, item) => sum + (parseFloat(item.valor) || 0), 0).toFixed(2)}
                                            </h3>
                                        </div>
                                        <div className="w-11 h-11 bg-amber-50 dark:bg-amber-950/60 border border-amber-200/60 dark:border-amber-800/50 text-amber-600 dark:text-amber-400 rounded-xl flex items-center justify-center"><Clock size={20} /></div>
                                    </div>
                                </div>

                                {/* Tabela do Ajudas Agendadas */}
                                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden flex flex-col h-full">
                                    <GenericTable 
                                        title="Gestão de Auxílios & Repasses" 
                                        type="financeiro" 
                                        data={db.financeiro.filter(f => f.missoes_relacionado_id).filter(filterByCong)} 
                                        columns={[
                                            {header:'Vencimento', key:'data_vencimento', render: d=>formatDateLocal(d.data_vencimento)}, 
                                            {header:'Descrição / Referência', key:'descricao'}, 
                                            {header:'Valor', key:'valor', render: v=>`R$ ${parseFloat(v.valor).toFixed(2)}`}, 
                                            {header:'Status', key:'status'}
                                        ]}
                                        customActions={(item) => {
                                            if (item.status !== 'pago') {
                                                return (
                                                    <button 
                                                        type="button"
                                                        onClick={async (e) => {
                                                            e.stopPropagation();
                                                            try {
                                                                await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'financeiro', item.id), {
                                                                    status: 'pago',
                                                                    data_pagamento: new Date().toISOString().split('T')[0],
                                                                    historico: [
                                                                        {
                                                                            usuario_nome: user?.nome || 'Operador',
                                                                            usuario_id: user?.id || 'id',
                                                                            data: new Date().toISOString(),
                                                                            descricao: 'Baixa de pagamento efetuada diretamente pelo módulo de missões.'
                                                                        },
                                                                        ...(Array.isArray(item.historico) ? item.historico : [])
                                                                    ]
                                                                }, { merge: true });
                                                                addToast("Baixa registrada com sucesso! Repasse pago. 🎉", "success");
                                                                logAction('EDIÇÃO', `Confirmou repasse de auxílio: ${item.descricao}`, 'financeiro', item.id);
                                                            } catch (err) {
                                                                addToast("Erro ao dar baixa no auxílio.", "error");
                                                            }
                                                        }}
                                                        className="px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-600 text-emerald-700 dark:text-emerald-300 hover:text-white rounded-lg text-[11px] font-bold border border-emerald-200 dark:border-emerald-800/70 flex items-center gap-1 transition-all cursor-pointer ml-auto"
                                                        title="Confirmar Pagamento (Dar Baixa)"
                                                    >
                                                        <CheckSquare size={12} /> Dar Baixa
                                                    </button>
                                                );
                                            }
                                            return (
                                                <span className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-lg text-[11px] font-bold border border-slate-200 dark:border-slate-700 flex items-center gap-1 leading-none">
                                                    <CheckCheck size={12} className="text-emerald-500" /> Confirmado
                                                </span>
                                            );
                                        }}
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                )}
                
                {/* --- NOVO: ABA CARNÊ DE MISSÕES --- */}
                {tab === 6 && (
                    <div className="h-full flex flex-col space-y-5 overflow-y-auto custom-scrollbar pr-1 pb-16">
                        {/* Upper Stats Panel */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 shrink-0">
                            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between">
                                <div>
                                    <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Contribuintes Ativos</p>
                                    <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight tabular-nums mt-1">{campaignStats.total}</h3>
                                </div>
                                <div className="w-11 h-11 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/60 dark:border-indigo-800/50 text-indigo-600 dark:text-indigo-400 rounded-xl flex items-center justify-center"><Users size={20}/></div>
                            </div>
                            
                            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between">
                                <div>
                                    <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Total Prometido</p>
                                    <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight tabular-nums mt-1">R$ {campaignStats.prometido.toFixed(2)}</h3>
                                </div>
                                <div className="w-11 h-11 bg-blue-50 dark:bg-blue-950/60 border border-blue-200/60 dark:border-blue-800/50 text-blue-600 dark:text-blue-400 rounded-xl flex items-center justify-center"><DollarSign size={20}/></div>
                            </div>
                            
                            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between">
                                <div>
                                    <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Total Arrecadado</p>
                                    <h3 className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight tabular-nums mt-1">R$ {campaignStats.pago.toFixed(2)}</h3>
                                </div>
                                <div className="w-11 h-11 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/60 dark:border-emerald-800/50 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center"><Activity size={20}/></div>
                            </div>
                            
                            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between">
                                <div>
                                    <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Taxa de Adimplência</p>
                                    <h3 className="text-2xl sm:text-3xl font-black text-purple-600 dark:text-purple-400 tracking-tight tabular-nums mt-1">{campaignStats.adimplencia}%</h3>
                                </div>
                                <div className="w-11 h-11 bg-purple-50 dark:bg-purple-950/60 border border-purple-200/60 dark:border-purple-800/50 text-purple-600 dark:text-purple-400 rounded-xl flex items-center justify-center"><CheckCircle size={20}/></div>
                            </div>
                        </div>

                        {/* Control actions & Campaign selector */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 shrink-0">
                            <div className="lg:col-span-1 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between">
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Campanha Ativa</label>
                                    <select 
                                        value={selectedCampaign} 
                                        onChange={e => setSelectedCampaign(e.target.value)} 
                                        className="w-full h-11 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 text-sm font-bold text-slate-800 dark:text-slate-100 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 cursor-pointer"
                                    >
                                        {campaigns.length === 0 && <option value="">Nenhum carnê no sistema</option>}
                                        {campaigns.map((c, idx) => (
                                            <option key={idx} value={c}>{c}</option>
                                        ))}
                                    </select>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-2.5 font-medium">Toque nos quadradinhos da matriz para registrar as contribuições mensais.</p>
                                </div>
                                <div className="mt-4 pt-4 border-t border-slate-200/80 dark:border-slate-800 flex gap-2">
                                    <Button onClick={() => openModal('carne_novo')} variant="secondary" className="w-full text-xs py-2.5 cursor-pointer">
                                        <Plus size={14}/> Criar Carnê Unitário
                                    </Button>
                                </div>
                            </div>

                            {/* Inscrição em Lote Wizard (Bulk Creator) */}
                            <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-indigo-200/80 dark:border-indigo-900/60 shadow-xs flex flex-col justify-between">
                                <div>
                                    <div className="flex justify-between items-start mb-4">
                                        <div>
                                            <h4 className="font-bold text-slate-900 dark:text-white text-sm uppercase tracking-wider flex items-center gap-1.5"><Sparkles size={15} className="text-indigo-500"/> Assistente de Inscrição em Massa</h4>
                                            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">Cadastre vários contribuintes no Carnê de Missões de uma vez só.</p>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
                                        <div className="md:col-span-2">
                                            <label className="block text-[10px] font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider mb-1">Título do Lote</label>
                                            <input 
                                                type="text" 
                                                value={bulkCampaignTitle} 
                                                onChange={e => setBulkCampaignTitle(e.target.value.toUpperCase())} 
                                                className="w-full h-10 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 outline-none uppercase"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Valor Parcela (R$)</label>
                                            <input 
                                                type="number" 
                                                value={bulkValue} 
                                                onChange={e => setBulkValue(parseFloat(e.target.value) || 0)} 
                                                className="w-full h-10 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 text-xs font-semibold tabular-nums text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Primeiro Venc.</label>
                                            <input 
                                                type="date" 
                                                value={bulkFirstDue} 
                                                onChange={e => setBulkFirstDue(e.target.value)} 
                                                className="w-full h-10 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 text-xs font-semibold tabular-nums text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none"
                                            />
                                        </div>
                                    </div>

                                    {/* Member selection checkboard */}
                                    <div className="bg-slate-50 dark:bg-slate-800/50 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
                                        <div className="flex justify-between items-center mb-2">
                                            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tabular-nums">{filteredEligibleMembers.length} membros elegíveis</span>
                                            <div className="flex gap-2 items-center">
                                                <button 
                                                    type="button"
                                                    onClick={() => setBulkSelectedMembers(membersEligibleForBulk.map(m=>m.id))} 
                                                    className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline uppercase cursor-pointer"
                                                >
                                                    Marcar Todos
                                                </button>
                                                <span className="text-slate-300 dark:text-slate-600">|</span>
                                                <button 
                                                    type="button"
                                                    onClick={() => setBulkSelectedMembers([])} 
                                                    className="text-[10px] font-bold text-slate-500 dark:text-slate-400 hover:underline uppercase cursor-pointer"
                                                >
                                                    Limpar
                                                </button>
                                            </div>
                                        </div>
                                        <input 
                                            type="text" 
                                            placeholder="Buscar membros..." 
                                            value={bulkSearch} 
                                            onChange={e => setBulkSearch(e.target.value)} 
                                            className="w-full h-9 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 text-xs text-slate-800 dark:text-slate-100 mb-2.5 outline-none focus:border-indigo-500 uppercase font-semibold"
                                        />
                                        <div className="max-h-28 overflow-y-auto custom-scrollbar grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 pr-1">
                                            {filteredEligibleMembers.map(m => {
                                                const isSelected = bulkSelectedMembers.includes(m.id);
                                                return (
                                                    <button 
                                                        key={m.id} 
                                                        type="button"
                                                        onClick={() => {
                                                            if (isSelected) setBulkSelectedMembers(bulkSelectedMembers.filter(id => id !== m.id));
                                                            else setBulkSelectedMembers([...bulkSelectedMembers, m.id]);
                                                        }}
                                                        className={`p-2 rounded-lg border text-left text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${isSelected ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                                                    >
                                                        <span className="truncate pr-1">{m.nome}</span>
                                                        <span className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${isSelected ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-300 dark:border-slate-600'}`}>
                                                            {isSelected && <Check size={10} strokeWidth={3.5}/>}
                                                        </span>
                                                    </button>
                                                );
                                            })}
                                            {filteredEligibleMembers.length === 0 && (
                                                <p className="text-xs text-slate-400 italic col-span-full text-center py-2">Nenhum membro ativo restante.</p>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="mt-4 pt-3 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap justify-between items-center gap-3">
                                    <span className="text-xs font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                                        {bulkSelectedMembers.length} membros selecionados • Total: R$ {(bulkSelectedMembers.length * bulkValue * bulkInstallments).toFixed(2)}
                                    </span>
                                    <Button 
                                        onClick={handleBulkCreateCarnes} 
                                        disabled={isBulkCreating || bulkSelectedMembers.length === 0} 
                                        variant="primary" 
                                        className="text-xs py-2.5 px-5 bg-indigo-600 hover:bg-indigo-700 select-none shadow-xs text-white font-bold cursor-pointer"
                                    >
                                        {isBulkCreating ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />} Gerar Carnês em Lote
                                    </Button>
                                </div>
                            </div>
                        </div>

                        {/* Interactive Matrix Grid (The Showpiece) */}
                        <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden flex flex-col">
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4 shrink-0">
                                <div>
                                    <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white flex items-center gap-2">
                                        <Globe size={18} className="text-indigo-500" /> Matriz do Carnê de Missões
                                    </h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Mapa anual de recolhimento de parcelas e votos missionários.</p>
                                </div>
                                <div className="flex flex-wrap gap-2 text-[10px] font-bold uppercase">
                                    <span className="flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 px-2.5 py-1 rounded-md border border-emerald-200 dark:border-emerald-800/70">
                                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Pago
                                    </span>
                                    <span className="flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 px-2.5 py-1 rounded-md border border-rose-200 dark:border-rose-800/70">
                                        <span className="w-2 h-2 rounded-full bg-rose-500"></span> Atrasado
                                    </span>
                                    <span className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700">
                                        <span className="w-2 h-2 rounded-full bg-slate-400"></span> Pendente
                                    </span>
                                </div>
                            </div>

                            <div className="flex-1 overflow-x-auto custom-scrollbar">
                                <table className="w-full text-left border-collapse min-w-[1000px]">
                                    <thead>
                                        <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 text-[11px] uppercase font-bold tracking-wider">
                                            <th className="py-3 px-4">Contribuinte / Membro</th>
                                            {["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"].map((label, idx) => (
                                                <th key={idx} className="py-3 px-1 text-center w-[60px]">{label}</th>
                                            ))}
                                            <th className="py-3 px-2 text-center w-[100px]">Arrecadado</th>
                                            <th className="py-3 px-4 text-right">Ações</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                                        {campaignCarnes.map((carne) => {
                                            const memberObj = db.membros.find(m => m.id === carne.membro_id) || { id: carne.membro_id, nome: 'Não localizado', telefone: '' };
                                            
                                            // Calculate paid / total for this booklet
                                            const totalPromisedLine = parseFloat(carne.valor_total) || 0;
                                            const paidCountLine = (carne.parcelas || [])
                                                .filter(p => p.status === 'pago')
                                                .reduce((acc, p) => acc + (parseFloat(p.valor) || 0), 0);
                                                
                                            const progressPct = totalPromisedLine > 0 ? Math.round((paidCountLine / totalPromisedLine) * 100) : 0;

                                            return (
                                                <tr key={carne.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors group">
                                                    <td className="py-3.5 px-4">
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/70 dark:border-indigo-800/60 flex items-center justify-center font-bold text-xs text-indigo-700 dark:text-indigo-300 shrink-0">
                                                                {memberObj.nome ? memberObj.nome.substring(0, 2).toUpperCase() : 'M'}
                                                            </div>
                                                            <div>
                                                                <p className="font-bold text-slate-900 dark:text-slate-100 leading-snug">{memberObj.nome}</p>
                                                                <p className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">{carne.titulo}</p>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    
                                                    {/* Month Matrix Cells */}
                                                    {Array.from({ length: 12 }).map((_, mIdx) => {
                                                        const p = pLineForMonth(carne, mIdx);
                                                        if (!p) {
                                                            return (
                                                                <td key={mIdx} className="py-3 text-center text-slate-300 dark:text-slate-600">
                                                                    <span className="text-[10px] font-bold">—</span>
                                                                </td>
                                                            );
                                                        }

                                                        const isPago = p.status === 'pago';
                                                        const isAtrasado = !isPago && p.vencimento < new Date().toISOString().split('T')[0];

                                                        return (
                                                            <td key={mIdx} className="py-3 px-1 text-center">
                                                                <button 
                                                                    type="button"
                                                                    onClick={() => handleToggleInstallment(carne, p)}
                                                                    title={`Parcela ${p.numero} - Vencimento: ${formatDateLocal(p.vencimento)} - clique para alternar status`}
                                                                    className={`w-11 h-8 rounded-lg font-bold text-[9px] tabular-nums flex flex-col items-center justify-center transition-all border outline-none cursor-pointer ${
                                                                        isPago 
                                                                            ? 'bg-emerald-600 border-emerald-700 text-white hover:bg-emerald-700' 
                                                                            : isAtrasado 
                                                                                ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950' 
                                                                                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                                                                    }`}
                                                                >
                                                                    <span>M{mIdx + 1}</span>
                                                                    <span className="text-[8px] font-bold opacity-90">R${Math.round(p.valor)}</span>
                                                                </button>
                                                            </td>
                                                        );
                                                    })}

                                                    <td className="py-3.5 px-2 text-center tabular-nums">
                                                        <div className="inline-flex flex-col items-center">
                                                            <span className="font-bold text-slate-900 dark:text-slate-100">R$ {paidCountLine}</span>
                                                            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold">({progressPct}%)</span>
                                                        </div>
                                                    </td>

                                                    <td className="py-3.5 px-4 text-right">
                                                        <div className="flex justify-end gap-1.5 shrink-0">
                                                            <button 
                                                                type="button"
                                                                onClick={() => {
                                                                    setPrintData({ 
                                                                        igreja: db.igreja, 
                                                                        carne: carne, 
                                                                        membro: db.membros.find(m => m.id === carne.membro_id) || memberObj 
                                                                    }); 
                                                                    setPrintMode('carne_print'); 
                                                                    setPreviewOpen(true);
                                                                }}
                                                                className="py-1.5 px-2.5 text-[10px] font-bold uppercase text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-950 rounded-lg transition-all border border-indigo-200/70 dark:border-indigo-800/60 flex items-center gap-1 cursor-pointer"
                                                                title="Imprimir Carnê"
                                                            >
                                                                <PrintIcon size={12}/> Carnê
                                                            </button>
                                                            
                                                            <button 
                                                                type="button"
                                                                onClick={() => handleSendReminder(memberObj, carne, nextPendingInstallment(carne))}
                                                                className="py-1.5 px-2.5 text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-950 rounded-lg transition-all border border-emerald-200/70 dark:border-emerald-800/60 flex items-center gap-1 cursor-pointer"
                                                                title="Contatar Prazos no WhatsApp"
                                                            >
                                                                <MessageCircle size={12}/> Cobrar
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                        {campaignCarnes.length === 0 && (
                                            <tr>
                                                <td colSpan={15} className="py-12 text-center text-slate-500 dark:text-slate-400 italic">
                                                    Nenhum contribuinte vinculado a esta campanha. Use o assistente acima para criar o lote de Missões.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}
                
                {/* --- ABA AGENDA, TAREFAS E WHATSAPP --- */}
                {tab === 7 && (
                    <div className="h-full flex flex-col gap-4">
                        <div className="flex flex-wrap justify-between items-center gap-3 bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                            <div className="flex flex-wrap gap-1 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                                <button onClick={()=>setSubTab('eventos')} className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${subTab==='eventos'?'bg-indigo-600 text-white shadow-xs':'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700/70'}`}>Eventos</button>
                                <button onClick={()=>setSubTab('tarefas')} className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${subTab==='tarefas'?'bg-indigo-600 text-white shadow-xs':'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700/70'}`}>Tarefas & Escalas</button>
                                <button onClick={()=>setSubTab('whatsapp')} className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${subTab==='whatsapp'?'bg-indigo-600 text-white shadow-xs':'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700/70'}`}>Disparo WhatsApp</button>
                            </div>
                            <Button onClick={() => openModal('missoes_agenda')} variant="primary" className="py-2 px-4 text-xs shadow-xs"><Plus size={16}/> Novo Registo</Button>
                        </div>

                        <div className="flex-1 overflow-hidden">
                            {subTab === 'eventos' && (
                                <GenericTable 
                                    title="Eventos Missionários" 
                                    type="missoes_agenda" 
                                    data={eventosList} 
                                    columns={[
                                        {header:'Evento', key:'titulo', render: r => <div><span className="font-bold text-slate-900 dark:text-white">{r.titulo}</span><div className="text-[11px] text-slate-500 dark:text-slate-400">{r.descricao}</div></div>}, 
                                        {header:'Data', key:'data', render: d=> <span className="font-medium text-slate-700 dark:text-slate-300 tabular-nums">{formatDateLocal(d.data)} às {d.hora || '--:--'}</span>}, 
                                        {header:'Status', key:'status', render: r => <span className="text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700 px-2.5 py-1 rounded-lg">{r.status || 'Agendado'}</span>}
                                    ]} 
                                    customActions={(row) => (
                                        <button onClick={() => handleNotifyEquipe(row)} className="p-2 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/70 dark:border-emerald-800/60 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-600 hover:text-white rounded-xl transition-all" title="Notificar Equipe via WhatsApp"><MessageCircle size={17}/></button>
                                    )}
                                />
                            )}
                            
                            {subTab === 'tarefas' && (
                                <div className="h-full flex flex-col">
                                    <div className="flex items-center justify-end gap-3 mb-3">
                                        <div className="bg-slate-100 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60 p-1 rounded-xl flex gap-1">
                                            <button onClick={() => setViewModeKanban('lista')} className={`p-2 rounded-lg transition-all ${viewModeKanban === 'lista' ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`} title="Modo Lista"><List size={16}/></button>
                                            <button onClick={() => setViewModeKanban('kanban')} className={`p-2 rounded-lg transition-all ${viewModeKanban === 'kanban' ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`} title="Modo Kanban"><LayoutTemplate size={16}/></button>
                                        </div>
                                    </div>
                                    
                                    {viewModeKanban === 'lista' ? (
                                        <GenericTable
                                            title=""
                                            type="missoes_agenda"
                                            data={tarefasList}
                                            columns={[
                                                {header:'Descrição', key:'titulo', render: t => <span className="font-semibold text-slate-900 dark:text-white">{t.titulo}</span>},
                                                {header:'Tipo', key:'tipo', render: c => <span className="text-[11px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/60 px-2.5 py-0.5 rounded-lg">{c.tipo}</span>},
                                                {header:'Equipe', key:'equipe', render: t => (
                                                    <div className="flex -space-x-2">
                                                        {(t.equipe || []).slice(0, 4).map((m, i) => (
                                                            <div key={i} className="w-7 h-7 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-[10px] font-bold text-slate-700 dark:text-slate-200" title={`${m.nome} - ${m.funcao_escala}`}>{m.nome ? m.nome.charAt(0) : '?'}</div>
                                                        ))}
                                                        {(t.equipe || []).length > 4 && <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 flex items-center justify-center text-[10px] font-bold text-slate-600 dark:text-slate-300 tabular-nums">+{t.equipe.length-4}</div>}
                                                        {(!t.equipe || t.equipe.length === 0) && <span className="text-xs text-slate-400">-</span>}
                                                    </div>
                                                )},
                                                {header:'Data', key:'data', render: d => <span className="tabular-nums text-slate-700 dark:text-slate-300">{formatDateLocal(d.data)}</span>},
                                                {header:'Status', key:'status', render: t => <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">{t.status}</span>}
                                            ]}
                                            customActions={(item) => (
                                                <button onClick={() => handleNotifyEquipe(item)} className="p-2 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/70 dark:border-emerald-800/60 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-600 hover:text-white rounded-xl transition-all" title="Notificar Equipe via WhatsApp"><MessageCircle size={17}/></button>
                                            )}
                                        />
                                    ) : (
                                        <div className="flex-1 flex gap-5 overflow-x-auto custom-scrollbar pb-2 pt-1 items-start h-[calc(100vh-250px)]">
                                            {kanbanColumns.map(col => {
                                                const ColIcon = col.icon;
                                                const colTasks = tarefasList.filter(t => t.status === col.id);
                                                return (
                                                    <div key={col.id} className={`w-[340px] shrink-0 h-full flex flex-col rounded-2xl border ${col.colBg}`} onDragOver={handleDragOverMissoes} onDrop={(e) => handleDropMissoes(e, col.id)}>
                                                        <div className={`px-4 py-3.5 border-b flex justify-between items-center rounded-t-2xl ${col.headerBg}`}>
                                                            <h4 className={`font-bold flex items-center gap-2 tracking-tight text-sm ${col.titleText}`}><ColIcon size={16} className={col.iconText}/> {col.label}</h4>
                                                            <span className={`text-xs font-bold px-2.5 py-0.5 rounded-lg tabular-nums ${col.badge}`}>{colTasks.length}</span>
                                                        </div>
                                                        <div className="p-3.5 flex-1 overflow-y-auto custom-scrollbar space-y-3">
                                                            {colTasks.map(task => (
                                                                <div key={task.id} draggable onDragStart={(e) => handleDragStartMissoes(e, task.id)} className={`bg-white dark:bg-slate-900 p-4 rounded-xl shadow-xs border border-slate-200/80 dark:border-slate-800 cursor-grab active:cursor-grabbing hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group relative overflow-hidden ${col.cardBorderHover}`}>
                                                                    <div className={`h-1 w-full absolute top-0 left-0 ${col.accentBar}`}></div>
                                                                    <div className="flex justify-between items-start mb-2.5 pt-1">
                                                                        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{task.tipo}</span>
                                                                        <div className="flex gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                                                                            <button onClick={() => handleNotifyEquipe(task)} className="text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 p-1.5 rounded-lg transition-colors" title="Notificar Equipe"><MessageCircle size={15}/></button>
                                                                            <button onClick={() => openModal('missoes_agenda', task)} className="text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 p-1.5 rounded-lg transition-colors" title="Editar"><Edit size={15}/></button>
                                                                            <button onClick={() => deleteItem('missoes_agenda', task.id)} className="text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 p-1.5 rounded-lg transition-colors" title="Excluir"><Trash2 size={15}/></button>
                                                                        </div>
                                                                    </div>
                                                                    <h5 className="font-bold text-slate-900 dark:text-white text-sm mb-1.5 leading-snug">{task.titulo}</h5>
                                                                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 line-clamp-2">{task.descricao}</p>
                                                                    <div className="flex justify-between items-center pt-2.5 border-t border-slate-100 dark:border-slate-800">
                                                                        <div className="flex -space-x-2">
                                                                            {(task.equipe || []).slice(0, 3).map((m, i) => (
                                                                                <div key={i} className={`w-7 h-7 rounded-full border-2 border-white dark:border-slate-900 flex items-center justify-center text-[10px] font-bold ${col.avatarBg}`} title={`${m.nome} - ${m.funcao_escala}`}>{m.nome ? m.nome.charAt(0) : '?'}</div>
                                                                            ))}
                                                                            {(task.equipe || []).length > 3 && <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 border-2 border-white dark:border-slate-900 flex items-center justify-center text-[10px] font-bold text-slate-600 dark:text-slate-300 tabular-nums">+{task.equipe.length-3}</div>}
                                                                        </div>
                                                                        <div className="flex items-center gap-2">
                                                                            {task.data && <span className={`text-[11px] font-semibold flex items-center gap-1 px-2 py-0.5 rounded-lg border tabular-nums ${new Date(task.data) < new Date() && task.status !== 'Concluido' ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400' : 'bg-slate-50 dark:bg-slate-800 border-slate-200/70 dark:border-slate-700 text-slate-600 dark:text-slate-300'}`}><Calendar size={12}/> {formatDateLocal(task.data)}</span>}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            ))}
                                                            {colTasks.length === 0 && (
                                                                <div className="h-28 border-2 border-dashed border-slate-300/70 dark:border-slate-700 rounded-xl flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 gap-1.5">
                                                                    <Move size={18} className="opacity-60"/>
                                                                    <span className="text-[11px] font-semibold">Arraste e solte aqui</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            )}

                            {subTab === 'whatsapp' && (
                                <div className="h-full grid grid-cols-1 lg:grid-cols-3 gap-5 overflow-hidden">
                                     <div className="lg:col-span-1 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col h-full overflow-hidden">
                                         <h3 className="font-bold text-base text-slate-900 dark:text-white mb-3.5 flex items-center gap-2"><Users size={18} className="text-indigo-600 dark:text-indigo-400"/> Lista de Contatos</h3>
                                         <input type="text" placeholder="Buscar contato..." value={searchTerm} onChange={e=>setSearchTerm(((e.target.value || "").toUpperCase() || "").toUpperCase())} className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none mb-3.5 uppercase"/>
                                         
                                         <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2 pr-1">
                                            {filteredContacts.map((c, i) => {
                                                const contactKey = c.id || c.telefone;
                                                const isSelected = selectedContacts.includes(contactKey);
                                                return (
                                                    <label key={i} className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-colors ${isSelected ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-300 dark:border-indigo-700' : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'}`}>
                                                        <div className="min-w-0 pr-2">
                                                            <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">{c.nome}</p>
                                                            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">{c.source} · {c.telefone}</p>
                                                        </div>
                                                        <input type="checkbox" className="hidden" checked={isSelected} onChange={(e) => {
                                                            if (e.target.checked) setSelectedContacts([...selectedContacts, contactKey]);
                                                            else setSelectedContacts(selectedContacts.filter(x => x !== contactKey));
                                                        }} />
                                                        <div className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${isSelected ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-300 dark:border-slate-600'}`}>
                                                            {isSelected && <Check size={13}/>}
                                                        </div>
                                                    </label>
                                                );
                                            })}
                                         </div>
                                         
                                         <div className="mt-4 pt-4 border-t border-slate-200/80 dark:border-slate-800">
                                             <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">Adicionar Contato Avulso</p>
                                             <div className="flex gap-2">
                                                 <input type="text" placeholder="Nome" value={newExtName} onChange={e=>setNewExtName(((e.target.value || "").toUpperCase() || "").toUpperCase())} className="w-1/2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-indigo-500 outline-none uppercase"/>
                                                 <input type="text" placeholder="Telefone" value={newExtPhone} onChange={e=>setNewExtPhone(((e.target.value || "").toUpperCase() || "").toUpperCase())} className="w-1/2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-indigo-500 outline-none tabular-nums uppercase"/>
                                             </div>
                                             <Button onClick={handleAddExternal} variant="secondary" className="w-full mt-2.5 text-xs py-2"><Plus size={14}/> Adicionar</Button>
                                         </div>
                                     </div>

                                     <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col h-full overflow-y-auto">
                                         <div className="mb-4">
                                             <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2 mb-2"><MessageCircle size={18} className="text-emerald-600 dark:text-emerald-400"/> Disparo de Mensagens</h3>
                                             <p className="text-xs text-slate-500 dark:text-slate-400 mb-3.5">Escreva a mensagem ou selecione um template. Use <strong className="text-indigo-600 dark:text-indigo-400">{`{nome}`}</strong> para personalizar com o nome do destinatário.</p>
                                             <div className="flex flex-wrap gap-2">
                                                 <button onClick={()=>setMsgTemplate("Olá {nome}, a Paz do Senhor! Lembramos do nosso evento missionário que acontecerá em breve. Contamos com sua presença! 🙏")} className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:border-emerald-300 dark:hover:border-emerald-700 text-xs font-semibold text-slate-700 dark:text-slate-200 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap">Lembrete de Evento</button>
                                                 <button onClick={()=>setMsgTemplate("A Paz do Senhor, {nome}! Você está escalado para a nossa próxima missão. Confirme sua presença assim que possível. Deus abençoe! 🛡️")} className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:border-emerald-300 dark:hover:border-emerald-700 text-xs font-semibold text-slate-700 dark:text-slate-200 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap">Escala Missionária</button>
                                                 <button onClick={()=>setMsgTemplate("Querido parceiro(a) {nome}, muito obrigado por contribuir com Missões este mês! O seu apoio leva a palavra aos confins da Terra. 🌍")} className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:border-emerald-300 dark:hover:border-emerald-700 text-xs font-semibold text-slate-700 dark:text-slate-200 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap">Agradecimento</button>
                                             </div>
                                         </div>
                                         <div className="flex-1 flex flex-col">
                                             <textarea className="flex-1 min-h-[160px] w-full bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl p-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none resize-none mb-3.5 uppercase" value={msgTemplate} onChange={e => setMsgTemplate(((e.target.value || "").toUpperCase() || "").toUpperCase())} placeholder="Digite sua mensagem aqui... Use {nome} para personalizar."></textarea>
                                             <div className="flex flex-col sm:flex-row gap-2.5 mb-4">
                                                 <Button onClick={async () => { if (!msgTemplate) return addToast("Digite uma mensagem primeiro.", "warning"); setLoadingAi(true); addToast("✨ A processar com IA...", "info"); const result = await callGeminiAI(`Melhore a seguinte mensagem de WhatsApp missionária. Estilo: Encorajador e Espiritual. Mantenha a variável {nome}. Remova aspas. Mensagem original: "${msgTemplate}"`); setMsgTemplate(result.replace(/^"|"$/g, '').trim()); setLoadingAi(false); addToast("✨ Mensagem aprimorada!", "success"); }} disabled={loadingAi} variant="ghost" className="text-xs bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 py-2.5 flex-1">
                                                     {loadingAi ? <Loader2 size={15} className="animate-spin"/> : <Sparkles size={15}/>} IA Encorajador
                                                 </Button>
                                                 <Button onClick={async () => { if (!msgTemplate) return addToast("Digite uma mensagem primeiro.", "warning"); setLoadingAi(true); addToast("✨ A processar com IA...", "info"); const result = await callGeminiAI(`Melhore a seguinte mensagem de WhatsApp missionária. Estilo: Formal e Informativo. Mantenha a variável {nome}. Remova aspas. Mensagem original: "${msgTemplate}"`); setMsgTemplate(result.replace(/^"|"$/g, '').trim()); setLoadingAi(false); addToast("✨ Mensagem aprimorada!", "success"); }} disabled={loadingAi} variant="ghost" className="text-xs bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 py-2.5 flex-1">
                                                     {loadingAi ? <Loader2 size={15} className="animate-spin"/> : <Sparkles size={15}/>} IA Formal
                                                 </Button>
                                             </div>
                                             <div className="bg-emerald-50/80 dark:bg-emerald-950/40 p-4 rounded-xl border border-emerald-200/70 dark:border-emerald-800/60 flex flex-wrap items-center justify-between gap-3">
                                                 <div>
                                                    <p className="text-xs text-emerald-900 dark:text-emerald-200 font-bold mb-0.5 tabular-nums">{selectedContacts.length} contatos selecionados</p>
                                                    <p className="text-[11px] text-emerald-700 dark:text-emerald-400">O sistema abrirá janelas do WhatsApp Web com a mensagem pronta.</p>
                                                 </div>
                                                 <Button onClick={() => {
                                                     if(selectedContacts.length === 0) return appAlert("Selecione pelo menos um contato.", "warning");
                                                     if(!msgTemplate) return appAlert("Digite a mensagem.", "warning");
                                                     selectedContacts.forEach(id => {
                                                         const c = allContacts.find(x => x.id === id || x.telefone === id);
                                                         if (c && c.telefone) {
                                                             const text = encodeURIComponent(msgTemplate.replace('{nome}', c.nome.split(' ')[0]));
                                                             const num = c.telefone.replace(/\D/g, '');
                                                             window.open(`https://wa.me/${num}?text=${text}`, '_blank');
                                                         }
                                                     });
                                                 }} variant="success" className="px-6 py-2.5 shadow-xs"><Send size={16}/> Disparar</Button>
                                             </div>
                                         </div>
                                     </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* MODAL DETALHE DO MISSIONÁRIO */}
            {selectedMissionarioProf && createPortal(
                <div 
                    onClick={() => setSelectedMissionarioProf(null)}
                    className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-[99999] animate-entrance no-print"
                >
                    <div 
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col pointer-events-auto"
                    >
                        
                        {/* Header do Perfil */}
                        <div className="px-6 py-4 border-b border-slate-200/80 dark:border-slate-800 flex justify-between items-center bg-slate-50/70 dark:bg-slate-800/50">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/70 dark:border-indigo-800/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                                    <Globe size={20} />
                                </div>
                                <div>
                                    <h3 className="font-bold text-slate-900 dark:text-white text-base">Perfil do Missionário</h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">Base de Missões GIPP</p>
                                </div>
                            </div>
                            <button onClick={() => setSelectedMissionarioProf(null)} className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                                <X size={18} />
                            </button>
                        </div>

                        {/* Conteúdo do Perfil */}
                        <div className="p-6 flex-1 overflow-y-auto custom-scrollbar space-y-5">
                            
                            {/* Bloco 1: Identificação de Nome/Foto/Status */}
                            <div className="flex flex-col md:flex-row gap-5 items-center md:items-start bg-slate-50/80 dark:bg-slate-800/50 p-5 rounded-xl border border-slate-200/70 dark:border-slate-800">
                                <div className="w-24 h-24 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 overflow-hidden shadow-xs flex items-center justify-center shrink-0">
                                    {selectedMissionarioProf.foto ? (
                                        <img src={selectedMissionarioProf.foto} alt={selectedMissionarioProf.nome || 'Foto do missionário'} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                                    ) : (
                                        <User size={40} className="text-slate-300 dark:text-slate-600" />
                                    )}
                                </div>
                                <div className="flex-1 text-center md:text-left space-y-1.5">
                                    <div className="flex flex-col md:flex-row md:items-center gap-2">
                                        <h4 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">{selectedMissionarioProf.nome}</h4>
                                        <span className={`text-xs font-semibold ${
                                            selectedMissionarioProf.status === 'No Campo' ? 'text-emerald-600 dark:text-emerald-400' :
                                            selectedMissionarioProf.status === 'Preparação' ? 'text-amber-600 dark:text-amber-400' :
                                            selectedMissionarioProf.status === 'Licenciado' ? 'text-blue-600 dark:text-blue-400' :
                                            'text-slate-500 dark:text-slate-400'
                                        }`}>
                                            · {selectedMissionarioProf.status || 'No Campo'}
                                        </span>
                                    </div>
                                    <p className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold flex items-center justify-center md:justify-start gap-1.5">
                                        <Globe size={14} /> Campo: {selectedMissionarioProf.campo}
                                    </p>
                                    <p className="text-xs text-slate-600 dark:text-slate-300">
                                        <strong className="text-slate-800 dark:text-slate-100">Agência Vinculada:</strong> {selectedMissionarioProf.agencia || '-- Envio Direto --'}
                                    </p>
                                    {selectedMissionarioProf.projeto_nome && (
                                        <p className="text-xs text-slate-600 dark:text-slate-300">
                                            <strong className="text-slate-800 dark:text-slate-100">Projeto:</strong> {selectedMissionarioProf.projeto_nome}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* Bloco 2: Dados Pessoais / Envio */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-3 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 text-left">
                                    <h5 className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 pb-2"><Info size={14} className="text-slate-400" /> Detalhes Pessoais</h5>
                                    <ul className="text-xs space-y-2 text-slate-600 dark:text-slate-300 tabular-nums">
                                        <li><strong className="text-slate-800 dark:text-slate-100">Nascimento:</strong> {selectedMissionarioProf.nascimento ? formatDateLocal(selectedMissionarioProf.nascimento) : '--'}</li>
                                        <li><strong className="text-slate-800 dark:text-slate-100">CPF:</strong> {selectedMissionarioProf.cpf || '--'}</li>
                                        <li><strong className="text-slate-800 dark:text-slate-100">Estado Civil:</strong> {selectedMissionarioProf.estado_civil || '--'}</li>
                                        {selectedMissionarioProf.conjuge_nome && (
                                            <li><strong className="text-slate-800 dark:text-slate-100">Cônjuge:</strong> {selectedMissionarioProf.conjuge_nome}</li>
                                        )}
                                    </ul>
                                </div>

                                <div className="space-y-3 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 text-left">
                                    <h5 className="text-xs font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 pb-2"><Calendar size={14} /> Período & Envio</h5>
                                    <ul className="text-xs space-y-2 text-slate-600 dark:text-slate-300 tabular-nums">
                                        <li><strong className="text-slate-800 dark:text-slate-100">Data de Envio:</strong> {selectedMissionarioProf.data_envio ? formatDateLocal(selectedMissionarioProf.data_envio) : '--/--/----'}</li>
                                        <li><strong className="text-slate-800 dark:text-slate-100">Retorno Previsto:</strong> {selectedMissionarioProf.data_retorno_previsto ? formatDateLocal(selectedMissionarioProf.data_retorno_previsto) : '--/--/----'}</li>
                                        <li><strong className="text-slate-800 dark:text-slate-100">WhatsApp / Tel:</strong> {selectedMissionarioProf.telefone || 'Sem contato cadastrado'}</li>
                                        <li><strong className="text-slate-800 dark:text-slate-100">E-mail:</strong> {selectedMissionarioProf.email || 'Não informado'}</li>
                                    </ul>
                                </div>
                            </div>

                            {/* Bloco 3: Suporte & Necessidades financeiras */}
                            <div className="bg-indigo-50/50 dark:bg-indigo-950/30 p-5 rounded-xl border border-indigo-200/70 dark:border-indigo-800/50 text-left space-y-3">
                                <h5 className="text-xs font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5"><Heart size={14} /> Sustento e Parceria</h5>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200/70 dark:border-slate-800">
                                        <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold block">Alvo Mensal Necessário</span>
                                        <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400 tabular-nums">{selectedMissionarioProf.valor_sustento ? `R$ ${parseFloat(selectedMissionarioProf.valor_sustento).toFixed(2)}` : 'Não definido'}</span>
                                    </div>
                                    <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200/70 dark:border-slate-800">
                                        <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold block">Apoio Solicitado</span>
                                        <span className="text-sm font-bold text-slate-800 dark:text-slate-100 block mt-1">{selectedMissionarioProf.tipo_apoio_requerido || 'Oração e Finanças'}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Bloco 4: Desafios e Oração */}
                            {selectedMissionarioProf.descricao_campo && (
                                <div className="bg-amber-50/50 dark:bg-amber-950/30 p-5 rounded-xl border border-amber-200/70 dark:border-amber-800/50 text-left space-y-2">
                                    <h5 className="text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5"><Gift size={14} /> Clamor do Campo e Desafios</h5>
                                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed italic whitespace-pre-line bg-white/80 dark:bg-slate-900/70 p-4 rounded-xl border border-amber-200/50 dark:border-amber-800/40">
                                        "{selectedMissionarioProf.descricao_campo}"
                                    </p>
                                </div>
                            )}

                        </div>

                        {/* Footer Modulado */}
                        <div className="px-6 py-4 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex justify-between gap-3">
                            <Button variant="ghost" onClick={() => window.print()} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs gap-1.5 py-2 px-4">
                                <Printer size={14} /> Imprimir Ficha
                            </Button>
                            <Button variant="primary" onClick={() => setSelectedMissionarioProf(null)} className="px-5 py-2 text-xs shadow-xs">
                                Fechar Perfil
                            </Button>
                        </div>

                    </div>
                </div>, 
                document.body
            )}

            {/* MODAL DETALHE DA AGÊNCIA */}
            {selectedAgenciaProf && createPortal(
                <div 
                    onClick={() => setSelectedAgenciaProf(null)}
                    className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-[99999] animate-entrance no-print"
                >
                    <div 
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col pointer-events-auto"
                    >
                        
                        {/* Header */}
                        <div className="px-6 py-4 border-b border-slate-200/80 dark:border-slate-800 flex justify-between items-center bg-slate-50/70 dark:bg-slate-800/50">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200/70 dark:border-blue-800/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                                    <Building2 size={20} />
                                </div>
                                <div>
                                    <h3 className="font-bold text-slate-900 dark:text-white text-base">Detalhes da Agência</h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">Instituição de Apoio Missionário</p>
                                </div>
                            </div>
                            <button onClick={() => setSelectedAgenciaProf(null)} className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                                <X size={18} />
                            </button>
                        </div>

                        {/* Conteúdo */}
                        <div className="p-6 flex-1 overflow-y-auto custom-scrollbar space-y-5">
                            
                            {/* Identificação Geral da Agência */}
                            <div className="bg-blue-50/50 dark:bg-blue-950/30 p-5 rounded-xl border border-blue-200/70 dark:border-blue-800/50 text-left space-y-2">
                                <div className="flex flex-wrap justify-between items-start gap-3">
                                    <div>
                                        <h4 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight leading-tight">{selectedAgenciaProf.nome}</h4>
                                        {selectedAgenciaProf.sigla && (
                                            <span className="inline-block mt-1 text-xs font-bold text-blue-700 dark:text-blue-300">
                                                Sigla: {selectedAgenciaProf.sigla}
                                            </span>
                                        )}
                                    </div>
                                    <span className="px-3 py-1 bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 text-xs font-semibold rounded-lg">
                                        {selectedAgenciaProf.tipo_agencia || 'Interdenominacional'}
                                    </span>
                                </div>
                                <p className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                                    <strong className="text-slate-800 dark:text-slate-100">CNPJ / Registro:</strong> {selectedAgenciaProf.cnpj || 'Não cadastrado'}
                                </p>
                            </div>

                            {/* Diretoria & Contato */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-3 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 text-left">
                                    <h5 className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 pb-2"><User size={14} className="text-slate-400" /> Diretoria & Liderança</h5>
                                    <ul className="text-xs space-y-2 text-slate-600 dark:text-slate-300">
                                        <li><strong className="text-slate-800 dark:text-slate-100">Diretor Geral / Responsável:</strong></li>
                                        <li className="font-bold text-sm text-slate-900 dark:text-white">{selectedAgenciaProf.responsavel || '--'}</li>
                                        <li><strong className="text-slate-800 dark:text-slate-100">Endereço Sede:</strong></li>
                                        <li className="text-slate-600 dark:text-slate-300">{selectedAgenciaProf.endereco || 'Não informado'}</li>
                                    </ul>
                                </div>

                                <div className="space-y-3 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 text-left">
                                    <h5 className="text-xs font-bold text-blue-600 dark:text-blue-400 flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 pb-2"><Phone size={14} /> Canais de Contato</h5>
                                    <ul className="text-xs space-y-2 text-slate-600 dark:text-slate-300 tabular-nums">
                                        <li><strong className="text-slate-800 dark:text-slate-100">Telefone Comercial:</strong> {selectedAgenciaProf.contato || '--'}</li>
                                        <li><strong className="text-slate-800 dark:text-slate-100">E-mail Institucional:</strong> {selectedAgenciaProf.email || '--'}</li>
                                        <li><strong className="text-slate-800 dark:text-slate-100">Website / Link:</strong> {selectedAgenciaProf.site ? (
                                            <a href={selectedAgenciaProf.site.startsWith('http') ? selectedAgenciaProf.site : `https://${selectedAgenciaProf.site}`} target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline font-semibold inline-flex items-center gap-1">{selectedAgenciaProf.site} <ExternalLink size={11} /></a>
                                        ) : '--'}</li>
                                    </ul>
                                </div>
                            </div>

                            {/* Escopo de Atuação Geográfica */}
                            <div className="bg-slate-50/80 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200/70 dark:border-slate-800 text-left space-y-2">
                                <h5 className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5"><Globe size={14} /> Atuação Territorial</h5>
                                <p className="text-xs text-slate-700 dark:text-slate-200 font-medium bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200/70 dark:border-slate-700">
                                    {selectedAgenciaProf.paises_atuacao || 'Não informado (Multi-campos)'}
                                </p>
                            </div>

                            {/* Dados de Contribuições e Ofertas */}
                            <div className="bg-emerald-50/50 dark:bg-emerald-950/30 p-5 rounded-xl border border-emerald-200/70 dark:border-emerald-800/50 text-left space-y-3">
                                <h5 className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5"><Wallet size={14} /> Dados Financeiros de Apoio</h5>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-emerald-200/60 dark:border-emerald-800/40">
                                        <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold block">Dados Bancários / Conta</span>
                                        <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 block mt-1.5 break-words whitespace-pre-wrap tabular-nums">{selectedAgenciaProf.banco_info || 'Solicitar com o Diretor'}</span>
                                    </div>
                                    <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-emerald-200/60 dark:border-emerald-800/40">
                                        <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold block">Chave PIX Oficial</span>
                                        <div className="flex items-center justify-between gap-2 mt-1.5">
                                            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 block truncate max-w-[160px] tabular-nums">{selectedAgenciaProf.chave_pix || 'Não cadastrada'}</span>
                                            {selectedAgenciaProf.chave_pix && (
                                                <button onClick={() => { copyToClipboard(selectedAgenciaProf.chave_pix); addToast("Chave PIX copiada!", "success"); }} className="px-2.5 py-1 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-200/70 dark:border-emerald-800/60 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 rounded-lg transition-colors">Copiar</button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Visão de Apoio */}
                            {selectedAgenciaProf.descricao && (
                                <div className="bg-slate-50/80 dark:bg-slate-800/50 p-5 rounded-xl border border-slate-200/70 dark:border-slate-800 text-left space-y-2">
                                    <h5 className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5"><ScrollText size={14} /> Resumo dos Projetos & Visão</h5>
                                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed italic whitespace-pre-line p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/70 dark:border-slate-700">
                                        "{selectedAgenciaProf.descricao}"
                                    </p>
                                </div>
                            )}

                        </div>

                        {/* Footer */}
                        <div className="px-6 py-4 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex justify-end gap-3">
                            <Button variant="primary" onClick={() => setSelectedAgenciaProf(null)} className="px-5 py-2 text-xs shadow-xs">
                                Fechar Detalhes
                            </Button>
                        </div>

                    </div>
                </div>,
                document.body
            )}
        </div>
    );
};


export default ModuleMissoes;
