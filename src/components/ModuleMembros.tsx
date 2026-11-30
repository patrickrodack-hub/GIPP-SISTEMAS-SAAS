import React, { useState, useEffect, useContext, createContext, useMemo, memo, useRef, isValidElement } from 'react';
import { createPortal } from 'react-dom';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { toPng, toJpeg, toBlob } from 'html-to-image';
import JSZip from 'jszip';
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
  Inbox, Send as SendIcon, Reply, Forward, MoreHorizontal, Key, Headset, Server, Sliders,
  ArrowRightLeft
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
import { InformeRendimentosIRPF } from './InformeRendimentosIRPF';
import { ProntuarioMinisterial } from './ProntuarioMinisterial';
import { CartaTransferenciaEclesiastica } from './CartaTransferenciaEclesiastica';
import { GestaoVisitasPastorais } from './GestaoVisitasPastorais';
import { getBodaInfoByYears } from '../data/bodasData';

const MONTH_NAMES_PT = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

const parseMemberDateParts = (dateStr?: string): { monthIndex: number; day: number; year: number | null } | null => {
    if (!dateStr || typeof dateStr !== 'string') return null;
    const clean = dateStr.trim().split('T')[0];
    if (clean.includes('-')) {
        const parts = clean.split('-');
        if (parts.length < 3) return null;
        const year = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10);
        const day = parseInt(parts[2], 10);
        if (Number.isNaN(month) || Number.isNaN(day) || month < 1 || month > 12 || day < 1 || day > 31) return null;
        return { monthIndex: month - 1, day, year: Number.isNaN(year) ? null : year };
    }
    if (clean.includes('/')) {
        const parts = clean.split('/');
        if (parts.length < 2) return null;
        const day = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10);
        const year = parts.length >= 3 ? parseInt(parts[2], 10) : NaN;
        if (Number.isNaN(month) || Number.isNaN(day) || month < 1 || month > 12 || day < 1 || day > 31) return null;
        return { monthIndex: month - 1, day, year: Number.isNaN(year) ? null : year };
    }
    return null;
};

// Exporting component
const ModuleMembros = memo(() => { 
    const { db, setPrintMode, setPrintData, setPreviewOpen, addToast } = useContext(ChurchContext); 
    const [congregacaoFilter, setCongregacaoFilter] = useState('todas');
    const [onlyBirthdayMonth, setOnlyBirthdayMonth] = useState(false);
    const [onlyWeddingAnniversaryMonth, setOnlyWeddingAnniversaryMonth] = useState(false);
    const [prontuarioModalMembroId, setProntuarioModalMembroId] = useState<string | null>(null);
    const [informeIrpfMembroId, setInformeIrpfMembroId] = useState<string | null>(null);
    const [cartaTransferenciaMembroId, setCartaTransferenciaMembroId] = useState<string | null>(null);
    const [visitasModalMembroId, setVisitasModalMembroId] = useState<string | null>(null);

    const today = new Date();
    const currentYear = today.getFullYear();
    const currentMonthIndex = today.getMonth();
    const currentDay = today.getDate();
    const currentMonthName = MONTH_NAMES_PT[currentMonthIndex];

    const getBirthdayStatus = (birthDateStr?: string) => {
        const parsed = parseMemberDateParts(birthDateStr);
        if (!parsed) return { isBirthdayMonth: false, isToday: false, day: 0, month: 0 };
        const isBirthdayMonth = parsed.monthIndex === currentMonthIndex;
        const isToday = isBirthdayMonth && parsed.day === currentDay;
        return { isBirthdayMonth, isToday, day: parsed.day, month: parsed.monthIndex + 1 };
    };

    const getWeddingAnniversaryStatus = (weddingDateStr?: string) => {
        const parsed = parseMemberDateParts(weddingDateStr);
        if (!parsed) {
            return { isAnniversaryMonth: false, isToday: false, day: 0, month: 0, years: 0, bodaNome: '' };
        }
        const isAnniversaryMonth = parsed.monthIndex === currentMonthIndex;
        const isToday = isAnniversaryMonth && parsed.day === currentDay;
        const years = parsed.year ? Math.max(0, currentYear - parsed.year) : 0;
        const bodaNome = isAnniversaryMonth && parsed.year ? getBodaInfoByYears(years).nome : '';
        return { isAnniversaryMonth, isToday, day: parsed.day, month: parsed.monthIndex + 1, years, bodaNome };
    };
    
    const membrosCongregacao = (db.membros || []).filter(m => 
        congregacaoFilter === 'todas' || 
        m.congregacao_id === congregacaoFilter || 
        (!m.congregacao_id && congregacaoFilter === 'sede')
    ).sort((a: any, b: any) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR', { sensitivity: 'base' }));

    const aniversariantesMesCount = useMemo(
        () => membrosCongregacao.filter(m => getBirthdayStatus(m.data_nascimento).isBirthdayMonth).length,
        [membrosCongregacao, currentMonthIndex, currentDay]
    );

    const aniversariantesCasamentoMesCount = useMemo(
        () => membrosCongregacao.filter(m => getWeddingAnniversaryStatus(m.data_casamento).isAnniversaryMonth).length,
        [membrosCongregacao, currentMonthIndex, currentDay, currentYear]
    );

    const membrosFiltrados = useMemo(
        () => {
            if (onlyBirthdayMonth && onlyWeddingAnniversaryMonth) {
                return membrosCongregacao.filter(
                    m => getBirthdayStatus(m.data_nascimento).isBirthdayMonth || getWeddingAnniversaryStatus(m.data_casamento).isAnniversaryMonth
                );
            }
            if (onlyBirthdayMonth) {
                return membrosCongregacao.filter(m => getBirthdayStatus(m.data_nascimento).isBirthdayMonth);
            }
            if (onlyWeddingAnniversaryMonth) {
                return membrosCongregacao.filter(m => getWeddingAnniversaryStatus(m.data_casamento).isAnniversaryMonth);
            }
            return membrosCongregacao;
        },
        [membrosCongregacao, onlyBirthdayMonth, onlyWeddingAnniversaryMonth, currentMonthIndex, currentDay, currentYear]
    );

    const handleExportMembrosCSV = () => {
        if (membrosFiltrados.length === 0) {
            addToast("Nenhum membro filtrado encontrado para exportar.", "info");
            return;
        }
        
        const headers = ["ID", "Nome", "CPF", "Telefone", "E-mail", "Cargo", "Função Administrativa", "Congregação", "Status", "Data Nascimento", "Endereço"];
        const rows = membrosFiltrados.map(m => [
            m.id || "",
            m.nome || "",
            m.cpf || "",
            m.telefone || "",
            m.email || "",
            m.cargo || "Membro",
            m.funcao_administrativa || "NENHUMA",
            !m.congregacao_id || m.congregacao_id === 'sede' ? 'Sede Principal' : db.congregacoes?.find(c => c.id === m.congregacao_id)?.nome || "Outra",
            m.status || "Ativo",
            m.data_nascimento || "",
            m.endereco || ""
        ]);
        
        let csvContent = "\uFEFF"; // UTF-8 BOM
        csvContent += headers.join(";") + "\n";
        rows.forEach(row => {
            csvContent += row.map(val => `"${String(val).replace(/"/g, '""')}"`).join(";") + "\n";
        });
        
        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", `membros_gipp_${getTodayDate()}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        addToast("Listagem de Membros exportada com sucesso em CSV!", "success");
    };

    const handleExportVouchers = async (membro) => {
        // Query database transactions for attachments belonging to member
        const transacoes = (db.financeiro || []).filter(f => f.membro_id === membro.id && f.comprovante);
        
        if (transacoes.length === 0) {
            addToast(`Não existem comprovantes financeiros arquivados para ${membro.nome}.`, 'info');
            return;
        }

        addToast(`Processando e compactando ${transacoes.length} anexos em lote...`, 'info');
        const zip = new JSZip();

        try {
            for (let i = 0; i < transacoes.length; i++) {
                const tr = transacoes[i];
                const contentUrl = tr.comprovante;
                let filename = `comprovante_${tr.id || i}_${tr.data_competencia || tr.data_pagamento || 'transacao'}`;
                let blob = null;

                if (contentUrl.startsWith('data:')) {
                    const parts = contentUrl.split(',');
                    const mimeMatch = parts[0].match(/:(.*?);/);
                    const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
                    const binary = atob(parts[1]);
                    let len = binary.length;
                    const bytes = new Uint8Array(len);
                    while (len--) {
                        bytes[len] = binary.charCodeAt(len);
                    }
                    blob = new Blob([bytes], { type: mime });
                    const fileExtension = mime.split('/')[1] || 'jpg';
                    filename += `.${fileExtension}`;
                } else {
                    const res = await fetch(contentUrl);
                    blob = await res.blob();
                    filename += `.jpg`;
                }

                if (blob) {
                    zip.file(filename, blob);
                }
            }

            const zipBlob = await zip.generateAsync({ type: 'blob' });
            const localUrl = window.URL.createObjectURL(zipBlob);
            const anchor = document.createElement('a');
            anchor.href = localUrl;
            anchor.download = `comprovantes_${membro.nome.trim().replace(/\s+/g, '_')}.zip`;
            document.body.appendChild(anchor);
            anchor.click();
            document.body.removeChild(anchor);
            window.URL.revokeObjectURL(localUrl);

            addToast(`Pacote ZIP exportado com sucesso! (${transacoes.length} arquivos)`, 'success');
        } catch (err: any) {
            console.error("ZIP Generation Error:", err);
            addToast(`Erro ao exportar lote: ${err.message}`, 'error');
        }
    };

    const cols = [
        {header:'', key:'foto'}, 
        {
            header:'Nome', 
            key:'nome', 
            render: (m) => {
                const bStatus = getBirthdayStatus(m.data_nascimento);
                const wStatus = getWeddingAnniversaryStatus(m.data_casamento);
                const dayStr = String(bStatus.day).padStart(2, '0');
                const monthStr = String(bStatus.month).padStart(2, '0');
                const wDayStr = String(wStatus.day).padStart(2, '0');
                const wMonthStr = String(wStatus.month).padStart(2, '0');
                return (
                    <div className="font-semibold text-slate-900 dark:text-slate-100">
                        <div className="flex items-center flex-wrap gap-2">
                            <span>{safeText(m.nome)}</span>
                            {bStatus.isBirthdayMonth && (
                                <span
                                    className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 dark:text-amber-300 tabular-nums"
                                    title={`Aniversário em ${dayStr}/${monthStr}`}
                                >
                                    <Gift size={12} className="shrink-0 text-amber-600 dark:text-amber-400" />
                                    {bStatus.isToday ? `Aniversário hoje · ${dayStr}/${monthStr}` : `Aniversariante · Dia ${dayStr}/${monthStr}`}
                                </span>
                            )}
                            {wStatus.isAnniversaryMonth && (
                                <span
                                    className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 dark:text-rose-300 tabular-nums"
                                    title={`Aniversário de casamento em ${wDayStr}/${wMonthStr}${wStatus.bodaNome ? ` (${wStatus.bodaNome})` : ''}`}
                                >
                                    <Heart size={12} className="shrink-0 text-rose-600 dark:text-rose-400" />
                                    {wStatus.isToday
                                        ? `Casamento hoje · ${wDayStr}/${wMonthStr}${wStatus.bodaNome ? ` · ${wStatus.bodaNome}` : ''}`
                                        : `Aniv. Casamento · Dia ${wDayStr}/${wMonthStr}${wStatus.bodaNome ? ` · ${wStatus.bodaNome}` : ''}`}
                                </span>
                            )}
                            {m.procedencia === 'outra_igreja' && (
                                <span className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400" title={`Vindo de: ${m.igreja_origem}`}>
                                    · Origem: {m.igreja_origem || 'Outra Igreja'}
                                </span>
                            )}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 font-normal mt-0.5">
                            {safeText(m.cargo)}{m.funcao_administrativa && m.funcao_administrativa !== 'NENHUMA' ? ` (${safeText(m.funcao_administrativa)})` : ''} · {!m.congregacao_id || m.congregacao_id === 'sede' ? 'Sede' : db.congregacoes.find(c=>c.id===m.congregacao_id)?.nome}
                        </div>
                    </div>
                );
            }
        }, 
        {header:'Contato', key:'telefone'}, 
        {header:'Status', key:'status'}
    ]; 
    return (
        <div className="h-full flex flex-col space-y-5 animate-entrance">
            <div className="flex justify-between items-center bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex-wrap gap-4">
                <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-800/60 flex items-center justify-center shrink-0">
                        <Users size={24}/>
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">Membros</h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                            Rol de membros da igreja · {membrosFiltrados.length} {membrosFiltrados.length === 1 ? 'registro' : 'registros'}
                            {aniversariantesMesCount > 0 && (
                                <span className="text-amber-700 dark:text-amber-400 font-semibold">
                                    {' '}· {aniversariantesMesCount} {aniversariantesMesCount === 1 ? 'aniversariante' : 'aniversariantes'} em {currentMonthName}
                                </span>
                            )}
                            {aniversariantesCasamentoMesCount > 0 && (
                                <span className="text-rose-700 dark:text-rose-400 font-semibold">
                                    {' '}· {aniversariantesCasamentoMesCount} {aniversariantesCasamentoMesCount === 1 ? 'aniv. de casamento' : 'aniv. de casamento'} em {currentMonthName}
                                </span>
                            )}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2.5 flex-wrap">
                    <select
                        value={congregacaoFilter}
                        onChange={e => setCongregacaoFilter(e.target.value)}
                        className="bg-slate-50/80 dark:bg-slate-800/80 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 transition-colors cursor-pointer"
                    >
                        <option value="todas">Filtro: Todas as Filiais</option>
                        <option value="sede">Sede Principal</option>
                        {(db.congregacoes||[]).map(c=><option key={c.id} value={c.id}>{c.nome}</option>)}
                    </select>
                    <button
                        type="button"
                        onClick={() => setOnlyBirthdayMonth(prev => !prev)}
                        className={`text-xs font-semibold py-2.5 px-3.5 rounded-xl flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer border tabular-nums ${
                            onlyBirthdayMonth
                                ? 'bg-amber-500 hover:bg-amber-600 text-white border-amber-500'
                                : 'bg-amber-50/80 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/50 text-amber-800 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/60'
                        }`}
                        title={`Filtrar aniversariantes de ${currentMonthName}`}
                    >
                        <Gift size={15} className={onlyBirthdayMonth ? 'text-white' : 'text-amber-600 dark:text-amber-400'} />
                        Aniversariantes ({aniversariantesMesCount})
                    </button>
                    <button
                        type="button"
                        onClick={() => setOnlyWeddingAnniversaryMonth(prev => !prev)}
                        className={`text-xs font-semibold py-2.5 px-3.5 rounded-xl flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer border tabular-nums ${
                            onlyWeddingAnniversaryMonth
                                ? 'bg-rose-600 hover:bg-rose-700 text-white border-rose-600'
                                : 'bg-rose-50/80 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 text-rose-800 dark:text-rose-300 border-rose-200/80 dark:border-rose-800/60'
                        }`}
                        title={`Filtrar aniversariantes de casamento em ${currentMonthName}`}
                    >
                        <Heart size={15} className={onlyWeddingAnniversaryMonth ? 'text-white' : 'text-rose-600 dark:text-rose-400'} />
                        Casamento ({aniversariantesCasamentoMesCount})
                    </button>
                    <button 
                        onClick={() => setInformeIrpfMembroId(membrosFiltrados[0]?.id || 'geral')} 
                        className="bg-emerald-50/80 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60 text-xs font-semibold py-2.5 px-3.5 rounded-xl flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        title="Emitir Comprovante Anual de Dízimos para Imposto de Renda"
                    >
                        <Receipt size={15} className="text-emerald-600 dark:text-emerald-400" />
                        Informe IRPF
                    </button>
                    <button 
                        onClick={() => setProntuarioModalMembroId(membrosFiltrados[0]?.id || 'geral')} 
                        className="bg-amber-50/80 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/50 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60 text-xs font-semibold py-2.5 px-3.5 rounded-xl flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        title="Prontuário Histórico Ministerial de Obreiros"
                    >
                        <Award size={15} className="text-amber-600 dark:text-amber-400" />
                        Prontuários Ministeriais
                    </button>
                    <button 
                        onClick={() => setCartaTransferenciaMembroId(membrosFiltrados[0]?.id || 'geral')} 
                        className="bg-indigo-50/80 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/50 text-indigo-800 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/60 text-xs font-semibold py-2.5 px-3.5 rounded-xl flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        title="Cartas de Transferência Eclesiástica"
                    >
                        <ArrowRightLeft size={15} className="text-indigo-600 dark:text-indigo-400" />
                        Cartas de Transferência
                    </button>
                    <button 
                        onClick={() => setVisitasModalMembroId(membrosFiltrados[0]?.id || 'geral')} 
                        className="bg-rose-50/80 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 text-rose-800 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/60 text-xs font-semibold py-2.5 px-3.5 rounded-xl flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        title="Central de Visitas Pastorais & Aconselhamentos"
                    >
                        <HeartHandshake size={15} className="text-rose-600 dark:text-rose-400" />
                        Visitas Pastorais
                    </button>
                    <Button onClick={handleExportMembrosCSV} variant="secondary" className="bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-semibold py-2.5 px-4 rounded-xl flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0">
                        <FileSpreadsheet size={15} className="text-emerald-600 dark:text-emerald-400" />
                        Exportar CSV
                    </Button>
                </div>
            </div>
            <div className="flex-1 overflow-hidden">
                <GenericTable
                    title="Listagem de Membros"
                    type="membro"
                    data={membrosFiltrados}
                    columns={cols}
                    rowClassName={(item) => {
                        const bStatus = getBirthdayStatus(item.data_nascimento);
                        const wStatus = getWeddingAnniversaryStatus(item.data_casamento);
                        if (wStatus.isToday) return 'gipp-wedding-anniversary-today-row';
                        if (bStatus.isToday) return 'gipp-birthday-today-row';
                        if (wStatus.isAnniversaryMonth && bStatus.isBirthdayMonth) return 'gipp-double-celebration-row';
                        if (wStatus.isAnniversaryMonth) return 'gipp-wedding-anniversary-row';
                        if (bStatus.isBirthdayMonth) return 'gipp-birthday-row';
                        return '';
                    }}
                    customActions={(item) => (
                    <div className="flex gap-1.5">
                        <button onClick={() => setCartaTransferenciaMembroId(item.id)} className="p-2 text-indigo-700 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 rounded-lg transition-colors border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 cursor-pointer" title="Emitir Carta de Transferência Eclesiástica"><ArrowRightLeft size={15}/></button>
                        <button onClick={() => setVisitasModalMembroId(item.id)} className="p-2 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 rounded-lg transition-colors border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-rose-300 dark:hover:border-rose-700 cursor-pointer" title="Registrar / Consultar Visitas Pastorais e Aconselhamentos"><HeartHandshake size={15}/></button>
                        <button onClick={() => setProntuarioModalMembroId(item.id)} className="p-2 text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/60 rounded-lg transition-colors border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-amber-300 dark:hover:border-amber-700 cursor-pointer" title="Prontuário Ministerial / Carreira Eclesiástica"><Award size={15}/></button>
                        <button onClick={() => setInformeIrpfMembroId(item.id)} className="p-2 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 rounded-lg transition-colors border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700 cursor-pointer" title="Informe Anual de Rendimentos / IRPF"><Receipt size={15}/></button>
                        <button onClick={() => { setPrintData({ membro: item, igreja: db.igreja, data: new Date().toISOString() }); setPrintMode('carteirinha'); setPreviewOpen(true); }} className="p-2 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 rounded-lg transition-colors border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 cursor-pointer" title="Carteirinha"><FileBadge size={15}/></button>
                        <button onClick={() => { setPrintData({ membro: item, igreja: db.igreja, data: new Date().toISOString() }); setPrintMode('rel_ficha_membro'); setPreviewOpen(true); }} className="p-2 text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/60 rounded-lg transition-colors border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-amber-300 dark:hover:border-amber-700 cursor-pointer" title="Ficha do Membro"><FileText size={15}/></button>
                        <button onClick={() => { setPrintData({ membro: item, tarefas: db.tarefas || [], igreja: db.igreja }); setPrintMode('membro_escala_print'); setPreviewOpen(true); }} className="p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60 rounded-lg transition-colors border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-blue-300 dark:hover:border-blue-700 cursor-pointer" title="Escala de Compromissos"><ClipboardList size={15}/></button>
                        
                        {item.procedencia === 'outra_igreja' && item.carta_recomendacao && (
                            <button onClick={() => {
                                const link = document.createElement('a');
                                link.href = item.carta_recomendacao;
                                link.download = `carta_recomendacao_${item.nome.trim().replace(/\s+/g, '_')}`;
                                document.body.appendChild(link);
                                link.click();
                                document.body.removeChild(link);
                            }} className="p-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 rounded-lg transition-colors border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-rose-300 dark:hover:border-rose-700 cursor-pointer" title="Baixar Carta de Recomendação"><ScrollText size={15}/></button>
                        )}

                        <button onClick={() => handleExportVouchers(item)} className="p-2 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 rounded-lg transition-colors border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700 cursor-pointer" title="Exportar Comprovantes (.ZIP)"><Download size={15}/></button>
                        <button onClick={() => {
                            const text = encodeURIComponent(`Olá ${item.nome}, a Paz do Senhor!`);
                            window.open(`https://wa.me/55${item.telefone?.replace(/\D/g,'')}?text=${text}`, '_blank');
                        }} className="p-2 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 rounded-lg transition-colors border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700 cursor-pointer" title="WhatsApp"><MessageCircle size={15}/></button>
                    </div>
                )} />
            </div>

            {/* MODAL / VIEW: PRONTUÁRIO HISTÓRICO MINISTERIAL */}
            {prontuarioModalMembroId && typeof document !== 'undefined' && createPortal(
                <div 
                    className="fixed inset-0 bg-slate-950/80 z-[11000] overflow-y-auto p-3 sm:p-5 md:p-8 backdrop-blur-xs flex justify-center items-start"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) setProntuarioModalMembroId(null);
                    }}
                >
                    <div className="w-full max-w-5xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xl p-4 md:p-6 my-auto">
                        <ProntuarioMinisterial 
                            initialMembroId={prontuarioModalMembroId === 'geral' ? undefined : prontuarioModalMembroId} 
                            onClose={() => setProntuarioModalMembroId(null)} 
                        />
                    </div>
                </div>,
                document.body
            )}

            {/* MODAL / VIEW: INFORME DE RENDIMENTOS IRPF */}
            {informeIrpfMembroId && typeof document !== 'undefined' && createPortal(
                <div 
                    className="fixed inset-0 bg-slate-950/80 z-[11000] overflow-y-auto p-3 sm:p-5 md:p-8 backdrop-blur-xs flex justify-center items-start"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) setInformeIrpfMembroId(null);
                    }}
                >
                    <div className="w-full max-w-5xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xl p-4 md:p-6 my-auto">
                        <InformeRendimentosIRPF 
                            initialMembroId={informeIrpfMembroId === 'geral' ? undefined : informeIrpfMembroId} 
                            onClose={() => setInformeIrpfMembroId(null)} 
                        />
                    </div>
                </div>,
                document.body
            )}

            {/* MODAL / VIEW: CARTA DE TRANSFERÊNCIA */}
            {cartaTransferenciaMembroId && typeof document !== 'undefined' && createPortal(
                <div 
                    className="fixed inset-0 bg-slate-950/80 z-[11000] overflow-y-auto p-3 sm:p-5 md:p-8 backdrop-blur-xs flex justify-center items-start"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) setCartaTransferenciaMembroId(null);
                    }}
                >
                    <div className="w-full max-w-5xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xl p-4 md:p-6 my-auto">
                        <CartaTransferenciaEclesiastica 
                            initialMembroId={cartaTransferenciaMembroId === 'geral' ? undefined : cartaTransferenciaMembroId} 
                            onClose={() => setCartaTransferenciaMembroId(null)} 
                        />
                    </div>
                </div>,
                document.body
            )}

            {/* MODAL / VIEW: VISITAS PASTORAIS & ACONSELHAMENTO */}
            {visitasModalMembroId && typeof document !== 'undefined' && createPortal(
                <div 
                    className="fixed inset-0 bg-slate-950/80 z-[11000] overflow-y-auto p-3 sm:p-5 md:p-8 backdrop-blur-xs flex justify-center items-start"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) setVisitasModalMembroId(null);
                    }}
                >
                    <div className="w-full max-w-6xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xl p-4 md:p-6 my-auto">
                        <GestaoVisitasPastorais 
                            initialMembroId={visitasModalMembroId === 'geral' ? undefined : visitasModalMembroId} 
                            onClose={() => setVisitasModalMembroId(null)} 
                        />
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
});


export default ModuleMembros;
