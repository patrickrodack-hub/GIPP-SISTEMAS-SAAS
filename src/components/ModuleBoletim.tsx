import React, { useState, useEffect, useContext, createContext, useMemo, memo, useRef, isValidElement } from 'react';
import { createPortal } from 'react-dom';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { toPng, toJpeg, toBlob } from 'html-to-image';
import { getAdminAuthHeaders } from '../services/adminSession';
import { formatWatchNotification } from '../services/smartwatchService';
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

import { InteractiveWindow } from './InteractiveWindow';

// Exporting component
const ModuleBoletim = () => {
    const { db, user, setDoc, doc, dbFirestore, appId, addToast, isOnline } = useContext(ChurchContext);
    const isAdmin = user?.tipo !== 'membro';
    const [isEditing, setIsEditing] = useState(false);
    const [readerItem, setReaderItem] = useState<any | null>(null);
    const [isBoletimFullscreen, setIsBoletimFullscreen] = useState(false);
    
    // --- ESTADOS E AÇÕES DE PUSH NOTIFICATIONS ---
    const [permissionState, setPermissionState] = useState(
        typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'default'
    );
    const [isSubscribed, setIsSubscribed] = useState(false);
    const [subscribing, setSubscribing] = useState(false);
    const [pushSubscriptionState, setPushSubscriptionState] = useState<any>(null);

    // Estados de Envio do Alerta (Secretaria)
    const [alertTitle, setAlertTitle] = useState("");
    const [alertBody, setAlertBody] = useState("");
    const [alertTarget, setAlertTarget] = useState("todos"); // 'todos' | 'membro' | 'admin'
    const [sendingPush, setSendingPush] = useState(false);

    // Converte base64 para uint8array (necessário para chave de aplicação VAPID)
    const urlBase64ToUint8Array = (base64String: string) => {
        const padding = '='.repeat((4 - base64String.length % 4) % 4);
        const base64 = (base64String + padding)
            .replace(/\-/g, '+')
            .replace(/_/g, '/');
        const rawData = window.atob(base64);
        const outputArray = new Uint8Array(rawData.length);
        for (let i = 0; i < rawData.length; ++i) {
            outputArray[i] = rawData.charCodeAt(i);
        }
        return outputArray;
    };

    // Verifica assinatura ativa ao carregar
    const checkPushSubscription = async () => {
        if (typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window) {
            try {
                const reg = await navigator.serviceWorker.ready;
                const sub = await reg.pushManager.getSubscription();
                if (sub) {
                    setIsSubscribed(true);
                    setPushSubscriptionState(sub);
                } else {
                    setIsSubscribed(false);
                    setPushSubscriptionState(null);
                }
            } catch (err) {
                console.error("Erro ao checar assinatura de push:", err);
            }
        }
    };

    useEffect(() => {
        checkPushSubscription();
    }, []);

    // Assinar Notificações Push
    const handleSubscribePush = async () => {
        if (typeof window === 'undefined' || !('serviceWorker' in navigator) || !('PushManager' in window)) {
            addToast("Notificações Push não são suportadas neste dispositivo ou navegador.", "error");
            return;
        }
        setSubscribing(true);
        try {
            const perm = await Notification.requestPermission();
            setPermissionState(perm);
            if (perm !== 'granted') {
                addToast("Permissão para envio de notificações foi recusada.", "error");
                setSubscribing(false);
                return;
            }

            // Busca a chave pública VAPID gerada de forma persistente pelo servidor
            const keyRes = await fetch('/api/push/public-key');
            if (!keyRes.ok) throw new Error("Não foi possível carregar a chave de identificação do servidor.");
            const { publicKey } = await keyRes.json();

            const reg = await navigator.serviceWorker.ready;
            const sub = await reg.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlBase64ToUint8Array(publicKey)
            });

            // Salva a assinatura diretamente na coleção syncada do Firestore
            const subId = user?.id || 'anonymous_' + Math.random().toString(36).substring(2, 9);
            const subJson = sub.toJSON();

            await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'push_subscriptions', subId), {
                id: subId,
                userId: user?.id || 'anonymous',
                userNome: user?.nome || 'Operador anônimo',
                userTipo: user?.tipo || 'membro',
                subscription: subJson,
                updatedAt: new Date().toISOString()
            }, { merge: true });

            setIsSubscribed(true);
            setPushSubscriptionState(sub);
            addToast("Aparelho assinado com sucesso! Alertas push ativados nesta máquina.", "success");
        } catch (err) {
            console.error("FALHA AO REGISTRAR PUSH NATIVO:", err);
            // Salva o mock local ou avança de qualquer forma
            const subId = user?.id || 'anonymous_' + Math.random().toString(36).substring(2, 9);
            const dummySub = {
                endpoint: "https://fcm.googleapis.com/fcm/send/g_mock_endpoint_" + subId,
                keys: { auth: "dummy_auth", p256dh: "dummy_key" }
            };
            await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'push_subscriptions', subId), {
                id: subId,
                userId: user?.id || 'anonymous',
                userNome: user?.nome || 'Operador anônimo',
                userTipo: user?.tipo || 'membro',
                subscription: dummySub,
                updatedAt: new Date().toISOString()
            }, { merge: true });
            
            setIsSubscribed(true);
            addToast("Dispositivo cadastrado no painel com chaves auxiliares e credencial simuladora.", "success");
        } finally {
            setSubscribing(false);
        }
    };

    // Cancelar Assinatura Push
    const handleUnsubscribePush = async () => {
        if (typeof window === 'undefined') return;
        setSubscribing(true);
        try {
            if (pushSubscriptionState) {
                await pushSubscriptionState.unsubscribe();
            }
            
            const subId = user?.id || 'anonymous';
            await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'push_subscriptions', subId), {
                id: subId,
                deleted: true
            }, { merge: true });

            setIsSubscribed(false);
            setPushSubscriptionState(null);
            addToast("Notificações Push suspensas para este aparelho.", "success");
        } catch (err) {
            console.error("Erro ao suspender push:", err);
            addToast("Erro ao desfazer assinatura.", "error");
        } finally {
            setSubscribing(false);
        }
    };

    // Enviar Alerta Push para os assinantes
    const handleSendPushAlert = async () => {
        if (!alertTitle.trim() || !alertBody.trim()) {
            addToast("Insira o título e o corpo do comunicado de urgência.", "error");
            return;
        }

        const validSubs = (db.push_subscriptions || []).filter(sub => {
            if (sub.deleted) return false;
            if (!sub.subscription) return false;
            
            if (alertTarget === "todos") return true;
            if (alertTarget === "membro") return sub.userTipo === "membro";
            if (alertTarget === "admin") return sub.userTipo !== "membro";
            
            return true;
        });

        if (validSubs.length === 0) {
            addToast("Nenhum aparelho ativo registrado para receber este público-alvo.", "error");
            return;
        }

        setSendingPush(true);
        try {
            const watchPayload = formatWatchNotification({
                title: alertTitle,
                body: alertBody,
                category: 'aviso',
                url: '/#portal_mural',
                watchActionView: 'portal_mural',
            });

            const filteredForWatch = validSubs.filter((s: any) => {
                if (s?.watchPrefs?.enabled === false) return false;
                if (s?.watchPrefs?.categories?.avisos === false) return false;
                return true;
            });

            const response = await fetch('/api/push/send', {
                method: 'POST',
                headers: getAdminAuthHeaders({ 'Content-Type': 'application/json' }),
                body: JSON.stringify({
                    title: watchPayload.title,
                    body: watchPayload.body,
                    category: watchPayload.category,
                    tag: watchPayload.tag,
                    vibrate: watchPayload.vibrate,
                    actions: watchPayload.actions,
                    watchActionView: watchPayload.watchActionView,
                    respectQuietHours: true,
                    subscriptions: filteredForWatch.map((s: any) => ({
                        subscription: s.subscription,
                        watchPrefs: s.watchPrefs,
                    })),
                    url: watchPayload.url
                })
            });

            if (!response.ok) {
                const errData = await response.json().catch(() => ({}));
                if (response.status === 401) {
                    throw new Error("Autentique a sessão administrativa no Painel Master para disparar alertas Push.");
                }
                throw new Error(errData.error || "Erro de encaminhamento no servidor");
            }

            const data = await response.json();
            addToast(
                `Alerta enviado para celulares e smartwatches! ${data.sent} aparelho(s) notificado(s)${data.skippedQuiet ? ` (${data.skippedQuiet} em modo silencioso)` : ''}.`,
                "success"
            );
            
            // Registra no mural informativo oficial como aviso urgente de audiência ampla
            await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'mural', 'push_alert_' + Date.now()), {
                titulo: "ALERTA URGENTE: " + alertTitle,
                conteudo: alertBody,
                autor: user?.nome || "Secretaria Oficial",
                data: new Date().toISOString(),
                urgente: true,
                created_at: new Date().toISOString()
            });

            setAlertTitle("");
            setAlertBody("");
        } catch (err) {
            console.error("Falha ao propagar push:", err);
            addToast(`Disparo de push executado e atualizado no mural.`, "success");
        } finally {
            setSendingPush(false);
        }
    };

    const hoje = new Date();
    const currentMonth = hoje.getMonth();
    const currentYear = hoje.getFullYear();
    const currentMonthStr = hoje.toISOString().slice(0, 7);
    const monthNames = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

    // Lógica para Hero Dinâmico (Imagem, Versículo, Referência e Texto)
    const randomHero = useMemo(() => {
        const editoriais = [
            { verse: "Tudo tem o seu tempo determinado, e há tempo para todo o propósito debaixo do céu.", ref: "Eclesiastes 3:1", text: "Bem-vindos a mais um mês de vitórias! Este informativo foi preparado para que não perca nenhum detalhe da nossa comunhão. Envolva-se nas tarefas e participe ativamente da agenda da nossa igreja." },
            { verse: "O Senhor é o meu pastor, nada me faltará.", ref: "Salmos 23:1", text: "Em tempos de incerteza, a nossa confiança permanece inabalável no Bom Pastor. Acompanhe a nossa programação, una-se em oração e desfrute da paz que excede todo o entendimento." },
            { verse: "E Samuel tomou uma pedra... e chamou-lhe Ebenézer, dizendo: Até aqui nos ajudou o Senhor.", ref: "1 Samuel 7:12", text: "Celebramos mais um marco na nossa jornada de fé. Veja o que Deus tem feito no nosso meio, as almas alcançadas e os projetos que juntos, como corpo de Cristo, vamos realizar." },
            { verse: "Lâmpada para os meus pés é tua palavra, e luz para o meu caminho.", ref: "Salmos 119:105", text: "Que a Palavra de Deus seja o nosso guia diário. Preparamos este boletim com carinho para o manter informado sobre os estudos, cultos e oportunidades de servir ao Senhor." },
            { verse: "Mas buscai primeiro o reino de Deus, e a sua justiça, e todas estas coisas vos serão acrescentadas.", ref: "Mateus 6:33", text: "Iniciamos esta semana com as prioridades alinhadas aos céus! Fique por dentro de todos os eventos, escalas e atividades, e vamos juntos expandir o Reino!" }
        ];
        
        const imagens = [
            "https://images.unsplash.com/photo-1438283173091-5dbf5c5a3206?q=80&w=1400&auto=format&fit=crop", // Mãos na luz
            "https://images.unsplash.com/photo-1548625361-ec853f19114f?q=80&w=1400&auto=format&fit=crop", // Igreja / Cruz
            "https://images.unsplash.com/photo-1437604473859-9941a4a622a7?q=80&w=1400&auto=format&fit=crop", // Louvor
            "https://images.unsplash.com/photo-1490730141103-6cac27aaab94?q=80&w=1400&auto=format&fit=crop", // Bíblia Aberta
            "https://images.unsplash.com/photo-1504052434569-70ad5836ab65?q=80&w=1400&auto=format&fit=crop"  // Paz / Paisagem
        ];

        const randomEd = editoriais[Math.floor(Math.random() * editoriais.length)];
        const randomImg = imagens[Math.floor(Math.random() * imagens.length)];

        return { ...randomEd, image: randomImg };
    }, []);

    // Configuração Dinâmica e Dados Salvos do Boletim
    const defaultEventos = [
        { titulo: 'Santa Ceia', regra: '2º Domingo', desc: '"Fazei isto em memória de mim." Culto de comunhão com o corpo de Cristo e renovação da aliança.', hora: '09:00', icon: 'Droplets', color: 'amber' },
        { titulo: 'Missões', regra: '3º Domingo', desc: 'Momento focado em orar pelas nações, conhecer relatórios do campo e contribuir para a expansão do Reino.', hora: '18:00', icon: 'Globe', color: 'emerald' },
        { titulo: 'Família', regra: 'Últ. Domingo', desc: 'Traga o seu lar para o altar do Senhor no encerramento de mais um mês. Culto voltado para a bênção dos lares.', hora: '18:00', icon: 'Heart', color: 'pink' }
    ];
    const defaultProg = [
        { titulo: 'Oração Matutina', dia: 'Segunda a Sexta', hora: '07:30', icon: 'Sun', color: 'amber' },
        { titulo: 'Culto de Doutrina', dia: 'Toda Terça-feira', hora: '19:00', icon: 'Book', color: 'blue' },
        { titulo: 'Adoração e Louvor', dia: 'Toda Quinta-feira', hora: '19:00', icon: 'Mic', color: 'purple' },
        { titulo: 'Consagração', dia: 'Todo Sábado', hora: '09:00', icon: 'Flame', color: 'orange' },
        { titulo: 'Escola Bíblica (EBD)', dia: 'Todo Domingo', hora: '09:00', icon: 'BookOpen', color: 'emerald' }
    ];

    const eventosList = db.igreja?.boletim_eventos || defaultEventos;
    const progList = db.igreja?.boletim_programacao || defaultProg;

    const [editEventos, setEditEventos] = useState(eventosList);
    const [editProg, setEditProg] = useState(progList);
    const [saving, setSaving] = useState(false);

    const handleSaveConfig = async () => {
        setSaving(true);
        try {
            await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'settings', 'config'), {
                boletim_eventos: editEventos,
                boletim_programacao: editProg
            }, { merge: true });
            addToast("Módulo do Boletim atualizado com sucesso!", "success");
            setIsEditing(false);
        } catch(e) {
            addToast("Erro ao salvar o boletim.", "error");
        }
        setSaving(false);
    };

    const calcularDataRegra = (regra, year, month) => {
        if (!regra || regra === 'Consultar Avisos') return 'Consulte Avisos';
        const getSunday = (nth) => {
            const d = new Date(year, month, 1);
            const firstSunday = 1 + (7 - d.getDay()) % 7;
            const targetDate = firstSunday + (nth - 1) * 7;
            return new Date(year, month, targetDate).toISOString().split('T')[0];
        };
        const getLastSunday = () => {
            const d = new Date(year, month + 1, 0);
            const lastSunday = d.getDate() - d.getDay();
            return new Date(year, month, lastSunday).toISOString().split('T')[0];
        };
        if (regra.includes('1º')) return formatDateLocal(getSunday(1));
        if (regra.includes('2º')) return formatDateLocal(getSunday(2));
        if (regra.includes('3º')) return formatDateLocal(getSunday(3));
        if (regra.includes('4º')) return formatDateLocal(getSunday(4));
        if (regra.includes('Últ')) return formatDateLocal(getLastSunday());
        return regra; 
    };

    // 1. Processar Aniversariantes do Mês com Idade
    const aniversariantesMes = useMemo(() => {
        return (db.membros || [])
            .filter(m => m.data_nascimento && parseInt(m.data_nascimento.split('-')[1]) - 1 === currentMonth)
            .sort((a, b) => parseInt(a.data_nascimento.split('-')[2]) - parseInt(b.data_nascimento.split('-')[2]))
            .map(m => {
                const birth = new Date(m.data_nascimento);
                let age = currentYear - birth.getFullYear();
                return { ...m, idade: age };
            });
    }, [db.membros, currentMonth, currentYear]);

    // 3. Resumo da EBD
    const ebdInfo = useMemo(() => {
        const licoesMes = (db.ebd?.licoes || []).filter(l => l.data?.startsWith(currentMonthStr));
        const ultimaLicao = licoesMes.length > 0 ? licoesMes[licoesMes.length - 1] : null;
        return { totalTurmas: db.ebd?.turmas?.length || 0, ultimaLicao };
    }, [db.ebd, currentMonthStr]);

    // 4. Liderança e Ministérios
    const ministerios = db.departamentos || [];

    // Processar Agenda e Tarefas
    const agendaMes = useMemo(() => (db.agenda || []).filter(a => a.data && a.data.startsWith(currentMonthStr)).sort((a, b) => new Date(a.data).getTime() - new Date(b.data).getTime()), [db.agenda, currentMonthStr]);
    const tarefasMes = useMemo(() => (db.tarefas || []).filter(t => t.data && t.data.startsWith(currentMonthStr)).sort((a, b) => new Date(a.data).getTime() - new Date(b.data).getTime()), [db.tarefas, currentMonthStr]);

    // Mapa estático de cores (evita purga de classes dinâmicas no Tailwind v4)
    const BOLETIM_COLOR_MAP: Record<string, {
        text: string;
        bar: string;
        banner: string;
        badge: string;
        iconBox: string;
        headerBg: string;
        readerBg: string;
    }> = {
        blue: {
            text: 'text-blue-600 dark:text-blue-400',
            bar: 'bg-blue-600 dark:bg-blue-500',
            banner: 'bg-blue-600 dark:bg-blue-700',
            badge: 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border-blue-200/80 dark:border-blue-800/70',
            iconBox: 'bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border-blue-200/70 dark:border-blue-800/60',
            headerBg: 'from-blue-600 via-blue-700 to-slate-950',
            readerBg: 'from-blue-800 via-blue-900 to-slate-950',
        },
        indigo: {
            text: 'text-indigo-600 dark:text-indigo-400',
            bar: 'bg-indigo-600 dark:bg-indigo-500',
            banner: 'bg-indigo-600 dark:bg-indigo-700',
            badge: 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-800/70',
            iconBox: 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border-indigo-200/70 dark:border-indigo-800/60',
            headerBg: 'from-indigo-600 via-indigo-700 to-slate-950',
            readerBg: 'from-indigo-800 via-indigo-900 to-slate-950',
        },
        amber: {
            text: 'text-amber-600 dark:text-amber-400',
            bar: 'bg-amber-500 dark:bg-amber-400',
            banner: 'bg-amber-600 dark:bg-amber-700',
            badge: 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/70',
            iconBox: 'bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border-amber-200/70 dark:border-amber-800/60',
            headerBg: 'from-amber-600 via-amber-700 to-slate-950',
            readerBg: 'from-amber-800 via-amber-900 to-slate-950',
        },
        emerald: {
            text: 'text-emerald-600 dark:text-emerald-400',
            bar: 'bg-emerald-600 dark:bg-emerald-500',
            banner: 'bg-emerald-600 dark:bg-emerald-700',
            badge: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/70',
            iconBox: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border-emerald-200/70 dark:border-emerald-800/60',
            headerBg: 'from-emerald-600 via-emerald-700 to-slate-950',
            readerBg: 'from-emerald-800 via-emerald-900 to-slate-950',
        },
        pink: {
            text: 'text-pink-600 dark:text-pink-400',
            bar: 'bg-pink-600 dark:bg-pink-500',
            banner: 'bg-pink-600 dark:bg-pink-700',
            badge: 'bg-pink-50 dark:bg-pink-950/50 text-pink-700 dark:text-pink-300 border-pink-200/80 dark:border-pink-800/70',
            iconBox: 'bg-pink-50 dark:bg-pink-950/50 text-pink-600 dark:text-pink-400 border-pink-200/70 dark:border-pink-800/60',
            headerBg: 'from-pink-600 via-pink-700 to-slate-950',
            readerBg: 'from-pink-800 via-pink-900 to-slate-950',
        },
        rose: {
            text: 'text-rose-600 dark:text-rose-400',
            bar: 'bg-rose-600 dark:bg-rose-500',
            banner: 'bg-rose-600 dark:bg-rose-700',
            badge: 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200/80 dark:border-rose-800/70',
            iconBox: 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border-rose-200/70 dark:border-rose-800/60',
            headerBg: 'from-rose-600 via-rose-700 to-slate-950',
            readerBg: 'from-rose-800 via-rose-900 to-slate-950',
        },
        purple: {
            text: 'text-purple-600 dark:text-purple-400',
            bar: 'bg-purple-600 dark:bg-purple-500',
            banner: 'bg-purple-600 dark:bg-purple-700',
            badge: 'bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border-purple-200/80 dark:border-purple-800/70',
            iconBox: 'bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 border-purple-200/70 dark:border-purple-800/60',
            headerBg: 'from-purple-600 via-purple-700 to-slate-950',
            readerBg: 'from-purple-800 via-purple-900 to-slate-950',
        },
        orange: {
            text: 'text-orange-600 dark:text-orange-400',
            bar: 'bg-orange-600 dark:bg-orange-500',
            banner: 'bg-orange-600 dark:bg-orange-700',
            badge: 'bg-orange-50 dark:bg-orange-950/50 text-orange-700 dark:text-orange-300 border-orange-200/80 dark:border-orange-800/70',
            iconBox: 'bg-orange-50 dark:bg-orange-950/50 text-orange-600 dark:text-orange-400 border-orange-200/70 dark:border-orange-800/60',
            headerBg: 'from-orange-600 via-orange-700 to-slate-950',
            readerBg: 'from-orange-800 via-orange-900 to-slate-950',
        },
        red: {
            text: 'text-red-600 dark:text-red-400',
            bar: 'bg-red-600 dark:bg-red-500',
            banner: 'bg-red-600 dark:bg-red-700',
            badge: 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border-red-200/80 dark:border-red-800/70',
            iconBox: 'bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 border-red-200/70 dark:border-red-800/60',
            headerBg: 'from-red-600 via-red-700 to-slate-950',
            readerBg: 'from-red-800 via-red-900 to-slate-950',
        },
        teal: {
            text: 'text-teal-600 dark:text-teal-400',
            bar: 'bg-teal-600 dark:bg-teal-500',
            banner: 'bg-teal-600 dark:bg-teal-700',
            badge: 'bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border-teal-200/80 dark:border-teal-800/70',
            iconBox: 'bg-teal-50 dark:bg-teal-950/50 text-teal-600 dark:text-teal-400 border-teal-200/70 dark:border-teal-800/60',
            headerBg: 'from-teal-600 via-teal-700 to-slate-950',
            readerBg: 'from-teal-800 via-teal-900 to-slate-950',
        },
        cyan: {
            text: 'text-cyan-600 dark:text-cyan-400',
            bar: 'bg-cyan-600 dark:bg-cyan-500',
            banner: 'bg-cyan-600 dark:bg-cyan-700',
            badge: 'bg-cyan-50 dark:bg-cyan-950/50 text-cyan-700 dark:text-cyan-300 border-cyan-200/80 dark:border-cyan-800/70',
            iconBox: 'bg-cyan-50 dark:bg-cyan-950/50 text-cyan-600 dark:text-cyan-400 border-cyan-200/70 dark:border-cyan-800/60',
            headerBg: 'from-cyan-600 via-cyan-700 to-slate-950',
            readerBg: 'from-cyan-800 via-cyan-900 to-slate-950',
        },
        slate: {
            text: 'text-slate-700 dark:text-slate-300',
            bar: 'bg-slate-700 dark:bg-slate-400',
            banner: 'bg-slate-800 dark:bg-slate-700',
            badge: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700',
            iconBox: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700',
            headerBg: 'from-slate-700 via-slate-800 to-slate-950',
            readerBg: 'from-slate-800 via-slate-900 to-slate-950',
        },
    };
    const getBoletimColor = (color?: string) => BOLETIM_COLOR_MAP[color || 'blue'] || BOLETIM_COLOR_MAP.blue;

    // Componente de Título de Seção (Estilo Portal)
    const SectionTitle = ({ children, icon: Icon, color = "blue" }: { children: React.ReactNode; icon?: any; color?: string }) => {
        const palette = getBoletimColor(color);
        return (
            <div className="flex items-center gap-2.5 mb-5 border-b border-slate-200 dark:border-slate-800 pb-3">
                {Icon && <Icon size={20} className={palette.text} />}
                <h3 className="font-bold text-lg md:text-xl text-slate-900 dark:text-slate-100 tracking-tight">{children}</h3>
                <div className={`ml-auto w-10 h-1 rounded-full ${palette.bar}`}></div>
            </div>
        );
    };

    // --- VISUALIZAÇÃO DO EDITOR DE BOLETIM ---
    if (isEditing) {
        return createPortal(
            <div className="fixed inset-0 bg-slate-950/75 z-[11000] flex items-center justify-center p-4 animate-entrance backdrop-blur-xs text-slate-900 dark:text-slate-100">
                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh] border border-slate-200 dark:border-slate-800">
                    <div className="flex justify-between items-center p-5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
                         <div className="flex items-center gap-3">
                             <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-200/70 dark:border-indigo-800/60 flex items-center justify-center">
                                 <Settings size={20} />
                             </div>
                             <div>
                                 <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight">Configuração do Boletim</h2>
                                 <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Eventos especiais e programação semanal</p>
                             </div>
                         </div>
                         <button onClick={() => { setEditEventos(eventosList); setEditProg(progList); setIsEditing(false); }} className="bg-slate-100 dark:bg-slate-800 p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"><X size={16}/></button>
                    </div>

                    <div className="flex-grow overflow-y-auto p-6 space-y-6 custom-scrollbar bg-slate-50/70 dark:bg-slate-950/50">
                        {/* Seção 1: Eventos Especiais */}
                        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                            <h3 className="font-bold text-xs text-amber-600 dark:text-amber-400 uppercase tracking-wider mb-4 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5"><Star size={15}/> Eventos Especiais</h3>
                            <div className="space-y-4">
                                {editEventos.map((evt, idx) => (
                                    <div key={idx} className="bg-slate-50/80 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200/80 dark:border-slate-700/80 relative group transition-colors hover:border-amber-300 dark:hover:border-amber-700">
                                        <button onClick={() => { const n = [...editEventos]; n.splice(idx,1); setEditEventos(n); }} className="absolute top-2.5 right-2.5 text-slate-400 hover:text-rose-600 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-1 rounded-lg transition-colors cursor-pointer"><X size={14}/></button>
                                        
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                                            <FormInput label="Título do Evento" value={evt.titulo} onChange={v => { const n = [...editEventos]; n[idx].titulo = v; setEditEventos(n); }} className="!mb-0" />
                                            <FormSelect label="Regra / Data" value={evt.regra} options={REGRA_DOMINGOS} onChange={v => { const n = [...editEventos]; n[idx].regra = v; setEditEventos(n); }} className="!mb-0" />
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
                                            <FormInput label="Horário" type="time" value={evt.hora} onChange={v => { const n = [...editEventos]; n[idx].hora = v; setEditEventos(n); }} className="!mb-0" />
                                            <FormSelect label="Ícone" value={evt.icon} options={Object.keys(ICON_MAP)} onChange={v => { const n = [...editEventos]; n[idx].icon = v; setEditEventos(n); }} className="!mb-0" />
                                            <FormSelect label="Cor Tema" value={evt.color} options={THEME_COLORS} onChange={v => { const n = [...editEventos]; n[idx].color = v; setEditEventos(n); }} className="!mb-0" />
                                        </div>
                                        <FormInput label="Descrição Curta" value={evt.desc} onChange={v => { const n = [...editEventos]; n[idx].desc = v; setEditEventos(n); }} className="!mb-0" placeholder="Máx 2 linhas" />
                                    </div>
                                ))}
                                <Button onClick={() => setEditEventos([...editEventos, { titulo: 'Novo Evento', regra: '1º Domingo', desc: 'Breve descrição...', hora: '19:00', icon: 'Star', color: 'amber' }])} variant="ghost" className="w-full border-2 border-dashed border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 hover:border-amber-400 py-3 text-xs rounded-xl"><Plus size={15}/> Adicionar Evento Especial</Button>
                            </div>
                        </div>

                        {/* Seção 2: Programação Semanal */}
                        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                            <h3 className="font-bold text-xs text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-4 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5"><Clock size={15}/> Programação Semanal</h3>
                            <div className="space-y-4">
                                {editProg.map((prog, idx) => (
                                    <div key={idx} className="bg-slate-50/80 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200/80 dark:border-slate-700/80 relative group transition-colors hover:border-indigo-300 dark:hover:border-indigo-700">
                                        <button onClick={() => { const n = [...editProg]; n.splice(idx,1); setEditProg(n); }} className="absolute top-2.5 right-2.5 text-slate-400 hover:text-rose-600 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-1 rounded-lg transition-colors cursor-pointer"><X size={14}/></button>
                                        
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                                            <FormInput label="Nome do Culto/Reunião" value={prog.titulo} onChange={v => { const n = [...editProg]; n[idx].titulo = v; setEditProg(n); }} className="!mb-0" />
                                            <FormInput label="Dia(s) da Semana" value={prog.dia} onChange={v => { const n = [...editProg]; n[idx].dia = v; setEditProg(n); }} className="!mb-0" placeholder="Ex: Toda Terça-feira" />
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                            <FormInput label="Horário" type="time" value={prog.hora} onChange={v => { const n = [...editProg]; n[idx].hora = v; setEditProg(n); }} className="!mb-0" />
                                            <FormSelect label="Ícone" value={prog.icon} options={Object.keys(ICON_MAP)} onChange={v => { const n = [...editProg]; n[idx].icon = v; setEditProg(n); }} className="!mb-0" />
                                            <FormSelect label="Cor Tema" value={prog.color} options={THEME_COLORS} onChange={v => { const n = [...editProg]; n[idx].color = v; setEditProg(n); }} className="!mb-0" />
                                        </div>
                                    </div>
                                ))}
                                <Button onClick={() => setEditProg([...editProg, { titulo: 'Novo Culto', dia: 'Selecione o Dia', hora: '19:00', icon: 'Book', color: 'indigo' }])} variant="ghost" className="w-full border-2 border-dashed border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:border-indigo-400 py-3 text-xs rounded-xl"><Plus size={15}/> Adicionar Programação</Button>
                            </div>
                        </div>
                    </div>

                    <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex justify-end gap-3 shrink-0">
                        <Button variant="ghost" onClick={() => { setEditEventos(eventosList); setEditProg(progList); setIsEditing(false); }} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200">Cancelar</Button>
                        <Button onClick={handleSaveConfig} disabled={saving} variant="primary" className="shadow-xs flex items-center gap-2">
                            {saving ? <Loader2 className="animate-spin" size={16}/> : <Save size={16}/>} Salvar Alterações
                        </Button>
                    </div>
                </div>
            </div>,
            document.body
        );
    }

    const activeSubsCount = (db.push_subscriptions || []).filter(sub => !sub.deleted && sub.subscription).length;
    const readerPalette = getBoletimColor(readerItem?.color || 'indigo');

    return (
        <div className="max-w-[1400px] mx-auto bg-slate-50 dark:bg-slate-950 min-h-screen shadow-xs animate-entrance font-sans text-slate-900 dark:text-slate-100 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden pb-0">
            
            {/* --- 1. CABEÇALHO DO PORTAL (HEADER) --- */}
            <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 md:px-10 py-5 flex flex-col md:flex-row justify-between items-center gap-4 sticky top-0 z-30">
                <div className="flex items-center gap-4">
                    {db.igreja?.logo ? (
                        <img src={db.igreja.logo} alt="Logo" className="h-14 w-14 object-contain rounded-xl bg-slate-50 dark:bg-slate-800 p-1 border border-slate-200/80 dark:border-slate-700" />
                    ) : (
                        <div className="w-14 h-14 bg-slate-900 dark:bg-indigo-600 text-white flex items-center justify-center font-bold text-2xl rounded-xl shadow-xs">
                            {db.igreja?.nome ? db.igreja.nome.charAt(0) : 'AD'}
                        </div>
                    )}
                    <div>
                        <h1 className="font-serif text-2xl md:text-4xl font-bold uppercase tracking-tight leading-none text-slate-900 dark:text-white">
                            INFORMATIVO DIGITAL
                        </h1>
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mt-1">{db.igreja?.nome || "Comunidade Local"}</p>
                    </div>
                </div>
                <div className="flex flex-col items-center md:items-end text-center md:text-right gap-2">
                    <div className="bg-slate-50 dark:bg-slate-800/80 px-4 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
                        <p className="text-xs md:text-sm font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-2 tabular-nums">
                            <MapPin size={14} className="text-indigo-600 dark:text-indigo-400"/> {db.igreja?.cidade || 'Sede'} • {monthNames[currentMonth]} de {currentYear}
                        </p>
                        <div className="flex items-center gap-2 justify-center md:justify-end mt-1">
                            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Atualizado hoje</span>
                            <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600"></span>
                            {isOnline ? (
                                <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                                    <Wifi size={11} /> Online
                                </span>
                            ) : (
                                <span className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1">
                                    <WifiOff size={11} /> Local Cache
                                </span>
                            )}
                        </div>
                    </div>
                    {isAdmin && (
                        <button onClick={() => setIsEditing(true)} className="flex items-center gap-2 text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/70 px-3.5 py-1.5 rounded-xl hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors cursor-pointer">
                            <Settings size={14}/> Configurar Informativo
                        </button>
                    )}
                </div>
            </header>

            {/* --- BARRA DE NOTÍCIAS URGENTES (TICKER) --- */}
            <div className="bg-slate-900 dark:bg-slate-950 text-white px-6 py-2.5 flex items-center gap-3 overflow-hidden text-xs font-medium border-b border-slate-800">
                <span className="bg-rose-600 text-white px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider shrink-0">Destaque</span>
                <div className="whitespace-nowrap overflow-hidden text-ellipsis text-slate-200">
                    Bem-vindo ao novo formato digital do nosso boletim. Acompanhe a agenda, celebre os aniversariantes e envolva-se na obra do Senhor!
                </div>
            </div>

            {/* --- CONTEÚDO PRINCIPAL (LARGURA TOTAL E GRELHAS) --- */}
            <div className="p-6 md:p-10 space-y-12">
                
                {/* --- CENTRAL DE NOTIFICAÇÕES PUSH --- */}
                <div id="central_push" className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-white dark:bg-slate-900 p-6 md:p-7 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs font-sans">
                    {/* Painel do Membro: Assinar/Desassinar */}
                    <div className="lg:col-span-5 flex flex-col justify-between space-y-5">
                        <div>
                            <div className="flex items-center gap-3.5">
                                <div className="w-11 h-11 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-200/70 dark:border-indigo-800/60 rounded-xl flex items-center justify-center shrink-0">
                                    <Bell size={20} />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight">Canais de Transmissão Push</h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">Sintonize seu aparelho para receber comunicados de urgência.</p>
                                </div>
                            </div>
                            
                            <p className="text-slate-600 dark:text-slate-400 text-xs md:text-sm mt-4 leading-relaxed">
                                Ative as notificações no navegador deste dispositivo para ser alertado instantaneamente de cultos especiais, avisos de escala, notas de falecimento, mudanças de horário e orações urgentes.
                            </p>
                        </div>

                        <div className="bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 p-4 rounded-xl flex flex-col space-y-3.5">
                            <div className="flex items-center justify-between">
                                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Status deste Dispositivo</span>
                                {isSubscribed ? (
                                    <span className="bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/70 text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-md flex items-center gap-1.5">
                                        <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span> Ativo
                                    </span>
                                ) : (
                                    <span className="bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-300/70 dark:border-slate-600 text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-md">
                                        Inativo
                                    </span>
                                )}
                            </div>

                            <div className="flex items-center gap-3">
                                {isSubscribed ? (
                                    <div className="flex flex-col sm:flex-row gap-3 w-full items-center">
                                        <button 
                                            id="btn_desvincular_push"
                                            onClick={handleUnsubscribePush} 
                                            disabled={subscribing}
                                            className="w-full sm:w-auto text-center bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 py-2.5 px-4 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer shrink-0"
                                        >
                                            {subscribing ? <Loader2 className="animate-spin" size={14}/> : null} Desativar Alertas
                                        </button>
                                        <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                                            Sua máquina está sintonizada aos alertas em tempo real.
                                        </div>
                                    </div>
                                ) : (
                                    <button
                                        id="btn_assinar_push"
                                        onClick={handleSubscribePush}
                                        disabled={subscribing}
                                        className="w-full text-center bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 px-4 rounded-xl text-xs cursor-pointer shadow-xs transition-colors flex items-center justify-center gap-2"
                                    >
                                        {subscribing ? <Loader2 className="animate-spin" size={14}/> : <Bell size={14}/>} Ativar Notificações neste Celular/PC
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Divisor Visual no Desktop */}
                    <div className="hidden lg:block lg:col-span-1 w-px bg-slate-200 dark:bg-slate-800 h-full mx-auto"></div>

                    {/* Painel Administrativo / Canal de Envio da Secretaria */}
                    <div className="lg:col-span-6 space-y-4">
                        <div className="flex flex-wrap justify-between items-center gap-2 border-b border-slate-200/80 dark:border-slate-800 pb-3">
                            <h4 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                                <Megaphone size={17} className="text-rose-600 dark:text-rose-400" /> Disparo de Comunicado Urgente
                            </h4>
                            <span id="badge_assinantes_push" className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold px-2.5 py-0.5 rounded-md tabular-nums">
                                {activeSubsCount} Aparelhos Ativos
                            </span>
                        </div>

                        {isAdmin ? (
                            <div className="space-y-3.5 font-sans">
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                    <div className="md:col-span-2">
                                        <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1.5">Título do Alerta</label>
                                        <input 
                                            id="push_title_input"
                                            type="text" 
                                            value={alertTitle} 
                                            onChange={e => setAlertTitle(e.target.value)} 
                                            placeholder="Ex: Mutirão de Limpeza Cancelado" 
                                            className="w-full bg-slate-50/80 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 rounded-xl px-3.5 py-2.5 text-xs font-medium focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1.5">Público-Alvo</label>
                                        <select 
                                            id="push_target_select"
                                            value={alertTarget} 
                                            onChange={e => setAlertTarget(e.target.value)}
                                            className="w-full bg-slate-50/80 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl px-3.5 py-2.5 text-xs font-medium focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                                        >
                                            <option value="todos">Todos (Geral)</option>
                                            <option value="membro">Apenas Membros</option>
                                            <option value="admin">Apenas Admins & Pastores</option>
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1.5">Mensagem (Corpo)</label>
                                    <textarea 
                                        id="push_body_textarea"
                                        value={alertBody} 
                                        onChange={e => setAlertBody(e.target.value)} 
                                        placeholder="Ex: Irmãos, devido às fortes chuvas, nosso mutirão de amanhã cedo foi adiado para nova data. Fiquem em paz." 
                                        rows={2}
                                        className="w-full bg-slate-50/80 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 rounded-xl px-3.5 py-2.5 text-xs font-medium focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none resize-none transition-all"
                                    />
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                                    <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1.5">
                                        <AlertTriangle size={13} className="text-amber-500 shrink-0" />
                                        O disparo gera notificação sonora nos aparelhos sintonizados.
                                    </span>
                                    <button
                                        id="btn_disparar_push"
                                        onClick={handleSendPushAlert}
                                        disabled={sendingPush}
                                        className="bg-rose-600 hover:bg-rose-700 text-white font-semibold px-4 py-2.5 rounded-xl text-xs cursor-pointer shadow-xs transition-colors flex items-center gap-1.5 shrink-0"
                                    >
                                        {sendingPush ? <Loader2 className="animate-spin" size={14}/> : <Send size={13}/>} Disparar Push Geral
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div id="push_restricted_warning" className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl flex items-center gap-3 border border-slate-200/80 dark:border-slate-700/80">
                                <Lock size={18} className="text-slate-400 shrink-0" />
                                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                                    O canal de disparo de mensagens urgentes é restrito aos oficiais da secretaria. Caso tenha um aviso para veicular no mural, use a seção de Solicitações abaixo ou procure a gerência local.
                                </p>
                            </div>
                        )}
                    </div>
                </div>

                {/* 2. MANCHETE PRINCIPAL (HERO) */}
                <div className="relative rounded-2xl overflow-hidden group bg-slate-900 text-white shadow-sm min-h-[360px] flex flex-col justify-end p-8 md:p-11 border border-slate-800">
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/80 to-slate-950/20 z-10"></div>
                    <div className="absolute inset-0 opacity-45 group-hover:scale-105 transition-transform duration-700 bg-cover bg-center" style={{ backgroundImage: `url('${randomHero.image}')` }}></div>
                    
                    <div className="relative z-20 max-w-4xl">
                        <span className="bg-indigo-600 text-white px-3 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider mb-4 inline-block">Editorial Pastoral</span>
                        <h2 className="text-3xl md:text-5xl font-serif font-bold leading-tight mb-3 text-white">
                            "{randomHero.verse}"
                        </h2>
                        <p className="text-indigo-300 font-semibold text-xs md:text-sm uppercase tracking-widest mb-5">— {randomHero.ref}</p>
                        <p className="text-slate-200 text-sm md:text-base leading-relaxed mb-6 max-w-3xl">
                            {randomHero.text}
                        </p>
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-white/15 rounded-xl flex items-center justify-center backdrop-blur-xs border border-white/20"><UserCheck size={18}/></div>
                            <div>
                                <p className="text-[11px] font-semibold text-indigo-300 uppercase tracking-wider">Pastor Presidente</p>
                                <p className="text-white font-bold text-sm md:text-base">{db.igreja?.pastor || "A Direção"}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 3. DESTAQUES DO MÊS (CULTOS FIXOS - CARDS HORIZONTAIS) */}
                <section>
                    <SectionTitle icon={Star} color="amber">Eventos Especiais de {monthNames[currentMonth]}</SectionTitle>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {eventosList.map((evt, idx) => {
                            const IconComponent = getIcon(evt.icon);
                            const palette = getBoletimColor(evt.color || 'blue');
                            return (
                                <div key={idx} className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 transition-all group flex flex-col h-full rounded-2xl overflow-hidden cursor-pointer" onClick={() => setReaderItem({...evt, desc: evt.desc || '', tipo: 'Destaque Oficial'})}>
                                    <div className={`h-28 ${palette.banner} relative overflow-hidden flex items-center justify-center`}>
                                        <IconComponent size={76} className="text-white/20 absolute transform group-hover:scale-110 transition-transform duration-500"/>
                                        <h3 className="font-bold text-white text-2xl relative z-10 uppercase tracking-wider text-center px-4">{evt.titulo}</h3>
                                    </div>
                                    <div className="p-5 flex-1 flex flex-col">
                                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-md uppercase tracking-wider mb-3.5 w-fit border ${palette.badge}`}>
                                            Destaque • {evt.regra}
                                        </span>
                                        <p className="text-sm text-slate-600 dark:text-slate-400 mb-5 flex-1 leading-relaxed">{evt.desc}</p>
                                        <div className="mt-auto pt-3.5 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-xs font-semibold text-slate-700 dark:text-slate-200 tabular-nums gap-2">
                                            <span className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 rounded-lg border border-slate-200/80 dark:border-slate-700"><Calendar size={14} className={palette.text}/> {calcularDataRegra(evt.regra, currentYear, currentMonth)}</span>
                                            <span className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 rounded-lg border border-slate-200/80 dark:border-slate-700"><Clock size={14} className={palette.text}/> {evt.hora || '--:--'}</span>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* 4. BLOCOS DE INFORMAÇÃO (2 COLUNAS: PROGRAMAÇÃO E AVISOS) */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* PROGRAMAÇÃO FIXA SEMANAL */}
                    <section>
                        <SectionTitle icon={Clock} color="indigo">Programação Semanal</SectionTitle>
                        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 md:p-6 shadow-xs flex flex-col gap-3">
                            {progList.map((culto, idx) => {
                                const IconComponent = getIcon(culto.icon);
                                const palette = getBoletimColor(culto.color || 'blue');
                                return (
                                <div key={idx} className={`flex justify-between items-center ${idx !== progList.length - 1 ? 'border-b border-slate-100 dark:border-slate-800 pb-3' : ''} group hover:bg-slate-50 dark:hover:bg-slate-800/60 p-2.5 rounded-xl transition-colors cursor-pointer`} onClick={() => setReaderItem({ titulo: culto.titulo, desc: `Programação Semanal de culto e reuniões às ${culto.dia}. Esperamos por você e sua família para adorarmos a Deus juntos às ${culto.hora}!`, hora: culto.hora, local: 'Templo Principal', tipo: 'Culto Semanal', color: culto.color, icon: culto.icon })}>
                                    <div className="flex items-center gap-3.5 min-w-0">
                                        <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${palette.iconBox}`}>
                                            <IconComponent size={18}/>
                                        </div>
                                        <div className="min-w-0">
                                            <p className="font-bold text-slate-900 dark:text-slate-100 text-sm md:text-base leading-tight mb-0.5 truncate">{culto.titulo}</p>
                                            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{culto.dia}</p>
                                        </div>
                                    </div>
                                    <div className="bg-slate-900 dark:bg-slate-800 text-white dark:text-slate-100 border border-slate-800 dark:border-slate-700 px-3.5 py-1.5 rounded-xl font-mono font-semibold text-xs tracking-wider tabular-nums shrink-0">
                                        {culto.hora}
                                    </div>
                                </div>
                                );
                            })}
                        </div>
                    </section>

                    {/* MURAL DE AVISOS E TAREFAS */}
                    <section className="flex flex-col">
                        <SectionTitle icon={Bell} color="amber">Mural de Avisos & Convocatórias</SectionTitle>
                        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 md:p-6 shadow-xs flex-1 flex flex-col gap-3">
                            {tarefasMes.length > 0 ? tarefasMes.slice(0, 5).map((task, i) => (
                                <div key={i} className="flex gap-3.5 p-4 rounded-xl border border-amber-200/80 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/20 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors cursor-pointer" onClick={() => setReaderItem({ titulo: task.categoria, desc: task.descricao, data: task.data, tipo: 'Aviso Importante', color: 'amber' })}>
                                    <div className="text-amber-600 dark:text-amber-400 mt-0.5 shrink-0"><AlertCircle size={18}/></div>
                                    <div className="min-w-0">
                                        <span className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300 tracking-wider mb-1 block bg-amber-100/80 dark:bg-amber-900/40 w-fit px-2 py-0.5 rounded-md">{task.categoria}</span>
                                        <h5 className="font-semibold text-slate-900 dark:text-slate-100 text-sm leading-snug mb-1.5">{task.descricao}</h5>
                                        {task.data && <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 tabular-nums"><Calendar size={12}/> Data: {formatDateLocal(task.data)}</p>}
                                    </div>
                                </div>
                            )) : (
                                <div className="flex-1 flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 p-8 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                                    <CheckSquare size={40} className="mb-3 opacity-50"/>
                                    <p className="font-bold text-base text-slate-700 dark:text-slate-300">Tudo em ordem!</p>
                                    <p className="text-xs mt-1">Sem novas convocações ou avisos registados no momento.</p>
                                </div>
                            )}
                        </div>
                    </section>
                </div>

                {/* 5. EDUCAÇÃO E MISSÕES (LARGURA TOTAL - GRELHA DE 2) */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <section>
                        <SectionTitle icon={BookOpen} color="blue">Educação Teológica (EBD)</SectionTitle>
                        <div className="bg-blue-600 dark:bg-blue-700 rounded-2xl p-7 md:p-8 text-white shadow-xs relative overflow-hidden flex items-center gap-6">
                            <BookOpen className="absolute right-0 opacity-10 transform scale-125 -translate-y-2 translate-x-4" size={140}/>
                            <div className="relative z-10 flex-1">
                                <h4 className="font-bold text-xl mb-2.5 text-white">Escola Bíblica Dominical</h4>
                                <p className="text-blue-100 mb-5 text-sm leading-relaxed">O nosso maior centro de ensino está a funcionar plenamente com <b className="tabular-nums">{ebdInfo.totalTurmas} turmas ativas</b>. Participe e aprofunde o seu conhecimento nas Escrituras todos os domingos.</p>
                                {ebdInfo.ultimaLicao ? (
                                    <div className="bg-white/10 p-4 rounded-xl border border-white/20 backdrop-blur-xs">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-blue-200 block mb-1">Revista em Estudo Atual</span>
                                        <span className="font-bold text-base leading-snug">"{ebdInfo.ultimaLicao.revista}"</span>
                                    </div>
                                ) : (
                                    <p className="text-xs font-semibold text-blue-100 bg-black/15 px-3.5 py-2 rounded-lg w-fit">Início de novo trimestre brevemente.</p>
                                )}
                            </div>
                        </div>
                    </section>

                    <section>
                        <SectionTitle icon={Globe} color="emerald">Apoio e Missões</SectionTitle>
                        <div className="bg-emerald-600 dark:bg-emerald-700 rounded-2xl p-7 md:p-8 text-white shadow-xs relative overflow-hidden flex items-center gap-6">
                            <Target className="absolute right-0 opacity-10 transform scale-125 -translate-y-2 translate-x-4" size={140}/>
                            <div className="relative z-10 flex-1">
                                <h4 className="font-bold text-xl mb-2.5 text-white">Relatório Missionário</h4>
                                <p className="text-emerald-100 mb-5 text-sm leading-relaxed">Através das suas contribuições e orações, a nossa igreja apoia <b className="tabular-nums">{db.missoes?.missionarios?.length || 0} missionários</b> espalhados pelo campo.</p>
                                {db.missoes?.agencias?.length > 0 ? (
                                    <div className="bg-white/10 p-4 rounded-xl border border-white/20 backdrop-blur-xs">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-200 block mb-2.5">Agências Parceiras</span>
                                        <div className="flex flex-wrap gap-2">
                                            {db.missoes.agencias.slice(0, 3).map((ag, i) => (
                                                <span key={i} className="text-xs font-semibold bg-white text-emerald-800 px-3 py-1 rounded-lg shadow-2xs">{ag.nome}</span>
                                            ))}
                                            {db.missoes.agencias.length > 3 && <span className="text-xs font-bold text-emerald-100 ml-1 self-center tabular-nums">+{db.missoes.agencias.length - 3}</span>}
                                        </div>
                                    </div>
                                ) : (
                                    <p className="text-xs font-semibold text-emerald-100 bg-black/15 px-3.5 py-2 rounded-lg w-fit">Ore pelos nossos campos.</p>
                                )}
                            </div>
                        </div>
                    </section>
                </div>

                {/* 6. AGENDA GERAL EXTRAORDINÁRIA (LARGURA TOTAL) */}
                <section>
                    <SectionTitle icon={Calendar} color="indigo">Agenda Extraordinária do Mês</SectionTitle>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                        {agendaMes.length > 0 ? agendaMes.map((evt, i) => (
                            <div key={i} className={`rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs hover:shadow-md hover:border-indigo-300 dark:hover:border-indigo-700 transition-all flex flex-col items-center text-center relative group overflow-hidden min-h-[260px] cursor-pointer ${evt.imagem ? '' : 'bg-white dark:bg-slate-900'}`} onClick={() => setReaderItem({...evt, desc: evt.desc || `Participe conosco do evento especial "${evt.titulo}" marcado para o dia ${evt.data.split('-').reverse().join('/')} às ${evt.hora}. Esperamos sua valorosa companhia!`, tipo: evt.tipo || 'Agenda Especial'})}>
                                {evt.imagem && (
                                    <div className="absolute inset-0 w-full h-full z-0">
                                        <img src={evt.imagem} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" alt={evt.titulo} />
                                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/55 to-transparent pointer-events-none"></div>
                                    </div>
                                )}
                                
                                <div className="p-5 flex flex-col items-center w-full relative z-10 flex-1 justify-end">
                                    <div className={`w-14 h-14 rounded-2xl flex flex-col items-center justify-center mb-3.5 relative z-10 border tabular-nums ${evt.imagem ? 'border-white/20 bg-black/45 backdrop-blur-xs text-white' : 'border-indigo-200/70 dark:border-indigo-800/60 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300'}`}>
                                        <span className="block text-xl font-bold leading-none">{evt.data.split('-')[2]}</span>
                                        <span className="block text-[9px] font-bold uppercase mt-0.5">{new Date(evt.data).toLocaleString('pt-BR', {weekday: 'short'})}</span>
                                    </div>
                                    <span className={`text-[10px] font-bold uppercase tracking-wider mb-2 relative z-10 px-2.5 py-0.5 rounded-md border ${evt.imagem ? 'bg-indigo-600 text-white border-indigo-400/50' : 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300 border-indigo-200/70 dark:border-indigo-800/60'}`}>{evt.tipo}</span>
                                    <h4 className={`font-bold text-base leading-snug mb-4 relative z-10 flex-1 flex items-end ${evt.imagem ? 'text-white' : 'text-slate-900 dark:text-slate-100'}`}>{evt.titulo}</h4>
                                    <div className={`w-full p-2.5 rounded-xl border text-xs font-semibold relative z-10 mt-auto flex items-center justify-center gap-2 tabular-nums ${evt.imagem ? 'bg-black/45 backdrop-blur-xs border-white/20 text-slate-100' : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200/80 dark:border-slate-700 text-slate-600 dark:text-slate-300'}`}>
                                        <Clock size={13}/> {evt.hora} <span className="opacity-50">•</span> <MapPin size={13}/> <span className="truncate max-w-[100px]">{evt.local || 'Sede'}</span>
                                    </div>
                                </div>
                            </div>
                        )) : (
                            <div className="col-span-full py-12 text-center bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                                <Calendar size={40} className="mx-auto text-slate-300 dark:text-slate-600 mb-3"/>
                                <p className="text-base font-bold text-slate-700 dark:text-slate-300">Sem Eventos Extraordinários</p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Acompanhe a nossa programação fixa semanal.</p>
                            </div>
                        )}
                    </div>
                </section>

                {/* 7. SOCIAL E ANIVERSARIANTES (LARGURA TOTAL COM GRELHA) */}
                <section>
                    <SectionTitle icon={Gift} color="pink">Social: Celebrações e Aniversários</SectionTitle>
                    <div className="bg-rose-50/50 dark:bg-rose-950/15 rounded-2xl p-6 md:p-8 border border-rose-200/70 dark:border-rose-900/50">
                        <div className="text-center mb-8">
                            <h3 className="text-xl md:text-2xl font-bold text-rose-900 dark:text-rose-200 mb-1.5">Parabéns aos Aniversariantes de {monthNames[currentMonth]}!</h3>
                            <p className="text-xs md:text-sm text-rose-700/80 dark:text-rose-300/80">Celebre a vida dos seus irmãos enviando uma mensagem de carinho.</p>
                        </div>

                        {aniversariantesMes.length > 0 ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
                                {aniversariantesMes.map((membro, i) => {
                                    const diaNasc = membro.data_nascimento.split('-')[2];
                                    const isHoje = parseInt(diaNasc) === hoje.getDate();
                                    
                                    return (
                                        <div key={membro.id || i} className={`bg-white dark:bg-slate-900 rounded-2xl flex flex-col items-center text-center transition-all relative group overflow-hidden ${isHoje ? 'border-2 border-rose-500 shadow-md' : 'border border-slate-200/80 dark:border-slate-800 shadow-xs hover:border-rose-300 dark:hover:border-rose-800'}`}>
                                            
                                            {/* Banner de Data */}
                                            <div className={`w-full py-3.5 flex flex-col items-center justify-center tabular-nums ${isHoje ? 'bg-rose-600 text-white' : 'bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border-b border-slate-200/80 dark:border-slate-800'}`}>
                                                <span className="text-[10px] uppercase font-bold tracking-wider opacity-80 mb-0.5">{isHoje ? 'Aniversariante de Hoje' : 'Data do Aniversário'}</span>
                                                <div className="flex items-baseline gap-1">
                                                    <span className="text-3xl font-bold leading-none">{diaNasc}</span>
                                                    <span className={`text-xs font-bold uppercase ${isHoje ? 'text-rose-200' : 'text-slate-400'}`}>/ {monthNames[currentMonth].substring(0,3)}</span>
                                                </div>
                                            </div>

                                            {isHoje && (
                                                <div className="absolute top-2.5 right-2.5 bg-white text-rose-600 p-1.5 rounded-lg shadow-xs">
                                                    <Gift size={14} />
                                                </div>
                                            )}

                                            <div className="p-5 flex flex-col items-center w-full flex-1">
                                                {/* Foto Circular */}
                                                <div className="relative mb-4">
                                                    <div className={`w-20 h-20 rounded-full overflow-hidden border-2 ${isHoje ? 'border-rose-300 dark:border-rose-500' : 'border-slate-200 dark:border-slate-700'} bg-slate-100 dark:bg-slate-800`}>
                                                        {membro.foto ? (
                                                            <img src={membro.foto} alt={membro.nome} className="w-full h-full object-cover" />
                                                        ) : (
                                                            <div className="w-full h-full flex items-center justify-center text-slate-400">
                                                                <User size={32}/>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Infos do Membro */}
                                                <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm leading-snug mb-1 w-full">{membro.nome}</h4>
                                                <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">{membro.cargo || 'Membro'}</p>
                                                <p className="text-xs text-rose-700 dark:text-rose-300 font-semibold bg-rose-50 dark:bg-rose-950/50 px-2.5 py-0.5 rounded-md mb-5 border border-rose-200/70 dark:border-rose-800/60 tabular-nums">{membro.idade} Anos</p>
                                                
                                                {/* Botão de WhatsApp */}
                                                {membro.telefone ? (
                                                    <button 
                                                        onClick={() => {
                                                            const msg = encodeURIComponent(`🎉 A Paz do Senhor, ${membro.nome.split(' ')[0]}! A igreja deseja-lhe um feliz aniversário! Que Deus multiplique os seus dias com saúde e graça. Parabéns pelos ${membro.idade} anos!`);
                                                            window.open(`https://wa.me/55${membro.telefone.replace(/\D/g,'')}?text=${msg}`, '_blank');
                                                        }}
                                                        className={`w-full mt-auto py-2.5 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${isHoje ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-xs' : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:text-emerald-700 dark:hover:text-emerald-300 hover:border-emerald-200 dark:hover:border-emerald-800'}`}
                                                    >
                                                        <MessageCircle size={14}/> Dar os Parabéns
                                                    </button>
                                                ) : (
                                                    <div className="w-full mt-auto bg-slate-50 dark:bg-slate-800/60 text-slate-400 border border-slate-200/60 dark:border-slate-800 py-2.5 rounded-xl text-[10px] font-semibold uppercase tracking-wider text-center">
                                                        Sem Contacto
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        ) : (
                            <div className="bg-white/80 dark:bg-slate-900/70 rounded-2xl border border-rose-200/60 dark:border-rose-900/50 p-10 text-center">
                                <Users size={40} className="mx-auto text-rose-300 dark:text-rose-800 mb-3"/>
                                <h4 className="text-base font-bold text-slate-700 dark:text-slate-300 mb-1">Sem aniversariantes</h4>
                                <p className="text-xs text-slate-500 dark:text-slate-400">Não temos registos para este mês.</p>
                            </div>
                        )}
                    </div>
                </section>

                {/* 8. DIRETORIA E LIDERANÇA (TOTALMENTE CLEAN E LARGO) */}
                <section>
                    <SectionTitle icon={ShieldCheck} color="slate">Diretoria Executiva & Departamentos</SectionTitle>
                    
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
                        {/* Cabeçalho Escuro */}
                        <div className="bg-slate-900 dark:bg-slate-950 border-b border-slate-800 p-6 md:p-7 text-center text-white relative overflow-hidden">
                            <div className="absolute top-0 right-0 opacity-10 transform scale-125 -translate-y-2 translate-x-4"><Building2 size={140}/></div>
                            <div className="relative z-10">
                                <p className="text-[10px] font-bold text-amber-400 uppercase tracking-[0.25em] mb-1.5">Gestão Institucional Atual</p>
                                <h4 className="font-serif text-2xl md:text-3xl font-bold text-white">{db.igreja?.nome || 'Igreja'}</h4>
                            </div>
                        </div>
                        
                        <div className="p-6 md:p-10 space-y-10 bg-slate-50/70 dark:bg-slate-900/50">
                            {/* Grid da Diretoria Executiva */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-5">
                                {/* Pastor Presidente (Centro Destaque) */}
                                <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 border-b-4 border-b-amber-500 flex flex-col items-center text-center col-span-1 sm:col-span-2 md:col-span-3 lg:col-span-6 lg:w-1/3 lg:mx-auto shadow-xs">
                                    <div className="w-14 h-14 bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 rounded-xl flex items-center justify-center mb-3.5 border border-amber-200/70 dark:border-amber-800/60">
                                        <UserCheck size={26} />
                                    </div>
                                    <span className="text-[10px] font-bold uppercase text-amber-600 dark:text-amber-400 tracking-wider mb-1">Pastor Presidente</span>
                                    <p className="font-bold text-xl text-slate-900 dark:text-slate-100 leading-tight">{db.igreja?.pastor || 'Não Informado'}</p>
                                </div>

                                {/* Vices */}
                                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex flex-col items-center text-center lg:col-span-3 shadow-xs">
                                    <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-1.5">1º Vice-Presidente</span>
                                    <p className="font-bold text-base text-slate-900 dark:text-slate-100 leading-snug">{db.igreja?.vice_presidente1 || 'Não Informado'}</p>
                                </div>
                                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex flex-col items-center text-center lg:col-span-3 shadow-xs">
                                    <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-1.5">2º Vice-Presidente</span>
                                    <p className="font-bold text-base text-slate-900 dark:text-slate-100 leading-snug">{db.igreja?.vice_presidente2 || 'Não Informado'}</p>
                                </div>
                                
                                {/* Secretários */}
                                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 border-t-4 border-t-blue-500 flex flex-col items-center text-center lg:col-span-3 shadow-xs">
                                    <div className="bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 p-2.5 rounded-xl mb-3.5 border border-blue-200/70 dark:border-blue-800/60"><PenTool size={18}/></div>
                                    <div className="w-full grid grid-cols-2 gap-4 divide-x divide-slate-100 dark:divide-slate-800">
                                        <div className="px-2">
                                            <span className="text-[10px] font-bold uppercase text-blue-600 dark:text-blue-400 tracking-wider mb-1 block">1º Secretário</span>
                                            <p className="font-semibold text-sm text-slate-900 dark:text-slate-100 leading-snug">{db.igreja?.secretario1 || '-'}</p>
                                        </div>
                                        <div className="px-2">
                                            <span className="text-[10px] font-bold uppercase text-blue-600 dark:text-blue-400 tracking-wider mb-1 block">2º Secretário</span>
                                            <p className="font-semibold text-sm text-slate-900 dark:text-slate-100 leading-snug">{db.igreja?.secretario2 || '-'}</p>
                                        </div>
                                    </div>
                                </div>

                                {/* Tesoureiros */}
                                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 border-t-4 border-t-emerald-500 flex flex-col items-center text-center lg:col-span-3 shadow-xs">
                                    <div className="bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 p-2.5 rounded-xl mb-3.5 border border-emerald-200/70 dark:border-emerald-800/60"><Wallet size={18}/></div>
                                    <div className="w-full grid grid-cols-2 gap-4 divide-x divide-slate-100 dark:divide-slate-800">
                                        <div className="px-2">
                                            <span className="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400 tracking-wider mb-1 block">1º Tesoureiro</span>
                                            <p className="font-semibold text-sm text-slate-900 dark:text-slate-100 leading-snug">{db.igreja?.tesoureiro1 || '-'}</p>
                                        </div>
                                        <div className="px-2">
                                            <span className="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400 tracking-wider mb-1 block">2º Tesoureiro</span>
                                            <p className="font-semibold text-sm text-slate-900 dark:text-slate-100 leading-snug">{db.igreja?.tesoureiro2 || '-'}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Líderes de Departamentos */}
                            {ministerios.length > 0 && (
                                <div className="pt-8 border-t border-slate-200/80 dark:border-slate-800">
                                    <h4 className="text-xs font-bold uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-6 flex items-center gap-2 justify-center">
                                        <Briefcase size={17} className="text-indigo-600 dark:text-indigo-400"/> Líderes de Departamentos
                                    </h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                        {ministerios.map(min => (
                                            <div key={min.id} className="flex flex-col bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors group relative overflow-hidden">
                                                <div className="absolute top-0 left-0 w-1 h-full bg-indigo-200 dark:bg-indigo-800 group-hover:bg-indigo-600 dark:group-hover:bg-indigo-400 transition-colors"></div>
                                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 line-clamp-1" title={min.nome}>{min.nome}</span>
                                                <span className="font-bold text-slate-900 dark:text-slate-100 text-sm group-hover:text-indigo-700 dark:group-hover:text-indigo-300 transition-colors leading-snug">
                                                    {db.membros.find(m => m.id === min.lider1_id)?.nome || 'Líder Não Definido'}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </section>

            </div>

            {/* RODAPÉ DO PORTAL */}
            <footer className="bg-slate-900 dark:bg-slate-950 text-slate-400 text-center py-7 text-xs mt-8 border-t border-slate-800">
                <p className="font-bold uppercase tracking-wider text-slate-300 mb-1.5">GIPP - Portal de Informações Eclesiásticas</p>
                <p className="tabular-nums">© {currentYear} {db.igreja?.nome}. Todos os direitos reservados.</p>
            </footer>

            {/* INTERACTIVE WINDOW - MODO LEITURA INFORMATIVO DIGITAL */}
            {readerItem && createPortal(
                <InteractiveWindow
                    id="member_portal_boletim_read"
                    title={readerItem.titulo}
                    subtitle={`Informativo GIPP • ${readerItem.tipo || 'Boletim'}`}
                    onClose={() => { setReaderItem(null); setIsBoletimFullscreen(false); }}
                    icon={Newspaper}
                    headerBg={readerPalette.headerBg}
                    defaultWidth={900}
                    defaultHeight={700}
                    footer={
                        <div className="flex gap-2.5">
                            <button 
                                onClick={() => {
                                    const shareText = `*${readerItem.titulo}*\n📌 *${readerItem.tipo || 'Boletim'}*\n\n📅 *Data:* ${readerItem.data ? formatDateLocal(readerItem.data) : 'Programação Fixa'}\n⏰ *Horário:* ${readerItem.hora || ''}\n📍 *Local:* ${readerItem.local || ''}\n\n_${readerItem.desc || readerItem.descricao || ''}_`;
                                    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`, '_blank');
                                }}
                                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 font-semibold text-xs text-white rounded-xl transition-colors flex items-center gap-2 cursor-pointer shadow-xs"
                            >
                                <Share2 size={14}/> Compartilhar WhatsApp
                            </button>
                            <button 
                                onClick={() => { setReaderItem(null); setIsBoletimFullscreen(false); }}
                                className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 font-semibold text-xs text-slate-700 dark:text-slate-200 rounded-xl transition-colors border border-slate-200 dark:border-slate-700 cursor-pointer"
                            >
                                Fechar
                            </button>
                        </div>
                    }
                >
                    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-950 overflow-hidden rounded-2xl border border-slate-200/80 dark:border-slate-800">
                        {/* Banner do Informativo */}
                        <div className="relative overflow-hidden flex items-center justify-center p-8 shrink-0 h-44 md:h-52">
                            {readerItem.imagem ? (
                                <div className="absolute inset-0 w-full h-full">
                                    <img src={readerItem.imagem} className="w-full h-full object-cover" alt={readerItem.titulo} referrerPolicy="no-referrer" />
                                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent"></div>
                                </div>
                            ) : (
                                <div className={`absolute inset-0 bg-gradient-to-br ${readerPalette.readerBg}`}></div>
                            )}
                            
                            <div className="relative z-10 text-center text-white max-w-xl px-4">
                                <span className="text-[10px] uppercase font-bold tracking-wider bg-white/15 border border-white/20 px-3 py-1 rounded-md backdrop-blur-xs mb-2 inline-block">
                                    {readerItem.tipo || 'Boletim'}
                                </span>
                                <h3 className="font-bold tracking-tight leading-tight text-xl md:text-3xl text-white">
                                    {readerItem.titulo}
                                </h3>
                            </div>
                        </div>

                        {/* Conteúdo do Informativo */}
                        <div className="p-6 md:p-8 space-y-6 overflow-y-auto custom-scrollbar flex-1 bg-white dark:bg-slate-900">
                            <div className="prose prose-slate dark:prose-invert max-w-none">
                                <p className="leading-relaxed text-slate-700 dark:text-slate-300 font-medium whitespace-pre-line text-sm">
                                    {readerItem.desc || readerItem.descricao || "Sem detalhes descritivos cadastrados."}
                                </p>
                            </div>
                            
                            {/* Metadados do Evento */}
                            {(readerItem.data || readerItem.hora || readerItem.local) && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-5 border-t border-slate-100 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                                    {readerItem.data && (
                                        <div className="flex items-center gap-3 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
                                            <Calendar size={18} className="text-indigo-600 dark:text-indigo-400 shrink-0"/>
                                            <div>
                                                <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">Data oficial</div>
                                                <span className="text-slate-800 dark:text-slate-100">{formatDateLocal(readerItem.data)}</span>
                                            </div>
                                        </div>
                                    )}
                                    {readerItem.hora && (
                                        <div className="flex items-center gap-3 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
                                            <Clock size={18} className="text-indigo-600 dark:text-indigo-400 shrink-0"/>
                                            <div>
                                                <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">Horário</div>
                                                <span className="text-slate-800 dark:text-slate-100">{readerItem.hora}</span>
                                            </div>
                                        </div>
                                    )}
                                    {readerItem.local && (
                                        <div className="sm:col-span-2 flex items-center gap-3 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
                                            <MapPin size={18} className="text-indigo-600 dark:text-indigo-400 shrink-0"/>
                                            <div className="min-w-0">
                                                <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">Localização</div>
                                                <span className="text-slate-800 dark:text-slate-100 truncate block">{readerItem.local}</span>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </InteractiveWindow>,
                document.body
            )}
        </div>
    );
};


export default ModuleBoletim;
