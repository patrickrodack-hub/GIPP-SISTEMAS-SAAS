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

import { GALLERY_WALLPAPERS, ANIMATION_OPTIONS } from './ModuleRedeSocial';
import { requestAppFullscreen } from '../lib/performanceHelpers';
import { Church as PhosphorChurch } from '@phosphor-icons/react/dist/csr/Church';
import { UsersThree as PhosphorUsersThree } from '@phosphor-icons/react/dist/csr/UsersThree';
import { TrendUp as PhosphorTrendUp } from '@phosphor-icons/react/dist/csr/TrendUp';
import { MusicNotes as PhosphorMusicNotes } from '@phosphor-icons/react/dist/csr/MusicNotes';
import { ModuleIconCustomizerPanel } from './iconPacks/ModuleIconCustomizerPanel';

// Exporting component
const ModuleConfigVisual = () => {
    const { db, setDoc, doc, dbFirestore, appId, addToast, theme, setTheme, osTheme, setOsTheme } = useContext(ChurchContext);
    const configData = db.igreja || {};
    
    const [selectedWall, setSelectedWall] = useState(configData.papel_parede || null);
    const [selectedAnim, setSelectedAnim] = useState(configData.tipo_animacao || 'auto');
    const [opacityFilter, setOpacityFilter] = useState(configData.papel_parede_opacidade !== undefined ? Number(configData.papel_parede_opacidade) : 40);
    const [selectedIconPack, setSelectedIconPack] = useState(configData.pacote_icones || 'gipp');
    const [customModuleIcons, setCustomModuleIcons] = useState<Record<string, string>>(configData.icones_modulos || {});
    const [customUrl, setCustomUrl] = useState('');
    const [saving, setSaving] = useState(false);
    const [previewTheme, setPreviewTheme] = useState(osTheme || 'default');
    const [delphiSubTheme, setDelphiSubTheme] = useState<'retro' | 'classic' | 'high_contrast'>(() => {
        return (localStorage.getItem('gipp_delphi_subtheme') as any) || 'retro';
    });

    const handleDelphiSubThemeChange = (subTheme: 'retro' | 'classic' | 'high_contrast') => {
        setDelphiSubTheme(subTheme);
        localStorage.setItem('gipp_delphi_subtheme', subTheme);
        window.dispatchEvent(new CustomEvent('gipp_subtheme_changed', { detail: { subTheme } }));
        addToast(`Estilo Delphi 13 Florence atualizado para: ${
            subTheme === 'retro' ? 'GIPP Retro' : subTheme === 'classic' ? 'Delphi Classic (VCL)' : 'High Contrast (Acessibilidade)'
        }`, 'success');
    };

    const [isDragging, setIsDragging] = useState(false);

    // Sincroniza estados caso d_igreja mude externamente
    useEffect(() => {
        if (configData.papel_parede !== undefined) {
             setSelectedWall(configData.papel_parede);
        }
        if (configData.tipo_animacao !== undefined) {
             setSelectedAnim(configData.tipo_animacao);
        }
        if (configData.papel_parede_opacidade !== undefined) {
             setOpacityFilter(Number(configData.papel_parede_opacidade));
        }
        if (configData.pacote_icones !== undefined) {
             setSelectedIconPack(configData.pacote_icones || 'gipp');
        }
        if (configData.icones_modulos !== undefined) {
             setCustomModuleIcons(configData.icones_modulos || {});
        }
    }, [db.igreja]);

    const handleSaveConfig = async (wall = selectedWall, anim = selectedAnim, opacity = opacityFilter, iconPack = selectedIconPack) => {
        setSaving(true);
        try {
            await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'settings', 'config'), {
                papel_parede: wall,
                tipo_animacao: anim,
                papel_parede_opacidade: opacity,
                pacote_icones: iconPack
            }, { merge: true });
            addToast("Preferências visuais atualizadas com sucesso!", "success");
        } catch (err) {
            console.error(err);
            addToast("Erro ao gravar novas configurações visuais.", "error");
        } finally {
            setSaving(false);
        }
    };

    const handleUpdateModuleIcon = async (moduleId: string, iconKey: string | null) => {
        const nextIcons = { ...customModuleIcons };
        if (iconKey) {
            nextIcons[moduleId] = iconKey;
        } else {
            delete nextIcons[moduleId];
        }
        setCustomModuleIcons(nextIcons);
        try {
            await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'settings', 'config'), {
                icones_modulos: nextIcons
            }, { merge: true });
            addToast(
                iconKey
                    ? "Ícone do módulo atualizado com sucesso!"
                    : "Ícone do módulo restaurado para o padrão semântico!",
                "success"
            );
        } catch (err) {
            console.error(err);
            addToast("Erro ao salvar personalização de ícone.", "error");
        }
    };

    const handleResetAllIcons = async () => {
        setCustomModuleIcons({});
        try {
            await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'settings', 'config'), {
                icones_modulos: {}
            }, { merge: true });
            addToast("Todos os ícones foram restaurados para o mapeamento semântico padrão!", "success");
        } catch (err) {
            console.error(err);
            addToast("Erro ao restaurar os ícones padrão.", "error");
        }
    };

    const handleResetWallpaper = async () => {
        setSelectedWall(null);
        await handleSaveConfig(null, selectedAnim, opacityFilter);
        addToast("Imagem de fundo redefinida! O tema agora usa o padrão oficial.", "success");
    };

    const handleFileUpload = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = async () => {
                const rawBase64 = reader.result as string;
                try {
                    // Comprime para garantir melhor performance e respeitar limites de cota do Firestore
                    const compressedBase64 = await resizeImageAndCompress(rawBase64, 1200, 900, 0.7);
                    setSelectedWall(compressedBase64);
                    handleSaveConfig(compressedBase64, selectedAnim, opacityFilter);
                    addToast("Imagem de fundo personalizada carregada com sucesso!", "success");
                } catch (err) {
                    console.error("Erro ao processar imagem:", err);
                    addToast("Erro ao processar imagem. Tente novamente.", "error");
                }
            };
            reader.readAsDataURL(file);
        }
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = () => {
        setIsDragging(false);
    };

    const handleDrop = async (e) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (file && file.type.startsWith("image/")) {
            const reader = new FileReader();
            reader.onloadend = async () => {
                const rawBase64 = reader.result as string;
                try {
                    const compressedBase64 = await resizeImageAndCompress(rawBase64, 1200, 900, 0.7);
                    setSelectedWall(compressedBase64);
                    handleSaveConfig(compressedBase64, selectedAnim, opacityFilter);
                    addToast("Imagem de fundo personalizada arrastada com sucesso!", "success");
                } catch (err) {
                    console.error("Erro ao processar imagem arrastada:", err);
                    addToast("Erro ao processar imagem arrastada.", "error");
                }
            };
            reader.readAsDataURL(file);
        } else {
            addToast("Por favor, arraste e solte apenas arquivos de imagem.", "error");
        }
    };

    const handleUrlSubmit = (e) => {
        e.preventDefault();
        if (!customUrl.startsWith('http://') && !customUrl.startsWith('https://')) {
            addToast("Insira um endereço web de imagem válido (começando com http ou https).", "error");
            return;
        }
        setSelectedWall(customUrl);
        handleSaveConfig(customUrl, selectedAnim, opacityFilter);
        setCustomUrl('');
    };

    return (
        <div className="h-full flex flex-col space-y-6 animate-entrance font-sans text-slate-800 dark:text-slate-100 pb-12">
            {/* Cabeçalho */}
            <div className="bg-white dark:bg-slate-900 p-5 md:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-xs shrink-0">
                        <Palette size={24} />
                    </div>
                    <div>
                        <h2 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                            Experiência Visual & Temas
                        </h2>
                        <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                            Personalize a atmosfera visual do sistema com temas de sistema, papéis de parede, ícones e animações.
                        </p>
                    </div>
                </div>
                {saving && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 whitespace-nowrap shrink-0">
                        <Loader2 size={14} className="animate-spin" />
                        Salvando preferências...
                    </span>
                )}
            </div>

            {/* SEÇÃO: SELETOR DE TEMAS COM PRÉ-VISUALIZAÇÃO */}
            <div className="bg-white dark:bg-slate-900 p-5 md:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col space-y-6">
                <div className="flex items-center gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                    <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 shrink-0">
                        <MonitorPlay size={20} />
                    </div>
                    <div>
                        <h3 className="text-base md:text-lg font-bold text-slate-900 dark:text-white">
                            Seletor de Temas do Sistema (OS Themes)
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            Escolha um dos sistemas operacionais retrô ou modernos abaixo e veja a prévia antes de aplicar.
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Lista de Temas */}
                    <div className="lg:col-span-5 flex flex-col space-y-2 max-h-[460px] overflow-y-auto pr-1.5 custom-scrollbar">
                        {[
                            { id: 'default', name: 'GIPP Padrão (Moderno)', label: 'Default', desc: 'Interface moderna com cantos arredondados, gradientes e estética minimalista.' },
                            { id: 'gipp_cpp', name: 'GIPP - C++ (Win32 & MDI Enterprise)', label: 'GIPP - C++', desc: 'Interface corporativa clássica inspirada no C++ Builder e Win32 MFC, com barra de título azul clássica, menus completos, barra de ferramentas colorida com busca rápida e parede metálica com logo 3D esculpido em alto relevo cromado.' },
                            { id: 'new_gipp', name: 'New GIPP (Studio & Teal Glass) ⚡', label: 'New GIPP', desc: 'Inspirado na interface moderna com painel flutuante em vidro escuro, janela Studio com cantos arredondados, logotipo oficial GIPP e estética esmeralda/teal.' },
                            { id: 'gipp_cristal', name: 'GIPP -CRISTAL (Aero Glass & Acrílico) 💎', label: 'Cristal', desc: 'Tema translúcido premium com superfícies de acrílico límpido, reflexos em ciano e azul safira, bordas de vidro e estética futurista de alta fidelidade.' },
                            { id: 'win11', name: 'Windows 11 (Fluent)', label: 'Win11', desc: 'Abordagem contemporânea com translucidez sutil e cantos super suavizados.' },
                            { id: 'win81', name: 'Windows 8.1 (Modern UI & Live Tiles)', label: 'Win8.1', desc: 'Ambiente autêntico do Windows 8.1 com Tela Iniciar em blocos dinâmicos (Live Tiles), Charms Bar lateral, cantos retos e barra de tarefas clássica.' },
                            { id: 'gipp_retro', name: 'GIPP RETRO (Delphi 13 Florence)', label: 'Delphi 13', desc: 'Ambiente RAD clássico e corporativo baseado no Embarcadero Delphi 13 (Florence) com componentes VCL, TDBGrid, TSpeedButton e grelha de formulário.' },
                            { id: 'macos_tahoe', name: 'macOS 26 Tahoe (Elegante) ', label: 'macOS', desc: 'Tema exuberante com barra superior translúcida, dock flutuante com zoom, Launchpad e cantos super-arredondados.' },
                            { id: 'win95', name: 'Windows 95 (Retro 95)', label: 'Win95', desc: 'Bordas chanfradas clássicas de 16 bits, cinza neutro e estética industrial.' },
                            { id: 'gipp_clipper', name: 'GIPP CLIPPER (CA-Clipper 5.3)', label: 'Clipper', desc: 'Ambiente autêntico de sistemas desenvolvidos em Clipper / Summer 87 / DOS com molduras ASCII duplas, telas de consulta DBF, teclas de função [F1..F10], beep do PC Speaker e dot-prompt interativo.' },
                            { id: 'linux', name: 'Linux Ubuntu (GNOME)', label: 'Linux', desc: 'Soberbo tema inspirado na elegância do Ubuntu e do ecossistema GNOME, com gradientes aubergine e detalhes em laranja Yaru.' },
                            { id: 'premium_black', name: 'Premium Black & Gold', label: 'Luxo', desc: 'Tema escuro requintado com contrastes profundos e acabamentos em dourado.' },
                            { id: 'futuristic', name: 'GIPP Sci-Fi Futurista', label: 'Futurista', desc: 'Estética cibernética de alta performance com realces neon ciano/rosa e acabamento holográfico.' }
                        ].map((t) => {
                            const isSelected = previewTheme === t.id;
                            const isActive = osTheme === t.id || (t.id === 'default' && !osTheme);
                            return (
                                <button
                                    key={t.id}
                                    type="button"
                                    onClick={() => setPreviewTheme(t.id)}
                                    className={`w-full text-left p-3.5 rounded-xl border transition-all flex justify-between items-center gap-3 cursor-pointer ${
                                        isSelected
                                            ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40 shadow-xs'
                                            : 'border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50/70 dark:hover:bg-slate-800/50'
                                    }`}
                                >
                                    <div className="flex-1 min-w-0">
                                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                            <span className="font-semibold text-slate-900 dark:text-slate-100 text-xs sm:text-sm leading-snug">
                                                {t.name}
                                            </span>
                                            {isActive && (
                                                <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                                                    · Em uso
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed mt-1 line-clamp-2">
                                            {t.desc}
                                        </p>
                                    </div>
                                    <div className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                                        isSelected ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 dark:border-slate-600'
                                    }`}>
                                        {isSelected && <div className="w-1.5 h-1.5 bg-white rounded-full" />}
                                    </div>
                                </button>
                            );
                        })}
                    </div>

                    {/* Janela de Pré-visualização Viva */}
                    <div className="lg:col-span-7 flex flex-col space-y-4">
                        <div className="flex items-center justify-between px-0.5">
                            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                                Prévia interativa de interface
                            </span>
                            <span className="text-xs text-slate-400 dark:text-slate-500 font-mono">
                                {previewTheme}
                            </span>
                        </div>

                        {/* Desktop Simulador (Preserva fidelidade visual autêntica de cada OS) */}
                        <div
                          className={`w-full h-[330px] rounded-2xl overflow-hidden relative flex flex-col p-4 shadow-inner border border-slate-200 dark:border-slate-700 transition-all duration-300 ${
                            previewTheme === 'default' ? 'bg-[#0f172a]' :
                            previewTheme === 'gipp_cpp' ? 'bg-[#8a8f96]' :
                            previewTheme === 'new_gipp' ? 'bg-[#08151c] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-teal-400/25 via-[#0a1e27] to-[#040e14]' :
                            previewTheme === 'gipp_cristal' ? 'bg-[#06182c] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-400/30 via-[#072d52] to-[#020b17]' :
                            previewTheme === 'gipp_retro' ? 'bg-[#E2E6EA]' :
                            previewTheme === 'macos_tahoe' ? 'bg-[#0b0c16]' :
                            previewTheme === 'win11' ? 'bg-gradient-to-tr from-[#9ec2e6] to-[#d6e5f5]' :
                            previewTheme === 'win81' ? 'bg-[#004f7c]' :
                            previewTheme === 'win95' ? 'bg-[#008080]' : /* classic teal */
                            previewTheme === 'gipp_clipper' ? 'bg-[#0000aa]' :
                            previewTheme === 'linux' ? 'bg-[#1f0b1a]' : /* aubergine */
                            previewTheme === 'premium_black' ? 'bg-[#1a1a1a]' :
                            previewTheme === 'futuristic' ? 'bg-[#03001e]' : 'bg-slate-100'
                          }`}
                          style={{
                            backgroundImage: previewTheme === 'gipp_cpp' ? 'radial-gradient(ellipse at 35% 25%, rgba(255,255,255,0.45) 0%, rgba(220,225,230,0.2) 35%, rgba(110,118,128,0.5) 75%, rgba(60,65,72,0.85) 100%)' : previewTheme === 'gipp_retro' ? 'radial-gradient(#8E9AA8 1.2px, transparent 1.2px)' : undefined,
                            backgroundSize: previewTheme === 'gipp_retro' ? '8px 8px' : undefined
                          }}
                        >
                            {/* Janela simulada */}
                            <div
                              className={`w-full max-w-md mx-auto mt-6 relative flex flex-col transition-all duration-300 z-10 ${
                                previewTheme === 'gipp_cpp' ? 'bg-[#f0f0f0] border border-[#005a9e] rounded-xs shadow-2xl text-slate-900 p-0.5' :
                                previewTheme === 'new_gipp' ? 'bg-[#f8fafc] rounded-2xl border border-teal-500/40 p-1.5 shadow-[0_16px_40px_rgba(13,148,136,0.3)] text-slate-800' :
                                previewTheme === 'gipp_cristal' ? 'bg-[#081a2e]/70 backdrop-blur-xl rounded-2xl border border-cyan-400/40 p-1.5 shadow-[0_12px_40px_rgba(0,210,255,0.25)] text-cyan-50' :
                                previewTheme === 'macos_tahoe' ? 'bg-[#16171e]/95 rounded-[1.2rem] border border-white/10 p-1.5 shadow-2xl text-slate-100' :
                                previewTheme === 'gipp_retro' ? 'bg-[#ECEFF4] border-t-2 border-l-2 border-t-white border-l-white border-r-2 border-b-2 border-r-[#5A6578] border-b-[#5A6578] rounded-xs shadow-xl text-slate-900 p-1' :
                                previewTheme === 'win95' ? 'bg-[#c0c0c0] border-t-2 border-l-2 border-t-white border-l-white border-r-2 border-b-2 border-r-[#808080] border-b-[#808080] outline-1 outline-black p-0.5' :
                                previewTheme === 'win11' ? 'bg-white/90 backdrop-blur-md rounded-2xl border border-slate-200/50 p-1.5 shadow-lg text-slate-800' :
                                previewTheme === 'win81' ? 'bg-[#1f1f1f] rounded-none border border-white/20 p-1 shadow-2xl text-slate-100' :
                                previewTheme === 'gipp_clipper' ? 'bg-[#0000aa] border-4 border-double border-white p-2 text-white font-mono text-[11px] shadow-[6px_6px_0px_#000]' :
                                previewTheme === 'linux' ? 'bg-[#221820] rounded-2xl border border-white/10 p-1 shadow-2xl text-slate-100' :
                                previewTheme === 'premium_black' ? 'bg-[#0a0a0a] border border-[#D4AF37] p-2 text-slate-100' :
                                previewTheme === 'futuristic' ? 'bg-black/90 border border-[#00f0ff] p-2 text-slate-100 shadow-[0_0_15px_rgba(0,240,255,0.25)]' :
                                'bg-white/95 rounded-2xl border border-slate-100 p-3 shadow-xl text-slate-800'
                              }`}
                              style={{
                                fontFamily: previewTheme === 'gipp_cpp' ? "'Segoe UI', 'Tahoma', sans-serif" :
                                             previewTheme === 'gipp_retro' ? "'Segoe UI', 'Tahoma', sans-serif" :
                                             previewTheme === 'win95' ? "'Tahoma', sans-serif" :
                                             previewTheme === 'gipp_clipper' ? "'Consolas', 'Lucida Console', 'Courier New', monospace" : "inherit"
                              }}
                            >
                                {/* Barra de título simulada */}
                                <div
                                  className={`flex items-center justify-between px-2 py-1 select-none ${
                                    previewTheme === 'gipp_cpp' ? 'bg-gradient-to-r from-[#005a9e] via-[#0078d7] to-[#0063b1] text-white font-bold p-1 shadow-xs' :
                                    previewTheme === 'new_gipp' ? 'bg-gradient-to-r from-slate-900 via-[#0d222c] to-slate-900 rounded-xl p-2 border-b border-teal-500/30 text-teal-300 font-bold' :
                                    previewTheme === 'gipp_cristal' ? 'bg-gradient-to-r from-cyan-500/30 via-blue-600/30 to-cyan-500/20 backdrop-blur-md rounded-lg p-1.5 border border-cyan-400/30 text-cyan-200 font-bold shadow-xs' :
                                    previewTheme === 'macos_tahoe' ? 'bg-[#1e2029] rounded-t-xl p-2 border-b border-white/5 text-white font-bold flex-row-reverse' :
                                    previewTheme === 'gipp_retro' ? 'bg-gradient-to-r from-[#004E98] to-[#1D65A6] text-white font-black p-1.5 rounded-xs shadow-xs' :
                                    previewTheme === 'win95' ? 'bg-[#000080] text-white font-bold' :
                                    previewTheme === 'win11' ? 'bg-slate-50/50 rounded-lg p-1.5 text-slate-700 font-bold' :
                                    previewTheme === 'win81' ? 'bg-[#004f7c] rounded-none p-1.5 text-white font-semibold' :
                                    previewTheme === 'gipp_clipper' ? 'bg-[#000080] border-b-2 border-white pb-1 mb-2 font-mono text-[#ffff55] font-bold uppercase tracking-wider' :
                                    previewTheme === 'linux' ? 'bg-[#1b1118] rounded-t-xl p-2 border-b border-white/5 text-white font-bold' :
                                    previewTheme === 'premium_black' ? 'bg-gradient-to-r from-[#111] to-[#222] border-b border-[#D4AF37]/40 pb-1 mb-2 text-[#D4AF37] font-bold' :
                                    previewTheme === 'futuristic' ? 'bg-gradient-to-r from-[#03001e] to-[#120012] border-b border-[#00f0ff]/40 pb-1 mb-2 text-[#00f0ff] font-bold shadow-[0_0_8px_rgba(0,240,255,0.2)]' :
                                    'bg-slate-50/80 p-2 rounded-xl text-slate-800 font-bold'
                                  }`}
                                >
                                    <span className="text-[11px] truncate uppercase tracking-wider font-bold">
                                        {previewTheme === 'gipp_cpp' ? 'COMERCIAL - Reunidos [GIPP C++]' :
                                         previewTheme === 'gipp_clipper' ? '╔═ GIPP.EXE (CLIPPER 5.3) ═════════════════════════╗' :
                                         previewTheme === 'new_gipp' ? '⚡ New GIPP Studio • Desktop' :
                                         previewTheme === 'gipp_cristal' ? '💎 GIPP -CRISTAL (Aero Glass & Acrílico)' :
                                         previewTheme === 'gipp_retro' ? 'FormMembros: TForm (Delphi 13 Florence)' : 'GIPP - Visual Preview'}
                                    </span>
                                    {/* Botões de controle simulados */}
                                    <div className="flex items-center gap-1 shrink-0">
                                        {previewTheme === 'gipp_cpp' ? (
                                            <div className="flex gap-1 text-white text-[9px] font-bold">
                                                <span className="px-1 hover:bg-[#0063b1] select-none">-</span>
                                                <span className="px-1 hover:bg-[#0063b1] select-none">🗖</span>
                                                <span className="px-1 hover:bg-red-600 select-none">✕</span>
                                            </div>
                                        ) : previewTheme === 'new_gipp' ? (
                                            <div className="flex gap-1.5">
                                                <span className="w-2.5 h-2.5 bg-slate-700 hover:bg-slate-600 rounded-full flex items-center justify-center font-bold text-slate-300 text-[7px] select-none">-</span>
                                                <span className="w-2.5 h-2.5 bg-slate-700 hover:bg-slate-600 rounded-full flex items-center justify-center font-bold text-slate-300 text-[7px] select-none">□</span>
                                                <span className="w-2.5 h-2.5 bg-rose-500 rounded-full flex items-center justify-center font-bold text-white text-[7px] select-none">✕</span>
                                            </div>
                                        ) : previewTheme === 'gipp_cristal' ? (
                                            <div className="flex gap-1">
                                                <span className="w-3 h-3 rounded-md bg-white/10 hover:bg-white/20 border border-cyan-400/30 text-[8px] flex items-center justify-center font-bold text-cyan-200 select-none">-</span>
                                                <span className="w-3 h-3 rounded-md bg-white/10 hover:bg-white/20 border border-cyan-400/30 text-[8px] flex items-center justify-center font-bold text-cyan-200 select-none">▢</span>
                                                <span className="w-3 h-3 rounded-md bg-rose-500/80 hover:bg-rose-500 border border-rose-400/40 text-[8px] flex items-center justify-center font-bold text-white select-none">✕</span>
                                            </div>
                                        ) : previewTheme === 'macos_tahoe' ? (
                                            <div className="flex gap-1.5">
                                                <span className="w-2.5 h-2.5 bg-rose-500 rounded-full flex items-center justify-center border border-rose-600/30"></span>
                                                <span className="w-2.5 h-2.5 bg-amber-500 rounded-full flex items-center justify-center border border-amber-600/30"></span>
                                                <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full flex items-center justify-center border border-emerald-600/30"></span>
                                            </div>
                                        ) : previewTheme === 'gipp_retro' ? (
                                            <div className="flex gap-0.5">
                                                <span className="w-4 h-3.5 bg-[#E6E9ED] border-t border-l border-t-white border-l-white border-r border-b border-r-[#5A6578] border-b-[#5A6578] text-[8px] flex items-center justify-center font-bold text-[#102A43] select-none">_</span>
                                                <span className="w-4 h-3.5 bg-[#E6E9ED] border-t border-l border-t-white border-l-white border-r border-b border-r-[#5A6578] border-b-[#5A6578] text-[8px] flex items-center justify-center font-bold text-[#102A43] select-none">▢</span>
                                                <span className="w-4 h-3.5 bg-[#E6E9ED] border-t border-l border-t-white border-l-white border-r border-b border-r-[#5A6578] border-b-[#5A6578] text-[8px] flex items-center justify-center font-bold text-rose-700 select-none">✕</span>
                                            </div>
                                        ) : previewTheme === 'win95' ? (
                                            <div className="flex gap-0.5">
                                                <span className="w-4 h-3.5 bg-[#d4d0c8] border border-t-white border-l-white border-r-[#404040] border-b-[#404040] text-[8px] flex items-center justify-center font-bold text-black select-none">_</span>
                                                <span className="w-4 h-3.5 bg-[#d4d0c8] border border-t-white border-l-white border-r-[#404040] border-b-[#404040] text-[8px] flex items-center justify-center font-bold text-black select-none">▢</span>
                                                <span className="w-4 h-3.5 bg-[#d4d0c8] border border-t-white border-l-white border-r-[#404040] border-b-[#404040] text-[8px] flex items-center justify-center font-bold text-black select-none">✕</span>
                                            </div>
                                        ) : previewTheme === 'linux' ? (
                                            <div className="flex gap-1.5">
                                                <span className="w-3 h-3 bg-red-500 rounded-full flex items-center justify-center font-bold text-black/45 text-[7px] select-none cursor-default">✕</span>
                                                <span className="w-3 h-3 bg-yellow-500 rounded-full flex items-center justify-center font-bold text-black/45 text-[7px] select-none cursor-default">_</span>
                                                <span className="w-3 h-3 bg-green-500 rounded-full flex items-center justify-center font-bold text-black/45 text-[7px] select-none cursor-default">⤢</span>
                                            </div>
                                        ) : previewTheme === 'win81' ? (
                                            <div className="flex gap-0">
                                                <span className="w-4 h-3.5 bg-white/10 hover:bg-white/20 text-[8px] flex items-center justify-center font-bold text-white select-none">-</span>
                                                <span className="w-4 h-3.5 bg-white/10 hover:bg-white/20 text-[8px] flex items-center justify-center font-bold text-white select-none">▢</span>
                                                <span className="w-4 h-3.5 bg-[#e81123] text-[8px] flex items-center justify-center font-bold text-white select-none">✕</span>
                                            </div>
                                        ) : (
                                            <div className="flex gap-1">
                                                <span className="w-2 h-2 rounded-full bg-slate-300"></span>
                                                <span className="w-2 h-2 rounded-full bg-slate-300"></span>
                                                <span className="w-2 h-2 rounded-full bg-slate-300"></span>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Conteúdo simulado */}
                                <div className={`p-4 mt-1 flex flex-col space-y-3.5 ${
                                    previewTheme === 'gipp_cpp' ? 'bg-white text-slate-800 border border-[#7f9db9]' :
                                    previewTheme === 'new_gipp' ? 'bg-white rounded-xl text-slate-800' :
                                    previewTheme === 'gipp_cristal' ? 'bg-[#040f1d]/75 backdrop-blur-md border border-cyan-500/20 text-cyan-50 rounded-xl' :
                                    previewTheme === 'macos_tahoe' ? 'bg-[#16171e] text-slate-100' :
                                    previewTheme === 'gipp_retro' ? 'bg-[#ECEFF4] text-[#102A43] border border-[#CBD5E1]' :
                                    previewTheme === 'gipp_clipper' ? 'bg-[#0000aa] text-white font-mono' :
                                    previewTheme === 'premium_black' ? 'bg-[#050505] text-slate-100' :
                                    previewTheme === 'futuristic' ? 'bg-[#03001e] text-slate-100' :
                                    previewTheme === 'linux' ? 'bg-[#221820] text-slate-100' :
                                    previewTheme === 'win95' ? 'bg-[#d4d0c8] text-black' :
                                    'bg-white text-slate-800'
                                }`}>
                                    <div className="text-[11px] font-extrabold flex items-center justify-between">
                                        <span className={previewTheme === 'gipp_cpp' ? 'text-[#005a9e] font-bold' : previewTheme === 'gipp_retro' ? 'text-[#004E98] font-black' : previewTheme === 'gipp_cristal' ? 'text-cyan-300 font-bold' : previewTheme === 'new_gipp' ? 'text-teal-700 font-bold' : ''}>Secretaria GIPP (Demonstração)</span>
                                    </div>

                                    {/* Campo de input simulado */}
                                    <div className="flex flex-col space-y-1">
                                        <span className="text-[10px] font-bold opacity-85">Nome do Membro (TDBEdit):</span>
                                        <div className={`p-1.5 text-[10px] truncate ${
                                            previewTheme === 'gipp_cpp' ? 'border border-[#7f9db9] bg-white text-slate-900 rounded-xs shadow-inner' :
                                            previewTheme === 'new_gipp' ? 'border border-teal-500/30 bg-teal-50/40 text-slate-800 rounded-xl' :
                                            previewTheme === 'gipp_cristal' ? 'border border-cyan-400/40 bg-cyan-950/40 text-cyan-200 rounded-xl shadow-[inset_0_1px_4px_rgba(0,210,255,0.2)]' :
                                            previewTheme === 'macos_tahoe' ? 'border border-white/10 bg-white/5 text-white rounded-lg' :
                                            previewTheme === 'gipp_retro' ? 'bg-white border-t-2 border-l-2 border-t-[#6E7A8A] border-l-[#6E7A8A] border-r border-b border-r-[#CBD5E1] border-b-[#CBD5E1] text-[#0F172A] font-bold shadow-inner' :
                                            previewTheme === 'win95' ? 'bg-white border-t-1.5 border-l-1.5 border-t-[#404040] border-l-[#404040] border-r-1.5 border-b-1.5 border-r-white border-b-white text-black' :
                                            previewTheme === 'gipp_clipper' ? 'border-2 border-[#55ffff] bg-[#000080] text-[#ffff55] font-mono font-bold' :
                                            previewTheme === 'linux' ? 'border border-white/10 bg-[#150d14] text-white rounded-lg' :
                                            previewTheme === 'premium_black' ? 'border border-[#D4AF37]/40 bg-black text-[#D4AF37]' :
                                            previewTheme === 'futuristic' ? 'border border-[#00f0ff]/50 bg-slate-950 text-[#00f0ff] shadow-[0_0_8px_rgba(0,240,255,0.15)]' :
                                            'bg-slate-50 border border-slate-200 rounded-xl'
                                        }`}>
                                            JOÃO SOUZA SANTOS (MEMBRO ATIVO)
                                        </div>
                                    </div>

                                    {/* Botões simulados */}
                                    <div className="flex gap-2">
                                        <div className={`text-[10px] font-bold px-3 py-1.5 text-center flex-1 cursor-default select-none ${
                                            previewTheme === 'gipp_cpp' ? 'bg-[#0078d7] hover:bg-[#0063b1] border border-[#005a9e] text-white rounded-xs text-center font-bold shadow-xs' :
                                            previewTheme === 'new_gipp' ? 'bg-gradient-to-r from-teal-500 to-emerald-600 border border-teal-400/40 text-white rounded-xl text-center font-bold shadow-md shadow-teal-500/20' :
                                            previewTheme === 'gipp_cristal' ? 'bg-gradient-to-r from-cyan-500 to-blue-600 border border-cyan-300/50 text-white rounded-xl text-center font-bold shadow-[0_0_16px_rgba(0,210,255,0.4)]' :
                                            previewTheme === 'macos_tahoe' ? 'bg-gradient-to-b from-indigo-500 to-indigo-600 border border-indigo-400/20 text-white rounded-lg text-center shadow-md' :
                                            previewTheme === 'gipp_retro' ? 'bg-gradient-to-b from-white via-[#E6E9ED] to-[#D2D7DF] border-t-2 border-l-2 border-t-white border-l-white border-r-2 border-b-2 border-r-[#5A6578] border-b-[#5A6578] text-[#102A43] font-black rounded-xs shadow-xs text-center' :
                                            previewTheme === 'win95' ? 'bg-[#d4d0c8] border-t-1.5 border-l-1.5 border-t-white border-l-white border-r-1.5 border-b-1.5 border-r-[#404040] border-b-[#404040] text-black' :
                                            previewTheme === 'gipp_clipper' ? 'border-2 border-white bg-[#000080] text-[#ffff55] font-mono text-center font-bold tracking-widest uppercase shadow-[2px_2px_0px_#000]' :
                                            previewTheme === 'linux' ? 'bg-gradient-to-b from-[#e95420] to-[#df3812] border border-transparent text-white rounded-lg text-center font-bold shadow-[0_4px_10px_rgba(223,56,18,0.3)]' :
                                            previewTheme === 'premium_black' ? 'bg-gradient-to-r from-[#111] to-[#222] border border-[#D4AF37] text-[#D4AF37] text-center font-bold' :
                                            previewTheme === 'futuristic' ? 'bg-gradient-to-r from-[#00f0ff] to-[#ff007f] border border-white/10 text-white text-center font-bold shadow-[0_0_10px_rgba(0,240,255,0.3)] rounded-lg' :
                                            'bg-indigo-600 text-white rounded-xl font-bold shadow-md shadow-indigo-100 text-center'
                                        }`}>
                                            Gravar [F9]
                                        </div>
                                        <div className={`text-[10px] font-bold px-3 py-1.5 text-center flex-1 cursor-default select-none ${
                                            previewTheme === 'gipp_cpp' ? 'bg-[#f0f0f0] hover:bg-[#e5e5e5] border border-[#adadad] text-slate-800 rounded-xs text-center' :
                                            previewTheme === 'new_gipp' ? 'bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-center' :
                                            previewTheme === 'gipp_cristal' ? 'bg-white/10 hover:bg-white/15 border border-cyan-400/30 text-cyan-200 rounded-xl text-center' :
                                            previewTheme === 'macos_tahoe' ? 'bg-white/10 hover:bg-white/15 border border-white/10 text-white rounded-lg text-center' :
                                            previewTheme === 'gipp_retro' ? 'bg-gradient-to-b from-white via-[#E6E9ED] to-[#D2D7DF] border-t-2 border-l-2 border-t-white border-l-white border-r-2 border-b-2 border-r-[#5A6578] border-b-[#5A6578] text-[#5A6578] font-bold rounded-xs shadow-xs text-center' :
                                            previewTheme === 'win95' ? 'bg-[#d4d0c8] border-t-1.5 border-l-1.5 border-t-white border-l-white border-r-1.5 border-b-1.5 border-r-[#404040] border-b-[#404040] text-black' :
                                            previewTheme === 'gipp_clipper' ? 'border-2 border-[#55ffff] bg-[#000080] text-white font-mono text-center font-bold tracking-widest uppercase shadow-[2px_2px_0px_#000]' :
                                            previewTheme === 'linux' ? 'bg-[#3a3a44] border border-white/5 text-white rounded-lg text-center font-bold' :
                                            previewTheme === 'premium_black' ? 'bg-black border border-slate-700 text-slate-400 text-center' :
                                            previewTheme === 'futuristic' ? 'bg-slate-900/80 border border-[#ff007f]/40 text-[#ff007f] text-center rounded-lg shadow-[0_0_8px_rgba(255,0,127,0.15)]' :
                                            'bg-slate-100 text-slate-500 rounded-xl font-bold text-center'
                                        }`}>
                                            Cancelar [Esc]
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Botão para aplicar o tema */}
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                                {previewTheme === osTheme ? 'Este tema já está ativo no seu navegador.' : 'Modificações pendentes de aplicação.'}
                            </span>
                            <button
                                type="button"
                                onClick={() => {
                                    setOsTheme(previewTheme);
                                    if (previewTheme === 'win11' || previewTheme === 'gipp_cristal') {
                                        requestAppFullscreen();
                                    }
                                    addToast(`Tema do sistema alterado para: ${previewTheme.toUpperCase()}`, "success");
                                }}
                                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold text-xs transition-colors flex items-center gap-2 cursor-pointer shadow-xs whitespace-nowrap shrink-0"
                            >
                                <Save size={14} /> Aplicar Tema do Sistema
                            </button>
                        </div>
                    </div>
                </div>

                {/* PAINEL ESPECIAL: VARIAÇÕES DO TEMA DELPHI 13 FLORENCE */}
                <div className="pt-6 border-t border-slate-100 dark:border-slate-800 flex flex-col space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-400 rounded-lg border border-sky-200/70 dark:border-sky-800/50">
                                <Code size={18} />
                            </div>
                            <div>
                                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                                    Variações do Tema Delphi 13 Florence
                                </h4>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    Personalize a paleta de cores VCL, relevos 3D e contraste para a experiência Delphi 13.
                                </p>
                            </div>
                        </div>
                        <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                            VCL Florence 64-bit
                        </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {[
                            {
                                id: 'retro',
                                name: 'GIPP Retro (Florence)',
                                desc: 'Padrão moderno Embarcadero Delphi 13 com azul profundo (#004E98) e cinza Florence.',
                                previewBg: 'bg-[#ECEFF4] border-t-2 border-l-2 border-t-white border-l-white border-r-2 border-b-2 border-r-[#5A6578] border-b-[#5A6578] text-[#102A43]'
                            },
                            {
                                id: 'classic',
                                name: 'Delphi Classic (VCL)',
                                desc: 'Visual clássico nostálgico Delphi 7 / Windows Classic com barra azul marinho e cinza neutro.',
                                previewBg: 'bg-[#ECE9D8] border-t-2 border-l-2 border-t-white border-l-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] text-black'
                            },
                            {
                                id: 'high_contrast',
                                name: 'High Contrast (Acessibilidade)',
                                desc: 'Modo alto contraste com fundo preto profundo, texto e bordas em amarelo vibrante (#FACC15).',
                                previewBg: 'bg-black border-2 border-yellow-400 text-yellow-400 font-black'
                            }
                        ].map((v) => {
                            const isSelected = delphiSubTheme === v.id;
                            return (
                                <button
                                    key={v.id}
                                    type="button"
                                    onClick={() => handleDelphiSubThemeChange(v.id as any)}
                                    className={`p-3.5 rounded-xl border text-left transition-all flex flex-col justify-between gap-2.5 cursor-pointer ${
                                        isSelected
                                            ? 'border-sky-500 bg-sky-50/70 dark:bg-sky-950/40 shadow-xs'
                                            : 'border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50/60 dark:hover:bg-slate-800/50'
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                                            {v.name}
                                        </span>
                                        {isSelected && (
                                            <span className="text-[11px] font-semibold text-sky-600 dark:text-sky-400 shrink-0">
                                                Ativo
                                            </span>
                                        )}
                                    </div>
                                    <div className={`w-full py-1.5 px-2.5 rounded-xs text-[10px] font-bold text-center ${v.previewBg}`}>
                                        TFormPreview [3D Bevel]
                                    </div>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">{v.desc}</p>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Quadrante 1: Papel de Parede */}
                <div className="lg:col-span-12 xl:col-span-7 bg-white dark:bg-slate-900 p-5 md:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col space-y-6">
                    <div className="flex items-center gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                        <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 shrink-0">
                            <ImageIcon size={20} />
                        </div>
                        <div>
                            <h3 className="text-base md:text-lg font-bold text-slate-900 dark:text-white">
                                1. Papel de Parede do Portal
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                Selecione uma imagem para cobrir os fundos das páginas do sistema.
                            </p>
                        </div>
                    </div>

                    {/* Prévia e Controles de Contraste */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center bg-slate-50 dark:bg-slate-950/60 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800">
                        <div className="md:col-span-5 relative h-36 w-full rounded-xl overflow-hidden shadow-inner border border-slate-200 dark:border-slate-700 bg-slate-200 dark:bg-slate-800 flex items-center justify-center">
                            {selectedWall ? (
                                <>
                                    <div className="absolute inset-0 bg-cover bg-center transition-all duration-300" style={{ backgroundImage: `url(${selectedWall})` }} />
                                    {opacityFilter > 0 && <div className="absolute inset-0 bg-black transition-all duration-300" style={{ opacity: opacityFilter / 100 }} />}
                                    <span className="relative z-10 px-2.5 py-1 rounded-md bg-slate-900/80 text-white text-[10px] font-semibold tracking-wide">
                                        Prévia ao vivo
                                    </span>
                                </>
                            ) : (
                                <div className="text-center text-slate-400 dark:text-slate-500 p-4">
                                    <ImageIcon className="mx-auto mb-1.5 opacity-60" size={24} />
                                    <span className="text-xs font-medium">Fundo padrão sólido</span>
                                </div>
                            )}
                        </div>

                        <div className="md:col-span-7 flex flex-col space-y-4">
                            <div>
                                <label className="text-xs font-semibold text-slate-800 dark:text-slate-200 block mb-1">
                                    Película de Contraste (Opacidade Escura)
                                </label>
                                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-3">
                                    Escurece o papel de parede para garantir legibilidade dos menus e cartões.
                                </p>
                                <div className="flex items-center gap-3">
                                    <input
                                        type="range"
                                        min="0"
                                        max="90"
                                        step="10"
                                        value={opacityFilter}
                                        onChange={(e) => {
                                            const val = Number(e.target.value);
                                            setOpacityFilter(val);
                                            handleSaveConfig(selectedWall, selectedAnim, val);
                                        }}
                                        className="flex-1 h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600 focus:outline-none"
                                    />
                                    <span className="text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 px-2.5 py-1 rounded-lg border border-indigo-200/70 dark:border-indigo-800/50 font-mono tabular-nums w-12 text-center">
                                        {opacityFilter}%
                                    </span>
                                </div>
                            </div>

                            {/* Botão de Redefinir Imagem de Fundo */}
                            {selectedWall !== null && (
                                <div className="flex justify-start">
                                    <button
                                        type="button"
                                        onClick={handleResetWallpaper}
                                        className="px-3.5 py-2 bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/50 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 rounded-xl font-semibold text-xs transition-colors flex items-center gap-2 cursor-pointer"
                                    >
                                        <RotateCcw size={14} /> Redefinir imagem de fundo
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Galeria de presets */}
                    <div>
                        <h4 className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-3">
                            Galeria de fundos de alta qualidade
                        </h4>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                            {GALLERY_WALLPAPERS.map((item, idx) => {
                                const isSelected = selectedWall === item.value;
                                return (
                                    <button
                                        key={idx}
                                        type="button"
                                        onClick={() => {
                                            setSelectedWall(item.value);
                                            handleSaveConfig(item.value, selectedAnim, opacityFilter);
                                        }}
                                        className={`group relative flex flex-col h-24 rounded-xl overflow-hidden border-2 text-left transition-all cursor-pointer ${
                                            isSelected
                                                ? 'border-indigo-600 ring-2 ring-indigo-500/20'
                                                : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-600'
                                        }`}
                                    >
                                        <div className="absolute inset-0 bg-cover bg-center bg-slate-100 dark:bg-slate-800 group-hover:scale-105 transition-transform duration-200" style={{ backgroundImage: `url(${item.thumb})` }} />
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent flex items-end p-2">
                                            <span className="text-[11px] font-medium text-white leading-tight truncate w-full">
                                                {item.name}
                                            </span>
                                        </div>
                                        {isSelected && (
                                            <div className="absolute top-2 right-2 bg-indigo-600 text-white rounded-full p-0.5 shadow-sm">
                                                <CheckCircle size={13} />
                                            </div>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Envios personalizados */}
                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div>
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block mb-2">
                                Upload de imagem própria
                            </span>
                            <div
                                onDragOver={handleDragOver}
                                onDragLeave={handleDragLeave}
                                onDrop={handleDrop}
                                className={`flex flex-col items-center justify-center p-4 border-2 border-dashed rounded-xl cursor-pointer transition-all text-center min-h-[120px] ${
                                    isDragging
                                        ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/40 scale-[1.01]'
                                        : 'border-slate-200 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 hover:bg-slate-50/60 dark:hover:bg-slate-800/40'
                                }`}
                            >
                                <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer">
                                    <Upload className={`mb-2 transition-transform ${isDragging ? 'text-indigo-600 dark:text-indigo-400 scale-110' : 'text-indigo-500 dark:text-indigo-400'}`} size={22} />
                                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                                        {isDragging ? 'Solte a imagem aqui' : 'Arraste uma imagem ou clique para selecionar'}
                                    </span>
                                    <span className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                                        PNG, JPG ou JPEG (otimização automática)
                                    </span>
                                    <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                                </label>
                            </div>
                        </div>

                        <div>
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block mb-2">
                                Endereço de imagem web (URL)
                            </span>
                            <form onSubmit={handleUrlSubmit} className="flex flex-col space-y-2.5">
                                <input
                                    type="text"
                                    placeholder="https://exemplo.com/imagem.jpg"
                                    value={customUrl}
                                    onChange={(e) => setCustomUrl(e.target.value)}
                                    className="w-full text-xs px-3.5 py-3 bg-slate-50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-950 focus:ring-2 focus:ring-indigo-500/20 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 rounded-xl outline-none font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-all"
                                />
                                <Button
                                    type="submit"
                                    variant="ghost"
                                    className="border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 py-2.5 text-xs flex justify-center items-center gap-2 font-semibold rounded-xl cursor-pointer"
                                >
                                    <ImagePlus size={15} /> Configurar via link URL
                                </Button>
                            </form>
                        </div>
                    </div>
                </div>

                {/* Coluna da Direita: Estilos de Animação, Ícones & Tema Claro/Escuro */}
                <div className="lg:col-span-12 xl:col-span-5 flex flex-col gap-6">
                    {/* Quadrante 2: Efeito de Animação de Fundo */}
                    <div className="bg-white dark:bg-slate-900 p-5 md:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col space-y-5">
                        <div className="flex items-center gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                            <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 shrink-0">
                                <Sparkles size={20} />
                            </div>
                            <div>
                                <h3 className="text-base md:text-lg font-bold text-slate-900 dark:text-white">
                                    2. Estilos de Animação
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    Decida quais efeitos visuais flutuarão sobre o fundo escolhido.
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-col space-y-2.5 max-h-[320px] overflow-y-auto pr-1.5 custom-scrollbar">
                            {ANIMATION_OPTIONS.map((opt) => {
                                const isSelected = selectedAnim === opt.id;
                                return (
                                    <button
                                        key={opt.id}
                                        type="button"
                                        onClick={() => {
                                            setSelectedAnim(opt.id);
                                            handleSaveConfig(selectedWall, opt.id, opacityFilter);
                                        }}
                                        className={`flex items-start gap-3.5 p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                                            isSelected
                                                ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40 shadow-xs'
                                                : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/40 hover:border-slate-300 dark:hover:border-slate-700'
                                        }`}
                                    >
                                        <div className={`p-2 rounded-lg shrink-0 ${
                                            isSelected
                                                ? 'bg-indigo-600 text-white'
                                                : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                                        }`}>
                                            <opt.icon size={18} />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex justify-between items-center gap-2">
                                                <span className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                                                    {opt.name}
                                                </span>
                                                {isSelected && (
                                                    <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 shrink-0">
                                                        Ativo
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed mt-1">
                                                {opt.desc}
                                            </p>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Quadrante 3: Pacote de Ícones do Sistema */}
                    <div className="bg-white dark:bg-slate-900 p-5 md:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col space-y-5">
                        <div className="flex items-center gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                            <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 shrink-0">
                                <Sliders size={20} />
                            </div>
                            <div>
                                <h3 className="text-base md:text-lg font-bold text-slate-900 dark:text-white">
                                    3. Pacote de Ícones do Sistema
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    Escolha a identidade visual dos ícones do menu e botões do portal.
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-col space-y-3 max-h-[460px] overflow-y-auto pr-1.5 custom-scrollbar">
                            {[
                                {
                                    id: 'phosphor_duotone',
                                    name: 'Phosphor Duotone Pro (Moderno Corporativo)',
                                    desc: 'Pacote profissional com preenchimento em dois tons, desenhado sob medida para a descrição de cada módulo eclesiástico.',
                                    previewStyle: (
                                        <div className="flex gap-1.5 items-center">
                                            <div className="w-8 h-8 rounded-xl bg-blue-500/12 text-blue-600 dark:text-blue-400 border border-blue-500/25 flex items-center justify-center"><PhosphorChurch size={17} weight="duotone" /></div>
                                            <div className="w-8 h-8 rounded-xl bg-indigo-500/12 text-indigo-600 dark:text-indigo-400 border border-indigo-500/25 flex items-center justify-center"><PhosphorUsersThree size={17} weight="duotone" /></div>
                                            <div className="w-8 h-8 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 flex items-center justify-center"><PhosphorTrendUp size={17} weight="duotone" /></div>
                                            <div className="w-8 h-8 rounded-xl bg-violet-500/12 text-violet-600 dark:text-violet-400 border border-violet-500/25 flex items-center justify-center"><PhosphorMusicNotes size={17} weight="duotone" /></div>
                                        </div>
                                    )
                                },
                                {
                                    id: 'phosphor_fill',
                                    name: 'Phosphor Solid Executive (Executivo Sólido)',
                                    desc: 'Símbolos geométricos sólidos de alto impacto em cápsulas vibrantes com contraste máximo para painéis administrativos.',
                                    previewStyle: (
                                        <div className="flex gap-1.5 items-center">
                                            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-sm flex items-center justify-center"><PhosphorChurch size={16} weight="fill" /></div>
                                            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 text-white shadow-sm flex items-center justify-center"><PhosphorUsersThree size={16} weight="fill" /></div>
                                            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-sm flex items-center justify-center"><PhosphorTrendUp size={16} weight="fill" /></div>
                                            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-violet-600 text-white shadow-sm flex items-center justify-center"><PhosphorMusicNotes size={16} weight="fill" /></div>
                                        </div>
                                    )
                                },
                                {
                                    id: 'phosphor_glass',
                                    name: 'Cristal Duotone (Glassmorphism Moderno)',
                                    desc: 'Camadas translúcidas com efeito de vidro fosco, brilho especular superior e ícones temáticos duotone de alta definição.',
                                    previewStyle: (
                                        <div className="flex gap-1.5 items-center">
                                            <div className="w-8 h-8 rounded-xl bg-blue-500/18 dark:bg-blue-400/15 backdrop-blur-md text-blue-700 dark:text-blue-300 border border-white/60 dark:border-blue-400/30 shadow-xs flex items-center justify-center"><PhosphorChurch size={17} weight="duotone" /></div>
                                            <div className="w-8 h-8 rounded-xl bg-indigo-500/18 dark:bg-indigo-400/15 backdrop-blur-md text-indigo-700 dark:text-indigo-300 border border-white/60 dark:border-indigo-400/30 shadow-xs flex items-center justify-center"><PhosphorUsersThree size={17} weight="duotone" /></div>
                                            <div className="w-8 h-8 rounded-xl bg-emerald-500/18 dark:bg-emerald-400/15 backdrop-blur-md text-emerald-700 dark:text-emerald-300 border border-white/60 dark:border-emerald-400/30 shadow-xs flex items-center justify-center"><PhosphorTrendUp size={17} weight="duotone" /></div>
                                            <div className="w-8 h-8 rounded-xl bg-violet-500/18 dark:bg-violet-400/15 backdrop-blur-md text-violet-700 dark:text-violet-300 border border-white/60 dark:border-violet-400/30 shadow-xs flex items-center justify-center"><PhosphorMusicNotes size={17} weight="duotone" /></div>
                                        </div>
                                    )
                                },
                                {
                                    id: 'phosphor_minimal',
                                    name: 'Minimalista Ultra-Fine (Editorial Pro)',
                                    desc: 'Traços leves e refinados de precisão tipográfica em molduras limpas, ideal para leitura prolongada e visual executivo.',
                                    previewStyle: (
                                        <div className="flex gap-1.5 items-center">
                                            <div className="w-8 h-8 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center"><PhosphorChurch size={17} weight="light" /></div>
                                            <div className="w-8 h-8 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center"><PhosphorUsersThree size={17} weight="light" /></div>
                                            <div className="w-8 h-8 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center"><PhosphorTrendUp size={17} weight="light" /></div>
                                            <div className="w-8 h-8 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center"><PhosphorMusicNotes size={17} weight="light" /></div>
                                        </div>
                                    )
                                },
                                {
                                    id: '3d',
                                    name: 'GIPP 3D Esférico (Claymorphism)',
                                    desc: 'Ícones volumétricos com profundidade de camadas, brilho de vidro e sombra de base tátil simulada.',
                                    previewStyle: (
                                        <div className="flex gap-2 items-center">
                                            <div className="w-8 h-8 rounded-xl bg-blue-500 text-white flex items-center justify-center shadow-[0_3px_0_#1d4ed8,0_6px_12px_rgba(29,78,216,0.3)] border-t border-white/30"><Calendar size={14} strokeWidth={2.5} className="drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.3)]"/></div>
                                            <div className="w-8 h-8 rounded-xl bg-indigo-500 text-white flex items-center justify-center shadow-[0_3px_0_#4338ca,0_6px_12px_rgba(67,56,202,0.3)] border-t border-white/30"><Users size={14} strokeWidth={2.5} className="drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.3)]"/></div>
                                            <div className="w-8 h-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-[0_3px_0_#047857,0_6px_12px_rgba(4,120,87,0.3)] border-t border-white/30"><CreditCard size={14} strokeWidth={2.5} className="drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.3)]"/></div>
                                        </div>
                                    )
                                },
                                {
                                    id: 'gipp',
                                    name: 'GIPP Tecnológico (Padrão)',
                                    desc: 'Ícones de alta precisão com contornos iluminados que se adaptam às cores de cada departamento.',
                                    previewStyle: (
                                        <div className="flex gap-2 items-center">
                                            <div className="p-1.5 rounded-[10px] border border-blue-500/20 bg-slate-900 text-blue-400 shadow-[0_0_8px_rgba(59,130,246,0.35)]"><Calendar size={14} strokeWidth={2.0}/></div>
                                            <div className="p-1.5 rounded-[10px] border border-indigo-500/20 bg-slate-900 text-indigo-400 shadow-[0_0_8px_rgba(99,102,241,0.35)]"><Users size={14} strokeWidth={2.0}/></div>
                                            <div className="p-1.5 rounded-[10px] border border-emerald-500/20 bg-slate-900 text-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.35)]"><CreditCard size={14} strokeWidth={2.0}/></div>
                                        </div>
                                    )
                                },
                                {
                                    id: 'windows11',
                                    name: 'Windows 11 (Fluent Design)',
                                    desc: 'Linhas finas e modernas com grid minimalista, leves contornos e cantos suavizados no estilo Segoe Fluent.',
                                    previewStyle: (
                                        <div className="flex gap-2 items-center">
                                            <div className="p-1.5 rounded-[8px] bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"><Calendar size={16} strokeWidth={1.45}/></div>
                                            <div className="p-1.5 rounded-[8px] bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"><Users size={16} strokeWidth={1.45}/></div>
                                            <div className="p-1.5 rounded-[8px] bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"><CreditCard size={16} strokeWidth={1.45}/></div>
                                        </div>
                                    )
                                },
                                {
                                    id: 'android',
                                    name: 'Android 14 (Material Design You)',
                                    desc: 'Linhas encorpadas, formas circulares amigáveis e realces pastéis dinâmicos.',
                                    previewStyle: (
                                        <div className="flex gap-2 items-center">
                                            <div className="w-8 h-8 rounded-full bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center"><Calendar size={16} strokeWidth={2.4}/></div>
                                            <div className="w-8 h-8 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center"><Users size={16} strokeWidth={2.4}/></div>
                                            <div className="w-8 h-8 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center"><CreditCard size={16} strokeWidth={2.4}/></div>
                                        </div>
                                    )
                                },
                                {
                                    id: 'ios',
                                    name: 'iOS 17 (Apple SF Symbols)',
                                    desc: 'Ícones vibrantes em blocos contínuos Squircle com alto contraste.',
                                    previewStyle: (
                                        <div className="flex gap-2 items-center">
                                            <div className="w-8 h-8 rounded-[10px] bg-blue-500 text-white flex items-center justify-center shadow-xs"><Calendar size={14} strokeWidth={2.0}/></div>
                                            <div className="w-8 h-8 rounded-[10px] bg-indigo-500 text-white flex items-center justify-center shadow-xs"><Users size={14} strokeWidth={2.0}/></div>
                                            <div className="w-8 h-8 rounded-[10px] bg-emerald-500 text-white flex items-center justify-center shadow-xs"><CreditCard size={14} strokeWidth={2.0}/></div>
                                        </div>
                                    )
                                }
                            ].map((pack) => {
                                const isSelected = selectedIconPack === pack.id;
                                return (
                                    <button
                                        key={pack.id}
                                        type="button"
                                        onClick={() => {
                                            setSelectedIconPack(pack.id);
                                            handleSaveConfig(selectedWall, selectedAnim, opacityFilter, pack.id);
                                        }}
                                        className={`flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                                            isSelected
                                                ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40 shadow-xs'
                                                : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/40 hover:border-slate-300 dark:hover:border-slate-700'
                                        }`}
                                    >
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <span className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                                                    {pack.name}
                                                </span>
                                                {isSelected && (
                                                    <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 shrink-0">
                                                        · Ativo
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed mt-1">
                                                {pack.desc}
                                            </p>
                                        </div>
                                        <div className="shrink-0 bg-white dark:bg-slate-900 p-2 rounded-xl border border-slate-200/70 dark:border-slate-800 flex items-center justify-center">
                                            {pack.previewStyle}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Quadrante 4: Tema do Sistema (Claro / Escuro) */}
                    <div className="bg-white dark:bg-slate-900 p-5 md:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col space-y-5">
                        <div className="flex items-center gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                            <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 shrink-0">
                                {theme === 'dark' ? <Moon size={20} /> : <Sun size={20} />}
                            </div>
                            <div>
                                <h3 className="text-base md:text-lg font-bold text-slate-900 dark:text-white">
                                    4. Tema do Sistema
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    Selecione o modo de aparência padrão para a sua navegação.
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3.5">
                            <button
                                type="button"
                                onClick={() => {
                                    setTheme('light');
                                    addToast("Modo Claro ativado permanente!", "success");
                                }}
                                className={`flex flex-col items-center justify-center p-5 rounded-xl border transition-all space-y-2.5 cursor-pointer ${
                                    theme === 'light'
                                        ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40 shadow-xs'
                                        : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/40 hover:border-slate-300 dark:hover:border-slate-700'
                                }`}
                            >
                                <div className={`p-3 rounded-xl ${
                                    theme === 'light'
                                        ? 'bg-indigo-600 text-white'
                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                                }`}>
                                    <Sun size={22} />
                                </div>
                                <div className="text-center">
                                    <span className="block text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100">
                                        Modo Claro
                                    </span>
                                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                        Design nítido e limpo
                                    </span>
                                </div>
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setTheme('dark');
                                    addToast("Modo Escuro ativado permanente!", "success");
                                }}
                                className={`flex flex-col items-center justify-center p-5 rounded-xl border transition-all space-y-2.5 cursor-pointer ${
                                    theme === 'dark'
                                        ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40 shadow-xs'
                                        : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/40 hover:border-slate-300 dark:hover:border-slate-700'
                                }`}
                            >
                                <div className={`p-3 rounded-xl ${
                                    theme === 'dark'
                                        ? 'bg-indigo-600 text-white'
                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                                }`}>
                                    <Moon size={22} />
                                </div>
                                <div className="text-center">
                                    <span className="block text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100">
                                        Modo Escuro
                                    </span>
                                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                        Atmosfera confortável à noite
                                    </span>
                                </div>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Seção 5: Personalização Individual de Ícones por Módulo */}
                <ModuleIconCustomizerPanel
                    selectedIconPack={selectedIconPack}
                    customModuleIcons={customModuleIcons}
                    onUpdateModuleIcon={handleUpdateModuleIcon}
                    onResetAllIcons={handleResetAllIcons}
                />
            </div>
        </div>
    );
};


export default ModuleConfigVisual;
