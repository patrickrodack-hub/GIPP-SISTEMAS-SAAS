import React, { useState, useEffect, useContext, createContext, useMemo, memo, useRef, isValidElement } from 'react';
import jsPDF from 'jspdf';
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
import { ModuloRemessasCongregacoes } from './ModuloRemessasCongregacoes';
import { InformeRendimentosIRPF } from './InformeRendimentosIRPF';
import {
  isLancamentoValidado,
  isLancamentoPendenteConfirmacao,
  verificarPixPendentesNoGateway
} from '../utils/financialAudit';

// Exporting component
const ModulePortalTesoureiro = () => {
    const { db, user, dbFirestore, appId, addToast, collection, addDoc, setDoc, doc, deleteDoc, logAction, setConfirmDialog } = useContext(ChurchContext);
    const [activeTab, setActiveTab] = useState('lancamento'); // lancamento, ultimos, conciliacao
    
    // Form State
    const [form, setForm] = useState({
        tipo: 'entrada',
        valor: '',
        descricao: '',
        categoria: 'Dízimo',
        forma_pagamento: 'PIX',
        data_competencia: new Date().toISOString().split('T')[0],
        status: 'pago',
        congregacao_id: user?.congregacao_id || 'sede'
    });

    const [searchMembro, setSearchMembro] = useState('');
    const [selectedMembro, setSelectedMembro] = useState(null);
    const [membroDropdownOpen, setMembroDropdownOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    // Conciliação State
    const [autoPixScanning, setAutoPixScanning] = useState(false);
    const [autoPixLogs, setAutoPixLogs] = useState([]);

    const membrosList = useMemo(() => db.membros || [], [db.membros]);
    
    const filteredMembros = useMemo(() => {
        if (!searchMembro.trim()) return membrosList.slice(0, 5);
        return membrosList.filter(m => 
            m.nome?.toLowerCase().includes(searchMembro.toLowerCase()) ||
            m.cpf?.includes(searchMembro)
        );
    }, [searchMembro, membrosList]);

    // Recents
    const recentFinances = useMemo(() => {
        return (db.financeiro || [])
            .slice()
            .sort((a,b) => new Date(b.created_at || b.data_competencia).getTime() - new Date(a.created_at || a.data_competencia).getTime())
            .slice(0, 10);
    }, [db.financeiro]);

    const stats = useMemo(() => {
        const list = db.financeiro || [];
        const entries = list.filter((item: any) => item.tipo === 'entrada' && isLancamentoValidado(item));
        const totalEntries = entries.reduce((acc: number, curr: any) => acc + (parseFloat(curr.valor) || 0), 0);
        
        const pendingPix = list.filter((item: any) =>
            String(item.forma_pagamento || '').toUpperCase().includes('PIX') && isLancamentoPendenteConfirmacao(item)
        ).length;
        
        return {
            totalEntries,
            pendingPix
        };
    }, [db.financeiro]);

    const chartData = useMemo(() => {
        const list = (db.financeiro || []).filter((item: any) => isLancamentoValidado(item));
        const months = [];
        const now = new Date();
        
        for (let i = 11; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const y = d.getFullYear();
            const mNum = d.getMonth() + 1;
            const key = `${y}-${mNum.toString().padStart(2, '0')}`;
            const label = d.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }).replace('.', '');
            months.push({ key, label, receitas: 0, despesas: 0 });
        }

        list.forEach((item: any) => {
            if (item.data_competencia) {
                const ym = item.data_competencia.substring(0, 7);
                const bucket = months.find(m => m.key === ym);
                if (bucket) {
                    const value = parseFloat(item.valor) || 0;
                    if (item.tipo === 'entrada') {
                        bucket.receitas += value;
                    } else if (item.tipo === 'saida' && item.status === 'pago') {
                        bucket.despesas += value;
                    }
                }
            }
        });

        return months.map(m => ({
            ...m,
            receitas: Math.round(m.receitas * 100) / 100,
            despesas: Math.round(m.despesas * 100) / 100
        }));
    }, [db.financeiro]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const numValor = parseFloat(form.valor);
        if (isNaN(numValor) || numValor <= 0) {
            return addToast("Por favor, digite um valor válido superior a zero.", "warning");
        }
        if (!form.descricao.trim()) {
            return addToast("Por favor, digite uma descrição para o lançamento.", "warning");
        }

        setIsSaving(true);
        try {
            const dataAtual = new Date().toISOString().split('T')[0];
            const novoItem: any = {
                tipo: form.tipo,
                valor: numValor,
                categoria: form.categoria,
                descricao: form.descricao.trim(),
                data_competencia: form.data_competencia || dataAtual,
                forma_pagamento: form.forma_pagamento,
                status: form.tipo === 'entrada' ? 'pendente' : form.status,
                conciliado: false,
                verificado_bancario: false,
                origem_lancamento: 'portal_tesoureiro_manual',
                congregacao_id: form.congregacao_id || 'sede',
                created_at: new Date().toISOString()
            };

            if (form.tipo === 'entrada' && selectedMembro) {
                novoItem.membro_id = selectedMembro.id;
                novoItem.membro_nome = selectedMembro.nome;
                if (selectedMembro.congregacao_id) {
                    novoItem.congregacao_id = selectedMembro.congregacao_id;
                }
            }

            if (form.status === 'pago' && form.tipo === 'saida') {
                novoItem.data_pagamento = form.data_competencia || dataAtual;
            } else {
                novoItem.data_vencimento = form.data_competencia || dataAtual;
            }

            const docRef = await addDoc(collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'financeiro'), novoItem);
            
            logAction('CADASTRO', `Tesoureiro registou ${form.tipo === 'entrada' ? 'Receita' : 'Despesa'} pendente de conciliação de R$ ${numValor.toFixed(2)} - ${form.descricao}`, 'financeiro', docRef.id);
            playNotificationSound();
            addToast(`Lançamento enviado para pendência na Conciliação Bancária! Só entrará na planilha validada após confirmação real.`, "success");

            setForm({
                tipo: 'entrada',
                valor: '',
                descricao: '',
                categoria: 'Dízimo',
                forma_pagamento: 'PIX',
                data_competencia: new Date().toISOString().split('T')[0],
                status: 'pendente',
                congregacao_id: user?.congregacao_id || 'sede'
            });
            setSelectedMembro(null);
            setSearchMembro('');
        } catch (error) {
            console.error(error);
            addToast("Erro ao registrar lançamento no Financeiro.", "error");
        } finally {
            setIsSaving(false);
        }
    };

    const handleDeleteRecent = async (id, tipo, valor) => {
        setConfirmDialog({
            isOpen: true,
            title: "Confirmar Exclusão de Lançamento",
            message: `Tens a certeza que desejas excluir este lançamento recente de R$ ${parseFloat(valor).toFixed(2)}?`,
            confirmText: "Excluir",
            cancelText: "Cancelar",
            variant: "danger",
            onConfirm: async () => {
                try {
                    await deleteDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'financeiro', id));
                    logAction('EXCLUSÃO', `Tesoureiro excluiu lançamento de ${tipo === 'entrada' ? 'Receita' : 'Despesa'} de R$ ${parseFloat(valor).toFixed(2)}`, 'financeiro', id);
                    addToast("Lançamento excluído com sucesso.", "info");
                } catch (error) {
                    console.error(error);
                    addToast("Erro ao eliminar o lançamento.", "error");
                }
            }
        });
    };

    const handleAutoValidatePix = async () => {
        const pendingPix = (db.financeiro || []).filter((item: any) =>
            String(item.forma_pagamento || '').toUpperCase().includes('PIX') && isLancamentoPendenteConfirmacao(item)
        );
        if (pendingPix.length === 0) {
            return addToast("Não há lançamentos PIX pendentes para consulta no gateway.", "info");
        }

        setAutoPixScanning(true);
        setAutoPixLogs([`[AUDITORIA REAL] Consultando confirmações bancárias reais para ${pendingPix.length} lançamento(s) PIX...`]);

        try {
            const resp = await verificarPixPendentesNoGateway({
                appId,
                items: pendingPix,
                bankApiKey: db.igreja?.bank_api_key,
                bankSandbox: db.igreja?.bank_sandbox
            });

            setAutoPixLogs(resp.logs || []);
            const dataAtual = new Date().toISOString().split('T')[0];
            const nowIso = new Date().toISOString();
            let count = 0;

            for (const r of resp.results || []) {
                if (!r.confirmed) continue;
                const item = pendingPix.find((p: any) => p.id === r.id);
                if (!item) continue;

                await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'financeiro', item.id), {
                    conciliado: true,
                    status: 'pago',
                    verificado_bancario: true,
                    data_conciliacao: dataAtual,
                    data_pagamento: (r.paidAt || nowIso).split('T')[0],
                    origem_conciliacao: 'gateway_asaas_real',
                    tx_api_banco: r.gatewayPaymentId || r.txid,
                    comprovante_gateway: r.comprovante || r.gatewayPaymentId || r.txid,
                    conciliado_por_nome: user?.nome || 'Gateway PIX Real',
                    conciliado_por_id: user?.id || 'gateway_real',
                    conciliado_em: nowIso
                }, { merge: true });
                count++;
            }

            if (count > 0) {
                logAction('CONCILIAÇÃO_GATEWAY_PIX_REAL', `Tesoureiro confirmou ${count} transação(ões) PIX via gateway real.`, 'financeiro', 'sync');
                playNotificationSound();
                addToast(`${count} transação(ões) PIX confirmada(s) no gateway bancário real!`, "success");
            } else {
                addToast(
                    `Nenhum PIX possui confirmação automática no gateway. Os ${resp.pendingCount} lançamento(s) continuam pendentes até conferência real na Conciliação Bancária.`,
                    "warning"
                );
            }
        } catch (err: any) {
            console.error(err);
            setAutoPixLogs(prev => [...prev, `[ERRO] ${err?.message || 'Erro ao consultar gateway bancário.'}`]);
            addToast(err?.message || "Erro ao consultar conciliação real no servidor.", "error");
        } finally {
            setAutoPixScanning(false);
        }
    };

    return (
        <div id="portal_tesoureiro" className="space-y-6 animate-entrance pb-10">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs gap-4">
                <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-500/30 flex items-center justify-center shrink-0">
                        <Landmark size={22}/>
                    </div>
                    <div>
                        <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">Portal da Tesouraria</h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">Gestão financeira descentralizada e lançamentos rápidos</p>
                    </div>
                </div>
                <div className="flex flex-wrap gap-1.5 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200/80 dark:border-slate-700">
                    <button onClick={() => setActiveTab('lancamento')} className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${activeTab === 'lancamento' ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs border border-slate-200/80 dark:border-slate-700' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-transparent'}`}>Lançamento Rápido</button>
                    <button onClick={() => setActiveTab('ultimos')} className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${activeTab === 'ultimos' ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs border border-slate-200/80 dark:border-slate-700' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-transparent'}`}>Últimos Registros</button>
                    <button onClick={() => setActiveTab('conciliacao')} className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap relative flex items-center gap-1.5 cursor-pointer ${activeTab === 'conciliacao' ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs border border-slate-200/80 dark:border-slate-700' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-transparent'}`}>
                        <span>Conciliação PIX</span>
                        {stats.pendingPix > 0 && <span className="bg-rose-500 text-white min-w-4 h-4 text-[10px] font-black rounded-full flex items-center justify-center px-1 tabular-nums">{stats.pendingPix}</span>}
                    </button>
                    <button onClick={() => setActiveTab('remessas')} className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${activeTab === 'remessas' ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs border border-slate-200/80 dark:border-slate-700' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-transparent'}`}>
                        Remessas & Cotas
                    </button>
                    <button onClick={() => setActiveTab('irpf')} className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${activeTab === 'irpf' ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs border border-slate-200/80 dark:border-slate-700' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-transparent'}`}>
                        Informe IRPF
                    </button>
                </div>
            </div>

            {/* Metrics cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between">
                    <div>
                        <p className="text-slate-500 dark:text-slate-400 text-[11px] font-bold uppercase tracking-wider mb-1">Receita Confirmada (Este Mês)</p>
                        <h3 className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums tracking-tight">R$ {stats.totalEntries.toFixed(2)}</h3>
                    </div>
                    <div className="p-3 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-500/30 rounded-xl"><TrendingUp size={20}/></div>
                </div>
                <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between">
                    <div>
                        <p className="text-slate-500 dark:text-slate-400 text-[11px] font-bold uppercase tracking-wider mb-1">PIX Pendentes de Validação</p>
                        <h3 className="text-2xl sm:text-3xl font-black text-amber-600 dark:text-amber-400 tabular-nums tracking-tight">{stats.pendingPix} transações</h3>
                    </div>
                    <div className="p-3 bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-200/70 dark:border-amber-500/30 rounded-xl"><Zap size={20}/></div>
                </div>
            </div>

            {/* Comparativo de Entradas e Saídas (Despesas) - Últimos 12 Meses */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-500/30 rounded-xl">
                            <FileBarChart size={20} />
                        </div>
                        <div>
                            <h3 className="font-extrabold text-slate-900 dark:text-white text-sm sm:text-base">
                                Balanço de Fluxo de Caixa (Últimos 12 Meses)
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                                Comparativo mensal de receitas confirmadas versus despesas confirmadas
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-4 text-[11px] font-bold uppercase tracking-wider">
                        <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                            <span className="w-2.5 h-2.5 bg-emerald-500 rounded-sm"></span> Receitas
                        </span>
                        <span className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                            <span className="w-2.5 h-2.5 bg-rose-500 rounded-sm"></span> Despesas
                        </span>
                    </div>
                </div>

                <div className="h-72 w-full mt-2">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                            data={chartData}
                            margin={{ top: 10, right: 10, left: -12, bottom: 5 }}
                        >
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b8" strokeOpacity={0.2} />
                            <XAxis 
                                dataKey="label" 
                                tick={{ fill: '#64748b', fontSize: 11, fontWeight: '600' }} 
                                axisLine={false} 
                                tickLine={false}
                            />
                            <YAxis 
                                tickFormatter={(v) => `R$ ${v}`}
                                tick={{ fill: '#64748b', fontSize: 11, fontWeight: '600' }} 
                                axisLine={false} 
                                tickLine={false}
                            />
                            <RechartsTooltip 
                                formatter={(value) => [`R$ ${parseFloat(value as string).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, '']}
                                labelStyle={{ fontWeight: '700', fontSize: 12, color: '#f8fafc', marginBottom: 4 }}
                                itemStyle={{ fontSize: 12, fontWeight: '600' }}
                                contentStyle={{ borderRadius: '12px', border: '1px solid #334155', backgroundColor: '#0f172a', color: '#f8fafc', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.3)' }}
                            />
                            <Bar dataKey="receitas" fill="#10b981" radius={[6, 6, 0, 0]} name="Receitas" />
                            <Bar dataKey="despesas" fill="#f43f5e" radius={[6, 6, 0, 0]} name="Despesas" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {activeTab === 'lancamento' && (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs p-5 sm:p-7">
                    <div className="mb-6 flex items-center gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                        <div className="p-2.5 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-500/30 rounded-xl">
                            <Plus size={20}/>
                        </div>
                        <div>
                            <h3 className="font-extrabold text-slate-900 dark:text-white text-base sm:text-lg">Novo Lançamento Expresso</h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">As movimentações lançadas aqui entram diretamente no fluxo financeiro principal da igreja.</p>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div>
                                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Tipo de Fluxo</label>
                                <div className="grid grid-cols-2 gap-2.5">
                                    <button
                                        type="button"
                                        onClick={() => setForm(prev => ({ ...prev, tipo: 'entrada', categoria: 'Dízimo' }))}
                                        className={`py-2.5 rounded-xl text-xs font-bold tracking-wide border transition-colors cursor-pointer ${form.tipo === 'entrada' ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs' : 'bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700'}`}
                                    >
                                        Receita (Entrada)
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setForm(prev => ({ ...prev, tipo: 'saida', categoria: 'Ministério' }))}
                                        className={`py-2.5 rounded-xl text-xs font-bold tracking-wide border transition-colors cursor-pointer ${form.tipo === 'saida' ? 'bg-rose-600 text-white border-rose-600 shadow-xs' : 'bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700'}`}
                                    >
                                        Despesa (Saída)
                                    </button>
                                </div>
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Valor (R$)</label>
                                <div className="relative">
                                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-black text-slate-400">R$</span>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0.01"
                                        required
                                        placeholder="0,00"
                                        value={form.valor}
                                        onChange={e => setForm(prev => ({ ...prev, valor: e.target.value }))}
                                        className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-200 dark:border-slate-700 focus:border-emerald-500 outline-none text-sm font-bold text-slate-900 dark:text-slate-100 bg-slate-50/70 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 tabular-nums transition-colors"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div>
                                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Categoria</label>
                                <select
                                    value={form.categoria}
                                    onChange={e => setForm(prev => ({ ...prev, categoria: e.target.value }))}
                                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 focus:border-emerald-500 outline-none text-sm font-semibold text-slate-900 dark:text-slate-100 bg-slate-50/70 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 transition-colors"
                                >
                                    {form.tipo === 'entrada' ? (
                                        <>
                                            <option value="Dízimo">Dízimo</option>
                                            <option value="Oferta">Oferta</option>
                                            <option value="Doação">Doação</option>
                                            <option value="Venda">Vendas / Cantina / Eventos</option>
                                            <option value="Outros">Outras Entradas</option>
                                        </>
                                    ) : (
                                        <>
                                            <option value="Ministério">Departamentos / Ministérios</option>
                                            <option value="Prebenda Pastoral">Prebenda Pastoral</option>
                                            <option value="Aluguel">Aluguel do Templo</option>
                                            <option value="Água / Luz / Internet">Água / Luz / Internet</option>
                                            <option value="Manutenção">Limpeza & Manutenção</option>
                                            <option value="Eventos">Custos de Eventos / Festas</option>
                                            <option value="Outros">Outras Despesas</option>
                                        </>
                                    )}
                                </select>
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Forma de Pagamento</label>
                                <select
                                    value={form.forma_pagamento}
                                    onChange={e => setForm(prev => ({ ...prev, forma_pagamento: e.target.value }))}
                                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 focus:border-emerald-500 outline-none text-sm font-semibold text-slate-900 dark:text-slate-100 bg-slate-50/70 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 transition-colors"
                                >
                                    <option value="PIX">PIX (Instantâneo)</option>
                                    <option value="Dinheiro">Dinheiro (Em Mãos)</option>
                                    <option value="Transferência Bancária">Transferência (TED/DOC)</option>
                                    <option value="Cartão de Crédito">Cartão de Crédito</option>
                                    <option value="Cartão de Débito">Cartão de Débito</option>
                                    <option value="Boleto">Boleto</option>
                                    <option value="Outro">Outro Método</option>
                                </select>
                            </div>
                        </div>

                        {form.tipo === 'entrada' && (form.categoria === 'Dízimo' || form.categoria === 'Oferta') && (
                            <div className="relative">
                                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Associar Membro Contribuinte</label>
                                <div className="relative">
                                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"><Users size={15} /></span>
                                    <input
                                        type="text"
                                        placeholder="Pesquisar por nome do membro..."
                                        value={searchMembro}
                                        onChange={e => {
                                            setSearchMembro(e.target.value);
                                            setMembroDropdownOpen(true);
                                        }}
                                        onFocus={() => setMembroDropdownOpen(true)}
                                        className="w-full h-11 pl-10 pr-20 rounded-xl border border-slate-200 dark:border-slate-700 focus:border-emerald-500 outline-none text-sm font-semibold text-slate-900 dark:text-slate-100 bg-slate-50/70 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 transition-colors"
                                    />
                                    {selectedMembro && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setSelectedMembro(null);
                                                setSearchMembro('');
                                            }}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-200 px-2.5 py-1 rounded-lg cursor-pointer"
                                        >
                                            Limpar
                                        </button>
                                    )}
                                </div>
                                {membroDropdownOpen && (
                                    <>
                                        <div className="fixed inset-0 z-30" onClick={() => setMembroDropdownOpen(false)}></div>
                                        <div className="absolute left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg z-40 custom-scrollbar animate-entrance">
                                            {filteredMembros.length > 0 ? (
                                                filteredMembros.map(m => (
                                                    <button
                                                        key={m.id}
                                                        type="button"
                                                        onClick={() => {
                                                            setSelectedMembro(m);
                                                            setSearchMembro(m.nome);
                                                            setMembroDropdownOpen(false);
                                                        }}
                                                        className="w-full text-left px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 border-b border-slate-100 dark:border-slate-800 last:border-none flex items-center justify-between cursor-pointer"
                                                    >
                                                        <span>{m.nome}</span>
                                                        <span className="text-[10px] text-slate-400 uppercase">{m.cargo || 'Membro'}</span>
                                                    </button>
                                                ))
                                            ) : (
                                                <div className="px-4 py-3 text-xs text-slate-400 text-center">Nenhum membro encontrado</div>
                                            )}
                                        </div>
                                    </>
                                )}
                            </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div>
                                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Descrição / Observações</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="Ex: Dízimo referente ao mês de Maio ou Aluguel do Templo"
                                    value={form.descricao}
                                    onChange={e => setForm(prev => ({ ...prev, descricao: e.target.value.toUpperCase() }))}
                                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 focus:border-emerald-500 outline-none text-sm font-semibold text-slate-900 dark:text-slate-100 bg-slate-50/70 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 uppercase transition-colors"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3.5">
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Data Entrada</label>
                                    <input
                                        type="date"
                                        required
                                        value={form.data_competencia}
                                        onChange={e => setForm(prev => ({ ...prev, data_competencia: e.target.value }))}
                                        className="w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:border-emerald-500 outline-none text-sm font-semibold text-slate-900 dark:text-slate-100 bg-slate-50/70 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 tabular-nums transition-colors"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Estado</label>
                                    <select
                                        value={form.status}
                                        onChange={e => setForm(prev => ({ ...prev, status: e.target.value }))}
                                        className="w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:border-emerald-500 outline-none text-sm font-semibold text-slate-900 dark:text-slate-100 bg-slate-50/70 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 transition-colors"
                                    >
                                        <option value="pago">Confirmado / Pago</option>
                                        <option value="pendente">Aguardando / Pendente</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div className="pt-2">
                            <button
                                type="submit"
                                disabled={isSaving}
                                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-sm rounded-xl transition-colors shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                            >
                                {isSaving ? 'A registrar movimentação...' : 'Salvar e Lançar no Sistema'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {activeTab === 'ultimos' && (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs p-5 sm:p-6">
                    <div className="mb-5 flex flex-wrap justify-between items-center gap-3 bg-slate-50/80 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200/70 dark:border-slate-800">
                        <div>
                            <h3 className="font-extrabold text-slate-900 dark:text-white text-base">Atividade Financeira Recente</h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">Listagem das últimas 10 transações adicionadas à conta geral da igreja.</p>
                        </div>
                        <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200/70 dark:border-emerald-500/30 px-2.5 py-1 rounded-md tracking-wider">Histórico Realtime</span>
                    </div>

                    {recentFinances.length > 0 ? (
                        <div className="overflow-x-auto">
                            <table className="gipp-table w-full text-left text-xs border-collapse">
                                <thead>
                                    <tr className="text-slate-400 dark:text-slate-500 uppercase tracking-wider font-bold border-b border-slate-200/80 dark:border-slate-800">
                                        <th className="pb-3 font-bold pr-4 text-left">Data</th>
                                        <th className="pb-3 font-bold pr-4 text-left">Tipo / Fluxo</th>
                                        <th className="pb-3 font-bold pr-4 text-left">Descritivo</th>
                                        <th className="pb-3 font-bold pr-4 text-left">Categoria/Método</th>
                                        <th className="pb-3 font-bold text-right pr-4">Valor</th>
                                        <th className="pb-3 font-bold text-center">Ações</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {recentFinances.map(item => (
                                        <tr key={item.id} className="border-b border-slate-100 dark:border-slate-800/80 last:border-none hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                                            <td className="py-3.5 font-semibold text-slate-600 dark:text-slate-300 pr-4 tabular-nums whitespace-nowrap">{item.data_competencia ? item.data_competencia.split('-').reverse().join('/') : '-'}</td>
                                            <td className="py-3.5 pr-4 whitespace-nowrap">
                                                {item.tipo === 'entrada' ? (
                                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200/70 dark:border-emerald-500/30 px-2 py-0.5 rounded-md uppercase">
                                                        <ArrowUpCircle size={12}/> Entrada
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/15 border border-rose-200/70 dark:border-rose-500/30 px-2 py-0.5 rounded-md uppercase">
                                                        <ArrowDownCircle size={12}/> Saída
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-3.5 text-slate-800 dark:text-slate-100 font-bold pr-4 max-w-[220px] truncate uppercase">
                                                {item.descricao}
                                                {item.membro_nome && <div className="text-[10px] text-slate-500 dark:text-slate-400 font-medium mt-0.5 normal-case">Contribuinte: {item.membro_nome}</div>}
                                            </td>
                                            <td className="py-3.5 text-slate-600 dark:text-slate-300 pr-4">
                                                <div className="font-bold">{item.categoria}</div>
                                                <div className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold tracking-wider">{item.forma_pagamento} · {item.status === 'pago' ? 'PAGO' : 'PENDENTE'}</div>
                                            </td>
                                            <td className={`py-3.5 text-right font-black pr-4 tabular-nums whitespace-nowrap ${item.tipo === 'entrada' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-white'}`}>
                                                R$ {parseFloat(item.valor || 0).toFixed(2)}
                                            </td>
                                            <td className="py-3.5 text-center">
                                                <button
                                                    onClick={() => handleDeleteRecent(item.id, item.tipo, item.valor)}
                                                    className="p-1.5 text-rose-500 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 rounded-lg transition-colors cursor-pointer"
                                                    title="Remover transação"
                                                >
                                                    <Trash2 size={15}/>
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="py-12 text-center text-slate-400 dark:text-slate-500 text-sm font-medium">Nenhum lançamento financeiro registrado até o momento.</div>
                    )}
                </div>
            )}

            {activeTab === 'conciliacao' && (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs p-5 sm:p-7">
                    <div className="flex flex-col md:flex-row gap-4 md:items-center justify-between pb-5 border-b border-slate-100 dark:border-slate-800 mb-6">
                        <div>
                            <h3 className="font-extrabold text-slate-900 dark:text-white text-base sm:text-lg">Conciliador Eletrônico de PIX</h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">Bata instantaneamente notificações de depósito bancário PIX enviadas por membros com o extrato real.</p>
                        </div>
                        <button
                            disabled={autoPixScanning}
                            onClick={handleAutoValidatePix}
                            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer shrink-0"
                        >
                            {autoPixScanning ? 'Varrendo rede...' : 'Iniciar Sincronização Bancária'}
                        </button>
                    </div>

                    {autoPixScanning || autoPixLogs.length > 0 ? (
                        <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 font-mono text-xs text-emerald-400 max-h-72 overflow-y-auto space-y-2 custom-scrollbar">
                            {autoPixLogs.map((log, lIdx) => (
                                <div key={lIdx} className="leading-relaxed animate-fade-in">{log}</div>
                            ))}
                            {autoPixScanning && (
                                <div className="flex items-center gap-2 text-slate-400 pt-1">
                                    <Loader2 size={13} className="animate-spin text-emerald-400" /> Varrendo gateway eletrônico...
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="text-center py-12 bg-slate-50/70 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl text-slate-400">
                            <Zap size={36} className="mx-auto text-slate-300 dark:text-slate-600 mb-3"/>
                            <h4 className="font-bold text-slate-700 dark:text-slate-200 mb-1">Pronto para Varredura</h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">Clique no botão superior para realizar uma busca automatizada por notificações enviadas de dízimos/ofertas em PIX e conciliá-las.</p>
                        </div>
                    )}
                </div>
            )}

            {activeTab === 'remessas' && (
                <ModuloRemessasCongregacoes />
            )}

            {activeTab === 'irpf' && (
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs">
                    <InformeRendimentosIRPF />
                </div>
            )}
        </div>
    );
};


export default ModulePortalTesoureiro;
