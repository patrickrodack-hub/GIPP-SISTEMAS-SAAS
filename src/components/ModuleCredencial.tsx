import React, { useState, useEffect, useContext, createContext, useMemo, memo, useRef, isValidElement } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { appAlert } from '../utils/appDialogs';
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
const ModuleCredencial = () => {
    const { db, setPrintMode, setPrintData, setPreviewOpen } = useContext(ChurchContext);
    const [selectedMembers, setSelectedMembers] = useState([]);

    const handlePrintBatch = () => {
        if (selectedMembers.length === 0) return appAlert("Selecione pelo menos um membro para gerar as credenciais.", "warning");
        const membrosParaImprimir = db.membros.filter(m => selectedMembers.includes(m.id));
        setPrintData({ membros: membrosParaImprimir, igreja: db.igreja });
        setPrintMode('credenciais_lote');
        setPreviewOpen(true);
    };

    return (
        <div className="h-full flex flex-col space-y-5 animate-entrance">
            <div className="flex flex-wrap gap-4 justify-between items-center bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-500/20 flex items-center justify-center shrink-0">
                        <Badge size={24} />
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">Emissão de Credenciais</h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Gerador em lote usando o modelo oficial da igreja.</p>
                    </div>
                </div>
                <Button onClick={handlePrintBatch} variant="primary" className="px-5 cursor-pointer tabular-nums">
                    <Printer size={16} /> Gerar Selecionadas ({selectedMembers.length})
                </Button>
            </div>

            <div className="flex-1 overflow-hidden">
                <GenericTable 
                    title="Selecione os Membros" 
                    type="membro" 
                    data={db.membros} 
                    columns={[
                        { header: 'Nome', key: 'nome', render: m => <span className="font-semibold text-slate-900 dark:text-slate-100">{m.nome}</span> },
                        { header: 'Cargo', key: 'cargo', render: m => <span className="text-slate-600 dark:text-slate-400">{m.cargo || '-'}</span> },
                        { header: 'Registro', key: 'numero_registro', render: m => <span className="tabular-nums font-medium text-slate-600 dark:text-slate-400">{m.numero_registro || '-'}</span> }
                    ]} 
                    onSelectionChange={setSelectedMembers} 
                    customActions={null} 
                />
            </div>
        </div>
    );
};

// --- NOVO: MÓDULO CARTEIRINHA (ESTÚDIO DE CRIAÇÃO) ---

export default ModuleCredencial;
