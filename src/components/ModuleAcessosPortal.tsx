import React, { useState, useEffect, useContext, createContext, useMemo, memo, useRef, isValidElement } from 'react';
import { createPortal } from 'react-dom';
import { appConfirm } from '../utils/appDialogs';
import { 
  LayoutDashboard, Users, Building2, CreditCard, FileText, Settings, 
  LogOut, ChevronDown, ChevronRight, Plus, Edit, Trash2, Printer, 
  Search, Menu, X, DollarSign, BookOpen, Globe, Calendar, UserCheck, 
  CheckCircle, AlertCircle, ArrowUpCircle, ArrowDownCircle, Filter, MapPin, Briefcase, Heart, GraduationCap, Shield, Download,
  ClipboardList, Gift, PieChart as PieChartIcon, Upload, Image as ImageIcon, Database, Save, RefreshCw, Trash,
  Phone, Mail, Code, Info, Share2, Home, FileBadge, Stamp, Wifi, WifiOff, Star, HeartHandshake, Camera,
  CheckSquare, MessageCircle, Send, PlayCircle, Clock, List, Smartphone, User, UserPlus, Video,
  FileSpreadsheet, CheckCheck, Flag, Smile, Copy, Bold, Italic, Type, Activity, Receipt, RotateCcw, Ban, Archive,
  MoreVertical, Bell, Truck, Layers, Lock, ScrollText, Megaphone, Award, FileBarChart, Mic,
  FileCheck, Paperclip, ExternalLink, FileJson, UploadCloud, AlertTriangle, Check, EyeOff, Eye, Tent, Footprints, Zap, ZapOff, Target, Cloud,
  TrendingUp, TrendingDown, PenTool, Book, Droplets, ChevronLeft, Sparkles, Cpu, Palette, Loader2, MessageSquare, Music,
  MousePointer2, Move, Type as TypeIcon, ImagePlus, DownloadCloud, GitBranch, History,
  MonitorPlay, Palette as PaletteIcon, Hash, Printer as PrintIcon, Wallet, Landmark, FileInput, RotateCcw as RestoreIcon,
  LayoutTemplate, MousePointerClick, Image, Baby, HardHat, ShieldCheck, QrCode, UserCircle, Maximize, Minimize,
  Sliders, Newspaper, BookOpenText, IdCard, Key
} from 'lucide-react';

import { 
  getFirestore, collection, doc, addDoc, updateDoc, deleteDoc, 
  setDoc, onSnapshot, query, writeBatch, where, getDocs,
  enableIndexedDbPersistence
} from 'firebase/firestore';

import {
  ChurchContext, Button, FormInput, FormSelect, GenericTable, GenericModal,
  playMenuSound, formatDateLocal
} from '../App';

import { DEFAULT_PORTAL_PERMISSIONS, PORTAL_MODULES } from './ModuleConfiguracoesSistemas';
import { getMemberFuncoesAdm, getMemberPortalAllowedModules } from '../constants/portalPermissions';

const ModuleAcessosPortal = () => {
    const { db, setDoc, doc, dbFirestore, appId, addToast } = useContext(ChurchContext);
    
    const [activeTab, setActiveTab] = useState<'liberacao' | 'monitoramento' | 'regras_funcoes'>('liberacao');
    
    const [selectedMember, setSelectedMember] = useState(null);
    const [newPassword, setNewPassword] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);

    // Personalizações de Acesso
    const [selectedMemberForPerms, setSelectedMemberForPerms] = useState(null);
    const [isPermModalOpen, setIsPermModalOpen] = useState(false);
    const [memberPerms, setMemberPerms] = useState<string[]>([]);

    // Regras por Função Administrativa
    const [selectedRoleForRules, setSelectedRoleForRules] = useState<string>('PASTOR PRESIDENTE');
    const [selectedRolePerms, setSelectedRolePerms] = useState<string[]>([]);
    const [isSavingRolePerms, setIsSavingRolePerms] = useState(false);

    // Carregar permissões da função selecionada
    useEffect(() => {
        const savedPerms = db.igreja?.portal_acessos_funcao?.[selectedRoleForRules];
        if (savedPerms) {
            setSelectedRolePerms(savedPerms);
        } else {
            setSelectedRolePerms(DEFAULT_PORTAL_PERMISSIONS[selectedRoleForRules] || DEFAULT_PORTAL_PERMISSIONS['NENHUMA'] || []);
        }
    }, [selectedRoleForRules, db.igreja?.portal_acessos_funcao]);

    const handleToggleRolePerm = (moduleId: string) => {
        setSelectedRolePerms(prev => 
            prev.includes(moduleId) ? prev.filter(id => id !== moduleId) : [...prev, moduleId]
        );
    };

    const handleSelectAllRolePerms = () => {
        setSelectedRolePerms(PORTAL_MODULES.map(m => m.id));
    };

    const handleClearAllRolePerms = () => {
        setSelectedRolePerms(['portal_home', 'portal_carteirinha']);
    };

    const handleRestoreRoleDefaults = () => {
        const def = DEFAULT_PORTAL_PERMISSIONS[selectedRoleForRules] || DEFAULT_PORTAL_PERMISSIONS['NENHUMA'] || [];
        setSelectedRolePerms(def);
        addToast(`Permissões padrão restauradas para ${selectedRoleForRules}. Clique em Salvar para persistir.`, 'info');
    };

    const handleSaveRolePerms = async () => {
        setIsSavingRolePerms(true);
        try {
            const currentAcessos = db.igreja?.portal_acessos_funcao || {};
            const configRef = doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'settings', 'config');
            const novasConfiguracoes = {
                ...currentAcessos,
                [selectedRoleForRules]: selectedRolePerms
            };
            await updateDoc(configRef, {
                portal_acessos_funcao: novasConfiguracoes
            });
            addToast(`Permissões do portal para a função ${selectedRoleForRules} salvas com sucesso!`, 'success');
        } catch (err) {
            console.error(err);
            addToast('Erro ao salvar permissões da função no portal.', 'error');
        } finally {
            setIsSavingRolePerms(false);
        }
    };

    // Simulações
    const [isSimulateModalOpen, setIsSimulateModalOpen] = useState(false);
    const [simulateMemberId, setSimulateMemberId] = useState('');
    const [simulateDevice, setSimulateDevice] = useState('Celular (iPhone)');

    // Filtros de Monitoramento
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('todos');

    const handleOpenChangePass = (member) => {
        setSelectedMember(member);
        setNewPassword('');
        setIsModalOpen(true);
    };

    const handleSavePassword = async () => {
        if (!newPassword.trim()) return addToast("A senha não pode estar vazia.", "warning");
        try {
            await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'membros', selectedMember.id), { senha_portal: newPassword }, { merge: true });
            addToast(`Senha de ${selectedMember.nome} alterada com sucesso!`, "success");
            setIsModalOpen(false);
        } catch (e) {
            addToast("Erro ao alterar senha.", "error");
        }
    };

    const handleToggleAccess = async (member) => {
        const currentStatus = member.acesso_portal_liberado || (member.senha_portal && member.acesso_portal_liberado !== false) ? true : false;
        const newStatus = !currentStatus;
        try {
            await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'membros', member.id), { acesso_portal_liberado: newStatus }, { merge: true });
            addToast(newStatus ? "Acesso liberado com sucesso!" : "Acesso bloqueado.", "success");
        } catch (e) {
            addToast("Erro ao atualizar status de acesso.", "error");
        }
    };

    const handleOpenPerms = (member) => {
        setSelectedMemberForPerms(member);
        const portalAcessosFuncao = db.igreja?.portal_acessos_funcao || {};
        const roleModules = getMemberPortalAllowedModules(member, portalAcessosFuncao);
        
        const currentPerms = member.portal_permissoes_personalizadas || roleModules;
        setMemberPerms(currentPerms);
        setIsPermModalOpen(true);
    };

    const handleToggleMemberPerm = (id: string) => {
        setMemberPerms(prev => prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]);
    };

    const handleSavePerms = async () => {
        try {
            await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'membros', selectedMemberForPerms.id), { 
                portal_permissoes_personalizadas: memberPerms 
            }, { merge: true });
            addToast(`Acessos de ${selectedMemberForPerms.nome} atualizados com sucesso!`, "success");
            setIsPermModalOpen(false);
        } catch (e) {
            addToast("Erro ao salvar acessos personalizados.", "error");
        }
    };

    const handleResetPerms = async () => {
        try {
            await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'membros', selectedMemberForPerms.id), { 
                portal_permissoes_personalizadas: null 
            }, { merge: true });
            addToast(`Acessos de ${selectedMemberForPerms.nome} redefinidos para o padrão!`, "success");
            setIsPermModalOpen(false);
        } catch (e) {
            addToast("Erro ao redefinir acessos para o padrão.", "error");
        }
    };

    const handleSimulateLogin = async () => {
        if (!simulateMemberId) return addToast("Selecione um membro para simular.", "warning");
        const member = db.membros.find((m: any) => m.id === simulateMemberId);
        if (!member) return;

        const loginSessionId = 'session_sim_' + Date.now();
        const nowStr = new Date().toISOString();

        try {
            await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'portal_acessos', loginSessionId), {
                membro_id: member.id,
                nome_membro: member.nome,
                login_at: nowStr,
                logout_at: null,
                duracao_segundos: 0,
                status: 'ativo',
                device: simulateDevice
            });

            addToast(`Simulação de login realizada para ${member.nome}!`, "success");
            setIsSimulateModalOpen(false);
        } catch (e) {
            addToast("Erro na simulação.", "error");
        }
    };

    const handleForceLogout = async (session: any, isInactive = false) => {
        const now = new Date();
        const loginTime = new Date(session.login_at);
        const durSeconds = session.duracao_segundos > 0 
            ? session.duracao_segundos 
            : Math.max(12, Math.floor((now.getTime() - loginTime.getTime()) / 1000));

        try {
            await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'portal_acessos', session.id), {
                logout_at: now.toISOString(),
                duracao_segundos: durSeconds,
                status: isInactive ? 'inativo' : 'finalizado'
            }, { merge: true });

            addToast(isInactive ? `Sessão de ${session.nome_membro} marcada como Inativa por tempo de uso.` : `Sessão de ${session.nome_membro} encerrada via painel administrativo.`, "success");
        } catch (e) {
            addToast("Erro ao encerrar sessão.", "error");
        }
    };

    const handleClearLogs = async () => {
        if (!db.portal_acessos || db.portal_acessos.length === 0) return addToast("Não há logs para limpar.", "info");
        if (!(await appConfirm({ title: 'Limpar Histórico', message: "Tem certeza que deseja apagar permanentemente todo o histórico de monitoramento?", variant: 'danger' }))) return;
        
        try {
            for (let s of db.portal_acessos) {
                await deleteDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'portal_acessos', s.id));
            }
            addToast("Histórico de monitoramento limpo com sucesso!", "success");
        } catch (e) {
            addToast("Erro ao limpar histórico.", "error");
        }
    };

    const getIconForPortal = (iconId: string) => {
        switch (iconId) {
            case 'MessageSquare': return <MessageSquare size={16} />;
            case 'Newspaper': return <Newspaper size={16} />;
            case 'BookOpen': return <BookOpen size={16} />;
            case 'Mail': return <Mail size={16} />;
            case 'Calendar': return <Calendar size={16} />;
            case 'CheckSquare': return <CheckSquare size={16} />;
            case 'DollarSign': return <DollarSign size={16} />;
            case 'BookOpenText': return <BookOpenText size={16} />;
            case 'GraduationCap': return <GraduationCap size={16} />;
            case 'UserCheck': return <UserCheck size={16} />;
            case 'Baby': return <Baby size={16} />;
            case 'IdCard': return <IdCard size={16} />;
            case 'Shield': return <Shield size={16} />;
            case 'ShieldCheck': return <ShieldCheck size={16} />;
            case 'Bot': return <Sparkles size={16} />;
            case 'MapPin': return <MapPin size={16} />;
            default: return <BookOpen size={16} />;
        }
    };

    const formatDuration = (seconds: number) => {
        if (!seconds || seconds <= 0) return 'Ativo';
        if (seconds < 60) return `${seconds}s`;
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}m ${secs}s`;
    };

    // Estatísticas de Monitoramento
    const totalAcessos = db.portal_acessos?.length || 0;
    const conexoesAtivas = (db.portal_acessos || []).filter((s: any) => s.status === 'ativo');
    const totalAtivos = conexoesAtivas.length;

    const tempoMedioStr = useMemo(() => {
        const finished = (db.portal_acessos || []).filter((s: any) => s.status !== 'ativo' && s.duracao_segundos > 0);
        if (finished.length === 0) return '0s';
        const sum = finished.reduce((acc: number, cur: any) => acc + cur.duracao_segundos, 0);
        const avg = Math.round(sum / finished.length);
        if (avg < 60) return `${avg}s`;
        return `${Math.floor(avg / 60)}m ${avg % 60}s`;
    }, [db.portal_acessos]);

    // Filtragem do Histórico
    const filteredAcessos = useMemo(() => {
        let list = [...(db.portal_acessos || [])];
        
        // Ordenar por data de login decrescente (mais recente primeiro)
        list.sort((a, b) => {
            const da = a.login_at ? new Date(a.login_at).getTime() : 0;
            const dbTime = b.login_at ? new Date(b.login_at).getTime() : 0;
            return dbTime - da;
        });

        if (statusFilter !== 'todos') {
            list = list.filter((s: any) => s.status === statusFilter);
        }

        if (searchQuery.trim()) {
            const queryClean = searchQuery.toLowerCase().trim();
            list = list.filter((s: any) => s.nome_membro?.toLowerCase().includes(queryClean));
        }

        return list;
    }, [db.portal_acessos, statusFilter, searchQuery]);

    // Obter membros elegíveis para simulação de login
    const membrosElegiveis = useMemo(() => {
        return (db.membros || []).filter((m: any) => m.acesso_portal_liberado || (m.senha_portal && m.acesso_portal_liberado !== false));
    }, [db.membros]);

    // Obter módulos liberados na Configuração Geral para a(s) função(ões) administrativa(s) do membro selecionado
    const memberRoles = getMemberFuncoesAdm(selectedMemberForPerms);
    const portalAcessosFuncao = db.igreja?.portal_acessos_funcao || {};
    const roleModules = getMemberPortalAllowedModules(selectedMemberForPerms, portalAcessosFuncao);
    const availableModules = PORTAL_MODULES.filter(m => roleModules.includes(m.id));

    return (
        <div className="h-full flex flex-col space-y-5 animate-entrance">
            {/* Header */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-500/20 flex items-center justify-center shrink-0">
                        <Key size={22} />
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">Portal do Membro</h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Controle de acessos, credenciais, permissões por função e monitoramento de sessões ativas.</p>
                    </div>
                </div>
                
                {/* Botões de Ação Rápida */}
                {activeTab === 'monitoramento' && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button 
                            onClick={() => { playMenuSound?.(); setIsSimulateModalOpen(true); }}
                            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-xs flex items-center gap-2 transition-colors cursor-pointer"
                        >
                            <Smartphone size={14} /> Simular Conexão Celular
                        </button>
                        <button 
                            onClick={handleClearLogs}
                            className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-500/15 text-slate-700 dark:text-slate-200 hover:text-rose-600 dark:hover:text-rose-400 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 hover:border-rose-200 dark:hover:border-rose-500/30 flex items-center gap-2 transition-colors cursor-pointer"
                        >
                            <Trash size={14} /> Limpar Logs
                        </button>
                    </div>
                )}
            </div>

            {/* Abas Segmentadas */}
            <div className="bg-slate-100/90 dark:bg-slate-800/80 p-1.5 rounded-2xl flex overflow-x-auto custom-scrollbar gap-1.5 border border-slate-200/80 dark:border-slate-700/80 shrink-0">
                <button
                    onClick={() => { playMenuSound?.(); setActiveTab('liberacao'); }}
                    className={`px-4 py-2.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                        activeTab === 'liberacao'
                            ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs border border-slate-200/80 dark:border-slate-700'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent'
                    }`}
                >
                    <UserCheck size={14} />
                    Liberação de Acesso
                </button>
                <button
                    onClick={() => { playMenuSound?.(); setActiveTab('monitoramento'); }}
                    className={`px-4 py-2.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                        activeTab === 'monitoramento'
                            ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs border border-slate-200/80 dark:border-slate-700'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent'
                    }`}
                >
                    <Activity size={14} className={totalAtivos > 0 ? "text-emerald-500" : ""} />
                    Monitoramento &amp; Telemetria
                    {totalAtivos > 0 && (
                        <span className="ml-0.5 bg-emerald-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md tabular-nums">{totalAtivos}</span>
                    )}
                </button>
                <button
                    id="tab-btn-regras-funcoes-portal"
                    onClick={() => { playMenuSound?.(); setActiveTab('regras_funcoes'); }}
                    className={`px-4 py-2.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                        activeTab === 'regras_funcoes'
                            ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs border border-slate-200/80 dark:border-slate-700'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent'
                    }`}
                >
                    <Shield size={14} />
                    Permissões por Função Administrativa
                </button>
            </div>

            {/* Renderização Condicional de Conteúdo */}
            <div className="flex-1 min-h-0">
                {activeTab === 'liberacao' ? (
                    <div className="h-full flex flex-col">
                        <GenericTable
                            title="Membros e Acessos"
                            type="membro"
                            data={db.membros}
                            columns={[
                                {header: 'Nome do Membro', key: 'nome', render: m => <span className="font-semibold text-slate-900 dark:text-slate-100">{m.nome}</span>},
                                {header: 'CPF', key: 'cpf', render: m => <span className="tabular-nums text-slate-600 dark:text-slate-400 font-medium">{m.cpf || '-'}</span>},
                                {header: 'Status do Acesso', key: 'acesso_portal_liberado', render: m => {
                                    const isLiberado = m.acesso_portal_liberado || (m.senha_portal && m.acesso_portal_liberado !== false);
                                    return isLiberado 
                                        ? <span className="inline-flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-500/25 text-[11px] font-semibold px-2.5 py-0.5 rounded-lg">Liberado</span> 
                                        : <span className="inline-flex items-center gap-1.5 bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-500/25 text-[11px] font-semibold px-2.5 py-0.5 rounded-lg">Bloqueado / Pendente</span>
                                }}
                            ]}
                            customActions={(item) => {
                                const isLiberado = item.acesso_portal_liberado || (item.senha_portal && item.acesso_portal_liberado !== false);
                                return (
                                    <div className="flex items-center gap-1.5">
                                        <button onClick={() => handleToggleAccess(item)} className={`p-2 rounded-xl transition-colors border cursor-pointer ${isLiberado ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 hover:bg-rose-600 hover:text-white border-rose-200 dark:border-rose-500/30' : 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-600 hover:text-white border-emerald-200 dark:border-emerald-500/30'}`} title={isLiberado ? "Bloquear Acesso" : "Liberar Acesso"}>
                                            {isLiberado ? <Ban size={15}/> : <CheckCircle size={15}/>}
                                        </button>
                                        {isLiberado && (
                                            <>
                                                <button onClick={() => handleOpenPerms(item)} className="p-2 bg-sky-50 dark:bg-sky-500/15 text-sky-600 dark:text-sky-400 hover:bg-sky-600 hover:text-white rounded-xl transition-colors border border-sky-200 dark:border-sky-500/30 cursor-pointer" title="Personalizar Acessos do Portal"><Sliders size={15}/></button>
                                                <button onClick={() => handleOpenChangePass(item)} className="p-2 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-600 hover:text-white rounded-xl transition-colors border border-indigo-200 dark:border-indigo-500/30 cursor-pointer" title="Alterar Senha do Portal"><Key size={15}/></button>
                                            </>
                                        )}
                                    </div>
                                );
                            }}
                        />
                    </div>
                ) : activeTab === 'monitoramento' ? (
                    <div className="space-y-5 pb-10">
                        {/* Grade de Indicadores de Sessão */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between">
                                <div className="space-y-1">
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">Acessos Registrados</p>
                                    <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">{totalAcessos}</h3>
                                </div>
                                <div className="w-11 h-11 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl flex items-center justify-center"><Layers size={20}/></div>
                            </div>

                            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between">
                                <div className="space-y-1">
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">Ativos no Momento</p>
                                    <h3 className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-2 tabular-nums">
                                        {totalAtivos}
                                        {totalAtivos > 0 && <span className="w-2 h-2 bg-emerald-500 rounded-full" />}
                                    </h3>
                                </div>
                                <div className="w-11 h-11 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center"><Wifi size={20} /></div>
                            </div>

                            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between">
                                <div className="space-y-1">
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">Tempo Médio de Uso</p>
                                    <h3 className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">{tempoMedioStr}</h3>
                                </div>
                                <div className="w-11 h-11 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 rounded-xl flex items-center justify-center"><Clock size={20}/></div>
                            </div>

                            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between">
                                <div className="space-y-1">
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">Canal de Notificação</p>
                                    <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Push &amp; In-App Ativo</h3>
                                </div>
                                <div className="w-11 h-11 bg-sky-50 dark:bg-sky-500/15 text-sky-600 dark:text-sky-400 rounded-xl flex items-center justify-center"><Bell size={20} /></div>
                            </div>
                        </div>

                        {/* Sessões Ativas Agora */}
                        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden p-5 sm:p-6 shadow-xs">
                            <div className="flex items-center justify-between gap-3 mb-4">
                                <div>
                                    <h4 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                                        <Wifi size={18} className="text-emerald-500" />
                                        Dispositivos Conectados em Tempo Real
                                    </h4>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Exibindo os membros que estão com a sessão aberta no momento.</p>
                                </div>
                                <span className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 text-xs font-semibold px-2.5 py-1 rounded-lg tabular-nums shrink-0">{totalAtivos} online</span>
                            </div>

                            {totalAtivos === 0 ? (
                                <div className="text-center py-8 px-4 bg-slate-50/70 dark:bg-slate-800/40 rounded-xl border border-dashed border-slate-200 dark:border-slate-700">
                                    <Smartphone className="mx-auto text-slate-400 dark:text-slate-500 mb-2" size={28} />
                                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Nenhum membro conectado neste momento.</p>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 max-w-xs mx-auto">Use o simulador acima para simular uma conexão e testar o envio das notificações em tempo real.</p>
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse">
                                        <thead>
                                            <tr className="border-b border-slate-200/80 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold">
                                                <th className="py-2.5 pr-4">Membro</th>
                                                <th className="py-2.5 pr-4">Conectado em</th>
                                                <th className="py-2.5 pr-4">Dispositivo</th>
                                                <th className="py-2.5 pr-4">Status</th>
                                                <th className="py-2.5 text-right">Ação</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                                            {conexoesAtivas.map((s: any) => (
                                                <tr key={s.id} className="text-xs hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                                                    <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-slate-100">
                                                        <div className="flex items-center gap-2.5">
                                                            <div className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200/80 dark:border-indigo-500/30 text-indigo-700 dark:text-indigo-300 flex items-center justify-center font-bold text-[10px] uppercase shrink-0">
                                                                {s.nome_membro?.substring(0,2)}
                                                            </div>
                                                            <span>{s.nome_membro}</span>
                                                        </div>
                                                    </td>
                                                    <td className="py-3 pr-4 text-slate-600 dark:text-slate-400 tabular-nums">{new Date(s.login_at).toLocaleString('pt-BR')}</td>
                                                    <td className="py-3 pr-4 text-slate-600 dark:text-slate-400">
                                                        <div className="flex items-center gap-1.5">
                                                            <Smartphone size={13} className="text-slate-400 dark:text-slate-500 shrink-0" />
                                                            <span>{s.device || 'Celular (Dispositivo Móvel)'}</span>
                                                        </div>
                                                    </td>
                                                    <td className="py-3 pr-4">
                                                        <span className="inline-flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-500/25 text-[11px] font-semibold px-2 py-0.5 rounded-md">
                                                            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                                                            Online
                                                        </span>
                                                    </td>
                                                    <td className="py-3 text-right">
                                                        <div className="inline-flex items-center gap-1.5">
                                                            <button 
                                                                onClick={() => handleForceLogout(s, true)}
                                                                className="px-2.5 py-1.5 bg-amber-50 dark:bg-amber-500/15 hover:bg-amber-100 dark:hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 rounded-lg text-[11px] font-semibold border border-amber-200/80 dark:border-amber-500/30 cursor-pointer transition-colors"
                                                                title="Simular perda de rede/inatividade"
                                                            >
                                                                Inatividade
                                                            </button>
                                                            <button 
                                                                onClick={() => handleForceLogout(s, false)}
                                                                className="px-2.5 py-1.5 bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-600 hover:text-white text-rose-600 dark:text-rose-400 rounded-lg text-[11px] font-semibold border border-rose-200/80 dark:border-rose-500/30 cursor-pointer transition-colors"
                                                                title="Forçar o encerramento imediato do acesso"
                                                            >
                                                                Desconectar
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>

                        {/* Histórico Geral de Logs */}
                        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden p-5 sm:p-6 shadow-xs space-y-4">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                                <div>
                                    <h4 className="text-base font-bold text-slate-900 dark:text-slate-100">Histórico de Acessos</h4>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Log auditável de todas as conexões estabelecidas com o Portal.</p>
                                </div>
                                
                                {/* Filtros de Tabela */}
                                <div className="flex flex-wrap items-center gap-2">
                                    <div className="relative">
                                        <input 
                                            type="text" 
                                            placeholder="Buscar membro..."
                                            value={searchQuery}
                                            onChange={e => setSearchQuery(e.target.value)}
                                            className="pl-8 pr-3.5 py-2 text-xs border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 bg-slate-50/80 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 transition-all w-48"
                                        />
                                        <Search size={13} className="absolute left-2.5 top-2.5 text-slate-400" />
                                    </div>
                                    <select 
                                        value={statusFilter}
                                        onChange={e => setStatusFilter(e.target.value)}
                                        className="px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 bg-slate-50/80 dark:bg-slate-800/80 text-slate-800 dark:text-slate-100 cursor-pointer font-semibold"
                                    >
                                        <option value="todos">Todos Status</option>
                                        <option value="ativo">Online</option>
                                        <option value="finalizado">Concluído</option>
                                        <option value="inativo">Inativo</option>
                                    </select>
                                </div>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="border-b border-slate-200/80 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold">
                                            <th className="py-2.5 pr-4">Membro</th>
                                            <th className="py-2.5 pr-4">Data &amp; Hora Login</th>
                                            <th className="py-2.5 pr-4">Hora Logout</th>
                                            <th className="py-2.5 pr-4">Tempo Utilização</th>
                                            <th className="py-2.5 pr-4">Status</th>
                                            <th className="py-2.5">Dispositivo</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                                        {filteredAcessos.length === 0 ? (
                                            <tr>
                                                <td colSpan={6} className="py-8 text-center text-slate-500 dark:text-slate-400 font-medium">Nenhum registro encontrado correspondente aos filtros.</td>
                                            </tr>
                                        ) : (
                                            filteredAcessos.map((s: any) => (
                                                <tr key={s.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                                                    <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-slate-100">{s.nome_membro}</td>
                                                    <td className="py-3 pr-4 text-slate-600 dark:text-slate-400 tabular-nums">{s.login_at ? new Date(s.login_at).toLocaleString('pt-BR') : '-'}</td>
                                                    <td className="py-3 pr-4 text-slate-600 dark:text-slate-400 tabular-nums">
                                                        {s.logout_at ? new Date(s.logout_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : s.status === 'ativo' ? '-' : 'Expirada'}
                                                    </td>
                                                    <td className="py-3 pr-4 font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                                                        {s.status === 'ativo' ? (
                                                            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Ativo Agora</span>
                                                        ) : (
                                                            formatDuration(s.duracao_segundos)
                                                        )}
                                                    </td>
                                                    <td className="py-3 pr-4">
                                                        {s.status === 'ativo' ? (
                                                            <span className="bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-500/25 text-[11px] font-semibold px-2 py-0.5 rounded-md">Online</span>
                                                        ) : s.status === 'inativo' ? (
                                                            <span className="bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-500/25 text-[11px] font-semibold px-2 py-0.5 rounded-md">Inativo</span>
                                                        ) : (
                                                            <span className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 text-[11px] font-semibold px-2 py-0.5 rounded-md">Concluído</span>
                                                        )}
                                                    </td>
                                                    <td className="py-3 text-slate-600 dark:text-slate-400">
                                                        <div className="flex items-center gap-1.5">
                                                            <Smartphone size={12} className="text-slate-400 dark:text-slate-500 shrink-0" />
                                                            <span>{s.device || 'Celular'}</span>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                ) : activeTab === 'regras_funcoes' ? (
                    <div className="h-full flex flex-col space-y-5 animate-entrance">
                        {/* Banner explicativo */}
                        <div className="bg-slate-900 dark:bg-slate-900/95 text-white p-5 sm:p-6 rounded-2xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
                            <div>
                                <div className="flex items-center gap-2 mb-1.5">
                                    <span className="px-2.5 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                                        Matriz de Funções Administrativas
                                    </span>
                                </div>
                                <h3 className="text-lg font-bold text-white tracking-tight">Mapeamento de Permissões Globais do Portal</h3>
                                <p className="text-xs text-slate-300 max-w-2xl mt-1 leading-relaxed">
                                    Defina quais módulos e recursos do Portal do Membro ficam disponíveis para cada função administrativa da congregação (como Pastor, Tesoureiro, Secretário, Líder, Músico, etc.). Membros com múltiplas funções herdam a soma de todos os módulos liberados.
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <button
                                    onClick={handleRestoreRoleDefaults}
                                    className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer"
                                >
                                    <RotateCcw size={14} /> Restaurar Padrão
                                </button>
                                <button
                                    onClick={handleSaveRolePerms}
                                    disabled={isSavingRolePerms}
                                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl shadow-xs flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                                >
                                    <Save size={14} /> {isSavingRolePerms ? 'Salvando...' : 'Salvar Regras da Função'}
                                </button>
                            </div>
                        </div>

                        {/* Seletor de Função Administrativa */}
                        <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 shrink-0">Função Administrativa:</span>
                                <select
                                    value={selectedRoleForRules}
                                    onChange={(e) => setSelectedRoleForRules(e.target.value)}
                                    className="px-4 py-2.5 bg-slate-50/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 cursor-pointer"
                                >
                                    <option value="PASTOR PRESIDENTE">PASTOR PRESIDENTE</option>
                                    <option value="PASTOR AUXILIAR">PASTOR AUXILIAR</option>
                                    <option value="TESOUREIRO">TESOUREIRO</option>
                                    <option value="SECRETARIO">SECRETARIO</option>
                                    <option value="COORDENADOR">COORDENADOR</option>
                                    <option value="SUPERINTENDENTE">SUPERINTENDENTE (EBD)</option>
                                    <option value="ADMINISTRADOR">ADMINISTRADOR</option>
                                    <option value="LIDER">LÍDER DE DEPARTAMENTO</option>
                                    <option value="LIDER_CELULA">LÍDER DE CÉLULA</option>
                                    <option value="PROFESSOR">PROFESSOR</option>
                                    <option value="PROFESSOR_EBD">PROFESSOR DA EBD</option>
                                    <option value="MUSICO">MÚSICO / MINISTÉRIO DE LOUVOR</option>
                                    <option value="LOUVOR">LOUVOR / VOCAL</option>
                                    <option value="MIDIA">MÍDIA &amp; TRANSMISSÃO</option>
                                    <option value="COMUNICACAO">COMUNICAÇÃO</option>
                                    <option value="INFANTIL">INFANTIL (KIDS)</option>
                                    <option value="DIACONATO">DIACONATO</option>
                                    <option value="PRESBITERO">PRESBÍTERO</option>
                                    <option value="EVANGELISTA">EVANGELISTA</option>
                                    <option value="MISSIONARIO">MISSIONÁRIO</option>
                                    <option value="DIACONO">DIÁCONO</option>
                                    <option value="COOPERADOR">COOPERADOR</option>
                                    <option value="APOIO">APOIO / RECEPÇÃO</option>
                                    <option value="MEMBRO">MEMBRO REGULAR</option>
                                    <option value="NENHUMA">NENHUMA (ACESSO BÁSICO)</option>
                                </select>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <button
                                    onClick={handleSelectAllRolePerms}
                                    className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                                >
                                    Selecionar Todos
                                </button>
                                <button
                                    onClick={handleClearAllRolePerms}
                                    className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                                >
                                    Limpar Seleção
                                </button>
                                <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200/80 dark:border-indigo-500/30 px-3 py-1.5 rounded-lg tabular-nums">
                                    {selectedRolePerms.length} de {PORTAL_MODULES.length} módulos ativos
                                </span>
                            </div>
                        </div>

                        {/* Grid de Módulos do Portal */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 overflow-y-auto max-h-[600px] p-1 custom-scrollbar">
                            {PORTAL_MODULES.map((module) => {
                                const isChecked = selectedRolePerms.includes(module.id);
                                return (
                                    <div
                                        key={module.id}
                                        onClick={() => handleToggleRolePerm(module.id)}
                                        className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-start gap-3.5 select-none ${
                                            isChecked
                                                ? 'bg-indigo-50/50 dark:bg-indigo-500/10 border-indigo-500 dark:border-indigo-500/70 shadow-xs'
                                                : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 opacity-80 hover:opacity-100'
                                        }`}
                                    >
                                        <div className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                                            isChecked 
                                                ? 'bg-indigo-600 text-white' 
                                                : 'border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800'
                                        }`}>
                                            {isChecked && <Check size={13} strokeWidth={3} />}
                                        </div>

                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-tight truncate">{module.label}</h4>
                                            </div>
                                            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed mt-1 line-clamp-2">
                                                {module.desc}
                                            </p>
                                            <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500 mt-1.5 inline-block">
                                                chave: {module.id}
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                ) : null}
            </div>

            {/* Modal: Alterar Senha */}
            {isModalOpen && createPortal(
                <div className="fixed inset-0 bg-slate-950/75 z-[11000] flex items-center justify-center p-4 animate-entrance backdrop-blur-xs">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden p-6 sm:p-7 border border-slate-200 dark:border-slate-800">
                        <div className="flex items-start justify-between gap-3 mb-4">
                            <div>
                                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Alterar Senha</h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Defina uma nova senha de acesso ao portal para <strong className="text-indigo-600 dark:text-indigo-400">{selectedMember?.nome}</strong>.</p>
                            </div>
                            <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer">
                                <X size={18} />
                            </button>
                        </div>
                        
                        <FormInput label="Nova Senha do Portal" type="password" value={newPassword} onChange={setNewPassword} required />
                        
                        <div className="flex gap-3 mt-6">
                            <Button variant="ghost" onClick={() => setIsModalOpen(false)} className="flex-1 border border-slate-200 dark:border-slate-700 cursor-pointer">Cancelar</Button>
                            <Button variant="primary" onClick={handleSavePassword} className="flex-1 cursor-pointer">Salvar Senha</Button>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {/* Modal: Personalizar Permissões */}
            {isPermModalOpen && createPortal(
                <div className="fixed inset-0 bg-slate-950/75 z-[11000] flex items-center justify-center p-4 animate-entrance backdrop-blur-xs">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden p-6 sm:p-7 border border-slate-200 dark:border-slate-800 flex flex-col max-h-[90vh]">
                        <div className="flex items-start justify-between gap-3 mb-4">
                            <div>
                                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                                    <ShieldCheck className="text-indigo-600 dark:text-indigo-400" size={20} /> 
                                    Personalizar Acessos do Portal
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                    Membro: <strong className="text-slate-900 dark:text-slate-100">{selectedMemberForPerms?.nome}</strong>
                                    <span className="mx-1.5 text-slate-300 dark:text-slate-600">|</span>
                                    Funções: <span className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] px-2 py-0.5 rounded-md font-semibold ml-1 uppercase">{memberRoles.length > 0 ? memberRoles.join(', ') : 'NENHUMA'}</span>
                                </p>
                            </div>
                            <button onClick={() => setIsPermModalOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer">
                                <X size={18} />
                            </button>
                        </div>
                        
                        <div className="bg-indigo-50/70 dark:bg-indigo-500/10 border border-indigo-200/70 dark:border-indigo-500/25 rounded-xl p-3.5 mb-5">
                            <p className="text-xs text-indigo-950 dark:text-indigo-200 leading-relaxed">
                                Habilite ou desabilite os módulos visíveis para este membro no portal de autoatendimento. 
                                <br />
                                <strong className="text-indigo-800 dark:text-indigo-300">Importante:</strong> As opções abaixo combinam as regras globais definidas para {memberRoles.length > 1 ? 'as funções' : 'a função'} <strong className="text-indigo-700 dark:text-indigo-300">{memberRoles.length > 0 ? memberRoles.join(' & ') : 'MEMBRO'}</strong> em &ldquo;Portal &amp; Permissões&rdquo; nas Configurações Gerais.
                            </p>
                        </div>

                        <div className="flex-1 overflow-y-auto pr-1 space-y-4 min-h-[250px] custom-scrollbar">
                            {availableModules.length === 0 ? (
                                <div className="text-center py-10 px-4 bg-slate-50/70 dark:bg-slate-800/40 rounded-xl border border-dashed border-slate-200 dark:border-slate-700">
                                    <AlertCircle className="mx-auto text-amber-500 mb-2" size={28} />
                                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">Nenhum módulo liberado para esta função</p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mt-1">
                                        Para habilitar a personalização, ative os módulos para as funções de <span className="font-bold text-indigo-600 dark:text-indigo-400 uppercase">{memberRoles.length > 0 ? memberRoles.join(', ') : 'MEMBRO'}</span> em &ldquo;Portal &amp; Permissões&rdquo; nas Configurações Gerais do sistema.
                                    </p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {availableModules.map(mod => {
                                        const isChecked = memberPerms.includes(mod.id);
                                        return (
                                            <button 
                                                key={mod.id}
                                                onClick={() => handleToggleMemberPerm(mod.id)}
                                                className={`p-3.5 border rounded-xl text-left transition-all flex items-start gap-3 relative overflow-hidden group cursor-pointer ${
                                                    isChecked 
                                                    ? 'border-indigo-500 dark:border-indigo-500/70 bg-indigo-50/40 dark:bg-indigo-500/10 text-slate-900 dark:text-slate-100 shadow-xs' 
                                                    : 'border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700'
                                                }`}
                                            >
                                                <div className={`mt-0.5 shrink-0 w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                                                    isChecked ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                                                }`}>
                                                    {getIconForPortal(mod.iconId)}
                                                </div>
                                                <div className="flex-1 min-w-0 pr-6">
                                                    <h4 className={`text-xs font-bold leading-snug mb-1 transition-colors ${isChecked ? 'text-indigo-950 dark:text-indigo-200' : 'text-slate-800 dark:text-slate-200'}`}>{mod.label}</h4>
                                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight line-clamp-2">{mod.desc}</p>
                                                </div>
                                                <div className="absolute top-3.5 right-3.5">
                                                    <div className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${isChecked ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 group-hover:border-slate-400'}`}>
                                                        {isChecked && <Check size={12} strokeWidth={3} />}
                                                    </div>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        <div className="flex flex-col md:flex-row gap-3 mt-5 pt-4 border-t border-slate-200/80 dark:border-slate-800 shrink-0">
                            <Button 
                                variant="ghost" 
                                onClick={handleResetPerms} 
                                className="border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 flex items-center gap-2 text-xs cursor-pointer"
                                disabled={!selectedMemberForPerms?.portal_permissoes_personalizadas}
                            >
                                <RefreshCw size={14} /> Restaurar Padrão do Cargo
                            </Button>
                            <div className="flex-1" />
                            <div className="flex gap-2.5 w-full md:w-auto">
                                <Button variant="ghost" onClick={() => setIsPermModalOpen(false)} className="flex-1 md:flex-initial border border-slate-200 dark:border-slate-700 text-xs cursor-pointer">Cancelar</Button>
                                <Button variant="primary" onClick={handleSavePerms} className="flex-1 md:flex-initial text-xs cursor-pointer" disabled={availableModules.length === 0}>Salvar Alterações</Button>
                            </div>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {/* Modal: Simular Conexão de Membro */}
            {isSimulateModalOpen && createPortal(
                <div className="fixed inset-0 bg-slate-950/75 z-[11000] flex items-center justify-center p-4 animate-entrance backdrop-blur-xs">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden p-6 sm:p-7 border border-slate-200 dark:border-slate-800">
                        <div className="flex justify-between items-start gap-3 mb-5">
                            <div>
                                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Simulador de Acesso</h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Crie uma conexão ativa fictícia para fins de testes e homologação.</p>
                            </div>
                            <button onClick={() => setIsSimulateModalOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer">
                                <X size={18} />
                            </button>
                        </div>

                        {membrosElegiveis.length === 0 ? (
                            <div className="text-center py-6 px-4 bg-amber-50 dark:bg-amber-500/10 rounded-xl border border-amber-200 dark:border-amber-500/30 mb-4">
                                <AlertCircle className="mx-auto text-amber-500 mb-1.5" size={24} />
                                <p className="text-xs font-bold text-amber-800 dark:text-amber-300">Nenhum membro possui acesso liberado</p>
                                <p className="text-[11px] text-amber-700 dark:text-amber-400/90 max-w-xs mx-auto mt-1">Primeiro, libere o acesso de pelo menos um membro na primeira aba.</p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                <FormSelect 
                                    label="Selecionar Membro"
                                    value={simulateMemberId}
                                    onChange={setSimulateMemberId}
                                    options={membrosElegiveis.map(m => ({ label: m.nome, value: m.id }))}
                                    required
                                />

                                <FormSelect 
                                    label="Dispositivo do Membro"
                                    value={simulateDevice}
                                    onChange={setSimulateDevice}
                                    options={[
                                        { label: 'Celular (iPhone)', value: 'Celular (iPhone)' },
                                        { label: 'Celular (Samsung Galaxy)', value: 'Celular (Samsung Galaxy)' },
                                        { label: 'Celular (Xiaomi Poco)', value: 'Celular (Xiaomi Poco)' },
                                        { label: 'Tablet (iPad Mini)', value: 'Tablet (iPad Mini)' },
                                        { label: 'Navegador Web (Celular)', value: 'Celular (Safari Mobile)' }
                                    ]}
                                    required
                                />

                                <div className="flex gap-3 mt-6">
                                    <Button variant="ghost" onClick={() => setIsSimulateModalOpen(false)} className="flex-1 border border-slate-200 dark:border-slate-700 cursor-pointer">Cancelar</Button>
                                    <Button variant="primary" onClick={handleSimulateLogin} className="flex-1 cursor-pointer">Conectar Membro</Button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
};

export default ModuleAcessosPortal;
