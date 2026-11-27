import React, { useState, useEffect, useContext, createContext, useMemo, memo, useRef, isValidElement } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { appConfirm } from '../utils/appDialogs';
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
  FileCheck, Paperclip, ExternalLink, FileJson, UploadCloud, AlertTriangle, Check, EyeOff, Eye, Tent, Footprints, Zap, ZapOff, Target, Cloud, CloudOff,
  TrendingUp, TrendingDown, PenTool, Book, Droplets, ChevronLeft, Sparkles, Cpu, Palette, Loader2, MessageSquare, Music,
  MousePointer2, Move, Type as TypeIcon, ImagePlus, DownloadCloud, GitBranch, History,
  MonitorPlay, Palette as PaletteIcon, Hash, Printer as PrintIcon, Wallet, Landmark, FileInput, RotateCcw as RestoreIcon,
  LayoutTemplate, MousePointerClick, Image, Baby, HardHat, ShieldCheck, QrCode, UserCircle, Maximize, Minimize,
  Sun, Moon, Package, Flame, Minus, Newspaper, BookOpenText, IdCard, Badge,
  Inbox, Send as SendIcon, Reply, Forward, MoreHorizontal, Key, Headset, Server, Sliders,
  Folder, FolderPlus, FolderCheck, Bookmark, SlidersHorizontal
} from 'lucide-react';
import { 
  transposeChordSheet, transposeNote, transposeKey, calculateSemitonesBetweenKeys, getSemitoneDifference, CHROMATIC_SHARPS,
  MUSICAL_KEY_GROUPS, ALL_MUSICAL_KEYS
} from '../utils/musicChords';
import { findAuthenticSong, transposeChordsInText, transposeTextBySemitones } from '../data/christianSongsDatabase';
import { CifraVisualizer } from './CifraVisualizer';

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

import { ModuleMidiaTab } from './ModuleMidiaTab';
import { WorshipSetlistManager } from './WorshipSetlistManager';
import { SetlistCulto, SETLISTS_PADRAO } from '../data/repertorioData';

const SyncStatusIndicator = ({ isOnline }: { isOnline: boolean }) => {
    const [lastSync, setLastSync] = useState<Date>(new Date());
    const [isSyncing, setIsSyncing] = useState(false);

    useEffect(() => {
        if (isOnline) {
            setIsSyncing(true);
            const timer = setTimeout(() => {
                setIsSyncing(false);
                setLastSync(new Date());
            }, 1200);
            return () => clearTimeout(timer);
        }
    }, [isOnline]);

    const [minutesSinceSync, setMinutesSinceSync] = useState(0);
    useEffect(() => {
        const interval = setInterval(() => {
            const diffMs = new Date().getTime() - lastSync.getTime();
            setMinutesSinceSync(Math.floor(diffMs / 60000));
        }, 10000);
        return () => clearInterval(interval);
    }, [lastSync]);

    return (
        <div className={`px-2.5 py-1 rounded-lg border text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors select-none ${
            isOnline 
                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/60' 
                : 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/60'
        }`}>
            {isOnline ? (
                <>
                    <Cloud className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
                    <span className="tabular-nums">
                        {isSyncing ? 'Sincronizando...' : minutesSinceSync === 0 ? 'Sincronizado' : `Sincronizado há ${minutesSinceSync} min`}
                    </span>
                </>
            ) : (
                <>
                    <CloudOff className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    <span>Offline (Salvo Local)</span>
                </>
            )}
        </div>
    );
};

// Exporting component
const ModuleMinisterios = ({ initialTab = 1 }: { initialTab?: number }) => {
    const { 
        db, openModal, setDoc, doc, dbFirestore, appId, addToast, callGeminiAI, user, addDoc, collection, deleteDoc, isOnline,
        setPrintMode, setPrintData, setPreviewOpen, setPrintOrientation, setPrintPalette, setPrintMarginType
    } = useContext(ChurchContext);
    const [tab, setTab] = useState(initialTab);
    
    useEffect(() => {
        setTab(initialTab);
    }, [initialTab]);

    const [subTab, setSubTab] = useState(() => {
        try {
            return localStorage.getItem('louvor_subtab') || 'setlists';
        } catch (_) {
            return 'setlists';
        }
    });

    useEffect(() => {
        try {
            localStorage.setItem('louvor_subtab', subTab);
        } catch (_) {}
    }, [subTab]);

    const ministerios = db.departamentos || [];
    
    // Worship state (Firestore sync with local storage fallback e auto-upgrade de canções incompletas)
    const [musicas, setMusicas] = useState<any[]>(() => {
        try {
            const saved = localStorage.getItem('louvor_musicas');
            if (saved) {
                const parsed = JSON.parse(saved);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    let hasUpgraded = false;
                    const upgraded = parsed.map((m: any) => {
                        const auth = findAuthenticSong(m.titulo, m.artista);
                        if (auth && auth.letraCifra && (!m.letra_cifra || m.letra_cifra.length < auth.letraCifra.length * 0.75)) {
                            hasUpgraded = true;
                            return {
                                ...m,
                                letra_cifra: transposeChordsInText(auth.letraCifra, auth.tomOriginal, m.tom || auth.tomOriginal)
                            };
                        }
                        return m;
                    });
                    if (hasUpgraded) {
                        try { localStorage.setItem('louvor_musicas', JSON.stringify(upgraded)); } catch (_) {}
                    }
                    return upgraded;
                }
            }
            return [];
        } catch (_) {
            return [];
        }
    });
    // Pastas de Repertório de Louvor (ex: Domingo, Casamento, Vigília, Santa Ceia)
    const [pastasRepertorio, setPastasRepertorio] = useState<string[]>(() => {
        try {
            const saved = localStorage.getItem('louvor_pastas_repertorio');
            return saved ? JSON.parse(saved) : ['Domingo', 'Casamento', 'Vigília', 'Santa Ceia', 'Jovens', 'Especial'];
        } catch (_) {
            return ['Domingo', 'Casamento', 'Vigília', 'Santa Ceia', 'Jovens', 'Especial'];
        }
    });
    const [selectedPasta, setSelectedPasta] = useState<string>('todas');
    const [showNewFolderModal, setShowNewFolderModal] = useState<boolean>(false);
    const [newFolderName, setNewFolderName] = useState<string>('');

    // Ajuste em tempo real de Tom e Tamanho de Fonte por música no painel de visualização
    const [songKeyMap, setSongKeyMap] = useState<Record<string, string>>({});
    const [songTransposeMap, setSongTransposeMap] = useState<Record<string, number>>({});
    const [songFontSizeMap, setSongFontSizeMap] = useState<Record<string, number>>({});
    const [escalas, setEscalas] = useState<any[]>(() => {
        try {
            const saved = localStorage.getItem('louvor_escalas');
            return saved ? JSON.parse(saved) : [];
        } catch (_) {
            return [];
        }
    });
    const [reunioes, setReunioes] = useState<any[]>(() => {
        try {
            const saved = localStorage.getItem('louvor_reunioes');
            return saved ? JSON.parse(saved) : [];
        } catch (_) {
            return [];
        }
    });
    const [musicos, setMusicos] = useState<any[]>(() => {
        try {
            const saved = localStorage.getItem('louvor_musicos');
            return saved ? JSON.parse(saved) : [];
        } catch (_) {
            return [];
        }
    });
    const [setlists, setSetlists] = useState<SetlistCulto[]>(() => {
        try {
            const saved = localStorage.getItem('louvor_setlists');
            if (saved) {
                const parsed = JSON.parse(saved);
                if (Array.isArray(parsed) && parsed.length > 0) return parsed;
            }
        } catch (_) {}
        return SETLISTS_PADRAO;
    });

    const [loadingMusicas, setLoadingMusicas] = useState(true);
    const [loadingEscalas, setLoadingEscalas] = useState(true);
    const [loadingSetlists, setLoadingSetlists] = useState(true);
    const [loadingReunioes, setLoadingReunioes] = useState(true);
    const [subTabMedia, setSubTabMedia] = useState(() => {
        try {
            return localStorage.getItem('midia_subtab') || 'equipe';
        } catch (_) {
            return 'equipe';
        }
    });

    useEffect(() => {
        try {
            localStorage.setItem('midia_subtab', subTabMedia);
        } catch (_) {}
    }, [subTabMedia]);

    // Media Ministry State (Firestore sync with local storage fallback)
    const [mediaEquipe, setMediaEquipe] = useState<any[]>(() => {
        try {
            const saved = localStorage.getItem('midia_equipe');
            return saved ? JSON.parse(saved) : [];
        } catch (_) {
            return [];
        }
    });
    const [mediaEventos, setMediaEventos] = useState<any[]>(() => {
        try {
            const saved = localStorage.getItem('midia_eventos');
            return saved ? JSON.parse(saved) : [];
        } catch (_) {
            return [];
        }
    });
    const [mediaBiblioteca, setMediaBiblioteca] = useState<any[]>(() => {
        try {
            const saved = localStorage.getItem('midia_biblioteca');
            return saved ? JSON.parse(saved) : [];
        } catch (_) {
            return [];
        }
    });
    const [mediaEquipamentos, setMediaEquipamentos] = useState<any[]>(() => {
        try {
            const saved = localStorage.getItem('midia_equipamentos');
            return saved ? JSON.parse(saved) : [];
        } catch (_) {
            return [];
        }
    });

    const [loadingMediaEquipe, setLoadingMediaEquipe] = useState(true);
    const [loadingMediaEventos, setLoadingMediaEventos] = useState(true);
    const [loadingMediaBiblioteca, setLoadingMediaBiblioteca] = useState(true);
    const [loadingMediaEquipamentos, setLoadingMediaEquipamentos] = useState(true);

    const [loadingMusicos, setLoadingMusicos] = useState(true);

    // State for ConfirmModal
    const [deleteConfirmInfo, setDeleteConfirmInfo] = useState<{
        type: 'musica' | 'escala' | 'musico' | 'ensaio' | 'membro' | 'anexo_escala' | 'anexo_musica';
        id: string;
        membroIndex?: number;
        anexoI?: number;
    } | null>(null);

    // Form overlays / creation toggle
    const [showAddSong, setShowAddSong] = useState(false);
    const [showAddScale, setShowAddScale] = useState(false);
    const [showAddMusician, setShowAddMusician] = useState(false);
    const [showAddRehearsal, setShowAddRehearsal] = useState(false);

    // ID of item editing
    const [editingSongId, setEditingSongId] = useState<string | null>(null);
    const [editingScaleId, setEditingScaleId] = useState<string | null>(null);
    const [editingMusicianId, setEditingMusicianId] = useState<string | null>(null);
    const [editingRehearsalId, setEditingRehearsalId] = useState<string | null>(null);

    // New song state
    const [songTitulo, setSongTitulo] = useState('');
    const [songArtista, setSongArtista] = useState('');
    const [songTom, setSongTom] = useState('G');
    const [songRitmo, setSongRitmo] = useState('Worship');
    const [songBpm, setSongBpm] = useState('72');
    const [songLetraCifra, setSongLetraCifra] = useState('');
    const [songPasta, setSongPasta] = useState('Domingo');
    const [songArquivos, setSongArquivos] = useState<{nome: string, url: string}[]>([]);
    const [newArgNome, setNewArgNome] = useState('');
    const [newArgUrl, setNewArgUrl] = useState('');

    // New scale state
    const [scaleData, setScaleData] = useState(getTodayDate());
    const [scaleLiderId, setScaleLiderId] = useState('');
    const [scaleMusicos, setScaleMusicos] = useState<Record<string, string>>({});
    const [scaleMusicasIds, setScaleMusicasIds] = useState<string[]>([]);
    const [scaleObservacoes, setScaleObservacoes] = useState('');
    const [scaleArquivos, setScaleArquivos] = useState<{nome: string, url: string}[]>([]);
    const [newScaleArgNome, setNewScaleArgNome] = useState('');
    const [newScaleArgUrl, setNewScaleArgUrl] = useState('');

    // New musician state
    const [musicianMembroId, setMusicianMembroId] = useState('');
    const [musicianInstrumentos, setMusicianInstrumentos] = useState('');
    const [musicianDisponibilidade, setMusicianDisponibilidade] = useState('Livre todos os cultos');
    const [musicianStatus, setMusicianStatus] = useState('Ativo');

    // New rehearsal state
    const [rehearsalTitulo, setRehearsalTitulo] = useState('');
    const [rehearsalData, setRehearsalData] = useState(getTodayDate());
    const [rehearsalHora, setRehearsalHora] = useState('19:30');
    const [rehearsalLocal, setRehearsalLocal] = useState('Templo Sede');
    const [rehearsalPauta, setRehearsalPauta] = useState('');

    // Filter states
    const [searchSong, setSearchSong] = useState('');
    const [historyFilter, setHistoryFilter] = useState('all');

    // AI fetching state
    const [aiGenerating, setAiGenerating] = useState(false);
    const [cifraSuggestions, setCifraSuggestions] = useState<Array<{
        titulo: string;
        artista: string;
        artistSlug?: string;
        songSlug?: string;
        url?: string;
    }>>([]);
    const [searchingSuggestions, setSearchingSuggestions] = useState(false);
    const [viewChordsSongId, setViewChordsSongId] = useState<string | null>(null);

    // Real-time subscribers
    useEffect(() => {
        if (!dbFirestore || !appId) {
            setLoadingMusicas(false);
            setLoadingEscalas(false);
            setLoadingReunioes(false);
            setLoadingMusicos(false);
            setLoadingMediaEquipe(false);
            setLoadingMediaEventos(false);
            setLoadingMediaBiblioteca(false);
            setLoadingMediaEquipamentos(false);
            return;
        }

        const musicasRef = collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'louvor_musicas');
        const unsubMusicas = onSnapshot(musicasRef, (snapshot: any) => {
            const list: any[] = [];
            snapshot.forEach((docSnap: any) => list.push({ id: docSnap.id, ...docSnap.data() }));
            const upgradedList = list.map((m: any) => {
                const auth = findAuthenticSong(m.titulo, m.artista);
                if (auth && auth.letraCifra && (!m.letra_cifra || m.letra_cifra.length < auth.letraCifra.length * 0.75)) {
                    return {
                        ...m,
                        letra_cifra: transposeChordsInText(auth.letraCifra, auth.tomOriginal, m.tom || auth.tomOriginal)
                    };
                }
                return m;
            });
            setMusicas(upgradedList);
            try { localStorage.setItem('louvor_musicas', JSON.stringify(upgradedList)); } catch(_) {}
            setLoadingMusicas(false);
        }, () => setLoadingMusicas(false));

        const escalasRef = collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'louvor_escalas');
        const unsubEscalas = onSnapshot(escalasRef, (snapshot: any) => {
            const list: any[] = [];
            snapshot.forEach((docSnap: any) => list.push({ id: docSnap.id, ...docSnap.data() }));
            list.sort((a, b) => (b.data || '').localeCompare(a.data || ''));
            setEscalas(list);
            try { localStorage.setItem('louvor_escalas', JSON.stringify(list)); } catch(_) {}
            setLoadingEscalas(false);
        }, () => setLoadingEscalas(false));

        const setlistsRef = collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'louvor_setlists');
        const unsubSetlists = onSnapshot(setlistsRef, (snapshot: any) => {
            const list: any[] = [];
            snapshot.forEach((docSnap: any) => list.push({ id: docSnap.id, ...docSnap.data() }));
            if (list.length > 0) {
                list.sort((a, b) => (b.data || '').localeCompare(a.data || ''));
                setSetlists(list);
                try { localStorage.setItem('louvor_setlists', JSON.stringify(list)); } catch(_) {}
            }
            setLoadingSetlists(false);
        }, () => setLoadingSetlists(false));

        const reunioesRef = collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'louvor_reunioes');
        const unsubReunioes = onSnapshot(reunioesRef, (snapshot: any) => {
            const list: any[] = [];
            snapshot.forEach((docSnap: any) => list.push({ id: docSnap.id, ...docSnap.data() }));
            list.sort((a, b) => (b.data || '').localeCompare(a.data || ''));
            setReunioes(list);
            try { localStorage.setItem('louvor_reunioes', JSON.stringify(list)); } catch(_) {}
            setLoadingReunioes(false);
        }, () => setLoadingReunioes(false));

        const musicosRef = collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'louvor_musicos');
        const unsubMusicos = onSnapshot(musicosRef, (snapshot: any) => {
            const list: any[] = [];
            snapshot.forEach((docSnap: any) => list.push({ id: docSnap.id, ...docSnap.data() }));
            setMusicos(list);
            try { localStorage.setItem('louvor_musicos', JSON.stringify(list)); } catch(_) {}
            setLoadingMusicos(false);
        }, () => setLoadingMusicos(false));

        const mediaEquipeRef = collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'midia_equipe');
        const unsubMediaEquipe = onSnapshot(mediaEquipeRef, (snapshot: any) => {
            const list: any[] = [];
            snapshot.forEach((docSnap: any) => list.push({ id: docSnap.id, ...docSnap.data() }));
            setMediaEquipe(list);
            try { localStorage.setItem('midia_equipe', JSON.stringify(list)); } catch(_) {}
            setLoadingMediaEquipe(false);
        }, () => setLoadingMediaEquipe(false));

        const mediaEventosRef = collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'midia_eventos');
        const unsubMediaEventos = onSnapshot(mediaEventosRef, (snapshot: any) => {
            const list: any[] = [];
            snapshot.forEach((docSnap: any) => list.push({ id: docSnap.id, ...docSnap.data() }));
            setMediaEventos(list);
            try { localStorage.setItem('midia_eventos', JSON.stringify(list)); } catch(_) {}
            setLoadingMediaEventos(false);
        }, () => setLoadingMediaEventos(false));

        const mediaBiblioRef = collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'midia_biblioteca');
        const unsubMediaBiblio = onSnapshot(mediaBiblioRef, (snapshot: any) => {
            const list: any[] = [];
            snapshot.forEach((docSnap: any) => list.push({ id: docSnap.id, ...docSnap.data() }));
            setMediaBiblioteca(list);
            try { localStorage.setItem('midia_biblioteca', JSON.stringify(list)); } catch(_) {}
            setLoadingMediaBiblioteca(false);
        }, () => setLoadingMediaBiblioteca(false));

        const mediaEqpRef = collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'midia_equipamentos');
        const unsubMediaEqp = onSnapshot(mediaEqpRef, (snapshot: any) => {
            const list: any[] = [];
            snapshot.forEach((docSnap: any) => list.push({ id: docSnap.id, ...docSnap.data() }));
            setMediaEquipamentos(list);
            try { localStorage.setItem('midia_equipamentos', JSON.stringify(list)); } catch(_) {}
            setLoadingMediaEquipamentos(false);
        }, () => setLoadingMediaEquipamentos(false));

        return () => {
            unsubMusicas();
            unsubEscalas();
            unsubSetlists();
            unsubReunioes();
            unsubMusicos();
            unsubMediaEquipe();
            unsubMediaEventos();
            unsubMediaBiblio();
            unsubMediaEqp();
        };
    }, [dbFirestore, appId]);

    // Pesquisa sugestões rápidas por Nome da Canção + Cantor no índice online
    const handleSearchCifraSuggestions = async () => {
        const queryStr = `${songTitulo.trim()} ${songArtista.trim()}`.trim();
        if (!queryStr) {
            addToast("Informe o nome da música ou do cantor para pesquisar.", "warning");
            return;
        }
        setSearchingSuggestions(true);
        try {
            const resp = await fetch(`/api/cifras/pesquisar?q=${encodeURIComponent(queryStr)}`);
            if (resp.ok) {
                const data = await resp.json();
                if (data?.results && Array.isArray(data.results) && data.results.length > 0) {
                    setCifraSuggestions(data.results);
                    addToast(`${data.results.length} cifra(s) encontrada(s)! Clique em uma opção para importar.`, "info");
                } else {
                    setCifraSuggestions([]);
                    addToast("Nenhuma sugestão direta listada; tentando busca profunda...", "info");
                    await handleGenerateChordsWithAI();
                }
            }
        } catch (err) {
            console.warn("Erro ao buscar sugestões de cifras:", err);
        } finally {
            setSearchingSuggestions(false);
        }
    };

    // Busca e Localização de Cifras e Letras Reais (Catálogo Cristão + Extrator Cifra Club + LRCLIB + Web Search)
    const handleGenerateChordsWithAI = async (e?: any, overrideTitle?: string, overrideArtist?: string) => {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        const trimmedTitle = (overrideTitle ?? songTitulo).trim();
        const trimmedArtist = (overrideArtist ?? songArtista).trim();
        if (!trimmedTitle) {
            addToast("Informe ao menos o Título da Música.", "warning");
            return;
        }

        const targetTom = songTom || 'G';
        setAiGenerating(true);
        setCifraSuggestions([]);
        addToast(`Buscando letra e cifra oficial de "${trimmedTitle}"${trimmedArtist ? ` (${trimmedArtist})` : ''}...`, "info");

        try {
            // 1. Prioridade Máxima: Pesquisa no Catálogo Oficial de Canções e Hinos da Harpa Cristã
            const localMatch = findAuthenticSong(trimmedTitle, trimmedArtist);
            if (localMatch) {
                const transposed = transposeChordsInText(localMatch.letraCifra, localMatch.tomOriginal, targetTom);
                setSongLetraCifra(transposed);
                setSongTitulo(localMatch.titulo);
                if (localMatch.artista) setSongArtista(localMatch.artista);
                if (localMatch.ritmo && !songRitmo) setSongRitmo(localMatch.ritmo);
                if (localMatch.bpm && !songBpm) setSongBpm(localMatch.bpm);
                addToast(`Cifra autêntica oficial de "${localMatch.titulo}" localizada e transposta para o tom ${targetTom}!`, "success");
                setAiGenerating(false);
                return;
            }

            // 2. Busca Automática Multi-Fonte no Backend (Cifra Club Direto + LRCLIB + Gemini Grounding)
            let obtainedText = "";
            let resolvedSongTitle = trimmedTitle;
            let resolvedArtistName = trimmedArtist;
            let resolvedSource = "Acervo Online";

            try {
                const resp = await fetch('/api/gemini/gerar-cifra', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        titulo: trimmedTitle,
                        artista: trimmedArtist,
                        tom: targetTom,
                        ritmo: songRitmo,
                        bpm: songBpm
                    })
                });

                if (resp.ok) {
                    const data = await resp.json();
                    if (data && data.success && data.text && !data.text.startsWith('⚠️') && !data.text.includes('RESOURCE_EXHAUSTED')) {
                        obtainedText = data.text;
                        if (data.song) resolvedSongTitle = data.song;
                        if (data.artist) resolvedArtistName = data.artist;
                        if (data.source === 'cifraclub_direct') resolvedSource = 'Cifra Club Oficial';
                        else if (data.source === 'lrclib_direct') resolvedSource = 'LRCLIB Music DB';
                        else if (data.source === 'local_authentic_db') resolvedSource = 'Acervo Harpa & Louvor';
                        else if (data.source === 'gemini_grounding') resolvedSource = 'Busca Web Oficial';
                    } else if (data && data.notFound) {
                        addToast(data.message || `A cifra oficial de "${trimmedTitle}" não foi localizada na web.`, "warning");
                        setAiGenerating(false);
                        return;
                    }
                }
            } catch (netErr) {
                console.warn("[ModuleMinisterios] Rota /api/gemini/gerar-cifra indisponível:", netErr);
            }

            // 3. Se obteve a cifra real da web
            if (obtainedText) {
                let cleaned = obtainedText.trim();
                if (cleaned.startsWith('```cifra')) cleaned = cleaned.substring(8);
                else if (cleaned.startsWith('```')) cleaned = cleaned.substring(3);
                if (cleaned.endsWith('```')) cleaned = cleaned.substring(0, cleaned.length - 3);
                cleaned = cleaned.trim();

                setSongLetraCifra(cleaned);
                if (resolvedSongTitle) setSongTitulo(resolvedSongTitle);
                if (resolvedArtistName) setSongArtista(resolvedArtistName);
                addToast(`Cifra e letra de "${resolvedSongTitle}" (${resolvedSource}) importada no tom ${targetTom}!`, "success");
            } else {
                addToast(`Não foi possível localizar a cifra oficial de "${trimmedTitle}" automaticamente. Verifique o nome da canção e do cantor.`, "warning");
            }
        } catch (err: any) {
            console.error("AI Generation Error: ", err);
            addToast("Falha na busca de cifras: " + (err?.message || ''), "error");
        } finally {
            setAiGenerating(false);
        }
    };

    // Transposição Interativa em Tempo Real (+1 / -1 Semitom)
    const handleTransposeSemitones = (semitones: number) => {
        if (!songLetraCifra.trim()) {
            addToast("Insira ou carregue uma cifra antes de transpor.", "info");
            return;
        }
        const transposed = transposeTextBySemitones(songLetraCifra, semitones);
        setSongLetraCifra(transposed);
        if (songTom) {
            const newTom = transposeNote(songTom, semitones);
            if (newTom) setSongTom(newTom);
        }
        addToast(`Cifra transposta (${semitones > 0 ? '+' : ''}${semitones} semitom)!`, "info");
    };

    // Persistence Actions
    const handleSaveSong = async () => {
        if (!songTitulo.trim()) return addToast("Informe o título.", "warning");
        const targetId = editingSongId || `musica_${Date.now()}`;
        const payload = {
            id: targetId,
            titulo: songTitulo,
            artista: songArtista,
            tom: songTom,
            ritmo: songRitmo,
            bpm: songBpm,
            letra_cifra: songLetraCifra,
            pasta: songPasta || 'Domingo',
            arquivos: songArquivos
        };

        if (dbFirestore && appId) {
            try {
                const { id, ...cloudData } = payload;
                await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'louvor_musicas', targetId), cloudData);
            } catch (err) {
                console.error("Firestore save song failed:", err);
            }
        }

        const updatedList = editingSongId 
            ? musicas.map(m => m.id === targetId ? payload : m)
            : [...musicas, payload];
        setMusicas(updatedList);
        try { localStorage.setItem('louvor_musicas', JSON.stringify(updatedList)); } catch(_) {}

        addToast(editingSongId ? "Música atualizada!" : "Nova música adicionada!", "success");
        
        // Clean states
        setSongTitulo(''); setSongArtista(''); setSongTom('G'); setSongRitmo('Worship'); setSongBpm('72'); setSongLetraCifra(''); setSongPasta('Domingo'); setSongArquivos([]);
        setShowAddSong(false); setEditingSongId(null);
    };

    const handleChangeSongPasta = async (songId: string, newPasta: string) => {
        const targetSong = musicas.find(m => m.id === songId);
        const songName = targetSong?.titulo || 'Música';
        const updatedList = musicas.map(m => m.id === songId ? { ...m, pasta: newPasta } : m);
        setMusicas(updatedList);
        try { localStorage.setItem('louvor_musicas', JSON.stringify(updatedList)); } catch(_) {}
        if (dbFirestore && appId) {
            try {
                await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'louvor_musicas', songId), {
                    pasta: newPasta,
                    updatedAt: new Date().toISOString()
                }, { merge: true });
            } catch (e) {
                console.warn("Sync pasta error", e);
            }
        }
        addToast(`"${songName}" movida para a pasta "${newPasta}"!`, "success");
    };

    const handleCreateFolder = (folderName: string) => {
        const clean = folderName.trim();
        if (!clean) return;
        if (pastasRepertorio.some(p => p.toLowerCase() === clean.toLowerCase())) {
            addToast("Esta pasta já existe no repertório!", "warning");
            return;
        }
        const updated = [...pastasRepertorio, clean];
        setPastasRepertorio(updated);
        try { localStorage.setItem('louvor_pastas_repertorio', JSON.stringify(updated)); } catch(_) {}
        addToast(`Pasta "${clean}" criada com sucesso!`, "success");
        setSelectedPasta(clean);
        setShowNewFolderModal(false);
        setNewFolderName('');
    };

    const handleDeleteFolder = async (folderName: string) => {
        if (!(await appConfirm({ title: 'Remover Pasta', message: `Deseja remover a pasta "${folderName}" do catálogo? As músicas não serão apagadas, passarão para "Sem pasta".`, variant: 'danger' }))) return;
        const updated = pastasRepertorio.filter(p => p !== folderName);
        setPastasRepertorio(updated);
        try { localStorage.setItem('louvor_pastas_repertorio', JSON.stringify(updated)); } catch(_) {}
        if (selectedPasta === folderName) setSelectedPasta('todas');
        addToast(`Pasta "${folderName}" removida.`, "info");
    };

    const handleDeleteSong = (id: string) => {
        setDeleteConfirmInfo({ type: 'musica', id });
    };

    const handleExecuteDelete = async () => {
        if (!deleteConfirmInfo) return;
        const { type, id, membroIndex, anexoI } = deleteConfirmInfo;
        setDeleteConfirmInfo(null);

        try {
            if (type === 'musica') {
                if (dbFirestore && appId) {
                    await deleteDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'louvor_musicas', id));
                }
                const updatedList = musicas.filter(m => m.id !== id);
                setMusicas(updatedList);
                try { localStorage.setItem('louvor_musicas', JSON.stringify(updatedList)); } catch(_) {}
                addToast("Música removida do repertório.", "success");
            } else if (type === 'escala') {
                if (dbFirestore && appId) {
                    await deleteDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'louvor_escalas', id));
                }
                const updatedList = escalas.filter(s => s.id !== id);
                setEscalas(updatedList);
                try { localStorage.setItem('louvor_escalas', JSON.stringify(updatedList)); } catch(_) {}
                addToast("Escala excluída.", "success");
            } else if (type === 'musico') {
                if (dbFirestore && appId) {
                    await deleteDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'louvor_musicos', id));
                }
                const updatedList = musicos.filter(m => m.id !== id);
                setMusicos(updatedList);
                try { localStorage.setItem('louvor_musicos', JSON.stringify(updatedList)); } catch(_) {}
                addToast("Músico removido da equipe.", "success");
            } else if (type === 'ensaio') {
                if (dbFirestore && appId) {
                    await deleteDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'louvor_reunioes', id));
                }
                const updatedList = reunioes.filter(r => r.id !== id);
                setReunioes(updatedList);
                try { localStorage.setItem('louvor_reunioes', JSON.stringify(updatedList)); } catch(_) {}
                addToast("Agendamento removido.", "success");
            } else if (type === 'membro') {
                const ministerio = ministerios.find(m => m.id === id); 
                if (!ministerio || typeof membroIndex !== 'number') return; 
                const novosMembros = [...(ministerio.membros || [])]; 
                novosMembros.splice(membroIndex, 1); 
                await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'departamentos', id), { membros: novosMembros }, { merge: true }); 
                addToast("Membro removido do ministério.", "success"); 
            } else if (type === 'anexo_escala') {
                if (typeof anexoI === 'number') {
                    setScaleArquivos(scaleArquivos.filter((_, idx) => idx !== anexoI));
                    addToast("Anexo da escala removido.", "success");
                }
            } else if (type === 'anexo_musica') {
                if (typeof anexoI === 'number') {
                    setSongArquivos(songArquivos.filter((_, idx) => idx !== anexoI));
                    addToast("Anexo da música removido.", "success");
                }
            }
        } catch (err: any) {
            addToast(`Erro ao excluir: ${err.message}`, "error");
        }
    };

    const handleSaveSetlist = async (sl: SetlistCulto) => {
        const targetId = sl.id || `setlist_${Date.now()}`;
        const payload: SetlistCulto = { ...sl, id: targetId };

        if (dbFirestore && appId) {
            try {
                const { id, ...cloudData } = payload;
                await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'louvor_setlists', targetId), cloudData);
            } catch (err) {
                console.error("Firestore save setlist failed:", err);
            }
        }

        const updated = setlists.some(s => s.id === targetId)
            ? setlists.map(s => s.id === targetId ? payload : s)
            : [payload, ...setlists];
        setSetlists(updated);
        try { localStorage.setItem('louvor_setlists', JSON.stringify(updated)); } catch (_) {}
        addToast("Setlist e escala salvas com sucesso!", "success");
    };

    const handleDeleteSetlist = async (id: string) => {
        if (dbFirestore && appId) {
            try {
                await deleteDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'louvor_setlists', id));
            } catch (err) {
                console.error("Firestore delete setlist failed:", err);
            }
        }
        const updated = setlists.filter(s => s.id !== id);
        setSetlists(updated);
        try { localStorage.setItem('louvor_setlists', JSON.stringify(updated)); } catch (_) {}
        addToast("Setlist excluída.", "info");
    };

    const handleEditSong = (song: any) => {
        setEditingSongId(song.id);
        setSongTitulo(song.titulo || '');
        setSongArtista(song.artista || '');
        setSongTom(song.tom || 'G');
        setSongRitmo(song.ritmo || 'Worship');
        setSongBpm(song.bpm || '72');
        setSongLetraCifra(song.letra_cifra || '');
        setSongPasta(song.pasta || 'Domingo');
        setSongArquivos(song.arquivos || []);
        setShowAddSong(true);
    };

    const handleImprimirCifra = (song: any, semitones?: number, fontSize?: number) => {
        if (!song) return;
        if (!song.letra_cifra || !song.letra_cifra.trim()) {
            addToast("Esta música ainda não possui cifra ou letra cadastrada para impressão.", "warning");
            return;
        }
        const activeSemitones = semitones !== undefined ? semitones : (songTransposeMap[song.id] || 0);
        const activeFontSize = fontSize !== undefined ? fontSize : (songFontSizeMap[song.id] || 12);

        if (setPrintOrientation) {
            setPrintOrientation('portrait');
        }
        if (setPrintPalette) {
            setPrintPalette('cinza');
        }
        if (setPrintMarginType) {
            setPrintMarginType('compacta');
        }
        if (setPrintMode && setPrintData && setPreviewOpen) {
            setPrintMode('rel_cifra_musica');
            setPrintData({
                titulo: song.titulo || 'Cifra de Louvor',
                subtitulo: `Artista: ${song.artista || 'Consagrado'} • Repertório: ${song.pasta || 'Geral'}`,
                song: song,
                semitones: activeSemitones,
                fontSize: activeFontSize,
                pasta: song.pasta || 'Domingo',
                igreja: db.igreja || { nome: db.nome || 'Ministério de Louvor' }
            });
            setPreviewOpen(true);
            addToast("Carregando cifra no motor de impressão e visualização...", "info");
        } else {
            window.print();
        }
    };

    const handleSaveScale = async () => {
        if (!scaleData) return addToast("Selecione a data.", "warning");
        const targetId = editingScaleId || `escala_${Date.now()}`;
        const payload = {
            id: targetId,
            data: scaleData,
            lider_id: scaleLiderId,
            musicos: scaleMusicos,
            musicasIds: scaleMusicasIds,
            observacoes: scaleObservacoes,
            arquivos: scaleArquivos
        };

        if (dbFirestore && appId) {
            try {
                const { id, ...cloudData } = payload;
                await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'louvor_escalas', targetId), cloudData);
            } catch (err) {
                console.error("Firestore save scale failed:", err);
            }
        }

        const updatedList = editingScaleId 
            ? escalas.map(s => s.id === targetId ? payload : s)
            : [...escalas, payload];
        setEscalas(updatedList);
        try { localStorage.setItem('louvor_escalas', JSON.stringify(updatedList)); } catch(_) {}

        addToast(editingScaleId ? "Escala atualizada!" : "Escala criada e salva com sucesso!", "success");
        
        // Clean states
        setScaleData(getTodayDate()); setScaleLiderId(''); setScaleMusicos({}); setScaleMusicasIds([]); setScaleObservacoes(''); setScaleArquivos([]);
        setShowAddScale(false); setEditingScaleId(null);
    };

    const handleDeleteScale = (id: string) => {
        setDeleteConfirmInfo({ type: 'escala', id });
    };

    const handleEditScale = (sch: any) => {
        setEditingScaleId(sch.id);
        setScaleData(sch.data || getTodayDate());
        setScaleLiderId(sch.lider_id || '');
        setScaleMusicos(sch.musicos || {});
        setScaleMusicasIds(sch.musicasIds || []);
        setScaleObservacoes(sch.observacoes || '');
        setScaleArquivos(sch.arquivos || []);
        setShowAddScale(true);
    };

    const handleSaveMusician = async () => {
        if (!musicianMembroId) return addToast("Selecione um membro.", "warning");
        if (musicos.some(m => m.membro_id === musicianMembroId && m.id !== editingMusicianId)) {
            return addToast("Este membro já está na equipe de louvor.", "warning");
        }
        const targetId = editingMusicianId || `musico_${Date.now()}`;
        const payload = {
            id: targetId,
            membro_id: musicianMembroId,
            instrumentos: musicianInstrumentos,
            disponibilidade: musicianDisponibilidade,
            status: musicianStatus
        };

        if (dbFirestore && appId) {
            try {
                const { id, ...cloudData } = payload;
                await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'louvor_musicos', targetId), cloudData);
            } catch (err) {
                console.error("Firestore save musician failed:", err);
            }
        }

        const updatedList = editingMusicianId 
            ? musicos.map(m => m.id === targetId ? payload : m)
            : [...musicos, payload];
        setMusicos(updatedList);
        try { localStorage.setItem('louvor_musicos', JSON.stringify(updatedList)); } catch(_) {}

        addToast("Músico salvo!", "success");
        
        setMusicianMembroId(''); setMusicianInstrumentos(''); setMusicianDisponibilidade('Livre todos os cultos'); setMusicianStatus('Ativo');
        setShowAddMusician(false); setEditingMusicianId(null);
    };

    const handleDeleteMusician = (id: string) => {
        setDeleteConfirmInfo({ type: 'musico', id });
    };

    const handleSaveRehearsal = async () => {
        if (!rehearsalTitulo.trim() || !rehearsalData) return addToast("Título e data são obrigatórios.", "warning");
        const targetId = editingRehearsalId || `reuniao_${Date.now()}`;
        const payload = {
            id: targetId,
            titulo: rehearsalTitulo,
            data: rehearsalData,
            hora: rehearsalHora,
            local: rehearsalLocal,
            pauta: rehearsalPauta,
            notificadoPortal: false
        };

        if (dbFirestore && appId) {
            try {
                const { id, ...cloudData } = payload;
                await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'louvor_reunioes', targetId), cloudData);
            } catch (err) {
                console.error("Firestore save rehearsal failed:", err);
            }
        }

        const updatedList = editingRehearsalId 
            ? reunioes.map(r => r.id === targetId ? payload : r)
            : [...reunioes, payload];
        setReunioes(updatedList);
        try { localStorage.setItem('louvor_reunioes', JSON.stringify(updatedList)); } catch(_) {}

        addToast("Compromisso salvo!", "success");
        
        setRehearsalTitulo(''); setRehearsalData(getTodayDate()); setRehearsalHora('19:30'); setRehearsalLocal('Templo Sede'); setRehearsalPauta('');
        setShowAddRehearsal(false); setEditingRehearsalId(null);
    };

    const handleSendRehearsalEmail = async (reuniao: any) => {
        const teamMembers = musicos.map(m => db.membros.find((mem: any) => mem.id === m.membro_id)).filter(Boolean);
        if (teamMembers.length === 0) return addToast("Nenhum integrante cadastrado na equipe de louvor.", "warning");
        
        const dateF = reuniao.data.split('-').reverse().join('/');
        const subject = `ENSAIO / REUNIÃO DO MINISTÉRIO DE LOUVOR - ${reuniao.titulo}`;
        const body = `Olá levitas,

Temos um ensaio/reunião agendado para o Ministério de Louvor:

- Compromisso: ${reuniao.titulo}
- Data: ${dateF} às ${reuniao.hora}
- Local: ${reuniao.local}

Pauta / Louvores do Revezamento:
${reuniao.pauta || 'Não definida.'}

Compareçam e preparem seus corações e instrumentos!`;

        try {
            const timestamp = new Date().toISOString();
            // Disparar e-mail interno individual para cada destinatário da equipe de louvor
            for (const member of teamMembers) {
                const emailDoc = {
                    senderId: user?.id || 'louvor_admin_system',
                    senderName: user?.nome || 'Líder do Louvor',
                    senderType: 'usuario',
                    recipientId: member.id,
                    recipientName: member.nome,
                    recipientType: 'membro',
                    subject: subject,
                    body: body,
                    timestamp,
                    readByRecipient: false,
                    deletedBySender: false,
                    deletedByRecipient: false,
                    attachments: []
                };
                await addDoc(collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'emails'), emailDoc);
            }
            addToast(`E-mails internos enviados com sucesso para toda a equipe (${teamMembers.length} integrantes)! ✉️✨`, "success");
        } catch(e) {
            console.error("Erro ao enviar e-mail interno para a equipe de louvor:", e);
            addToast("Erro ao processar e disparar e-mails internos da equipe.", "error");
        }
    };

    const handleShareRehearsalWhatsApp = (reuniao: any) => {
        const dateF = reuniao.data.split('-').reverse().join('/');
        const text = `🎸 *MINISTÉRIO DE LOUVOR - ENSAIO / REUNIÃO* 🎸

🌟 *Compromisso:* ${reuniao.titulo}
📅 *Data:* ${dateF} às ${reuniao.hora}h
📍 *Local:* ${reuniao.local}

📝 *Estudo / Louvores do Culto:*
${reuniao.pauta || 'A definir.'}

_Deus abençoe! Ensaiem as canções e compareçam no horário!_`;
        window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
        addToast("Estatísticas carregadas para o WhatsApp!", "success");
    };

    const handlePublishRehearsalToMural = async (reuniao: any) => {
        try {
            const dateF = reuniao.data.split('-').reverse().join('/');
            const noticeText = `🎸 *REUNIÃO/ENSAIO DE LOUVOR:*
🌟 *Compromisso:* ${reuniao.titulo}
⏰ *Horário:* ${dateF} às ${reuniao.hora}h
⛪ *Local:* ${reuniao.local}

📝 *Sinalização do Ensaio:*
${reuniao.pauta || 'Repertório no Painel de Escalas.'}

Favor toda a equipe de levitas atualizar seu status de confirmação presencial no portal de escalas.`;

            await addDoc(collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'mural'), {
                tipo: 'aviso',
                texto: noticeText,
                autor_id: user?.id || 'lider_louvor',
                autor_nome: `M. de Louvor (${user?.nome || 'Líder'})`,
                autor_foto: user?.foto || null,
                data: new Date().toISOString(),
                oradores: []
            });

            await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'louvor_reunioes', reuniao.id), { notificadoPortal: true }, { merge: true });
            addToast("Aviso oficial postado no Mural dos Membros!", "success");
        } catch (e) {
            addToast("Erro ao publicar aviso.", "error");
        }
    };

    const handleDeleteRehearsal = (id: string) => {
        setDeleteConfirmInfo({ type: 'ensaio', id });
    };

    // Dashboard Calculations
    const totalMinisterios = ministerios.length;
    const totalComponentes = ministerios.reduce((acc, m) => acc + (m.membros?.length || 0), 0);
    const totalAgenda = ministerios.reduce((acc, m) => acc + (m.agenda?.length || 0), 0);

    const menuItems = [
        {id: 1, label: 'Dashboard', icon: LayoutDashboard}, 
        {id: 2, label: 'Cadastros', icon: Building2}, 
        {id: 3, label: 'Componentes', icon: Users}, 
        {id: 4, label: 'Agenda & Tarefas', icon: Calendar},
        {id: 5, label: 'Ministério de Louvor', icon: Music},
        {id: 6, label: 'Ministério de Mídia', icon: Video}
    ];

    const TabButton: any = ({ item }) => (
        <button onClick={() => setTab(item.id)} className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all font-bold text-xs uppercase tracking-wider whitespace-nowrap cursor-pointer ${tab === item.id ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:bg-white/80 dark:hover:bg-slate-900/60 hover:text-indigo-600 dark:hover:text-indigo-400'}`}>
            <item.icon size={16}/> {item.label}
        </button>
    );

    const handleDeleteMember = (ministerioId: string, membroIndex: number) => { 
        setDeleteConfirmInfo({ type: 'membro', id: ministerioId, membroIndex });
    };

    const filteredSongs = musicas.filter(s => {
        const matchesSearch = (s.titulo || '').toLowerCase().includes(searchSong.toLowerCase()) || 
                              (s.artista || '').toLowerCase().includes(searchSong.toLowerCase());
        if (!matchesSearch) return false;
        if (selectedPasta === 'todas') return true;
        if (selectedPasta === 'sem_pasta') return !s.pasta || s.pasta === 'Sem pasta';
        return (s.pasta || 'Sem pasta') === selectedPasta;
    });

    const getMemberName = (membroId: string) => {
        const mem = db.membros.find((m: any) => m.id === membroId);
        return mem ? mem.nome : 'Sem definição';
    };

    const getLiderName = (liderId: string) => {
        if (!liderId) return 'Não definido';
        const mem = db.membros.find((m: any) => m.id === liderId);
        if (mem) return mem.nome;
        const mus = musicos.find((m: any) => m.id === liderId);
        if (mus) {
            const memMus = db.membros.find((m: any) => m.id === mus.membro_id);
            if (memMus) return memMus.nome;
        }
        return 'Não definido';
    };

    const exportarEscalasPDF = () => {
        try {
            const docPdf = new jsPDF({
                orientation: 'portrait',
                unit: 'mm',
                format: 'a4'
            });
            
            let y = 15;
            const pageHeight = 297;
            const pageWidth = 210;
            const marginX = 15;
            const printableWidth = pageWidth - (marginX * 2); 
            
            const igrejaNome = db.nome || db.igreja_nome || 'IP INTEGRADO - MINISTÉRIO DE LOUVOR';
            docPdf.setFillColor(79, 70, 229); 
            docPdf.rect(marginX, y, printableWidth, 18, 'F');
            
            docPdf.setFont('helvetica', 'bold');
            docPdf.setFontSize(11);
            docPdf.setTextColor(255, 255, 255);
            docPdf.text(igrejaNome.toUpperCase(), marginX + 5, y + 6);
            
            docPdf.setFontSize(8);
            docPdf.setFont('helvetica', 'normal');
            docPdf.setTextColor(220, 225, 255);
            docPdf.text('RELATÓRIO GERAL DE ESCALAS MUSICAIS', marginX + 5, y + 12);
            
            docPdf.setTextColor(255, 255, 255);
            const dataGeracao = new Date().toLocaleDateString('pt-BR');
            docPdf.text(`Gerado em: ${dataGeracao}`, marginX + printableWidth - 45, y + 6);
            
            y += 24;
            
            docPdf.setFillColor(248, 250, 252);
            docPdf.rect(marginX, y, printableWidth, 15, 'F');
            docPdf.setDrawColor(226, 232, 240);
            docPdf.rect(marginX, y, printableWidth, 15, 'S');
            
            docPdf.setFont('helvetica', 'bold');
            docPdf.setFontSize(8.5);
            docPdf.setTextColor(71, 85, 105);
            docPdf.text('ESTATÍSTICAS DA GESTÃO DE ESCALAS:', marginX + 4, y + 5.5);
            
            docPdf.setFont('helvetica', 'normal');
            docPdf.text(`Total de Escalas por Data: ${escalas.length}  |  Integrantes na Equipe: ${musicos.length}  |  Canções no Repertório: ${musicas.length}`, marginX + 4, y + 10.5);
            
            y += 22;
            
            if (escalas.length === 0) {
                docPdf.setFont('helvetica', 'italic');
                docPdf.setFontSize(10);
                docPdf.setTextColor(148, 163, 184);
                docPdf.text("Nenhuma escala publicada encontrada para exportação.", marginX, y + 10);
            } else {
                const sortedEscalas = [...escalas].sort((a,b) => (b.data || '').localeCompare(a.data || ''));
                
                sortedEscalas.forEach((sch) => {
                    const formattedDate = sch.data ? sch.data.split('-').reverse().join('/') : 'S/D';
                    const leaderName = getLiderName(sch.lider_id);
                    
                    const arrMusicos: string[] = [];
                    if (sch.musicos) {
                        Object.entries(sch.musicos).forEach(([instrumento, membroId]) => {
                            if (membroId) {
                                arrMusicos.push(`${instrumento}: ${getMemberName(membroId as string)}`);
                            }
                        });
                    }
                    const musicosFMT = arrMusicos.length > 0 ? arrMusicos.join(' • ') : 'Nenhum músico escalado';
                    
                    const arrSongs: string[] = [];
                    if (sch.musicasIds) {
                        sch.musicasIds.forEach((sid: string) => {
                            const song = musicas.find(s => s.id === sid);
                            if (song) {
                                arrSongs.push(`"${song.titulo}" (${song.tom} - ${song.artista})`);
                            }
                        });
                    }
                    const songsFMT = arrSongs.length > 0 ? arrSongs.join(', ') : 'Nenhuma música selecionada';
                    const obsFMT = sch.observacoes || 'Sem observações adicionais.';
                    
                    const musicosLines = docPdf.splitTextToSize(musicosFMT, printableWidth - 10);
                    const songsLines = docPdf.splitTextToSize(songsFMT, printableWidth - 10);
                    const obsLines = docPdf.splitTextToSize(obsFMT, printableWidth - 10);
                    
                    const cardHeight = 22 + (musicosLines.length * 4.5) + (songsLines.length * 4.5) + (obsLines.length * 4.5);
                    
                    if (y + cardHeight > pageHeight - 15) {
                        docPdf.addPage();
                        y = 15;
                        
                        docPdf.setFillColor(79, 70, 229);
                        docPdf.rect(marginX, y, printableWidth, 3, 'F');
                        docPdf.setFont('helvetica', 'bold');
                        docPdf.setFontSize(8);
                        docPdf.setTextColor(148, 163, 184);
                        docPdf.text(`ESCALAS DE LOUVOR - PÁGINA ${docPdf.getNumberOfPages()}`, marginX, y - 4);
                        y += 10;
                    }
                    
                    docPdf.setFillColor(255, 255, 255);
                    docPdf.setDrawColor(226, 232, 240);
                    docPdf.rect(marginX, y, printableWidth, cardHeight, 'FD');
                    
                    docPdf.setFillColor(79, 70, 229);
                    docPdf.rect(marginX, y, 2.5, cardHeight, 'F');
                    
                    docPdf.setFont('helvetica', 'bold');
                    docPdf.setFontSize(9);
                    docPdf.setTextColor(15, 23, 42); 
                    docPdf.text(`CULTO / PROGRAMAÇÃO EM ${formattedDate}`, marginX + 5, y + 5.5);
                    
                    docPdf.setFontSize(7.5);
                    docPdf.setTextColor(71, 85, 105);
                    docPdf.text(`LÍDER DO MINISTÉRIO / CANTOR PRINCIPAL: ${leaderName.toUpperCase()}`, marginX + 5, y + 10.5);
                    
                    let curY = y + 15;
                    
                    docPdf.setFont('helvetica', 'bold');
                    docPdf.setFontSize(7.5);
                    docPdf.setTextColor(99, 102, 241); 
                    docPdf.text('EQUIPE ESCALADA:', marginX + 5, curY);
                    
                    docPdf.setFont('helvetica', 'normal');
                    docPdf.setTextColor(71, 85, 105);
                    musicosLines.forEach((line: string) => {
                        curY += 4.5;
                        docPdf.text(line, marginX + 5, curY);
                    });
                    
                    curY += 5;
                    docPdf.setFont('helvetica', 'bold');
                    docPdf.setTextColor(99, 102, 241);
                    docPdf.text('REPERTÓRIO / CÂNTICOS SELECIONADOS:', marginX + 5, curY);
                    
                    docPdf.setFont('helvetica', 'normal');
                    docPdf.setTextColor(71, 85, 105);
                    songsLines.forEach((line: string) => {
                        curY += 4.5;
                        docPdf.text(line, marginX + 5, curY);
                    });
                    
                    curY += 5;
                    docPdf.setFont('helvetica', 'bold');
                    docPdf.setTextColor(245, 158, 11); 
                    docPdf.text('OBSERVAÇÕES:', marginX + 5, curY);
                    
                    docPdf.setFont('helvetica', 'normal');
                    docPdf.setTextColor(115, 115, 115);
                    obsLines.forEach((line: string) => {
                        curY += 4.5;
                        docPdf.text(line, marginX + 5, curY);
                    });
                    
                    y += cardHeight + 6;
                });
            }
            
            docPdf.save(`escalas_louvor_${new Date().toISOString().substring(0,10)}.pdf`);
            addToast("Relatório de escalas gerado com sucesso!", "success");
        } catch (e) {
            console.error(e);
            addToast("Erro ao gerar PDF de Escalas.", "error");
        }
    };

    const exportarMusicasPDF = () => {
        try {
            const docPdf = new jsPDF({
                orientation: 'portrait',
                unit: 'mm',
                format: 'a4'
            });
            
            let y = 15;
            const pageHeight = 297;
            const pageWidth = 210;
            const marginX = 15;
            const printableWidth = pageWidth - (marginX * 2); 
            
            const igrejaNome = db.nome || db.igreja_nome || 'IP INTEGRADO - MINISTÉRIO DE LOUVOR';
            docPdf.setFillColor(79, 70, 229); 
            docPdf.rect(marginX, y, printableWidth, 18, 'F');
            
            docPdf.setFont('helvetica', 'bold');
            docPdf.setFontSize(11);
            docPdf.setTextColor(255, 255, 255);
            docPdf.text(igrejaNome.toUpperCase(), marginX + 5, y + 6);
            
            docPdf.setFontSize(8);
            docPdf.setFont('helvetica', 'normal');
            docPdf.setTextColor(220, 225, 255);
            docPdf.text('REPOSITÓRIO E REPERTÓRIO OFICIAL DE CANÇÕES', marginX + 5, y + 12);
            
            docPdf.setTextColor(255, 255, 255);
            const dataGeracao = new Date().toLocaleDateString('pt-BR');
            docPdf.text(`Gerado em: ${dataGeracao}`, marginX + printableWidth - 45, y + 6);
            
            y += 24;
            
            docPdf.setFillColor(248, 250, 252);
            docPdf.rect(marginX, y, printableWidth, 15, 'F');
            docPdf.setDrawColor(226, 232, 240);
            docPdf.rect(marginX, y, printableWidth, 15, 'S');
            
            docPdf.setFont('helvetica', 'bold');
            docPdf.setFontSize(8.5);
            docPdf.setTextColor(71, 85, 105);
            docPdf.text('ESTATÍSTICAS DO ACERVO:', marginX + 4, y + 5.5);
            
            docPdf.setFont('helvetica', 'normal');
            docPdf.text(`Total de Canções Cadastradas: ${musicas.length}  |  Gerado em conformidade com as diretivas do sistema`, marginX + 4, y + 10.5);
            
            y += 22;

            if (musicas.length === 0) {
                docPdf.setFont('helvetica', 'italic');
                docPdf.setFontSize(10);
                docPdf.setTextColor(148, 163, 184);
                docPdf.text("Nenhuma música cadastrada no acervo.", marginX, y + 10);
            } else {
                docPdf.setFillColor(241, 245, 249);
                docPdf.rect(marginX, y, printableWidth, 8, 'F');
                docPdf.setFont('helvetica', 'bold');
                docPdf.setFontSize(8);
                docPdf.setTextColor(51, 65, 85);
                docPdf.text('CÓD / TÍTULO', marginX + 3, y + 6);
                docPdf.text('ARTISTA / MINISTÉRIO', marginX + 65, y + 6);
                docPdf.text('TOM', marginX + 120, y + 6);
                docPdf.text('ESTILO / GÊNERO', marginX + 135, y + 6);
                docPdf.text('BPM', marginX + 165, y + 6);
                
                y += 8;
                
                musicas.forEach((song, index) => {
                    if (y > pageHeight - 20) {
                        docPdf.addPage();
                        y = 15;
                        
                        docPdf.setFillColor(79, 70, 229);
                        docPdf.rect(marginX, y, printableWidth, 3, 'F');
                        docPdf.setFont('helvetica', 'bold');
                        docPdf.setFontSize(8);
                        docPdf.setTextColor(148, 163, 184);
                        docPdf.text(`REPERTÓRIO DE LOUVOR - PÁGINA ${docPdf.getNumberOfPages()}`, marginX, y - 4);
                        y += 10;
                        
                        docPdf.setFillColor(241, 245, 249);
                        docPdf.rect(marginX, y, printableWidth, 8, 'F');
                        docPdf.setFont('helvetica', 'bold');
                        docPdf.setFontSize(8);
                        docPdf.setTextColor(51, 65, 85);
                        docPdf.text('CÓD / TÍTULO', marginX + 3, y + 6);
                        docPdf.text('ARTISTA / MINISTÉRIO', marginX + 65, y + 6);
                        docPdf.text('TOM', marginX + 120, y + 6);
                        docPdf.text('ESTILO / GÊNERO', marginX + 135, y + 6);
                        docPdf.text('BPM', marginX + 165, y + 6);
                        y += 8;
                    }
                    
                    docPdf.setDrawColor(241, 245, 249);
                    docPdf.line(marginX, y, marginX + printableWidth, y);
                    
                    docPdf.setFont('helvetica', 'normal');
                    docPdf.setFontSize(8);
                    docPdf.setTextColor(15, 23, 42);
                    
                    const titleStr = `${index + 1}. ${song.titulo || 'N/A'}`;
                    const titleTrunc = titleStr.substring(0, 32);
                    const artistTrunc = (song.artista || 'N/A').substring(0, 28);
                    
                    docPdf.text(titleTrunc, marginX + 3, y + 5.5);
                    docPdf.text(artistTrunc, marginX + 65, y + 5.5);
                    
                    docPdf.setFont('helvetica', 'bold');
                    docPdf.setTextColor(79, 70, 229);
                    docPdf.text(song.tom || 'N/D', marginX + 120, y + 5.5);
                    
                    docPdf.setFont('helvetica', 'normal');
                    docPdf.setTextColor(71, 85, 105);
                    docPdf.text(song.ritmo || 'Worship', marginX + 135, y + 5.5);
                    docPdf.text(String(song.bpm || 'S/B'), marginX + 165, y + 5.5);
                    
                    y += 7.5;
                });
            }
            
            docPdf.save(`repertorio_louvor_${new Date().toISOString().substring(0,10)}.pdf`);
            addToast("Catálogo de repertório gerado com sucesso!", "success");
        } catch (e) {
            console.error(e);
            addToast("Erro ao gerar catálogo de músicas.", "error");
        }
    };

    const exportarEquipePDF = () => {
        try {
            const docPdf = new jsPDF({
                orientation: 'portrait',
                unit: 'mm',
                format: 'a4'
            });
            
            let y = 15;
            const pageHeight = 297;
            const pageWidth = 210;
            const marginX = 15;
            const printableWidth = pageWidth - (marginX * 2); 
            
            const igrejaNome = db.nome || db.igreja_nome || 'IP INTEGRADO - MINISTÉRIO DE LOUVOR';
            docPdf.setFillColor(79, 70, 229); 
            docPdf.rect(marginX, y, printableWidth, 18, 'F');
            
            docPdf.setFont('helvetica', 'bold');
            docPdf.setFontSize(11);
            docPdf.setTextColor(255, 255, 255);
            docPdf.text(igrejaNome.toUpperCase(), marginX + 5, y + 6);
            
            docPdf.setFontSize(8);
            docPdf.setFont('helvetica', 'normal');
            docPdf.setTextColor(220, 225, 255);
            docPdf.text('RELATÓRIO GERAL DA EQUIPE DE LEVITAS E VOCAIS', marginX + 5, y + 12);
            
            docPdf.setTextColor(255, 255, 255);
            const dataGeracao = new Date().toLocaleDateString('pt-BR');
            docPdf.text(`Gerado em: ${dataGeracao}`, marginX + printableWidth - 45, y + 6);
            
            y += 24;
            
            docPdf.setFillColor(248, 250, 252);
            docPdf.rect(marginX, y, printableWidth, 15, 'F');
            docPdf.setDrawColor(226, 232, 240);
            docPdf.rect(marginX, y, printableWidth, 15, 'S');
            
            docPdf.setFont('helvetica', 'bold');
            docPdf.setFontSize(8.5);
            docPdf.setTextColor(71, 85, 105);
            docPdf.text('CONSOLIDAÇÃO DE INTEGRANTES:', marginX + 4, y + 5.5);
            
            docPdf.setFont('helvetica', 'normal');
            const activeCount = musicos.filter(m => m.status === 'Ativo').length;
            docPdf.text(`Total de Integrantes: ${musicos.length}  |  Membros Ativos: ${activeCount}  |  Auxiliares/Apoio: ${musicos.length - activeCount}`, marginX + 4, y + 10.5);
            
            y += 22;

            if (musicos.length === 0) {
                docPdf.setFont('helvetica', 'italic');
                docPdf.setFontSize(10);
                docPdf.setTextColor(148, 163, 184);
                docPdf.text("Nenhum integrante cadastrado na equipe de levitas.", marginX, y + 10);
            } else {
                docPdf.setFillColor(241, 245, 249);
                docPdf.rect(marginX, y, printableWidth, 8, 'F');
                docPdf.setFont('helvetica', 'bold');
                docPdf.setFontSize(8);
                docPdf.setTextColor(51, 65, 85);
                docPdf.text('INTEGRANTE / COMPONENTE', marginX + 3, y + 6);
                docPdf.text('INSTRUMENTOS / VOZ', marginX + 65, y + 6);
                docPdf.text('DISPONIBILIDADE', marginX + 120, y + 6);
                docPdf.text('STATUS', marginX + 165, y + 6);
                
                y += 8;
                
                musicos.forEach((m, index) => {
                    if (y > pageHeight - 20) {
                        docPdf.addPage();
                        y = 15;
                        
                        docPdf.setFillColor(79, 70, 229);
                        docPdf.rect(marginX, y, printableWidth, 3, 'F');
                        docPdf.setFont('helvetica', 'bold');
                        docPdf.setFontSize(8);
                        docPdf.setTextColor(148, 163, 184);
                        docPdf.text(`EQUIPE DE LEVITAS - PÁGINA ${docPdf.getNumberOfPages()}`, marginX, y - 4);
                        y += 10;
                        
                        docPdf.setFillColor(241, 245, 249);
                        docPdf.rect(marginX, y, printableWidth, 8, 'F');
                        docPdf.setFont('helvetica', 'bold');
                        docPdf.setFontSize(8);
                        docPdf.setTextColor(51, 65, 85);
                        docPdf.text('INTEGRANTE / COMPONENTE', marginX + 3, y + 6);
                        docPdf.text('INSTRUMENTOS / VOZ', marginX + 65, y + 6);
                        docPdf.text('DISPONIBILIDADE', marginX + 120, y + 6);
                        docPdf.text('STATUS', marginX + 165, y + 6);
                        y += 8;
                    }
                    
                    docPdf.setDrawColor(241, 245, 249);
                    docPdf.line(marginX, y, marginX + printableWidth, y);
                    
                    docPdf.setFont('helvetica', 'normal');
                    docPdf.setFontSize(8);
                    docPdf.setTextColor(15, 23, 42);
                    
                    const nomeMembro = getMemberName(m.membro_id || '');
                    const instrumentosStr = m.instrumentos || 'Nenhum instrumento';
                    const disponibilidadeStr = m.disponibilidade || 'Não informada';
                    const statusStr = m.status || 'Ativo';
                    
                    const nameTrunc = nomeMembro.substring(0, 32);
                    const instTrunc = instrumentosStr.substring(0, 30);
                    const dispTrunc = disponibilidadeStr.substring(0, 24);
                    
                    docPdf.text(`${index + 1}. ${nameTrunc}`, marginX + 3, y + 5.5);
                    docPdf.text(instTrunc, marginX + 65, y + 5.5);
                    docPdf.text(dispTrunc, marginX + 120, y + 5.5);
                    
                    if (statusStr === 'Ativo') {
                        docPdf.setFont('helvetica', 'bold');
                        docPdf.setTextColor(22, 163, 74); 
                    } else if (statusStr === 'Inativo') {
                        docPdf.setFont('helvetica', 'bold');
                        docPdf.setTextColor(220, 38, 38); 
                    } else {
                        docPdf.setFont('helvetica', 'bold');
                        docPdf.setTextColor(217, 119, 6); 
                    }
                    docPdf.text(statusStr, marginX + 165, y + 5.5);
                    
                    y += 7.5;
                });
            }
            
            docPdf.save(`equipe_levitas_${new Date().toISOString().substring(0,10)}.pdf`);
            addToast("Relatório de equipe de levitas gerado com sucesso!", "success");
        } catch (e) {
            console.error(e);
            addToast("Erro ao gerar relatório de equipe.", "error");
        }
    };

    return (
        <div className="h-full flex flex-col space-y-6 animate-entrance text-slate-700 dark:text-slate-200">
            <div className="flex flex-wrap gap-4 justify-between items-center bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 rounded-xl border border-indigo-100 dark:border-indigo-900/50"><Briefcase size={26}/></div>
                    <div>
                        <div className="flex flex-wrap items-center gap-3">
                            <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Ministérios e Departamentos</h2>
                            <SyncStatusIndicator isOnline={isOnline} />
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold mt-0.5 uppercase tracking-wider">Gestão de líderes, componentes e agendas</p>
                    </div>
                </div>
            </div>
            <div className="bg-slate-100/90 dark:bg-slate-800/70 p-1.5 rounded-2xl flex overflow-x-auto custom-scrollbar gap-1.5 border border-slate-200/80 dark:border-slate-700/80">{menuItems.map(item => <TabButton key={item.id} item={item} />)}</div>
            <div className="flex-1 overflow-hidden">
                {tab === 1 && (
                    <div className="space-y-6 h-full overflow-y-auto custom-scrollbar p-0.5">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex items-center gap-4 shadow-xs hover:shadow-sm transition-shadow">
                                <div className="p-3.5 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 rounded-xl"><Briefcase size={26}/></div>
                                <div><h3 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight tabular-nums">{totalMinisterios}</h3><p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mt-0.5">Ministérios</p></div>
                            </div>
                            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex items-center gap-4 shadow-xs hover:shadow-sm transition-shadow">
                                <div className="p-3.5 bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 rounded-xl"><Users size={26}/></div>
                                <div><h3 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight tabular-nums">{totalComponentes}</h3><p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mt-0.5">Componentes Totais</p></div>
                            </div>
                            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex items-center gap-4 shadow-xs hover:shadow-sm transition-shadow">
                                <div className="p-3.5 bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 rounded-xl"><Calendar size={26}/></div>
                                <div><h3 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight tabular-nums">{totalAgenda}</h3><p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mt-0.5">Programações</p></div>
                            </div>
                        </div>
                        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                            <h3 className="font-bold text-lg mb-5 text-slate-900 dark:text-white flex items-center gap-2"><Star size={18} className="text-amber-500"/> Visão Detalhada por Ministério</h3>
                            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {ministerios.map(min => (
                                    <div key={min.id} className="bg-slate-50/80 dark:bg-slate-800/40 p-5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors">
                                        <h4 className="font-black text-base text-indigo-700 dark:text-indigo-400 uppercase mb-1">{min.nome}</h4>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Líder: <span className="font-bold text-slate-800 dark:text-slate-200">{db.membros.find(m=>m.id===min.lider1_id)?.nome || 'Não definido'}</span></p>
                                        <div className="flex justify-between items-center pt-3 border-t border-slate-200/70 dark:border-slate-700/70 tabular-nums">
                                            <div className="bg-blue-50 dark:bg-blue-950/50 px-2.5 py-1 rounded-lg flex items-center gap-1.5 text-xs font-bold text-blue-700 dark:text-blue-300"><Users size={13}/> {(min.membros?.length || 0)}</div>
                                            <div className="bg-amber-50 dark:bg-amber-950/50 px-2.5 py-1 rounded-lg flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-300"><Calendar size={13}/> {(min.agenda?.length || 0)}</div>
                                        </div>
                                    </div>
                                ))}
                                {ministerios.length === 0 && <p className="text-slate-400 dark:text-slate-500 italic text-sm">Nenhum ministério cadastrado no sistema.</p>}
                            </div>
                        </div>
                    </div>
                )}
                {tab === 2 && (<GenericTable title="Gestão de Ministérios" type="ministerio" data={ministerios} columns={[{header:'Ministério', key:'nome'}, {header:'Líder Principal', key:'lider1_id', render: m => db.membros.find(mem=>mem.id===m.lider1_id)?.nome || '-'}]} />)}
                {tab === 3 && (<div className="h-full flex flex-col"><div className="flex justify-between items-center mb-4"><h3 className="text-lg font-bold text-slate-900 dark:text-white">Membros</h3><Button onClick={() => openModal('ministerio_membro')} variant="primary"><Plus size={18}/> Adicionar</Button></div><div className="flex-1 overflow-y-auto custom-scrollbar space-y-4">{ministerios.map(min => (<div key={min.id} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs"><h4 className="font-bold text-base text-indigo-700 dark:text-indigo-400 mb-3">{min.nome}</h4><div className="overflow-x-auto"><table className="w-full text-sm text-left"><thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase font-bold text-slate-500 dark:text-slate-400"><tr><th className="p-3 rounded-l-lg">Nome</th><th className="p-3">Função</th><th className="p-3 text-right rounded-r-lg">Ação</th></tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800">{(min.membros || []).map((mm, idx) => { const membroRef = db.membros.find(m => m.id === mm.membro_id); return (<tr key={idx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"><td className="p-3 font-bold text-slate-800 dark:text-slate-100">{membroRef?.nome || 'Membro'}</td><td className="p-3 text-indigo-600 dark:text-indigo-400 font-medium">{mm.funcao}</td><td className="p-3 text-right"><button onClick={() => handleDeleteMember(min.id, idx)} className="text-rose-500 hover:text-rose-600 dark:hover:text-rose-400 p-1 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"><Trash2 size={16}/></button></td></tr>); })}</tbody></table></div></div>))}</div></div>)}
                {tab === 4 && (<div className="h-full flex flex-col"><div className="flex justify-between items-center mb-4"><h3 className="text-lg font-bold text-slate-900 dark:text-white">Agenda</h3><Button onClick={() => openModal('ministerio_evento')} variant="primary"><Plus size={18}/> Novo</Button></div><div className="flex-1 overflow-y-auto custom-scrollbar grid md:grid-cols-2 lg:grid-cols-3 gap-4">{ministerios.flatMap(min => (min.agenda || []).map(evt => ({...evt, min_nome: min.nome}))).map((evt, idx) => (<div key={idx} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors"><div className="flex justify-between items-start gap-2 mb-2.5"><span className="text-[10px] font-bold uppercase bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 px-2.5 py-0.5 rounded-md border border-indigo-100 dark:border-indigo-900/50">{evt.min_nome}</span><span className="text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums">{formatDateLocal(evt.data)}</span></div><h4 className="font-bold text-slate-900 dark:text-white leading-tight mb-1">{evt.titulo}</h4><p className="text-sm text-slate-500 dark:text-slate-400 tabular-nums">{evt.hora}h</p></div>))}</div></div>)}
                
                {/* WORSHIP MINISTRY TAB */}
                {tab === 5 && (
                    <div className="h-full flex flex-col space-y-4 overflow-y-auto custom-scrollbar pr-1">
                        {/* Header Panel */}
                        <div className="bg-gradient-to-r from-indigo-700 to-indigo-900 text-white p-5 rounded-2xl shadow-sm border border-indigo-700/50 flex flex-wrap gap-4 items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-white/15 rounded-xl"><Music size={26}/></div>
                                <div>
                                    <h3 className="font-black text-xl tracking-tight">Ministério de Louvor</h3>
                                    <p className="text-xs text-indigo-100/90 font-medium mt-0.5 uppercase tracking-widest">Escalas, Cifras com IA, Repertório e Logística</p>
                                </div>
                            </div>
                        </div>

                        {/* Worship Sub tabs switcher */}
                        <div className="flex gap-1.5 bg-slate-100/90 dark:bg-slate-800/70 p-1 rounded-xl border border-slate-200/80 dark:border-slate-700/80 overflow-x-auto custom-scrollbar">
                            {['setlists', 'escalas', 'musicas', 'musicos', 'reunioes'].map((st) => (
                                <button
                                    key={st}
                                    onClick={() => setSubTab(st)}
                                    className={`px-4 py-2 font-bold text-xs uppercase tracking-wider rounded-lg transition-all shrink-0 cursor-pointer ${subTab === st ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-400 shadow-xs border border-slate-200/60 dark:border-slate-700' : 'text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-300'}`}
                                >
                                    {st === 'setlists' && '🎼 Setlists & Agenda'}
                                    {st === 'escalas' && '📅 Escalas & Histórico'}
                                    {st === 'musicas' && '🎸 Repertório & Cifras IA'}
                                    {st === 'musicos' && '👥 Equipes de Louvor'}
                                    {st === 'reunioes' && '📢 Reuniões & Ensaios'}
                                </button>
                            ))}
                        </div>

                        {/* SUB-TAB CONTENTS */}
                        
                        {/* 0. SETLISTS & AGENDA DOS CULTOS */}
                        {subTab === 'setlists' && (
                            <WorshipSetlistManager
                                setlists={setlists}
                                musicas={musicas}
                                musicosCadastrados={musicos}
                                membrosIgreja={db?.membros || []}
                                onSaveSetlist={handleSaveSetlist}
                                onDeleteSetlist={handleDeleteSetlist}
                                addToast={addToast}
                            />
                        )}

                        {/* 1. ESCALAS */}
                        {subTab === 'escalas' && (
                            <div className="space-y-4">
                                <div className="flex flex-wrap gap-3 justify-between items-center">
                                    <div>
                                        <h4 className="font-bold text-lg text-slate-900 dark:text-white">Escalas e Histórico por Data</h4>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">Histórico de escalas e revezamento musical arquivados</p>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <button 
                                            onClick={exportarEscalasPDF} 
                                            className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 rounded-xl px-4 py-2 transition-colors cursor-pointer"
                                        >
                                            <Printer size={14}/> Imprimir Escalas
                                        </button>
                                        <Button onClick={() => { setEditingScaleId(null); setScaleData(getTodayDate()); setScaleLiderId(''); setScaleMusicos({}); setScaleMusicasIds([]); setScaleObservacoes(''); setScaleArquivos([]); setShowAddScale(true); }} variant="primary">
                                            <Plus size={16}/> Nova Escala por Data
                                        </Button>
                                    </div>
                                </div>

                                {/* Form Overlay Card for Scale */}
                                {showAddScale && (
                                    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-indigo-200/80 dark:border-indigo-900/60 shadow-sm mt-2 space-y-4">
                                        <h5 className="font-bold text-indigo-700 dark:text-indigo-400 uppercase tracking-wider text-sm">{editingScaleId ? 'Editar Escala' : 'Nova Escala'}</h5>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <FormInput label="Data da Escala" type="date" value={scaleData} onChange={setScaleData} />
                                            <FormSelect
                                                label="Líder do Culto (Cantor Líder)"
                                                value={scaleLiderId}
                                                onChange={setScaleLiderId}
                                                options={[
                                                    { label: "-- Selecione --", value: "" },
                                                    ...musicos.map(m => ({ label: `${getMemberName(m.membro_id)} (${m.instrumentos || 'Vocal'})`, value: m.id }))
                                                ]}
                                            />
                                        </div>

                                        <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
                                            <h6 className="font-bold text-xs text-slate-500 dark:text-slate-400 uppercase mb-3">Escalar Músicos por Instrumento / Função:</h6>
                                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                                {['Violão', 'Teclado', 'Baixo', 'Bateria', 'Guitarra', 'Ministração Vocais', 'Backing Vocal 1', 'Backing Vocal 2'].map(inst => (
                                                    <div key={inst} className="flex flex-col space-y-1">
                                                        <label className="text-xs font-bold text-slate-600 dark:text-slate-300">{inst}</label>
                                                        <select
                                                            className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-xl p-2.5 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                                                            value={scaleMusicos[inst] || ''}
                                                            onChange={(e) => setScaleMusicos({...scaleMusicos, [inst]: e.target.value})}
                                                        >
                                                            <option value="">-- Não Escalado --</option>
                                                            {musicos.map(m => (
                                                                <option key={m.id} value={m.membro_id}>{getMemberName(m.membro_id)}</option>
                                                            ))}
                                                        </select>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-100 dark:border-slate-800 pt-4">
                                            <div>
                                                <label className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-2">Músicas do Repertório para o Dia</label>
                                                <div className="max-h-[160px] overflow-y-auto border border-slate-200 dark:border-slate-700 rounded-xl p-3 bg-slate-50 dark:bg-slate-800/60 space-y-2 custom-scrollbar">
                                                    {musicas.map(s => (
                                                        <label key={s.id} className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                                                            <input
                                                                type="checkbox"
                                                                checked={scaleMusicasIds.includes(s.id)}
                                                                onChange={(e) => {
                                                                    if (e.target.checked) {
                                                                        setScaleMusicasIds([...scaleMusicasIds, s.id]);
                                                                    } else {
                                                                        setScaleMusicasIds(scaleMusicasIds.filter(id => id !== s.id));
                                                                    }
                                                                }}
                                                                className="rounded accent-indigo-600"
                                                            />
                                                            {s.titulo} ({s.tom}) - {s.artista}
                                                        </label>
                                                    ))}
                                                    {musicas.length === 0 && <p className="text-xs text-slate-400 dark:text-slate-500 italic">Configure primeiro o Repertório de Cifras.</p>}
                                                </div>
                                            </div>

                                            <div>
                                                <FormInput label="Observações Gerais da Escala" type="text" value={scaleObservacoes} onChange={setScaleObservacoes} placeholder="E.g., Chegar 18h00 para passagem de som geral." />
                                                
                                                {/* File Attachment list inside scale */}
                                                <div className="mt-4">
                                                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-1">Arquivos / links (Partituras, YouTube, etc.)</label>
                                                    <div className="flex gap-2">
                                                        <input className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-xl p-2 flex-1 outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500" placeholder="Nome do arquivo" value={newScaleArgNome} onChange={e=>setNewScaleArgNome(e.target.value)} />
                                                        <input className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-xl p-2 flex-1 outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500" placeholder="Link do arquivo" value={newScaleArgUrl} onChange={e=>setNewScaleArgUrl(e.target.value)} />
                                                        <button 
                                                            type="button" 
                                                            className="text-xs bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 rounded-xl px-3 py-1.5 font-bold cursor-pointer transition-colors"
                                                            onClick={() => {
                                                                if (!newScaleArgNome || !newScaleArgUrl) return addToast("Preencha nome e link", "warning");
                                                                setScaleArquivos([...scaleArquivos, { nome: newScaleArgNome, url: newScaleArgUrl }]);
                                                                setNewScaleArgNome(''); setNewScaleArgUrl('');
                                                            }}
                                                        >
                                                            Anexar
                                                        </button>
                                                    </div>
                                                    <div className="space-y-1 mt-2">
                                                        {scaleArquivos.map((a, i) => (
                                                            <div key={i} className="flex justify-between items-center text-[11px] bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-lg">
                                                                <span className="font-semibold text-slate-700 dark:text-slate-200">{a.nome}</span>
                                                                <button type="button" onClick={() => setDeleteConfirmInfo({ type: 'anexo_escala', id: 'anexo', anexoI: i })} className="text-rose-600 dark:text-rose-400 font-bold hover:underline cursor-pointer">Excluir</button>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex gap-2 justify-end border-t border-slate-100 dark:border-slate-800 pt-4">
                                            <button onClick={() => setShowAddScale(false)} className="text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-4 py-2 rounded-xl transition-colors cursor-pointer">Cancelar</button>
                                            <button onClick={handleSaveScale} className="text-xs font-bold text-white bg-indigo-600 px-5 py-2 rounded-xl shadow-xs hover:bg-indigo-700 transition-colors cursor-pointer">Salvar Escala por Data</button>
                                        </div>
                                    </div>
                                )}

                                {/* Historical Scale Timeline Grid */}
                                <div className="space-y-3">
                                    {loadingEscalas ? (
                                        <p className="text-sm text-slate-500 dark:text-slate-400 italic">Processando histórico de escalas...</p>
                                    ) : escalas.map(sch => {
                                        const parsedDate = sch.data ? sch.data.split('-').reverse().join('/') : '-';
                                        return (
                                            <div key={sch.id} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs transition-colors hover:border-indigo-300 dark:hover:border-indigo-700">
                                                <div className="flex justify-between items-start flex-wrap gap-2">
                                                    <div>
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <span className="bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-bold uppercase px-2.5 py-1 rounded-lg border border-indigo-100 dark:border-indigo-900/50 tabular-nums">CADASTRADO: {parsedDate}</span>
                                                            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Líder: <strong className="text-slate-800 dark:text-slate-200">{getLiderName(sch.lider_id)}</strong></span>
                                                        </div>
                                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider mt-3">Músicos Escalados</p>
                                                        <div className="flex flex-wrap gap-2 mt-1.5">
                                                            {sch.musicos && Object.keys(sch.musicos).map(role => (
                                                                <span key={role} className="text-[11px] font-semibold bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 text-slate-800 dark:text-slate-200 px-2.5 py-1 rounded-lg">
                                                                    🎸 {role}: {db.membros.find((m: any)=>m.id===sch.musicos[role])?.nome || 'Vago'}
                                                                </span>
                                                            ))}
                                                        </div>
                                                        
                                                        {sch.musicasIds && sch.musicasIds.length > 0 && (
                                                            <div className="mt-3">
                                                                <p className="text-[11px] text-indigo-600 dark:text-indigo-400 font-bold uppercase tracking-wider">Repertório Selecionado</p>
                                                                <div className="flex flex-wrap gap-1.5 mt-1">
                                                                    {sch.musicasIds.map((mid: string) => {
                                                                        const song = musicas.find(s => s.id === mid);
                                                                        if (!song) return null;
                                                                        return (
                                                                            <span key={mid} className="text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 px-2.5 py-0.5 rounded-md cursor-pointer hover:underline border border-indigo-100 dark:border-indigo-900/50" onClick={() => { setViewChordsSongId(viewChordsSongId === mid ? null : mid); setSubTab('musicas'); }}>
                                                                                🎵 {song.titulo} ({song.tom})
                                                                            </span>
                                                                        );
                                                                    })}
                                                                </div>
                                                            </div>
                                                        )}

                                                        {sch.arquivos && sch.arquivos.length > 0 && (
                                                            <div className="mt-3 flex flex-wrap gap-2 text-xs">
                                                                <span className="font-bold text-slate-500 dark:text-slate-400">Arquivos da Escala:</span>
                                                                {sch.arquivos.map((a: any, i: number) => (
                                                                    <a key={i} href={a.url} target="_blank" rel="noreferrer" className="text-blue-600 dark:text-blue-400 font-bold underline hover:text-blue-800 dark:hover:text-blue-300 flex items-center gap-1">
                                                                        <Paperclip size={11}/> {a.nome}
                                                                    </a>
                                                                ))}
                                                            </div>
                                                        )}

                                                        {sch.observacoes && (
                                                            <p className="text-xs italic text-slate-500 dark:text-slate-400 mt-2 block border-l-2 border-slate-200 dark:border-slate-700 pl-2">Nota: {sch.observacoes}</p>
                                                        )}
                                                    </div>

                                                    <div className="flex gap-1">
                                                        <button onClick={() => handleEditScale(sch)} className="text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 p-1.5 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors cursor-pointer"><Edit size={16}/></button>
                                                        <button onClick={() => handleDeleteScale(sch.id)} className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"><Trash2 size={16}/></button>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                    {escalas.length === 0 && <p className="text-slate-400 dark:text-slate-500 font-medium italic text-sm text-center py-6">Nenhuma escala cadastrada por data.</p>}
                                </div>
                            </div>
                        )}

                        {/* 2. REPERTÓRIO */}
                        {subTab === 'musicas' && (
                            <div className="space-y-4">
                                <div className="flex flex-wrap gap-3 justify-between items-center">
                                    <div>
                                        <h4 className="font-bold text-lg text-slate-900 dark:text-white">Cifras & Repertório do Grupo</h4>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">Adicione e busque letras com acordes estruturados por inteligência artificial</p>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <div className="relative">
                                            <input
                                                type="text"
                                                placeholder="Palavra-chave hino..."
                                                value={searchSong}
                                                onChange={(e) => setSearchSong(e.target.value)}
                                                className="text-xs border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 pl-8 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                                            />
                                            <Search className="absolute left-2.5 top-2.5 text-slate-400" size={13}/>
                                        </div>
                                        <button 
                                            onClick={exportarMusicasPDF} 
                                            className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 rounded-xl px-4 py-2 transition-colors cursor-pointer"
                                        >
                                            <Printer size={14}/> Catálogo Repertório
                                        </button>
                                        <Button onClick={() => { setEditingSongId(null); setSongTitulo(''); setSongArtista(''); setSongTom('G'); setSongRitmo('Worship'); setSongBpm('72'); setSongLetraCifra(''); setSongPasta(selectedPasta !== 'todas' && selectedPasta !== 'sem_pasta' ? selectedPasta : 'Domingo'); setSongArquivos([]); setShowAddSong(true); }} variant="primary">
                                            <Plus size={16}/> Nova Canção
                                        </Button>
                                    </div>
                                </div>

                                {/* Pastas de Repertório Bar (ex: Domingo, Casamento, Vigília) */}
                                <div className="bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 p-3 rounded-2xl flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mr-1 flex items-center gap-1">
                                            <Folder size={14} className="text-indigo-600 dark:text-indigo-400" /> Pastas de Repertório:
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => setSelectedPasta('todas')}
                                            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer ${selectedPasta === 'todas' ? 'bg-indigo-600 text-white shadow-xs' : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700'}`}
                                        >
                                            Todas
                                            <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-black tabular-nums ${selectedPasta === 'todas' ? 'bg-indigo-700 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`}>
                                                {musicas.length}
                                            </span>
                                        </button>

                                        {pastasRepertorio.map(pasta => {
                                            const count = musicas.filter(m => (m.pasta || 'Sem pasta') === pasta).length;
                                            const isSelected = selectedPasta === pasta;
                                            return (
                                                <div key={pasta} className="relative group flex items-center">
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedPasta(pasta)}
                                                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer ${isSelected ? 'bg-indigo-600 text-white shadow-xs' : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700'}`}
                                                    >
                                                        📁 {pasta}
                                                        <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-black tabular-nums ${isSelected ? 'bg-indigo-700 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`}>
                                                            {count}
                                                        </span>
                                                    </button>
                                                    {['Domingo', 'Casamento', 'Vigília'].indexOf(pasta) === -1 && (
                                                        <button
                                                            type="button"
                                                            onClick={(e) => { e.stopPropagation(); handleDeleteFolder(pasta); }}
                                                            className="hidden group-hover:flex items-center justify-center absolute -top-1.5 -right-1.5 w-4 h-4 bg-rose-500 text-white rounded-full text-[9px] hover:bg-rose-700 cursor-pointer"
                                                            title="Remover pasta do repertório"
                                                        >
                                                            ×
                                                        </button>
                                                    )}
                                                </div>
                                            );
                                        })}

                                        <button
                                            type="button"
                                            onClick={() => setSelectedPasta('sem_pasta')}
                                            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer ${selectedPasta === 'sem_pasta' ? 'bg-indigo-600 text-white shadow-xs' : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700'}`}
                                        >
                                            Sem pasta
                                            <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-black tabular-nums ${selectedPasta === 'sem_pasta' ? 'bg-indigo-700 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`}>
                                                {musicas.filter(m => !m.pasta || m.pasta === 'Sem pasta').length}
                                            </span>
                                        </button>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => setShowNewFolderModal(true)}
                                        className="flex items-center gap-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300 bg-white dark:bg-slate-900 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800/60 px-3 py-1.5 rounded-xl transition-colors cursor-pointer"
                                    >
                                        <FolderPlus size={14} /> Nova Pasta
                                    </button>
                                </div>

                                {/* Form Overlay for Song definition / Chords search with AI */}
                                {showAddSong && (
                                    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-indigo-200/80 dark:border-indigo-900/60 shadow-sm mt-2 space-y-4">
                                        <h5 className="font-bold text-indigo-700 dark:text-indigo-400 uppercase tracking-wider text-sm">{editingSongId ? 'Editar Música' : 'Nova Música'}</h5>
                                        <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
                                            <FormInput label="Título da Música" value={songTitulo} onChange={setSongTitulo} placeholder="E.g., Quão Grande é o Meu Deus" />
                                            <FormInput label="Artista / Cantor" value={songArtista} onChange={setSongArtista} placeholder="E.g., Soraya Moraes" />
                                            <FormSelect label="Tom Recomendado" value={songTom} onChange={setSongTom} options={['C','Db','D','Eb','E','F','F#','G','Ab','A','Bb','B','Am','Bm','C#m','Dm','Em','F#m','G#m'].map(t=>({label:t,value:t}))} />
                                            <FormInput label="BPM" type="number" value={songBpm} onChange={setSongBpm} />
                                            <FormInput label="Estilo" value={songRitmo} onChange={setSongRitmo} placeholder="E.g., Worship" />
                                            <div className="flex flex-col">
                                                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Pasta de Repertório</label>
                                                <select 
                                                    value={songPasta} 
                                                    onChange={e => setSongPasta(e.target.value)} 
                                                    className="text-xs border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 bg-slate-50 dark:bg-slate-800 outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 font-bold text-slate-900 dark:text-white"
                                                >
                                                    {pastasRepertorio.map(p => (
                                                        <option key={p} value={p}>📁 {p}</option>
                                                    ))}
                                                    <option value="Sem pasta">📁 Sem pasta</option>
                                                </select>
                                            </div>
                                        </div>

                                        <div className="flex flex-col space-y-2">
                                            <div className="flex justify-between items-center flex-wrap gap-2">
                                                <div className="flex items-center gap-2">
                                                    <label className="text-xs font-bold text-slate-800 dark:text-slate-200">Letra & Cifragem Oficial da Canção</label>
                                                    <span className="text-[10px] bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60 font-bold px-2 py-0.5 rounded-md">
                                                        Autêntica & Original
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <button
                                                        type="button"
                                                        disabled={aiGenerating}
                                                        onClick={(e) => handleGenerateChordsWithAI(e)}
                                                        className="flex items-center gap-1.5 bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 text-white font-bold text-[11px] rounded-xl px-4 py-2 shadow-xs uppercase tracking-wider hover:brightness-105 disabled:opacity-50 transition cursor-pointer"
                                                        title="Importa automaticamente a letra e os acordes posicionados buscando pelo Nome da Canção e Cantor"
                                                    >
                                                        {aiGenerating ? <Loader2 className="animate-spin" size={13}/> : <Search size={13}/>}
                                                        ✨ Importar Letra & Cifra Automaticamente
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={searchingSuggestions || aiGenerating}
                                                        onClick={handleSearchCifraSuggestions}
                                                        className="flex items-center gap-1 text-[11px] font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60 hover:bg-amber-100 dark:hover:bg-amber-900/50 rounded-xl px-3 py-2 transition-colors cursor-pointer disabled:opacity-50"
                                                        title="Ver lista de versões e cantores no catálogo do Cifra Club"
                                                    >
                                                        {searchingSuggestions ? <Loader2 className="animate-spin" size={12}/> : <Globe size={12}/>}
                                                        Listar Versões (Cifra Club)
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Lista de Sugestões Encontradas Online */}
                                            {cifraSuggestions.length > 0 && (
                                                <div className="bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-xl p-3 space-y-2">
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-[11px] font-bold uppercase tracking-wider text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                                                            <Globe size={13} className="text-amber-600 dark:text-amber-400" />
                                                            Versões encontradas online — clique para carregar a letra e cifra:
                                                        </span>
                                                        <button
                                                            type="button"
                                                            onClick={() => setCifraSuggestions([])}
                                                            className="text-[10px] font-bold text-amber-700 dark:text-amber-300 hover:underline cursor-pointer"
                                                        >
                                                            Fechar lista
                                                        </button>
                                                    </div>
                                                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                                                        {cifraSuggestions.map((sug, idx) => (
                                                            <button
                                                                key={`${sug.artistSlug}-${sug.songSlug}-${idx}`}
                                                                type="button"
                                                                onClick={() => {
                                                                    setSongTitulo(sug.titulo);
                                                                    setSongArtista(sug.artista);
                                                                    handleGenerateChordsWithAI(undefined, sug.titulo, sug.artista);
                                                                }}
                                                                className="text-left bg-white dark:bg-slate-900 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 border border-amber-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-700 rounded-xl p-2.5 transition-colors flex items-center justify-between gap-2 group cursor-pointer"
                                                            >
                                                                <div className="min-w-0">
                                                                    <div className="font-bold text-xs text-slate-900 dark:text-white group-hover:text-indigo-700 dark:group-hover:text-indigo-400 truncate">
                                                                        {sug.titulo}
                                                                    </div>
                                                                    <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                                                                        🎤 {sug.artista}
                                                                    </div>
                                                                </div>
                                                                <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-1 rounded-lg shrink-0">
                                                                    Importar
                                                                </span>
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            {/* Barra de Ferramentas de Transposição em Tempo Real */}
                                            <div className="flex items-center justify-between flex-wrap gap-2 bg-slate-100/90 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 rounded-xl px-3 py-2 text-xs">
                                                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200 font-bold">
                                                    <Music size={13} className="text-indigo-600 dark:text-indigo-400"/>
                                                    <span>Transpor Tom da Cifra:</span>
                                                    <span className="bg-indigo-600 text-white px-2 py-0.5 rounded-md font-black text-[11px]">
                                                        {songTom || 'G'}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleTransposeSemitones(-1)}
                                                        className="px-2.5 py-1 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-[11px] rounded-lg transition active:scale-95 cursor-pointer"
                                                        title="Abaixar meio tom (-1 semitom)"
                                                    >
                                                        - 1/2 Tom
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleTransposeSemitones(1)}
                                                        className="px-2.5 py-1 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-[11px] rounded-lg transition active:scale-95 cursor-pointer"
                                                        title="Aumentar meio tom (+1 semitom)"
                                                    >
                                                        + 1/2 Tom
                                                    </button>
                                                    <select
                                                        value={songTom}
                                                        onChange={(e) => {
                                                            const newKey = e.target.value;
                                                            if (songLetraCifra.trim() && songTom && newKey !== songTom) {
                                                                const transposed = transposeChordsInText(songLetraCifra, songTom, newKey);
                                                                setSongLetraCifra(transposed);
                                                                addToast(`Cifra transposta de ${songTom} para ${newKey}!`, "info");
                                                            }
                                                            setSongTom(newKey);
                                                        }}
                                                        className="text-[11px] font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 outline-none text-indigo-900 dark:text-indigo-300"
                                                    >
                                                        {ALL_MUSICAL_KEYS.map(k => (
                                                            <option key={k} value={k}>Mudar tom para {k}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                            </div>

                                            <textarea
                                                className="w-full h-84 text-xs bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-mono rounded-xl p-4 resize-y leading-relaxed outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                                                value={songLetraCifra}
                                                onChange={(e) => setSongLetraCifra(e.target.value)}
                                                placeholder={`[Intro]\nG   D/F#   Em7   C9\n\nInsira ou cole a cifra real da canção aqui, ou clique em "Localizar Cifra Real" para buscar a letra e os acordes originais da música...`}
                                            />
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-100 dark:border-slate-800 pt-3">
                                            <div>
                                                <label className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-1">Mídias e Anexos Digitais</label>
                                                <div className="flex gap-2">
                                                    <input className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-xl p-2 flex-1 outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500" placeholder="Ex: Cifra PDF, Video YouTube" value={newArgNome} onChange={e=>setNewArgNome(e.target.value)} />
                                                    <input className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-xl p-2 flex-1 outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500" placeholder="Ex: URL do link" value={newArgUrl} onChange={e=>setNewArgUrl(e.target.value)} />
                                                    <button 
                                                        type="button" 
                                                        className="text-xs bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 px-3 py-1.5 font-bold rounded-xl cursor-pointer transition-colors"
                                                        onClick={() => {
                                                            if (!newArgNome || !newArgUrl) return addToast("Preencha nome e link", "warning");
                                                            setSongArquivos([...songArquivos, { nome: newArgNome, url: newArgUrl }]);
                                                            setNewArgNome(''); setNewArgUrl('');
                                                        }}
                                                    >
                                                        Anexar
                                                    </button>
                                                </div>
                                                <div className="space-y-1 mt-2">
                                                    {songArquivos.map((a, i) => (
                                                        <div key={i} className="flex justify-between items-center text-[11px] bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-lg">
                                                            <span className="font-semibold text-slate-700 dark:text-slate-200">{a.nome}</span>
                                                            <button type="button" onClick={() => setDeleteConfirmInfo({ type: 'anexo_musica', id: 'anexo', anexoI: i })} className="text-rose-600 dark:text-rose-400 font-bold hover:underline cursor-pointer">Remover</button>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex gap-2 justify-end border-t border-slate-100 dark:border-slate-800 pt-3">
                                            <button onClick={() => setShowAddSong(false)} className="text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-4 py-2 rounded-xl transition-colors cursor-pointer">Cancelar</button>
                                            <button onClick={handleSaveSong} className="text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 px-5 py-2 rounded-xl shadow-xs transition-colors cursor-pointer">Salvar Música</button>
                                        </div>
                                    </div>
                                )}

                                {/* Songs Catalogue */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {filteredSongs.map(s => (
                                        <div key={s.id} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors">
                                            <div className="flex justify-between items-start gap-2">
                                                <div>
                                                    <h5 className="font-bold text-base text-slate-900 dark:text-white leading-tight">{s.titulo}</h5>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold mt-0.5">Artista: {s.artista || 'Consagrado'}</p>
                                                    <div className="flex flex-wrap items-center gap-1.5 mt-3">
                                                        <span className="text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 uppercase px-2 py-0.5 rounded-md border border-indigo-100 dark:border-indigo-900/50">Tom: {s.tom || 'G'}</span>
                                                        {s.bpm && <span className="text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-md border border-emerald-100 dark:border-emerald-900/50 tabular-nums">{s.bpm} BPM</span>}
                                                        {s.ritmo && <span className="text-[10px] font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded-md border border-amber-100 dark:border-amber-900/50">{s.ritmo}</span>}
                                                        
                                                        {/* Seletor de Pasta direto na listagem */}
                                                        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-md px-2 py-0.5 transition-colors" title="Mudar pasta de repertório desta música">
                                                            <Folder size={11} className="text-indigo-600 dark:text-indigo-400" />
                                                            <select
                                                                value={s.pasta || 'Sem pasta'}
                                                                onChange={(e) => handleChangeSongPasta(s.id, e.target.value)}
                                                                className="text-[10px] font-bold text-slate-800 dark:text-slate-200 bg-transparent border-none outline-none cursor-pointer"
                                                            >
                                                                {pastasRepertorio.map(p => (
                                                                    <option key={p} value={p} className="dark:bg-slate-900">{p}</option>
                                                                ))}
                                                                <option value="Sem pasta" className="dark:bg-slate-900">Sem pasta</option>
                                                            </select>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="flex gap-1 items-center shrink-0">
                                                    <button 
                                                        type="button"
                                                        onClick={() => handleImprimirCifra(s)} 
                                                        className="text-slate-700 dark:text-slate-200 hover:text-indigo-700 dark:hover:text-indigo-300 p-1.5 bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 border border-slate-200 dark:border-slate-700 hover:border-indigo-200 dark:hover:border-indigo-800 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                                                        title="Imprimir ou Gerar PDF da Cifra"
                                                    >
                                                        <Printer size={13} className="text-indigo-600 dark:text-indigo-400" />
                                                        <span className="hidden sm:inline text-[10px] font-bold uppercase">Imprimir / PDF</span>
                                                    </button>
                                                    <button onClick={() => setViewChordsSongId(viewChordsSongId === s.id ? null : s.id)} className="text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 px-2.5 py-1.5 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-100 dark:border-indigo-900/50 rounded-lg text-xs font-bold cursor-pointer transition-colors">
                                                        {viewChordsSongId === s.id ? 'Fechar Cifras' : 'Ver Cifras'}
                                                    </button>
                                                    <button onClick={() => handleEditSong(s)} className="text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 p-1.5 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-950/40 cursor-pointer transition-colors" title="Editar Canção"><Edit size={14}/></button>
                                                    <button onClick={() => handleDeleteSong(s.id)} className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer transition-colors" title="Excluir Canção"><Trash2 size={14}/></button>
                                                </div>
                                            </div>

                                            {/* Files in catalogue */}
                                            {s.arquivos && s.arquivos.length > 0 && (
                                                <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-3 text-[11px]">
                                                    <span className="font-bold text-slate-500 dark:text-slate-400">Mídias:</span>
                                                    {s.arquivos.map((a: any, i: number) => (
                                                        <a key={i} href={a.url} target="_blank" rel="noreferrer" className="text-indigo-600 dark:text-indigo-400 hover:underline font-bold flex items-center gap-1">
                                                            🔗 {a.nome}
                                                        </a>
                                                    ))}
                                                </div>
                                            )}

                                            {/* Stylized Chords Visualizer box with Real-Time Transposition and Font Size controls */}
                                            {viewChordsSongId === s.id && (() => {
                                                const originalKey = s.tom || 'G';
                                                const currentKey = songKeyMap[s.id] || (songTransposeMap[s.id] !== undefined ? transposeNote(originalKey, songTransposeMap[s.id]) : originalKey);
                                                const semitones = calculateSemitonesBetweenKeys(originalKey, currentKey);
                                                const fontSize = songFontSizeMap[s.id] || 12;
                                                const transposedText = transposeChordSheet(s.letra_cifra || '', semitones, currentKey);

                                                return (
                                                    <div className="mt-4 pt-4 space-y-3 bg-slate-50/90 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
                                                        {/* Barra de Ajustes em Tempo Real da Cifra */}
                                                        <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 rounded-xl">
                                                            {/* Transposição de Tom */}
                                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                                <span className="text-[10px] font-bold uppercase text-indigo-700 dark:text-indigo-400 flex items-center gap-1">
                                                                    <Music size={12} /> Tom:
                                                                </span>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        const nextKey = transposeKey(currentKey, -1);
                                                                        setSongKeyMap(prev => ({ ...prev, [s.id]: nextKey }));
                                                                    }}
                                                                    className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold px-2 py-0.5 rounded-md text-xs transition active:scale-95 cursor-pointer"
                                                                    title="Baixar 1 semitom (-1)"
                                                                >
                                                                    -1
                                                                </button>
                                                                <div className="flex items-center gap-1 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800/60 text-indigo-900 dark:text-indigo-200 px-2 py-0.5 rounded-md font-black text-xs">
                                                                    <span>{currentKey}</span>
                                                                    {semitones !== 0 && (
                                                                        <span className="text-[9px] text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/70 px-1 rounded font-mono tabular-nums">
                                                                            ({semitones > 0 ? `+${semitones}` : semitones}st)
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        const nextKey = transposeKey(currentKey, +1);
                                                                        setSongKeyMap(prev => ({ ...prev, [s.id]: nextKey }));
                                                                    }}
                                                                    className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold px-2 py-0.5 rounded-md text-xs transition active:scale-95 cursor-pointer"
                                                                    title="Subir 1 semitom (+1)"
                                                                >
                                                                    +1
                                                                </button>
                                                                <select
                                                                    value={currentKey}
                                                                    onChange={(e) => {
                                                                        const targetKey = e.target.value;
                                                                        setSongKeyMap(prev => ({ ...prev, [s.id]: targetKey }));
                                                                    }}
                                                                    className="text-[11px] font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-1.5 py-0.5 text-slate-800 dark:text-slate-200 outline-none cursor-pointer"
                                                                    title="Mudar tom direto (Tons Maiores e Menores)"
                                                                >
                                                                    {MUSICAL_KEY_GROUPS.map(group => (
                                                                        <optgroup key={group.label} label={group.label}>
                                                                            {group.keys.map(k => (
                                                                                <option key={k} value={k}>{k}</option>
                                                                            ))}
                                                                        </optgroup>
                                                                    ))}
                                                                </select>
                                                                {currentKey !== originalKey && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => {
                                                                            setSongKeyMap(prev => {
                                                                                const next = { ...prev };
                                                                                delete next[s.id];
                                                                                return next;
                                                                            });
                                                                            setSongTransposeMap(prev => ({ ...prev, [s.id]: 0 }));
                                                                        }}
                                                                        className="text-[10px] text-rose-600 dark:text-rose-400 font-bold hover:underline ml-1 cursor-pointer"
                                                                    >
                                                                        Resetar
                                                                    </button>
                                                                )}
                                                            </div>

                                                            {/* Seletor de Tamanho da Fonte */}
                                                            <div className="flex items-center gap-1.5">
                                                                <span className="text-[10px] font-bold uppercase text-indigo-700 dark:text-indigo-400 flex items-center gap-1">
                                                                    <TypeIcon size={12} /> Fonte:
                                                                </span>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setSongFontSizeMap(prev => ({ ...prev, [s.id]: Math.max(9, fontSize - 1) }))}
                                                                    className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold px-2 py-0.5 rounded-md text-xs transition active:scale-95 cursor-pointer"
                                                                    title="Diminuir fonte"
                                                                >
                                                                    A-
                                                                </button>
                                                                <span className="font-mono font-bold text-xs text-slate-700 dark:text-slate-300 px-1 tabular-nums">
                                                                    {fontSize}px
                                                                </span>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setSongFontSizeMap(prev => ({ ...prev, [s.id]: Math.min(20, fontSize + 1) }))}
                                                                    className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold px-2 py-0.5 rounded-md text-xs transition active:scale-95 cursor-pointer"
                                                                    title="Aumentar fonte"
                                                                >
                                                                    A+
                                                                </button>
                                                                <div className="flex gap-1 ml-1">
                                                                    {[10, 12, 14, 16].map(sz => (
                                                                        <button
                                                                            key={sz}
                                                                            type="button"
                                                                            onClick={() => setSongFontSizeMap(prev => ({ ...prev, [s.id]: sz }))}
                                                                            className={`text-[10px] px-1.5 py-0.5 rounded-md font-bold transition-colors cursor-pointer tabular-nums ${fontSize === sz ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}
                                                                        >
                                                                            {sz}
                                                                        </button>
                                                                    ))}
                                                                </div>
                                                            </div>

                                                            {/* Ações de Impressão e Cópia */}
                                                            <div className="flex items-center gap-1.5">
                                                                <button 
                                                                    type="button"
                                                                    onClick={() => handleImprimirCifra(s, semitones, fontSize)}
                                                                    className="text-[10px] font-bold text-white bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-2xs transition active:scale-95 cursor-pointer"
                                                                    title="Imprimir ou Gerar PDF com o tom e fonte selecionados"
                                                                >
                                                                    <Printer size={12}/>
                                                                    Imprimir / PDF
                                                                </button>
                                                                <button 
                                                                    type="button"
                                                                    onClick={async () => {
                                                                        await copyToClipboard(transposedText);
                                                                        addToast(`Cifras em Tom de ${currentKey} copiadas!`, "success");
                                                                    }} 
                                                                    className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                                                                    title="Copiar cifra transposta"
                                                                >
                                                                    <Copy size={11}/>
                                                                    Copiar
                                                                </button>
                                                            </div>
                                                        </div>

                                                        {/* Pré-visualização da Cifra com Acordes Transpostos */}
                                                        <div 
                                                            className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 font-mono p-4 rounded-xl max-h-[380px] overflow-y-auto whitespace-pre select-text custom-scrollbar"
                                                        >
                                                            <CifraVisualizer 
                                                                cifraText={transposedText} 
                                                                fontSize={fontSize} 
                                                                stageMode={false} 
                                                            />
                                                        </div>
                                                    </div>
                                                );
                                            })()}
                                        </div>
                                    ))}
                                    {filteredSongs.length === 0 && <p className="text-slate-400 dark:text-slate-500 font-medium italic text-sm py-4">Nenhuma música cadastrada no repertório.</p>}
                                </div>
                            </div>
                        )}

                        {/* 3. LANÇAMENTO EQUIPE / MEDICOS */}
                        {subTab === 'musicos' && (
                            <div className="space-y-4">
                                <div className="flex flex-wrap gap-3 justify-between items-center">
                                    <div>
                                        <h4 className="font-bold text-lg text-slate-900 dark:text-white">Equipe de Levitas (Músicos e Cantores)</h4>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">Adicione equipe e vincule especialidades musicais aos perfis de membros</p>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <button 
                                            onClick={exportarEquipePDF} 
                                            className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 rounded-xl px-4 py-2 transition-colors cursor-pointer"
                                        >
                                            <Printer size={14}/> Imprimir Ficha da Equipe
                                        </button>
                                        <Button onClick={() => { setEditingMusicianId(null); setMusicianMembroId(''); setMusicianInstrumentos(''); setMusicianDisponibilidade('Livre todos os cultos'); setMusicianStatus('Ativo'); setShowAddMusician(true); }} variant="primary">
                                            <Plus size={16}/> Cadastrar Integrante
                                        </Button>
                                    </div>
                                </div>

                                {/* Form Overlay for Musician */}
                                {showAddMusician && (
                                    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-indigo-200/80 dark:border-indigo-900/60 shadow-sm mt-2 space-y-4">
                                        <h5 className="font-bold text-indigo-700 dark:text-indigo-400 uppercase tracking-wider text-sm">{editingMusicianId ? 'Editar Integrante' : 'Novo Integrante'}</h5>
                                        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                                            <FormSelect 
                                                label="Selecione o Membro da Igreja" 
                                                value={musicianMembroId} 
                                                onChange={setMusicianMembroId} 
                                                options={[
                                                    { label: "-- Escolha o Membro --", value: "" },
                                                    ...(db.membros || []).map((m: any) => ({ label: m.nome, value: m.id }))
                                                ]} 
                                            />
                                            <FormInput label="Instrumentos / Voz" value={musicianInstrumentos} onChange={setMusicianInstrumentos} placeholder="E.g., Teclado, Soprano, Violão" />
                                            <FormInput label="Disponibilidade / Notas" value={musicianDisponibilidade} onChange={setMusicianDisponibilidade} placeholder="E.g., Disponível domingos" />
                                            <FormSelect label="Status na Equipe" value={musicianStatus} onChange={setMusicianStatus} options={['Ativo','Em treinamento','Auxiliar','Inativo'].map(s=>({label:s,value:s}))} />
                                        </div>

                                        <div className="flex gap-2 justify-end border-t border-slate-100 dark:border-slate-800 pt-3">
                                            <button onClick={() => setShowAddMusician(false)} className="text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-4 py-2 rounded-xl transition-colors cursor-pointer">Cancelar</button>
                                            <button onClick={handleSaveMusician} className="text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 px-5 py-2 rounded-xl shadow-xs transition-colors cursor-pointer">Gravar Cadastro</button>
                                        </div>
                                    </div>
                                )}

                                {/* Musicians List Visualizer */}
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    {loadingMusicos ? (
                                        <p className="text-sm text-slate-500 dark:text-slate-400 italic">Carregando levitas...</p>
                                    ) : musicos.map(m => {
                                        const originalMembro = db.membros.find((mem: any) => mem.id === m.membro_id);
                                        return (
                                            <div key={m.id} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors flex items-start gap-3.5">
                                                <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-black text-base flex items-center justify-center border border-indigo-100 dark:border-indigo-900/50 shrink-0">
                                                    {originalMembro?.nome ? originalMembro.nome.substring(0,2).toUpperCase() : 'LV'}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <h5 className="font-bold text-slate-900 dark:text-white text-sm leading-tight truncate">{originalMembro?.nome || 'Membro do Portal'}</h5>
                                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">{originalMembro?.email || 'Nenhum e-mail cadastrado'}</p>
                                                    <p className="text-xs text-indigo-700 dark:text-indigo-400 font-bold mt-2 uppercase tracking-wide">🎤 {m.instrumentos || 'Sem instrumento'}</p>
                                                    
                                                    <div className="flex justify-between items-center mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                                                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${m.status === 'Ativo' ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300' : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'}`}>{m.status}</span>
                                                        <div className="flex gap-1">
                                                            <button onClick={() => { setEditingMusicianId(m.id); setMusicianMembroId(m.membro_id || ''); setMusicianInstrumentos(m.instrumentos || ''); setMusicianDisponibilidade(m.disponibilidade || ''); setMusicianStatus(m.status || 'Ativo'); setShowAddMusician(true); }} className="text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 p-1 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-950/40 cursor-pointer transition-colors"><Edit size={13}/></button>
                                                            <button onClick={() => handleDeleteMusician(m.id)} className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 p-1 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer transition-colors"><Trash2 size={13}/></button>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                    {musicos.length === 0 && <p className="text-slate-400 dark:text-slate-500 font-medium italic text-sm text-center py-6">Nenhum integrante cadastrado na equipe de louvor.</p>}
                                </div>
                            </div>
                        )}

                        {/* 4. REUNIÕES E ENSAIOS */}
                        {subTab === 'reunioes' && (
                            <div className="space-y-4">
                                <div className="flex flex-wrap gap-3 justify-between items-center">
                                    <div>
                                        <h4 className="font-bold text-lg text-slate-900 dark:text-white">Agendamento de Reuniões & Ensaios</h4>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">Agende ensaios rápidos e use os notificadores multicanais de envio direto</p>
                                    </div>
                                    <Button onClick={() => { setEditingRehearsalId(null); setRehearsalTitulo(''); setRehearsalData(getTodayDate()); setRehearsalHora('19:30'); setRehearsalLocal('Templo Sede'); setRehearsalPauta(''); setShowAddRehearsal(true); }} variant="primary">
                                        <Plus size={16}/> Marcar Ensaio/Reunião
                                    </Button>
                                </div>

                                {/* Form Overlay for Rehearsal */}
                                {showAddRehearsal && (
                                    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-indigo-200/80 dark:border-indigo-900/60 shadow-sm mt-2 space-y-4">
                                        <h5 className="font-bold text-indigo-700 dark:text-indigo-400 uppercase tracking-wider text-sm">{editingRehearsalId ? 'Editar Compromisso' : 'Agendar Compromisso'}</h5>
                                        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                                            <FormInput label="Compromisso / Título" value={rehearsalTitulo} onChange={setRehearsalTitulo} placeholder="E.g., Ensaio Geral Culto de Santa Ceia" />
                                            <FormInput label="Data" type="date" value={rehearsalData} onChange={setRehearsalData} />
                                            <FormInput label="Horário" value={rehearsalHora} onChange={setRehearsalHora} />
                                            <FormInput label="Local do Ensaio" value={rehearsalLocal} onChange={setRehearsalLocal} />
                                        </div>
                                        <FormInput label="Pauta de Estudo / Repertório para Ensaiar" value={rehearsalPauta} onChange={setRehearsalPauta} placeholder="Liste os hinos de ensaio e pautas pastorais aqui." />

                                        <div className="flex gap-2 justify-end border-t border-slate-100 dark:border-slate-800 pt-3">
                                            <button onClick={() => setShowAddRehearsal(false)} className="text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-4 py-2 rounded-xl transition-colors cursor-pointer">Cancelar</button>
                                            <button onClick={handleSaveRehearsal} className="text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 px-5 py-2 rounded-xl shadow-xs transition-colors cursor-pointer">Agendar</button>
                                        </div>
                                    </div>
                                )}

                                {/* Scheduled Rehearsals List with Action Triggers */}
                                <div className="space-y-3">
                                    {loadingReunioes ? (
                                        <p className="text-sm text-slate-500 dark:text-slate-400 italic">Carregando agendamentos...</p>
                                    ) : reunioes.map(r => {
                                        const parsedDate = r.data ? r.data.split('-').reverse().join('/') : '-';
                                        return (
                                            <div key={r.id} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors">
                                                <div className="flex-1 space-y-2">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 border border-violet-200/80 dark:border-violet-800/60 text-xs font-bold px-2.5 py-1 rounded-lg uppercase tracking-wider tabular-nums">📅 {parsedDate} - {r.hora}h</span>
                                                        <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Local: <strong className="text-slate-800 dark:text-slate-200">{r.local}</strong></span>
                                                    </div>
                                                    <h5 className="font-bold text-base text-slate-900 dark:text-white leading-tight">{r.titulo}</h5>
                                                    <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200/80 dark:border-slate-700/80 font-medium">📝 Canções / Pauta: {r.pauta || 'Não definida.'}</p>
                                                    {r.notificadoPortal && (
                                                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800/60 px-2.5 py-0.5 rounded-md">✓ NOTIFICADO NO PORTAL</span>
                                                    )}
                                                </div>

                                                {/* Action Buttons for multi-channel notification */}
                                                <div className="flex flex-col gap-2 w-full md:w-auto">
                                                    <div className="flex gap-1 justify-end">
                                                        <button onClick={() => { setEditingRehearsalId(r.id); setRehearsalTitulo(r.titulo || ''); setRehearsalData(r.data || getTodayDate()); setRehearsalHora(r.hora || '19:30'); setRehearsalLocal(r.local || 'Templo Sede'); setRehearsalPauta(r.pauta || ''); setShowAddRehearsal(true); }} className="text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 p-1.5 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-950/40 cursor-pointer transition-colors"><Edit size={16}/></button>
                                                        <button onClick={() => handleDeleteRehearsal(r.id)} className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer transition-colors"><Trash2 size={16}/></button>
                                                    </div>
                                                    <div className="flex flex-wrap gap-1.5 justify-end">
                                                        <button 
                                                            onClick={() => handleShareRehearsalWhatsApp(r)} 
                                                            className="text-[10px] uppercase font-bold bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300 px-3 py-2 rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
                                                        >
                                                            💬 WhatsApp
                                                        </button>
                                                        <button 
                                                            onClick={() => handleSendRehearsalEmail(r)} 
                                                            className="text-[10px] uppercase font-bold bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 border border-blue-200 dark:border-blue-800/60 text-blue-800 dark:text-blue-300 px-3 py-2 rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
                                                        >
                                                            ✉️ E-Mail Equipe
                                                        </button>
                                                        <button 
                                                            hidden={r.notificadoPortal}
                                                            onClick={() => handlePublishRehearsalToMural(r)} 
                                                            className="text-[10px] uppercase font-bold bg-indigo-600 text-white hover:bg-indigo-700 shadow-2xs px-3 py-2 rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
                                                        >
                                                            🔔 Notificar Portal
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                    {reunioes.length === 0 && <p className="text-slate-400 dark:text-slate-500 font-medium italic text-sm text-center py-6">Nenhum compromisso pendente ou ensaio programado.</p>}
                                </div>
                            </div>
                        )}
                    </div>
                )}
                
                {tab === 6 && (
                    <ModuleMidiaTab 
                        subTabMedia={subTabMedia} setSubTabMedia={setSubTabMedia}
                        mediaEquipe={mediaEquipe} loadingMediaEquipe={loadingMediaEquipe}
                        mediaEventos={mediaEventos} loadingMediaEventos={loadingMediaEventos}
                        mediaBiblioteca={mediaBiblioteca} loadingMediaBiblioteca={loadingMediaBiblioteca}
                        mediaEquipamentos={mediaEquipamentos} loadingMediaEquipamentos={loadingMediaEquipamentos}
                    />
                )}

                {showNewFolderModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
                        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 w-full max-w-md shadow-2xl border border-slate-200/80 dark:border-slate-800 animate-entrance">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/50 flex items-center justify-center shrink-0">
                                    <FolderPlus size={20} />
                                </div>
                                <div>
                                    <h3 className="text-base font-bold text-slate-900 dark:text-white">Nova Pasta de Repertório</h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">Organize cifras por ocasião ou culto (ex: Domingo, Casamento, Vigília)</p>
                                </div>
                            </div>
                            <div className="space-y-4">
                                <div>
                                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">Nome da Pasta</label>
                                    <input
                                        type="text"
                                        autoFocus
                                        placeholder="Ex: Casamento, Domingo Noite, Vigília..."
                                        value={newFolderName}
                                        onChange={(e) => setNewFolderName(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') handleCreateFolder(newFolderName);
                                        }}
                                        className="w-full text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500"
                                    />
                                </div>
                                <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                                    <button
                                        type="button"
                                        onClick={() => { setShowNewFolderModal(false); setNewFolderName(''); }}
                                        className="text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-4 py-2 rounded-xl transition-colors cursor-pointer"
                                    >
                                        Cancelar
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleCreateFolder(newFolderName)}
                                        className="text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 px-5 py-2 rounded-xl shadow-xs transition-colors cursor-pointer"
                                    >
                                        Criar Pasta
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
                
                {deleteConfirmInfo && (
                    <ConfirmModal
                        isOpen={!!deleteConfirmInfo}
                        onClose={() => setDeleteConfirmInfo(null)}
                        title={
                            deleteConfirmInfo.type === 'musica' ? 'Remover Música' :
                            deleteConfirmInfo.type === 'escala' ? 'Excluir Escala' :
                            deleteConfirmInfo.type === 'musico' ? 'Remover Músico' :
                            deleteConfirmInfo.type === 'ensaio' ? 'Remover Compromisso' :
                            deleteConfirmInfo.type === 'membro' ? 'Remover Membro' :
                            'Excluir Anexo'
                        }
                        message={
                            deleteConfirmInfo.type === 'musica' ? 'Deseja realmente remover esta música do repertório?' :
                            deleteConfirmInfo.type === 'escala' ? 'Deseja realmente remover esta escala do histórico?' :
                            deleteConfirmInfo.type === 'musico' ? 'Deseja realmente remover este músico da equipe?' :
                            deleteConfirmInfo.type === 'ensaio' ? 'Deseja realmente deletar este ensaio/reunião?' :
                            deleteConfirmInfo.type === 'membro' ? 'Deseja realmente remover este membro do ministério?' :
                            'Deseja realmente remover este anexo?'
                        }
                        onConfirm={handleExecuteDelete}
                        onCancel={() => setDeleteConfirmInfo(null)}
                    />
                )}

            </div>
        </div>
    );
};


export default ModuleMinisterios;
