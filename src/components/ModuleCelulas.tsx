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
const ModuleCelulas = () => {
    const { db, openModal, setDoc, doc, dbFirestore, appId, addToast, setPrintMode, setPrintData, setPreviewOpen } = useContext(ChurchContext);
    const [tab, setTab] = useState(1);
    const [congregacaoFilter, setCongregacaoFilter] = useState('todas');
    
    const celulas = (db.celulas || []).filter(c => 
        congregacaoFilter === 'todas' || 
        c.congregacao_id === congregacaoFilter || 
        (!c.congregacao_id && congregacaoFilter === 'sede')
    );
    
    const menuItems = [
        {id: 1, label: 'Dashboard', icon: LayoutDashboard},
        {id: 2, label: 'Cadastro de Células', icon: Share2},
        {id: 3, label: 'Mural de Células', icon: LayoutTemplate},
        {id: 4, label: 'Agenda & Tarefas', icon: Calendar},
        {id: 5, label: 'Relatórios', icon: FileText}
    ];

    const TabButton: any = ({ item }) => (
        <button 
            onClick={() => setTab(item.id)} 
            className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-colors font-semibold text-xs whitespace-nowrap shrink-0 cursor-pointer ${
                tab === item.id 
                    ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs border border-slate-200/80 dark:border-slate-700' 
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent'
            }`}
        >
            <item.icon size={15}/> {item.label}
        </button>
    );

    const handleDeleteComponente = async (celulaId, idx) => {
        const cel = celulas.find(c => c.id === celulaId);
        if (!cel) return;
        const novosMembros = [...(cel.membros || [])];
        novosMembros.splice(idx, 1);
        await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'celulas', celulaId), { membros: novosMembros }, { merge: true });
        addToast("Integrante removido da célula.", "success");
    };

    const getIntegranteInfo = (id, tipo) => {
        if (tipo === 'visitante') {
            const vis = db.visitantes.find(v => v.id === id);
            return { nome: vis?.nome || 'Visitante Excluído', cargo: 'Visitante (CRM)', icon: HeartHandshake, color: 'rose' };
        }
        const mem = db.membros.find(m => m.id === id);
        return { nome: mem?.nome || 'Membro Excluído', cargo: mem?.cargo || 'Membro', icon: User, color: 'emerald' };
    };

    // Dashboard Calculations
    const totalCelulas = celulas.length;
    const totalComponentes = celulas.reduce((acc, c) => acc + (c.membros?.length || 0), 0);
    const totalAgenda = celulas.reduce((acc, c) => acc + (c.agenda?.length || 0), 0);

    return (
        <div className="h-full flex flex-col space-y-5 animate-entrance">
            <div className="flex flex-wrap gap-4 justify-between items-center bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 border border-purple-200/60 dark:border-purple-800/60 flex items-center justify-center shrink-0">
                        <Share2 size={24}/>
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">Células e Grupos</h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Gestão estratégica de pequenos grupos</p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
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
            
            <div className="bg-slate-100/90 dark:bg-slate-800/80 p-1.5 rounded-2xl flex overflow-x-auto custom-scrollbar gap-1.5 border border-slate-200/80 dark:border-slate-700/80 shrink-0">
                {menuItems.map(item => <TabButton key={item.id} item={item} />)}
            </div>

            <div className="flex-1 overflow-hidden">
                {tab === 1 && (
                    <div className="space-y-5 h-full overflow-y-auto custom-scrollbar pb-4">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex items-center gap-4 shadow-xs">
                                <div className="w-12 h-12 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                                    <Share2 size={24}/>
                                </div>
                                <div>
                                    <h3 className="text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight tabular-nums">{totalCelulas}</h3>
                                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">Células ativas</p>
                                </div>
                            </div>
                            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex items-center gap-4 shadow-xs">
                                <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                                    <Users size={24}/>
                                </div>
                                <div>
                                    <h3 className="text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight tabular-nums">{totalComponentes}</h3>
                                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">Componentes (Membros / Vis.)</p>
                                </div>
                            </div>
                            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex items-center gap-4 shadow-xs">
                                <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                                    <Calendar size={24}/>
                                </div>
                                <div>
                                    <h3 className="text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight tabular-nums">{totalAgenda}</h3>
                                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">Programações e agendas</p>
                                </div>
                            </div>
                        </div>
                        
                        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                            <h3 className="font-bold text-base mb-5 text-slate-900 dark:text-slate-100 flex items-center gap-2">
                                <Star size={18} className="text-purple-600 dark:text-purple-400"/> Desempenho por Célula
                            </h3>
                            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {celulas.map(cel => (
                                    <div key={cel.id} className="bg-slate-50/70 dark:bg-slate-800/50 p-5 rounded-xl border border-slate-200/70 dark:border-slate-700/70 hover:border-purple-300 dark:hover:border-purple-700 transition-colors">
                                        <h4 className="font-bold text-base text-purple-700 dark:text-purple-300 mb-2.5">{cel.nome}</h4>
                                        <div className="text-xs text-slate-600 dark:text-slate-400 mb-4 space-y-1.5">
                                            <p className="flex items-center gap-2">
                                                <User size={13} className="text-slate-400 shrink-0"/>
                                                <span>Líder 1: <strong className="text-slate-900 dark:text-slate-100">{db.membros.find(m=>m.id===cel.lider1_id)?.nome || 'N/A'}</strong></span>
                                            </p>
                                            {cel.lider2_id && (
                                                <p className="flex items-center gap-2">
                                                    <UserCheck size={13} className="text-slate-400 shrink-0"/>
                                                    <span>Líder 2: <strong className="text-slate-900 dark:text-slate-100">{db.membros.find(m=>m.id===cel.lider2_id)?.nome || 'N/A'}</strong></span>
                                                </p>
                                            )}
                                        </div>
                                        <div className="flex justify-between items-center pt-3.5 border-t border-slate-200/70 dark:border-slate-700/70 text-xs tabular-nums">
                                            <span className="flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400" title="Membros e Visitantes">
                                                <Users size={14}/> {(cel.membros?.length || 0)} integrantes
                                            </span>
                                            <span className="flex items-center gap-1.5 font-semibold text-amber-700 dark:text-amber-400" title="Programações">
                                                <Calendar size={14}/> {(cel.agenda?.length || 0)} eventos
                                            </span>
                                        </div>
                                    </div>
                                ))}
                                {celulas.length === 0 && <p className="text-slate-500 dark:text-slate-400 text-sm col-span-3">Nenhuma célula cadastrada. Adicione uma nova célula na aba de Cadastros.</p>}
                            </div>
                        </div>
                    </div>
                )}
                
                {tab === 2 && (
                    <div className="h-full flex flex-col">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Painel de Células</h3>
                            <Button onClick={() => openModal('celula')} variant="primary" className="whitespace-nowrap shrink-0"><Plus size={16}/> Nova Célula</Button>
                        </div>
                        <GenericTable 
                            title="" 
                            type="celula" 
                            data={celulas} 
                            columns={[
                                {header: 'Célula', key: 'nome', render: c => <span className="font-semibold text-slate-900 dark:text-slate-100">{c.nome}</span>},
                                {header: 'Liderança', key: 'lider', render: c => (
                                    <div className="text-xs">
                                        <div className="font-semibold text-indigo-700 dark:text-indigo-400">{db.membros.find(m=>m.id===c.lider1_id)?.nome || 'Sem Líder 1'}</div>
                                        {c.lider2_id && <div className="text-slate-500 dark:text-slate-400 mt-0.5">{db.membros.find(m=>m.id===c.lider2_id)?.nome} (Líder 2)</div>}
                                    </div>
                                )},
                                {header: 'Endereço', key: 'endereco', render: c => <span className="text-xs text-slate-600 dark:text-slate-400 truncate max-w-[200px] inline-block" title={c.endereco}>{c.endereco}</span>},
                                {header: 'Dia e Horário', key: 'horario', render: c => <span className="text-xs font-medium text-slate-700 dark:text-slate-300 tabular-nums">{c.horario || '-'}</span>}
                            ]} 
                        />
                    </div>
                )}

                {tab === 3 && (
                    <div className="h-full flex flex-col animate-fadeIn">
                        <div className="flex justify-between items-center mb-4">
                            <div>
                                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Mural de Células</h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400">Informações da célula, quadro de líderes e lista de membros/visitantes.</p>
                            </div>
                            <Button onClick={() => openModal('celula_membro')} variant="primary" className="whitespace-nowrap shrink-0"><Plus size={16}/> Novo Integrante</Button>
                        </div>
                        <div className="flex-1 overflow-y-auto custom-scrollbar pb-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                            {celulas.map(cel => {
                                const lideres = [
                                    cel.lider1_id ? { ...db.membros.find(m => m.id === cel.lider1_id), title: 'Líder Principal' } : null,
                                    cel.lider2_id ? { ...db.membros.find(m => m.id === cel.lider2_id), title: 'Líder Auxiliar' } : null
                                ].filter(Boolean);
                                
                                return (
                                    <div key={cel.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden flex flex-col">
                                        <div className="bg-slate-900 dark:bg-slate-950 p-5 text-white flex justify-between items-center border-b border-slate-800">
                                            <div className="flex-1 min-w-0 pr-3">
                                                <h4 className="font-bold text-lg tracking-tight truncate">{cel.nome}</h4>
                                                <p className="text-slate-300 text-xs mt-1 flex items-center gap-1.5 truncate"><MapPin size={13} className="shrink-0 text-purple-400"/> <span className="truncate">{cel.endereco || 'Local não definido'}</span></p>
                                            </div>
                                            <div className="w-10 h-10 bg-purple-500/20 text-purple-300 rounded-xl flex items-center justify-center border border-purple-500/30 shrink-0">
                                                <Share2 size={20}/>
                                            </div>
                                        </div>
                                        <div className="p-5 flex-1 flex flex-col gap-5">
                                            {/* QUADRO DE LÍDERES */}
                                            <div>
                                                <h5 className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                                                    <Briefcase size={14} className="text-purple-600 dark:text-purple-400"/> Quadro de Líderes
                                                </h5>
                                                <div className="space-y-2">
                                                    {lideres.map((l, idx) => l && (
                                                        <div key={idx} className="flex items-center gap-3 bg-slate-50/80 dark:bg-slate-800/60 p-2.5 rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                                                            <div className="w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 flex items-center justify-center text-xs font-bold shrink-0">{l.nome ? l.nome.charAt(0) : '?'}</div>
                                                            <div className="min-w-0 flex-1">
                                                                <p className="font-semibold text-sm text-slate-900 dark:text-slate-100 leading-tight truncate">{l.nome}</p>
                                                                <p className="text-[11px] text-purple-600 dark:text-purple-400 font-medium mt-0.5 truncate">{l.title}</p>
                                                            </div>
                                                        </div>
                                                    ))}
                                                    {lideres.length === 0 && <p className="text-xs text-slate-400 dark:text-slate-500 italic">Sem líderes definidos.</p>}
                                                </div>
                                            </div>
                                            
                                            {/* QUADRO DE MEMBROS E VISITANTES */}
                                            <div className="flex-1 flex flex-col">
                                                <div className="flex justify-between items-center mb-3 border-b border-slate-100 dark:border-slate-800 pb-2">
                                                    <h5 className="text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center gap-2">
                                                        <Users size={14} className="text-emerald-600 dark:text-emerald-400"/> Membros e Visitantes
                                                    </h5>
                                                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">{cel.membros?.length || 0}</span>
                                                </div>
                                                <div className="max-h-48 overflow-y-auto custom-scrollbar space-y-1 pr-1">
                                                    {(cel.membros || []).map((mm, idx) => {
                                                        const info = getIntegranteInfo(mm.integrante_id, mm.tipo);
                                                        const roleColorClass = info.color === 'rose'
                                                            ? 'text-rose-600 dark:text-rose-400'
                                                            : 'text-emerald-600 dark:text-emerald-400';
                                                        return (
                                                            <div key={idx} className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors group/item">
                                                                <div className="flex-1 min-w-0 pr-2">
                                                                    <div className="font-semibold text-xs text-slate-800 dark:text-slate-200 truncate">{info.nome}</div>
                                                                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                                                        <span className={`${roleColorClass} font-semibold`}>{info.cargo}</span> · {mm.funcao || 'Membro'}
                                                                    </div>
                                                                </div>
                                                                <button onClick={() => handleDeleteComponente(cel.id, idx)} className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 p-1 opacity-0 group-hover/item:opacity-100 transition-opacity shrink-0 cursor-pointer" title="Remover da célula"><X size={14}/></button>
                                                            </div>
                                                        );
                                                    })}
                                                    {(!cel.membros || cel.membros.length === 0) && <p className="text-xs text-slate-400 dark:text-slate-500 italic">Nenhum integrante cadastrado nesta célula.</p>}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                            {celulas.length === 0 && (
                                <div className="col-span-full py-16 text-center text-slate-500 dark:text-slate-400 border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl bg-white dark:bg-slate-900">
                                    <LayoutTemplate size={40} className="mx-auto mb-3 opacity-40"/>
                                    <p className="font-bold text-base text-slate-800 dark:text-slate-200">Sem células cadastradas.</p>
                                    <p className="text-xs mt-1">Crie uma nova célula na aba de Cadastros para visualizá-la aqui.</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {tab === 4 && (
                    <div className="h-full flex flex-col">
                        <div className="flex justify-between items-center mb-4">
                            <div>
                                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Agenda & Programações</h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400">Reuniões semanais, evangelismos, jantares e avisos.</p>
                            </div>
                            <Button onClick={() => openModal('celula_evento')} variant="primary" className="whitespace-nowrap shrink-0"><Plus size={16}/> Novo Evento</Button>
                        </div>
                        <div className="flex-1 overflow-y-auto custom-scrollbar grid md:grid-cols-2 lg:grid-cols-3 gap-4 pb-4">
                            {celulas.flatMap(cel => (cel.agenda || []).map(evt => ({...evt, cel_nome: cel.nome}))).sort((a,b) => new Date(a.data).getTime() - new Date(b.data).getTime()).map((evt, idx) => (
                                <div key={idx} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col hover:border-purple-300 dark:hover:border-purple-700 transition-colors">
                                    <div className="flex justify-between items-center mb-2.5 text-xs">
                                        <span className="font-semibold text-purple-700 dark:text-purple-400 truncate pr-2">{evt.cel_nome}</span>
                                        <span className={`font-semibold tabular-nums shrink-0 ${new Date(evt.data) < new Date() ? 'text-slate-400 dark:text-slate-500' : 'text-emerald-600 dark:text-emerald-400'}`}>
                                            {formatDateLocal(evt.data)}
                                        </span>
                                    </div>
                                    <h4 className="font-bold text-slate-900 dark:text-slate-100 text-base leading-snug mb-2">{evt.titulo}</h4>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 font-medium flex items-center gap-1.5 tabular-nums">
                                        <Clock size={14} className="text-slate-400"/> {evt.hora || '--:--'}h
                                    </p>
                                    
                                    <div className="mt-auto pt-3.5 border-t border-slate-100 dark:border-slate-800">
                                        <button 
                                            onClick={() => {
                                                const msg = evt.whatsapp_msg || `Olá! Esperamos por si na programação da célula *${evt.cel_nome}*:\n\n*${evt.titulo}*\n📅 ${formatDateLocal(evt.data)} às ${evt.hora || '--:--'}h.\n\nDeus abençoe!`;
                                                window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
                                            }} 
                                            className="bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-600 hover:text-white py-2 px-3 rounded-xl transition-colors border border-emerald-200/70 dark:border-emerald-800/60 flex items-center gap-2 text-xs font-semibold w-full justify-center cursor-pointer"
                                            title="Enviar Lembrete por WhatsApp"
                                        >
                                            <MessageCircle size={15}/> Partilhar no WhatsApp
                                        </button>
                                    </div>
                                </div>
                            ))}
                            {celulas.flatMap(c => c.agenda || []).length === 0 && (
                                <div className="col-span-full py-16 text-center text-slate-500 dark:text-slate-400 border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl bg-white dark:bg-slate-900">
                                    <Calendar size={40} className="mx-auto mb-3 opacity-40"/>
                                    <p className="font-bold text-base text-slate-800 dark:text-slate-200">Sem programações agendadas.</p>
                                    <p className="text-xs mt-1">As agendas das células aparecerão aqui.</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {tab === 5 && (
                    <div className="h-full flex flex-col">
                        <div className="flex justify-between items-center mb-4">
                            <div>
                                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Relatórios de Reuniões</h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400">Registe e imprima os relatórios das células para entregar à liderança.</p>
                            </div>
                            <Button onClick={() => openModal('celula_relatorio')} variant="primary" className="whitespace-nowrap shrink-0"><Plus size={16}/> Novo Relatório</Button>
                        </div>
                        <GenericTable 
                            title="" 
                            type="celula_relatorio" 
                            data={(db.celulas_relatorios || []).filter(r => {
                                const cel = celulas.find(c => c.id === r.celula_id);
                                return cel !== undefined; // Filtra relatórios apenas das células visíveis no filtro atual
                            })} 
                            columns={[
                                {header: 'Célula', key: 'celula_id', render: r => <span className="font-semibold text-slate-900 dark:text-slate-100">{celulas.find(c=>c.id===r.celula_id)?.nome || 'Desconhecida'}</span>},
                                {header: 'Data da Reunião', key: 'data', render: r => <span className="text-xs font-medium text-slate-600 dark:text-slate-400 tabular-nums">{formatDateLocal(r.data)}</span>},
                                {header: 'Resumo', key: 'relatorio', render: r => <span className="text-xs text-slate-600 dark:text-slate-400 truncate max-w-[300px] inline-block" title={r.relatorio}>{r.relatorio}</span>}
                            ]} 
                            customActions={(item) => (
                                <button onClick={() => {
                                    setPrintData({ 
                                        relatorio: item, 
                                        celula: db.celulas.find(c=>c.id===item.celula_id),
                                        membros: db.membros,
                                        visitantes: db.visitantes,
                                        igreja: db.igreja 
                                    }); 
                                    setPrintMode('celula_relatorio'); 
                                    setPreviewOpen(true); 
                                }} className="p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60 rounded-lg transition-colors bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer" title="Imprimir Relatório"><Printer size={16}/></button>
                            )}
                        />
                    </div>
                )}
            </div>
        </div>
    );
};

// --- NOVO: MÓDULO DE BOLETIM DIGITAL E REVISTA INTERATIVA ---


export default ModuleCelulas;
