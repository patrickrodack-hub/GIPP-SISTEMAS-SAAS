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
  Inbox, Send as SendIcon, Reply, Forward, MoreHorizontal, Key, Headset, Server, Sliders,
  ShieldAlert
} from 'lucide-react';

import { TermoCautelaManager } from './TermoCautelaPatrimonio';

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
const ModulePatrimonio = () => {
    const { db, openModal, addToast } = useContext(ChurchContext);
    const [congregacaoFilter, setCongregacaoFilter] = useState('todas');
    const [showTermosCautela, setShowTermosCautela] = useState(false);
    const [cautelaPatrimonioId, setCautelaPatrimonioId] = useState<string | null>(null);
    
    const bens = (db.patrimonio || []).filter(b => 
        congregacaoFilter === 'todas' || 
        b.congregacao_id === congregacaoFilter || 
        (!b.congregacao_id && congregacaoFilter === 'sede')
    );
    
    const totalBens = bens.length;
    const valorTotal = bens.reduce((acc, curr) => acc + (parseFloat(curr.valor) || 0), 0);
    const manutencao = bens.filter(b => b.estado === 'Ruim' || b.estado === 'Em Manutenção').length;
    
    const handleDownloadAnexo = (base64Str) => {
        const a = document.createElement('a');
        a.href = base64Str;
        a.download = `anexo_patrimonio_${Date.now()}`;
        a.click();
        addToast("A transferir anexo...", "success");
    };

    if (showTermosCautela) {
        return (
            <div className="h-full flex flex-col space-y-6 animate-entrance">
                <TermoCautelaManager 
                    initialPatrimonioId={cautelaPatrimonioId || undefined} 
                    onClose={() => { setShowTermosCautela(false); setCautelaPatrimonioId(null); }} 
                />
            </div>
        );
    }

    return (
        <div className="h-full flex flex-col space-y-5 animate-entrance">
            <div className="flex justify-between items-center bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex-wrap gap-4">
                <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-800/60 flex items-center justify-center shrink-0">
                        <Package size={24}/>
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">Patrimônio & Inventário</h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Controle de bens e equipamentos da igreja</p>
                    </div>
                </div>
                <div className="flex items-center gap-2.5 flex-wrap">
                    <button 
                        onClick={() => setShowTermosCautela(true)}
                        className="px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs rounded-xl flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        title="Abrir Central de Termos de Cautela e Empréstimo de Bens"
                    >
                        <ShieldAlert size={15}/> Termos de Cautela & Empréstimos
                    </button>
                    <select
                        value={congregacaoFilter}
                        onChange={e => setCongregacaoFilter(e.target.value)}
                        className="bg-slate-50/80 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none cursor-pointer transition-colors"
                    >
                        <option value="todas">Filtro: Todas as Filiais</option>
                        <option value="sede">Sede Principal</option>
                        {(db.congregacoes||[]).map(c=><option key={c.id} value={c.id}>{c.nome}</option>)}
                    </select>
                </div>
            </div>

            <div className="flex-1 overflow-hidden flex flex-col">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
                    <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between">
                        <div>
                            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Bens Registrados</p>
                            <h3 className="text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight tabular-nums">{totalBens}</h3>
                        </div>
                        <div className="w-11 h-11 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 rounded-xl flex items-center justify-center shrink-0">
                            <Package size={22}/>
                        </div>
                    </div>
                    
                    <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between">
                        <div>
                            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Valor Estimado Total</p>
                            <h3 className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 tracking-tight tabular-nums">R$ {valorTotal.toFixed(2)}</h3>
                        </div>
                        <div className="w-11 h-11 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center shrink-0">
                            <DollarSign size={22}/>
                        </div>
                    </div>

                    <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between">
                        <div>
                            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Avariados / Manutenção</p>
                            <h3 className="text-3xl font-bold text-amber-600 dark:text-amber-400 tracking-tight tabular-nums">{manutencao}</h3>
                        </div>
                        <div className="w-11 h-11 bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 rounded-xl flex items-center justify-center shrink-0">
                            <AlertTriangle size={22}/>
                        </div>
                    </div>
                </div>

                <div className="flex-1 overflow-hidden">
                    <GenericTable 
                        title="Inventário de Bens" 
                        type="patrimonio" 
                        data={bens} 
                        columns={[
                            {header: 'Tombo/Série', key: 'tombo', render: b => <span className="text-xs font-mono font-semibold text-slate-600 dark:text-slate-400 tabular-nums">{b.tombo || '-'}</span>},
                            {header: 'Nome do Bem', key: 'nome', render: b => <div className="flex items-center gap-2"><span className="font-semibold text-slate-900 dark:text-slate-100">{b.nome}</span>{b.comprovante && <button onClick={(e) => { e.stopPropagation(); handleDownloadAnexo(b.comprovante); }} className="text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 p-1 rounded-lg border border-indigo-200/70 dark:border-indigo-800/60 transition-colors cursor-pointer" title="Ver Anexo/Recibo"><Paperclip size={12}/></button>}</div>},
                            {header: 'Categoria', key: 'categoria', render: b => <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400">{b.categoria}</span>},
                            {header: 'Localização', key: 'localizacao'},
                            {header: 'Estado', key: 'estado', render: b => {
                                let color = 'text-slate-600 dark:text-slate-400';
                                if (b.estado === 'Novo' || b.estado === 'Bom') color = 'text-emerald-600 dark:text-emerald-400';
                                if (b.estado === 'Regular') color = 'text-amber-600 dark:text-amber-400';
                                if (b.estado === 'Ruim' || b.estado === 'Em Manutenção') color = 'text-rose-600 dark:text-rose-400';
                                return <span className={`text-xs font-semibold ${color}`}>{b.estado}</span>;
                            }},
                            {header: 'Valor', key: 'valor', render: b => <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">R$ {parseFloat(b.valor || 0).toFixed(2)}</span>}
                        ]} 
                        customActions={(b) => (
                            <button
                                onClick={() => { setCautelaPatrimonioId(b.id); setShowTermosCautela(true); }}
                                className="p-2 text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded-lg transition-colors border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-teal-300 dark:hover:border-teal-700 cursor-pointer"
                                title="Emitir Termo de Cautela / Empréstimo deste Equipamento"
                            >
                                <ShieldAlert size={15}/>
                            </button>
                        )}
                    />
                </div>
            </div>
        </div>
    );
};

// --- NOVO: MÓDULO DE CÉLULAS E PEQUENOS GRUPOS ---

export default ModulePatrimonio;
