import React, { useState, useEffect, useContext, createContext, useMemo, memo, useRef, isValidElement } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { toPng, toJpeg, toBlob } from 'html-to-image';
import { 
  PieChart, Pie, Cell, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar, Legend, LineChart, Line, ReferenceLine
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

import { ChurchContext } from '../context/ChurchContext';

import {
  CachedImage, callGeminiAI, resizeImageAndCompress,
  Button, FormInput, FormSelect, BackupModal, ConfirmModal,
  GenericTable, GenericModal, PageBoundaryIndicators, DocumentPreviewModal, PrintSystem,
  AutocompleteRecipient, SharedEmailModule,
  playMenuSound, playNotificationSound, getTodayDate, formatDateLocal, isValidCPF, formatCPF,
  copyToClipboard, generatePixPayload, safeRender, safeText, ICON_MAP, getIcon, THEME_COLORS, REGRA_DOMINGOS, PortalHeader
} from '../App';
import { isLancamentoValidado } from '../utils/financialAudit';

// Exporting component
const DashboardModule = () => {
    const { db, addToast, isOnline, user } = useContext(ChurchContext);
    const [isExporting, setIsExporting] = useState(false);
    const [congregacaoFilter, setCongregacaoFilter] = useState('todas');
    const dashboardRef = useRef(null);

    // States and helper utilities for the interactive Aniversariantes do Mês widget
    const [birthdaySearch, setBirthdaySearch] = useState('');
    const [selectedBirthdayMonth, setSelectedBirthdayMonth] = useState(new Date().getMonth());

    const parseBirthMonthDay = (birthDateStr?: string): { monthIndex: number; day: number } | null => {
        if (!birthDateStr || typeof birthDateStr !== 'string') return null;
        const clean = birthDateStr.trim().split('T')[0];
        if (clean.includes('-')) {
            const parts = clean.split('-');
            if (parts.length < 3) return null;
            const month = parseInt(parts[1], 10);
            const day = parseInt(parts[2], 10);
            if (Number.isNaN(month) || Number.isNaN(day) || month < 1 || month > 12 || day < 1 || day > 31) return null;
            return { monthIndex: month - 1, day };
        }
        if (clean.includes('/')) {
            const parts = clean.split('/');
            if (parts.length < 2) return null;
            const day = parseInt(parts[0], 10);
            const month = parseInt(parts[1], 10);
            if (Number.isNaN(month) || Number.isNaN(day) || month < 1 || month > 12 || day < 1 || day > 31) return null;
            return { monthIndex: month - 1, day };
        }
        return null;
    };

    const isBirthdayToday = (birthDateStr?: string) => {
        const parsed = parseBirthMonthDay(birthDateStr);
        if (!parsed) return false;
        const d = new Date();
        return parsed.monthIndex === d.getMonth() && parsed.day === d.getDate();
    };

    const getPastelBg = (name: string) => {
        const colors = [
            'bg-indigo-50 dark:bg-indigo-500/15 border-indigo-200/70 dark:border-indigo-500/30 text-indigo-700 dark:text-indigo-300',
            'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200/70 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300',
            'bg-amber-50 dark:bg-amber-500/15 border-amber-200/70 dark:border-amber-500/30 text-amber-700 dark:text-amber-300',
            'bg-rose-50 dark:bg-rose-500/15 border-rose-200/70 dark:border-rose-500/30 text-rose-700 dark:text-rose-300',
            'bg-sky-50 dark:bg-sky-500/15 border-sky-200/70 dark:border-sky-500/30 text-sky-700 dark:text-sky-300',
            'bg-violet-50 dark:bg-violet-500/15 border-violet-200/70 dark:border-violet-500/30 text-violet-700 dark:text-violet-300',
            'bg-pink-50 dark:bg-pink-500/15 border-pink-200/70 dark:border-pink-500/30 text-pink-700 dark:text-pink-300',
            'bg-fuchsia-50 dark:bg-fuchsia-500/15 border-fuchsia-200/70 dark:border-fuchsia-500/30 text-fuchsia-700 dark:text-fuchsia-300'
        ];
        let hash = 0;
        const safeName = name || 'Membro';
        for (let i = 0; i < safeName.length; i++) {
            hash = safeName.charCodeAt(i) + ((hash << 5) - hash);
        }
        return colors[Math.abs(hash) % colors.length];
    };

    const isPastorOrTesoureiro = useMemo(() => {
        if (!user) return false;
        
        const isMaster = user?.nivel === 'master';
        
        const portalPastorRolesStr = db.igreja?.portal_pastor_lideres_funcoes || ['PASTOR PRESIDENTE', 'PASTOR AUXILIAR'];
        const portalTesoureiroRolesStr = db.igreja?.portal_tesoureiro_lideres_funcoes || ['TESOUREIRO', 'CONTADOR', 'ADMINISTRADOR'];

        const isPastor = user?.cargo?.toLowerCase().includes('pastor') || 
                         user?.funcao?.toLowerCase().includes('pastor') || 
                         user?.nivel === 'pastor' ||
                         (user?.funcao_administrativa && portalPastorRolesStr.includes(user.funcao_administrativa.toUpperCase())) ||
                         (db.igreja?.pastor && user?.nome && db.igreja.pastor.toLowerCase().trim() === user.nome.toLowerCase().trim());
                         
        const isTesoureiro = user?.cargo?.toLowerCase().includes('tesour') || 
                             user?.funcao?.toLowerCase().includes('tesour') || 
                             user?.nivel === 'tesour' || 
                             (user?.funcao_administrativa && portalTesoureiroRolesStr.includes(user.funcao_administrativa.toUpperCase())) ||
                             (db.igreja?.tesoureiro1 && user?.nome && db.igreja.tesoureiro1.toLowerCase().trim() === user.nome.toLowerCase().trim()) || 
                             (db.igreja?.tesoureiro2 && user?.nome && db.igreja.tesoureiro2.toLowerCase().trim() === user.nome.toLowerCase().trim());
                             
        return isMaster || isPastor || isTesoureiro;
    }, [user, db.igreja]);

    useEffect(() => {
        // Nothing here anymore
    }, []);

    const today = new Date();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    const currentMonthStr = today.toISOString().slice(0, 7);
    const monthNames = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

    const filterByCongregacao = (item) => {
        if (congregacaoFilter === 'todas') return true;
        if (congregacaoFilter === 'sede') return !item.congregacao_id || item.congregacao_id === 'sede';
        return item.congregacao_id === congregacaoFilter;
    };

    const totalMembros = (db.membros || []).filter(filterByCongregacao).length || 0;
    const alunosFiltrados = (db.ebd?.alunos || []).filter(a => {
        const m = db.membros.find(mem => mem.id === a.membro_id);
        return m ? filterByCongregacao(m) : true;
    });
    const totalAlunosEBD = alunosFiltrados.length || 0;
    
    const carnesFiltrados = (db.carnes || []).filter(c => {
        const m = db.membros.find(mem => mem.id === c.membro_id);
        return m ? filterByCongregacao(m) : true;
    });
    const totalParticipantesCarnes = new Set(carnesFiltrados.map(c => c.membro_id)).size || 0;

    const dataEngajamento = [
        { name: 'Total Membros', valor: totalMembros, fill: '#6366f1' },
        { name: 'Alunos EBD', valor: totalAlunosEBD, fill: '#ec4899' },
        { name: 'Missões (Carnês)', valor: totalParticipantesCarnes, fill: '#10b981' },
    ];

    let criancas = 0, jovens = 0, adultos = 0, idosos = 0;
    (db.membros || []).filter(filterByCongregacao).forEach(m => {
        if (m.data_nascimento) {
            const birth = new Date(m.data_nascimento);
            let age = today.getFullYear() - birth.getFullYear();
            const mdiff = today.getMonth() - birth.getMonth();
            if (mdiff < 0 || (mdiff === 0 && today.getDate() < birth.getDate())) age--;
            if (age <= 12) criancas++;
            else if (age <= 25) jovens++;
            else if (age < 60) adultos++;
            else idosos++;
        }
    });
    
    const dataIdade = [
        { name: 'Crianças (0-12)', value: criancas, fill: '#3b82f6' },
        { name: 'Jovens (13-25)', value: jovens, fill: '#8b5cf6' },
        { name: 'Adultos (26-59)', value: adultos, fill: '#f59e0b' },
        { name: 'Idosos (60+)', value: idosos, fill: '#ef4444' },
    ];

    const estadoCivilCount = { Casado: 0, Solteiro: 0, Viuvo: 0, Outros: 0 };
    (db.membros || []).filter(filterByCongregacao).forEach(m => {
        const ec = m.estado_civil ? m.estado_civil.toLowerCase().trim() : 'não informado';
        if (ec.includes('casad')) estadoCivilCount.Casado++;
        else if (ec.includes('solteir')) estadoCivilCount.Solteiro++;
        else if (ec.includes('viuv')) estadoCivilCount.Viuvo++;
        else estadoCivilCount.Outros++;
    });
    
    const dataEstadoCivil = [
        { name: 'Casados', value: estadoCivilCount.Casado, fill: '#ec4899' },
        { name: 'Solteiros', value: estadoCivilCount.Solteiro, fill: '#06b6d4' },
        { name: 'Viúvos', value: estadoCivilCount.Viuvo, fill: '#64748b' },
        { name: 'Outros', value: estadoCivilCount.Outros, fill: '#94a3b8' },
    ];

    const dizimosAnoCorrente = useMemo(() => {
        return (db.financeiro || []).filter(filterByCongregacao).filter((f: any) => {
            const cat = (f.categoria || '').toLowerCase();
            const matchCategory = cat.includes('dízimo') || cat.includes('dizimo');
            const isEntrada = f.tipo === 'entrada';
            const isValidado = isLancamentoValidado(f);
            const dateStr = f.data_pagamento || f.data_competencia || f.data_vencimento || f.data || '';
            const matchYear = dateStr.startsWith(String(currentYear));
            return matchCategory && isEntrada && isValidado && matchYear;
        });
    }, [db.financeiro, currentYear, congregacaoFilter]);

    const dataDizimosMensal = useMemo(() => {
        const monthNamesAbbr = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
        return monthNamesAbbr.map((label, idx) => {
            const mNum = String(idx + 1).padStart(2, '0');
            const total = dizimosAnoCorrente
                .filter((f: any) => {
                    const dateStr = f.data_pagamento || f.data_vencimento || f.data || '';
                    return dateStr.includes(`-${mNum}-`) || dateStr.startsWith(`${currentYear}-${mNum}`);
                })
                .reduce((acc, curr) => acc + (parseFloat(curr.valor) || 0), 0);
            
            return {
                mes: label,
                "Dízimos (R$)": parseFloat(total.toFixed(2))
            };
        });
    }, [dizimosAnoCorrente, currentYear]);

    const aniversariantes = (db.membros || []).filter(filterByCongregacao).filter(m => {
        const parsed = parseBirthMonthDay(m.data_nascimento);
        return parsed !== null && parsed.monthIndex === currentMonth;
    }).sort((a, b) => (parseBirthMonthDay(a.data_nascimento)?.day || 0) - (parseBirthMonthDay(b.data_nascimento)?.day || 0));

    const birthdayDistribution = useMemo(() => {
        const monthAbbrs = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
        const buckets: Array<{
            monthIndex: number;
            mes: string;
            mesCompleto: string;
            quantidade: number;
            percentual: number;
            isCurrentMonth: boolean;
            membros: Array<{ nome: string; day: number }>;
        }> = monthAbbrs.map((abbr, idx) => ({
            monthIndex: idx,
            mes: abbr,
            mesCompleto: monthNames[idx],
            quantidade: 0,
            percentual: 0,
            isCurrentMonth: idx === currentMonth,
            membros: []
        }));

        const scopedMembers = (db.membros || []).filter(filterByCongregacao);
        let totalComData = 0;

        scopedMembers.forEach((m: any) => {
            const parsed = parseBirthMonthDay(m.data_nascimento);
            if (!parsed) return;
            totalComData += 1;
            buckets[parsed.monthIndex].quantidade += 1;
            buckets[parsed.monthIndex].membros.push({
                nome: safeText(m.nome || 'Membro'),
                day: parsed.day
            });
        });

        buckets.forEach(bucket => {
            bucket.membros.sort((a, b) => a.day - b.day);
            bucket.percentual = totalComData > 0 ? Math.round((bucket.quantidade / totalComData) * 100) : 0;
        });

        const peakMonth = buckets.reduce((best, item) => (item.quantidade > best.quantidade ? item : best), buckets[0]);
        const mediaMensal = totalComData > 0 ? Number((totalComData / 12).toFixed(1)) : 0;

        return {
            months: buckets,
            totalComData,
            semDataCount: Math.max(0, scopedMembers.length - totalComData),
            currentMonthCount: buckets[currentMonth]?.quantidade || 0,
            peakMonth,
            mediaMensal
        };
    }, [db.membros, congregacaoFilter, currentMonth]);

    const filteredAniversariantes = useMemo(() => {
        return (db.membros || [])
            .filter(filterByCongregacao)
            .filter(m => {
                const parsed = parseBirthMonthDay(m.data_nascimento);
                if (!parsed) return false;
                
                const matchMonth = parsed.monthIndex === selectedBirthdayMonth;
                const matchSearch = birthdaySearch.trim() === '' || 
                    (m.nome || '').toLowerCase().includes(birthdaySearch.toLowerCase()) || 
                    (m.cargo || '').toLowerCase().includes(birthdaySearch.toLowerCase()) ||
                    (m.telefone || '').includes(birthdaySearch);
                    
                return matchMonth && matchSearch;
            })
            .sort((a, b) => {
                const dayA = parseBirthMonthDay(a.data_nascimento)?.day || 0;
                const dayB = parseBirthMonthDay(b.data_nascimento)?.day || 0;
                return dayA - dayB;
            });
    }, [db.membros, congregacaoFilter, selectedBirthdayMonth, birthdaySearch]);

    const despesasVencer = (db.financeiro || []).filter(filterByCongregacao).filter(f => {
        return f.tipo === 'saida' && f.status === 'pendente' && f.data_vencimento && f.data_vencimento.startsWith(currentMonthStr);
    }).sort((a,b) => new Date(a.data_vencimento).getTime() - new Date(b.data_vencimento).getTime());

    const totalDespesasVencer = despesasVencer.reduce((acc, curr) => acc + (parseFloat(curr.valor) || 0), 0);
    const agendaMes = (db.agenda || []).filter(filterByCongregacao).filter(a => a.data && a.data.startsWith(currentMonthStr)).sort((a,b) => new Date(a.data).getTime() - new Date(b.data).getTime());
    const tarefasMes = (db.tarefas || []).filter(t => t.data && t.data.startsWith(currentMonthStr)).sort((a,b) => new Date(a.data).getTime() - new Date(b.data).getTime());

    const handleExportDashboard = async () => {
        setIsExporting(true);
        addToast("A gerar resumo visual. Aguarde...", "info");
        try {
            await new Promise(r => setTimeout(r, 400));
            const dataUrl = await toPng(dashboardRef.current, {
                pixelRatio: 2,
                backgroundColor: "#f0f4f8",
                style: { transform: 'scale(1)', transformOrigin: 'top left' }
            });
            const link = document.createElement('a');
            link.download = `Resumo_GIPP_${monthNames[currentMonth]}_${currentYear}.png`;
            link.href = dataUrl;
            link.click();
            addToast("Resumo exportado com sucesso!", "success");
        } catch (e) {
            console.error(e);
            addToast("Erro ao exportar o dashboard.", "error");
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <div className="space-y-6 animate-entrance pb-10">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                <div>
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">Dashboard Interativo</h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium mt-0.5">Visão geral · {monthNames[currentMonth]} {currentYear}</p>
                </div>
                <div className="flex flex-wrap gap-2.5 items-center w-full md:w-auto">
                    <select value={congregacaoFilter} onChange={e => setCongregacaoFilter(e.target.value)} className="bg-slate-50 dark:bg-slate-800/80 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all cursor-pointer">
                        <option value="todas">Matriz (Visão Global)</option>
                        <option value="sede">Sede Principal</option>
                        {(db.congregacoes||[]).map(c=><option key={c.id} value={c.id}>{c.nome}</option>)}
                    </select>
                    <button onClick={handleExportDashboard} disabled={isExporting} className="bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white px-4 py-2.5 rounded-xl shadow-xs flex items-center gap-2 text-xs font-semibold transition-all disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0">
                        {isExporting ? <Loader2 size={15} className="animate-spin"/> : <Download size={15}/>}
                        <span className="hidden sm:inline">{isExporting ? 'A Exportar...' : 'Exportar Resumo'}</span>
                        <span className="sm:hidden">{isExporting ? '...' : 'Exportar'}</span>
                    </button>
                    <div className={`px-3.5 py-2.5 rounded-xl border flex items-center gap-2 whitespace-nowrap shrink-0 ${isOnline ? 'bg-slate-50 dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-700' : 'bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30'}`}>
                        <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
                        <span className={`text-xs font-semibold hidden sm:inline ${isOnline ? 'text-slate-600 dark:text-slate-300' : 'text-amber-700 dark:text-amber-300'}`}>
                            {isOnline ? 'Sistema Online' : 'Modo Offline'}
                        </span>
                    </div>
                </div>
            </div>

            <div ref={dashboardRef} className="space-y-6 pb-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                    <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs hover:border-indigo-300 dark:hover:border-indigo-500/40 transition-all duration-200 flex flex-col justify-between">
                        <div>
                            <div className="flex justify-between items-start mb-4">
                                <div className="p-2.5 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 rounded-xl"><Users size={22}/></div>
                                <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">Ativos</span>
                            </div>
                            <h3 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight tabular-nums mb-1">{totalMembros}</h3>
                            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-4">Total de Membros</p>
                        </div>
                        <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                            <div className="flex justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1.5 tabular-nums">
                                <span>Alunos EBD</span>
                                <span className="text-indigo-600 dark:text-indigo-400">{totalAlunosEBD} ({totalMembros > 0 ? ((totalAlunosEBD/totalMembros)*100).toFixed(0) : 0}%)</span>
                            </div>
                            <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                <div className="h-full bg-indigo-500 rounded-full transition-all duration-500" style={{width: `${totalMembros > 0 ? (totalAlunosEBD/totalMembros)*100 : 0}%`}}></div>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs hover:border-rose-300 dark:hover:border-rose-500/40 transition-all duration-200 flex flex-col justify-between">
                        <div>
                            <div className="flex justify-between items-start mb-4">
                                <div className="p-2.5 bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 rounded-xl"><DollarSign size={22}/></div>
                                <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 tabular-nums">{despesasVencer.length} Pendentes</span>
                            </div>
                            <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight tabular-nums mb-1">R$ {totalDespesasVencer.toFixed(2)}</h3>
                            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-4">A Vencer ({monthNames[currentMonth]})</p>
                        </div>
                        <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                            <p className="text-xs text-rose-600 dark:text-rose-400 font-semibold tabular-nums">
                                Próx: {despesasVencer[0] ? formatDateLocal(despesasVencer[0].data_vencimento) : 'Sem pendências'}
                            </p>
                        </div>
                    </div>

                    <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs hover:border-amber-300 dark:hover:border-amber-500/40 transition-all duration-200 flex flex-col justify-between">
                        <div>
                            <div className="flex justify-between items-start mb-4">
                                <div className="p-2.5 bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 rounded-xl"><Gift size={22}/></div>
                                <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">{monthNames[currentMonth]}</span>
                            </div>
                            <h3 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight tabular-nums mb-1">{aniversariantes.length}</h3>
                            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Aniversariantes ({monthNames[currentMonth]})</p>
                        </div>
                        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex -space-x-2 overflow-hidden">
                            {aniversariantes.slice(0, 5).map((a, i) => (
                                <div key={i} className="w-8 h-8 rounded-full border-2 border-white dark:border-slate-900 bg-amber-100 dark:bg-amber-500/20 flex items-center justify-center text-[11px] font-bold text-amber-800 dark:text-amber-300" title={`${a.nome} - Dia ${a.data_nascimento.split('-')[2]}`}>
                                    {a.nome.charAt(0)}
                                </div>
                            ))}
                            {aniversariantes.length > 5 && <div className="w-8 h-8 rounded-full border-2 border-white dark:border-slate-900 bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-[10px] font-bold text-slate-700 dark:text-slate-200 tabular-nums">+{aniversariantes.length-5}</div>}
                        </div>
                    </div>

                    <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs hover:border-emerald-300 dark:hover:border-emerald-500/40 transition-all duration-200 flex flex-col justify-between">
                        <div>
                            <div className="flex justify-between items-start mb-4">
                                <div className="p-2.5 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 rounded-xl"><Globe size={22}/></div>
                                <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">Missões</span>
                            </div>
                            <h3 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight tabular-nums mb-1">{totalParticipantesCarnes}</h3>
                            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-4">Contribuintes Missões</p>
                        </div>
                        <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                            <div className="flex justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1.5 tabular-nums">
                                <span>Engajamento</span>
                                <span className="text-emerald-600 dark:text-emerald-400">{totalMembros > 0 ? ((totalParticipantesCarnes/totalMembros)*100).toFixed(0) : 0}%</span>
                            </div>
                            <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                <div className="h-full bg-emerald-500 rounded-full transition-all duration-500" style={{width: `${totalMembros > 0 ? (totalParticipantesCarnes/totalMembros)*100 : 0}%`}}></div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                    <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs lg:col-span-2">
                        <div className="flex items-center justify-between mb-6 pb-3 border-b border-slate-100 dark:border-slate-800">
                            <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white flex items-center gap-2.5">
                                <Activity size={19} className="text-indigo-600 dark:text-indigo-400"/> Comparativo de Engajamento
                            </h3>
                        </div>
                        <div className="h-64 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={dataEngajamento} layout="vertical" margin={{top: 5, right: 30, left: 40, bottom: 5}}>
                                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#cbd5e1" strokeOpacity={0.35}/>
                                    <XAxis type="number" hide/>
                                    <YAxis dataKey="name" type="category" width={105} tick={{fontSize: 11, fontWeight: 600, fill: '#64748b'}} interval={0} axisLine={false} tickLine={false}/>
                                    <RechartsTooltip 
                                        contentStyle={{backgroundColor: '#0f172a', color: '#f8fafc', borderRadius: '12px', border: '1px solid #334155', fontSize: '12px', boxShadow: '0 8px 20px -4px rgba(0, 0, 0, 0.25)'}}
                                        itemStyle={{color: '#f8fafc', fontWeight: 600}}
                                        labelStyle={{color: '#cbd5e1', fontWeight: 700, marginBottom: '2px'}}
                                        cursor={{fill: 'rgba(99, 102, 241, 0.06)'}}
                                    />
                                    <Bar dataKey="valor" radius={[0, 8, 8, 0]} barSize={24} animationDuration={900}>
                                        {dataEngajamento.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.fill} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                        <div className="flex items-center justify-between mb-6 pb-3 border-b border-slate-100 dark:border-slate-800">
                            <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white flex items-center gap-2.5">
                                <Users size={19} className="text-blue-500"/> Faixa Etária
                            </h3>
                        </div>
                        <div className="h-64 w-full relative">
                             <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie 
                                        data={dataIdade} 
                                        cx="50%" 
                                        cy="46%" 
                                        innerRadius={52} 
                                        outerRadius={80} 
                                        paddingAngle={4} 
                                        dataKey="value"
                                    >
                                        {dataIdade.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.fill} />
                                        ))}
                                    </Pie>
                                    <RechartsTooltip contentStyle={{backgroundColor: '#0f172a', color: '#f8fafc', borderRadius: '12px', border: '1px solid #334155', fontSize: '12px'}} itemStyle={{color: '#f8fafc'}} />
                                    <Legend verticalAlign="bottom" height={36} iconType="circle" iconSize={8} wrapperStyle={{fontSize: '11px'}}/>
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="absolute inset-0 pb-8 flex items-center justify-center pointer-events-none">
                                <span className="text-2xl font-extrabold text-slate-400 dark:text-slate-500 tabular-nums">{totalMembros}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Evolução de Dízimos */}
                {isPastorOrTesoureiro && (
                    <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
                            <div>
                                <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white flex items-center gap-2.5">
                                    <TrendingUp size={19} className="text-emerald-500" /> Evolução Mensal de Entradas de Dízimos
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">Histórico acumulado mês a mês do ano de {currentYear}</p>
                            </div>
                            <div className="bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold text-xs px-3.5 py-2 rounded-xl border border-emerald-200/70 dark:border-emerald-500/30 flex items-center gap-1.5 tabular-nums whitespace-nowrap shrink-0">
                                <DollarSign size={14} />
                                Total Geral: R$ {dizimosAnoCorrente.reduce((acc, curr) => acc + (parseFloat(curr.valor) || 0), 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </div>
                        </div>
                        <div className="h-72 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={dataDizimosMensal} margin={{ top: 10, right: 20, left: 10, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="colorDizimos" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.22}/>
                                            <stop offset="95%" stopColor="#10b981" stopOpacity={0.0}/>
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#cbd5e1" strokeOpacity={0.35} />
                                    <XAxis dataKey="mes" tickLine={false} tick={{ fontSize: 11, fontWeight: 600, fill: '#64748b' }} axisLine={false} />
                                    <YAxis tickLine={false} tickFormatter={(val) => `R$ ${val}`} tick={{ fontSize: 11, fontWeight: 500, fill: '#64748b' }} axisLine={false} />
                                    <RechartsTooltip 
                                        formatter={(value: any) => [`R$ ${parseFloat(value).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 'Dízimos']}
                                        contentStyle={{ backgroundColor: '#0f172a', color: '#f8fafc', borderRadius: '12px', border: '1px solid #334155', fontSize: '12px' }} 
                                        itemStyle={{ color: '#34d399', fontWeight: 700 }}
                                        labelStyle={{ color: '#cbd5e1', fontWeight: 700 }}
                                    />
                                    <Area type="monotone" dataKey="Dízimos (R$)" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#colorDizimos)" animationDuration={900} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                )}

                {/* WIDGET: Distribuição Anual de Aniversariantes por Mês (Recharts) */}
                <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col">
                    <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3 pb-4 mb-5 border-b border-slate-100 dark:border-slate-800">
                        <div>
                            <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white flex items-center gap-2.5">
                                <Calendar size={19} className="text-amber-500" /> Distribuição Anual de Aniversariantes
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                                Planejamento pastoral de celebrações ao longo do ano · Clique em um mês para filtrar os aniversariantes abaixo
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs tabular-nums text-slate-600 dark:text-slate-300">
                            <span>
                                Mês atual: <strong className="text-amber-600 dark:text-amber-400">{birthdayDistribution.currentMonthCount}</strong>
                            </span>
                            <span className="text-slate-300 dark:text-slate-700">·</span>
                            <span>
                                Pico: <strong className="text-slate-900 dark:text-slate-100">
                                    {birthdayDistribution.totalComData > 0
                                        ? `${birthdayDistribution.peakMonth.mes} (${birthdayDistribution.peakMonth.quantidade})`
                                        : '—'}
                                </strong>
                            </span>
                            <span className="text-slate-300 dark:text-slate-700">·</span>
                            <span>
                                Média: <strong className="text-slate-900 dark:text-slate-100">{birthdayDistribution.mediaMensal}/mês</strong>
                            </span>
                            {selectedBirthdayMonth !== currentMonth && (
                                <>
                                    <span className="text-slate-300 dark:text-slate-700">·</span>
                                    <button
                                        type="button"
                                        onClick={() => setSelectedBirthdayMonth(currentMonth)}
                                        className="text-indigo-600 dark:text-indigo-400 hover:underline font-semibold cursor-pointer"
                                    >
                                        Voltar a {monthNames[currentMonth]}
                                    </button>
                                </>
                            )}
                        </div>
                    </div>

                    {birthdayDistribution.totalComData > 0 ? (
                        <>
                            <div className="h-64 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart
                                        data={birthdayDistribution.months}
                                        margin={{ top: 14, right: 16, left: -16, bottom: 2 }}
                                    >
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b8" strokeOpacity={0.22} />
                                        <XAxis
                                            dataKey="mes"
                                            axisLine={false}
                                            tickLine={false}
                                            tick={{ fill: '#64748b', fontSize: 12, fontWeight: 600 }}
                                            dy={6}
                                        />
                                        <YAxis
                                            allowDecimals={false}
                                            axisLine={false}
                                            tickLine={false}
                                            tick={{ fill: '#64748b', fontSize: 11 }}
                                        />
                                        {birthdayDistribution.mediaMensal > 0 && (
                                            <ReferenceLine
                                                y={birthdayDistribution.mediaMensal}
                                                stroke="#94a3b8"
                                                strokeDasharray="4 4"
                                                label={{
                                                    value: `Média (${birthdayDistribution.mediaMensal})`,
                                                    position: 'insideTopRight',
                                                    fill: '#64748b',
                                                    fontSize: 11,
                                                    fontWeight: 600
                                                }}
                                            />
                                        )}
                                        <RechartsTooltip
                                            cursor={{ fill: 'rgba(99, 102, 241, 0.08)' }}
                                            content={({ active, payload }) => {
                                                if (!active || !payload || !payload.length) return null;
                                                const item = payload[0].payload;
                                                const preview = item.membros.slice(0, 4);
                                                const extra = item.membros.length - preview.length;
                                                return (
                                                    <div className="bg-slate-900 text-slate-50 border border-slate-700 rounded-xl px-3.5 py-2.5 shadow-lg text-xs max-w-[240px] tabular-nums">
                                                        <div className="flex items-center justify-between gap-3 pb-1.5 mb-1.5 border-b border-slate-700/80">
                                                            <span className="font-bold text-white">{item.mesCompleto}</span>
                                                            {item.isCurrentMonth && (
                                                                <span className="text-[10px] font-bold text-amber-400">Mês atual</span>
                                                            )}
                                                        </div>
                                                        <div className="font-semibold text-amber-300">
                                                            {item.quantidade} {item.quantidade === 1 ? 'aniversariante' : 'aniversariantes'}
                                                            <span className="text-slate-400 font-normal"> · {item.percentual}% do rol</span>
                                                        </div>
                                                        {preview.length > 0 && (
                                                            <div className="mt-2 space-y-0.5 text-[11px] text-slate-300">
                                                                {preview.map((mb: { nome: string; day: number }, i: number) => (
                                                                    <div key={i} className="truncate">
                                                                        Dia {String(mb.day).padStart(2, '0')} · {mb.nome}
                                                                    </div>
                                                                ))}
                                                                {extra > 0 && (
                                                                    <div className="text-slate-400 pt-0.5">
                                                                        +{extra} {extra === 1 ? 'outro membro' : 'outros membros'}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        )}
                                                        <div className="mt-2 pt-1.5 border-t border-slate-800 text-[10px] text-slate-400">
                                                            Clique na barra para listar abaixo
                                                        </div>
                                                    </div>
                                                );
                                            }}
                                        />
                                        <Bar
                                            dataKey="quantidade"
                                            name="Aniversariantes"
                                            radius={[6, 6, 0, 0]}
                                            maxBarSize={42}
                                            className="cursor-pointer"
                                            animationDuration={700}
                                            onClick={(entry: any) => {
                                                if (entry && typeof entry.monthIndex === 'number') {
                                                    setSelectedBirthdayMonth(entry.monthIndex);
                                                }
                                            }}
                                        >
                                            {birthdayDistribution.months.map((entry) => {
                                                const isSelected = entry.monthIndex === selectedBirthdayMonth;
                                                const fill = entry.isCurrentMonth
                                                    ? '#f59e0b'
                                                    : isSelected
                                                        ? '#4f46e5'
                                                        : '#818cf8';
                                                const opacity = entry.isCurrentMonth || isSelected ? 1 : 0.62;
                                                return (
                                                    <Cell
                                                        key={`bday-cell-${entry.monthIndex}`}
                                                        fill={fill}
                                                        fillOpacity={opacity}
                                                    />
                                                );
                                            })}
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>

                            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                                    <span className="inline-flex items-center gap-1.5">
                                        <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 inline-block" />
                                        Mês atual ({monthNames[currentMonth]})
                                    </span>
                                    {selectedBirthdayMonth !== currentMonth && (
                                        <span className="inline-flex items-center gap-1.5">
                                            <span className="w-2.5 h-2.5 rounded-xs bg-indigo-600 inline-block" />
                                            Selecionado ({monthNames[selectedBirthdayMonth]})
                                        </span>
                                    )}
                                    <span className="inline-flex items-center gap-1.5">
                                        <span className="w-2.5 h-2.5 rounded-xs bg-indigo-400/70 inline-block" />
                                        Demais meses
                                    </span>
                                </div>
                                <span>
                                    {birthdayDistribution.totalComData} {birthdayDistribution.totalComData === 1 ? 'membro mapeado' : 'membros mapeados'}
                                    {birthdayDistribution.semDataCount > 0 && ` · ${birthdayDistribution.semDataCount} sem data de nascimento`}
                                </span>
                            </div>
                        </>
                    ) : (
                        <div className="py-10 flex flex-col items-center justify-center text-center">
                            <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center mb-3">
                                <Calendar size={20} className="text-slate-400" />
                            </div>
                            <p className="text-sm font-bold text-slate-700 dark:text-slate-300">Nenhuma data de nascimento cadastrada</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md">
                                Cadastre a data de nascimento no módulo de Membros para visualizar a distribuição mensal de aniversários.
                            </p>
                        </div>
                    )}
                </div>

                {/* NOVO ROW: Aniversariantes do Mês (Destaque Premium) & Estado Civil */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                    {/* Widget Avançado de Aniversariantes */}
                    <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs lg:col-span-2 flex flex-col">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-5 pb-4 border-b border-slate-100 dark:border-slate-800">
                            <div>
                                <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white flex items-center gap-2.5">
                                    <Gift size={19} className="text-amber-500" /> Aniversariantes do Mês
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">Acompanhamento pastoral de comunhão e aniversário</p>
                            </div>
                            
                            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                                {/* Search input */}
                                <div className="relative flex-1 sm:flex-initial">
                                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input 
                                        type="text" 
                                        placeholder="Buscar aniversariante..." 
                                        value={birthdaySearch}
                                        onChange={e => setBirthdaySearch(e.target.value)}
                                        className="w-full sm:w-48 pl-9 pr-7 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-800 rounded-xl text-xs text-slate-800 dark:text-slate-100 outline-none transition-all placeholder:text-slate-400"
                                    />
                                    {birthdaySearch && (
                                        <button onClick={() => setBirthdaySearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-bold text-xs cursor-pointer">×</button>
                                    )}
                                </div>
                                
                                {/* Month select selector */}
                                <select 
                                    value={selectedBirthdayMonth} 
                                    onChange={e => setSelectedBirthdayMonth(parseInt(e.target.value))}
                                    className="bg-slate-50 dark:bg-slate-800/80 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:border-indigo-500 cursor-pointer"
                                >
                                    {monthNames.map((mName, idx) => (
                                        <option key={idx} value={idx}>{mName}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {/* List/Grid of Birthday Members */}
                        <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 max-h-[19.5rem]">
                            {filteredAniversariantes.length > 0 ? (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                    {filteredAniversariantes.map((m: any, index) => {
                                        const isToday = isBirthdayToday(m.data_nascimento);
                                        const parsedDate = parseBirthMonthDay(m.data_nascimento);
                                        const dayStr = parsedDate ? String(parsedDate.day).padStart(2, '0') : '';
                                        const monthStr = parsedDate ? String(parsedDate.monthIndex + 1).padStart(2, '0') : '';
                                        
                                        const waMsg = encodeURIComponent(`Graça e paz, amado(a) obreiro(a) / irmão(ã) ${m.nome}! Passando em nome da liderança da nossa igreja para te desejar um feliz aniversário! Que o Senhor derrame infinitas bênçãos e saúde sobre sua vida neste dia tão especial. 🎉🎂🎈`);
                                        const cleanPhone = (m.telefone || '').replace(/\D/g, '');
                                        const waUrl = cleanPhone ? `https://wa.me/55${cleanPhone}?text=${waMsg}` : '';

                                        return (
                                            <div 
                                                key={m.id || index} 
                                                className={`group/bcard p-3.5 rounded-xl border transition-all duration-200 flex items-center justify-between gap-3 ${
                                                    isToday 
                                                        ? 'bg-amber-50/70 dark:bg-amber-500/10 border-amber-300 dark:border-amber-500/40 ring-1 ring-amber-400/20' 
                                                        : 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200/70 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                                                }`}
                                            >
                                                <div className="flex items-center gap-3 min-w-0">
                                                    {/* Profile picture */}
                                                    <div className="relative shrink-0">
                                                        <div className="w-11 h-11 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-center">
                                                            {m.foto ? (
                                                                <CachedImage 
                                                                    src={m.foto} 
                                                                    cacheKey={`membro_${m.id}_foto`} 
                                                                    className="w-full h-full object-cover" 
                                                                />
                                                            ) : (
                                                                <div className={`w-full h-full flex items-center justify-center text-sm font-bold uppercase ${getPastelBg(m.nome)}`}>
                                                                    {m.nome ? m.nome.charAt(0) : <User size={18} />}
                                                                </div>
                                                            )}
                                                        </div>
                                                        {isToday && (
                                                            <span className="absolute -top-1 -right-1 bg-amber-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px] shadow-xs" title="Aniversário é hoje!">
                                                                🎉
                                                            </span>
                                                        )}
                                                    </div>

                                                    {/* Text details */}
                                                    <div className="min-w-0">
                                                        <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 tracking-tight truncate group-hover/bcard:text-indigo-600 dark:group-hover/bcard:text-indigo-400 transition-colors">
                                                            {safeText(m.nome)}
                                                        </h4>
                                                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                                                            {safeText(m.cargo || 'Membro')}
                                                        </p>
                                                        <div className="mt-1 flex items-center gap-2 text-[11px] font-semibold tabular-nums">
                                                            <span className={isToday ? 'text-amber-700 dark:text-amber-300 font-bold' : 'text-indigo-600 dark:text-indigo-400'}>
                                                                Dia {dayStr}/{monthStr}
                                                            </span>
                                                            {isToday && (
                                                                <span className="text-amber-600 dark:text-amber-400 font-bold">
                                                                     · Hoje
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Action utilities (direct pastoral outreach) */}
                                                <div className="flex items-center gap-1 shrink-0">
                                                    {m.telefone ? (
                                                        <>
                                                            {waUrl && (
                                                                <a 
                                                                    href={waUrl} 
                                                                    target="_blank" 
                                                                    rel="noopener noreferrer" 
                                                                    className="p-2 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/15 rounded-lg transition-colors" 
                                                                    title="Mandar felicitações no WhatsApp"
                                                                >
                                                                    <MessageCircle size={16} />
                                                                </a>
                                                            )}
                                                            <a 
                                                                href={`tel:${m.telefone}`} 
                                                                className="p-2 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/15 rounded-lg transition-colors" 
                                                                title="Ligar para parabenizar"
                                                            >
                                                                <Phone size={15} />
                                                            </a>
                                                        </>
                                                    ) : (
                                                        <span className="text-[11px] text-slate-400 dark:text-slate-500 italic px-2">Sem fone</span>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="h-full flex flex-col items-center justify-center py-10 text-center">
                                    <div className="w-14 h-14 bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-2xl flex items-center justify-center mb-3">
                                        <Award size={22} className="text-slate-400" />
                                    </div>
                                    <p className="text-sm font-bold text-slate-700 dark:text-slate-300">Nenhum aniversariante encontrado</p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
                                        Nenhum membro faz aniversário em {monthNames[selectedBirthdayMonth]} {birthdaySearch && `contendo "${birthdaySearch}"`}.
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Estado Civil Card */}
                    <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between">
                         <div className="pb-3 border-b border-slate-100 dark:border-slate-800 mb-4">
                             <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white flex items-center gap-2.5">
                                <Heart size={19} className="text-pink-500"/> Estado Civil
                             </h3>
                             <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1">Mapeamento conjugal e demográfico para aconselhamento e cursos de casais</p>
                         </div>
                         <div className="h-52 w-full">
                              <ResponsiveContainer width="100%" height="100%">
                                 <PieChart>
                                     <Pie 
                                         data={dataEstadoCivil} 
                                         cx="50%" 
                                         cy="45%" 
                                         innerRadius={42} 
                                         outerRadius={70} 
                                         paddingAngle={4} 
                                         dataKey="value"
                                     >
                                         {dataEstadoCivil.map((entry, index) => (
                                             <Cell key={`cell-${index}`} fill={entry.fill} />
                                         ))}
                                     </Pie>
                                     <RechartsTooltip contentStyle={{backgroundColor: '#0f172a', color: '#f8fafc', borderRadius: '12px', border: '1px solid #334155', fontSize: '12px'}} itemStyle={{color: '#f8fafc'}} />
                                     <Legend layout="horizontal" verticalAlign="bottom" align="center" iconType="circle" iconSize={8} wrapperStyle={{fontSize: '11px'}}/>
                                 </PieChart>
                             </ResponsiveContainer>
                         </div>
                    </div>
                </div>

                {/* Agenda & Tarefas (Expansão do Rodapé do Dashboard) */}
                <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col">
                    <div className="pb-4 border-b border-slate-100 dark:border-slate-800 mb-5">
                        <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white flex items-center gap-2.5">
                            <Calendar size={19} className="text-indigo-600 dark:text-indigo-400"/> Agenda & Tarefas ({monthNames[currentMonth]} {currentYear})
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">Controle integrado de compromissos administrativos e escala litúrgica da congregação</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div className="bg-slate-50/70 dark:bg-slate-800/40 rounded-xl p-4 sm:p-5 border border-slate-200/70 dark:border-slate-800 overflow-y-auto custom-scrollbar max-h-72">
                            <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-4 pb-2 border-b border-slate-200/60 dark:border-slate-700/60">Eventos Confirmados / Atividades Litúrgicas</h4>
                            {agendaMes.length > 0 ? (
                                <div className="space-y-3">
                                    {agendaMes.map((evt, i) => (
                                        <div key={i} className="flex gap-3.5 items-center p-2.5 hover:bg-white dark:hover:bg-slate-800/80 rounded-xl transition-colors">
                                            <div className="bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 w-11 h-11 rounded-xl flex flex-col items-center justify-center leading-none shrink-0 border border-indigo-200/60 dark:border-indigo-500/30 tabular-nums">
                                                <span className="text-[10px] font-bold uppercase">{monthNames[currentMonth].slice(0,3)}</span>
                                                <span className="text-base font-extrabold">{evt.data.split('-')[2]}</span>
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">{evt.titulo}</p>
                                                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 truncate tabular-nums">{evt.hora} · {evt.local}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-8">
                                    <p className="text-xs text-slate-400 dark:text-slate-500">Nenhum evento este mês.</p>
                                </div>
                            )}
                        </div>
                        <div className="bg-slate-50/70 dark:bg-slate-800/40 rounded-xl p-4 sm:p-5 border border-slate-200/70 dark:border-slate-800 overflow-y-auto custom-scrollbar max-h-72">
                            <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-4 pb-2 border-b border-slate-200/60 dark:border-slate-700/60">Tarefas de Gestão Obreira e Administrativas</h4>
                            {tarefasMes.length > 0 ? (
                                <div className="space-y-3">
                                    {tarefasMes.map((task, i) => (
                                        <div key={i} className="flex gap-3 items-start p-2.5 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200/60 dark:border-slate-800 transition-colors">
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{task.descricao}</p>
                                                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1 flex items-center gap-2 tabular-nums">
                                                    <span className={`font-semibold ${task.status === 'Concluido' ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>{task.status}</span>
                                                    {task.data && <span>· {formatDateLocal(task.data)}</span>}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-8">
                                    <p className="text-xs text-slate-400 dark:text-slate-500">Nenhuma tarefa este mês.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};


export default DashboardModule;

