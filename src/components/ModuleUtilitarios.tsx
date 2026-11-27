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

// Exporting component
const ModuleUtilitarios = () => {
    const { db, openModal } = useContext(ChurchContext);
    const [tab, setTab] = useState(1);
    
    // Processamento de dados: calcular o balanço de entradas e saídas de cada centro de custo
    const ccData = db.centro_custo.map(cc => {
        const entradas = db.financeiro.filter(f => f.centro_custo_id === cc.id && f.tipo === 'entrada').reduce((a, b) => a + (parseFloat(b.valor) || 0), 0);
        const saidas = db.financeiro.filter(f => f.centro_custo_id === cc.id && f.tipo === 'saida' && f.status === 'pago').reduce((a, b) => a + (parseFloat(b.valor) || 0), 0);
        return { 
            ...cc, 
            total_entradas: entradas, 
            total_saidas: saidas, 
            saldo: entradas - saidas 
        };
    });

    const menuItems = [
        {id: 1, label: 'Centros de Custo', icon: Landmark}, 
        {id: 2, label: 'Fornecedores', icon: Truck}
    ];

    const TabButton: any = ({ item }) => (
        <button
            onClick={() => setTab(item.id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all font-semibold text-xs whitespace-nowrap shrink-0 cursor-pointer ${
                tab === item.id
                    ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs border border-slate-200/80 dark:border-slate-700'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent'
            }`}
        >
            <item.icon size={15} /> {item.label}
        </button>
    );

    return (
        <div className="h-full flex flex-col space-y-5 animate-entrance">
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex justify-between items-center">
                <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-500/20 flex items-center justify-center shrink-0">
                        <Settings size={24} />
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">Utilitários Financeiros</h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Gestão consolidada de Centros de Custo e Fornecedores.</p>
                    </div>
                </div>
            </div>
            
            <div className="bg-slate-100/90 dark:bg-slate-800/80 p-1.5 rounded-2xl flex overflow-x-auto custom-scrollbar gap-1.5 border border-slate-200/80 dark:border-slate-700/80 w-full md:w-fit">
                {menuItems.map(item => <TabButton key={item.id} item={item} />)}
            </div>

            <div className="flex-1 overflow-hidden">
                {tab === 1 && (
                    <GenericTable
                        title="Painel de Centros de Custo"
                        type="centro_custo"
                        data={ccData}
                        columns={[
                            {header: 'Nome do Centro', key: 'nome', render: c => <span className="font-semibold text-slate-900 dark:text-slate-100 uppercase tracking-wide">{c.nome}</span>},
                            {header: 'Responsável', key: 'responsavel', render: c => <span className="text-slate-600 dark:text-slate-400">{c.responsavel || '-'}</span>},
                            {header: 'Total Entradas', key: 'total_entradas', render: c => <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">R$ {c.total_entradas.toFixed(2)}</span>},
                            {header: 'Total Saídas', key: 'total_saidas', render: c => <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">R$ {c.total_saidas.toFixed(2)}</span>},
                            {header: 'Balanço', key: 'saldo', render: c => <span className={`font-bold px-2.5 py-1 rounded-lg text-xs tabular-nums border ${c.saldo >= 0 ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-500/25' : 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200/80 dark:border-rose-500/25'}`}>R$ {c.saldo.toFixed(2)}</span>}
                        ]}
                    />
                )}
                {tab === 2 && (
                    <GenericTable 
                        title="Painel de Fornecedores" 
                        type="fornecedor" 
                        data={db.fornecedores} 
                        columns={[
                            {header: 'Razão Social / Nome', key: 'nome', render: f => <span className="font-semibold text-slate-900 dark:text-slate-100 uppercase tracking-wide">{f.nome}</span>}, 
                            {header: 'CNPJ/CPF', key: 'cnpj', render: f => <span className="tabular-nums text-slate-600 dark:text-slate-400">{f.cnpj || '-'}</span>}, 
                            {header: 'Contato', key: 'telefone', render: f => <span className="tabular-nums text-slate-600 dark:text-slate-400">{f.telefone || '-'}</span>}, 
                            {header: 'E-mail', key: 'email', render: f => <span className="text-slate-600 dark:text-slate-400">{f.email || '-'}</span>}, 
                            {header: 'Status', key: 'status', render: f => <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-lg border ${f.status === 'Ativo' || !f.status ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-500/25' : 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200/80 dark:border-rose-500/25'}`}>{f.status || 'Ativo'}</span>}
                        ]} 
                    />
                )}
            </div>
        </div>
    );
};

// --- NOVO: MÓDULO DE CONCILIAÇÃO BANCÁRIA (INTERNET BANKING) ---

export default ModuleUtilitarios;
