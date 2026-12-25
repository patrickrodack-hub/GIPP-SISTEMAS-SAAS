import React, { useState, useEffect, useContext, createContext, useMemo, memo, useRef, isValidElement } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { toPng, toJpeg, toBlob } from 'html-to-image';
import { getAdminAuthHeaders } from '../services/adminSession';
import { appAlert } from '../utils/appDialogs';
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
  LayoutTemplate, MousePointerClick, Image, Baby, HardHat, ShieldCheck, QrCode, UserCircle, Maximize, Minimize, Scale,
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
import { LocationPickerMap } from './LocationPickerMap';
import { isValidLatLng, lookupBrazilianCep, parseCoordinate } from '../utils/churchLocationHelpers';
import { LicensePaymentPanel } from './LicensePaymentPanel';

// Cache global para otimizar e evitar transferências repetidas das logos dos bancos
const bancoLogoCache: Record<string, any> = {};

// Exporting component
const ModuleIgreja = () => {
    const { db, setDbState, setDoc, doc, dbFirestore, appId, addToast, user, openModal } = useContext(ChurchContext);
    const [data, setData] = useState(db.igreja || {});
    const [tab, setTab] = useState(1);
    const [verificandoPix, setVerificandoPix] = useState(false);
    const [buscandoCepSede, setBuscandoCepSede] = useState(false);
    const [salvandoFachada, setSalvandoFachada] = useState(false);
    const [newKeywords, setNewKeywords] = useState("");
    const [newResponse, setNewResponse] = useState("");

    const isMaster = useMemo(() => Boolean(
        String(user?.nivel || '').toLowerCase() === 'master' ||
        user?.nivel === 'dev' ||
        user?.id === 'dev'
    ), [user]);
    const isReadOnly = !isMaster;

    const requireMasterEdit = () => {
        if (!isMaster) {
            addToast("Apenas o usuário Master pode alterar os dados da igreja.", "warning");
            return false;
        }
        return true;
    };

    const handleAddFaq = () => {
        if (!requireMasterEdit()) return;
        if (!newKeywords.trim() || !newResponse.trim()) {
            addToast("Preencha as palavras-chave e a resposta automatizada da regra.", "warning");
            return;
        }
        const newRule = {
            id: String(Date.now()),
            keywords: newKeywords,
            response: newResponse
        };
        setData(prev => ({
            ...prev,
            bot_faq: [...(prev.bot_faq || []), newRule]
        }));
        setNewKeywords("");
        setNewResponse("");
        addToast("Nova regra de FAQ adicionada! Salve as alterações para persistir em Firestore.", "info");
    };

    const handleRemoveFaq = (id: string) => {
        if (!requireMasterEdit()) return;
        setData(prev => ({
            ...prev,
            bot_faq: (prev.bot_faq || []).filter((item: any) => item.id !== id)
        }));
        addToast("Regra removida. Lembre-se de salvar as alterações para persistir.", "info");
    };

    const handleBotAvatarUpload = (e: any) => {
        if (!requireMasterEdit()) return;
        const file = e.target.files[0];
        if (file) {
             if (file.size > 10 * 1024 * 1024) { 
                 addToast("A imagem do avatar deve ter no máximo 10MB.", "error");
                 return; 
             }
             const reader = new FileReader();
             reader.onloadend = async () => {
                 try {
                     const rawResult = reader.result as string;
                     const compressed = await resizeImageAndCompress(rawResult, 150, 150, 0.75);
                     setData(prev => ({...prev, bot_avatar: compressed}));
                     addToast("Avatar customizado carregado e otimizado com sucesso!", "success");
                 } catch (err) {
                     addToast("Erro ao processar imagem.", "error");
                 }
             };
             reader.readAsDataURL(file);
        }
    };

    useEffect(() => {
        if (db.igreja) {
            const defaults = {
                canon_denom: 'ASSEMBLEIAS DE DEUS',
                canon_convencao_nacional: db.igreja?.nome ? `CONVENÇÃO GERAL - ${db.igreja.nome.toUpperCase()}` : 'CONVENÇÃO DA IGREJA DO CADASTRO',
                canon_convencao_estadual: 'CONVENÇÃO ESTADUAL DOS MINISTROS DAS ASSEMBLEIAS DE DEUS',
                canon_declaracao_fe: 'TRINITÁRIA E PENTECOSTAL (DECLARAÇÃO DE FÉ DAS ASSEMBLEIAS DE DEUS)',
                canon_fundadores: 'GUNNAR VINGREN E DANIEL BERG',
                canon_ano_introducao: '1911 (BELÉM DO PARÁ)',
                canon_registro_geral: 'RE-AD-1911',
                // Default Ecclesiastical roles if not explicitly defined
                pastor_cargo: 'PASTOR PRESIDENTE',
                vice_presidente1_cargo: 'VICE-PRESIDENTE / PASTOR AUXILIAR',
                vice_presidente2_cargo: 'CO-PASTOR / EVANGELISTA',
                secretario1_cargo: '1º SECRETÁRIO / PRESBÍTERO',
                secretario2_cargo: '2º SECRETÁRIO / DIÁCONO',
                tesoureiro1_cargo: '1º TESOUREIRO / PRESBÍTERO',
                tesoureiro2_cargo: '2º TESOUREIRO / DIÁCONO',
                bot_name: db.igreja?.bot_name || 'Mary (Assistente Virtual)',
                bot_avatar: db.igreja?.bot_avatar || 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=200',
                bot_welcome: db.igreja?.bot_welcome || 'Olá 👋 Sou a assistente virtual Mary. Como posso ajudar você hoje?',
                bot_instructions: db.igreja?.bot_instructions || '',
                bot_faq: db.igreja?.bot_faq || [],
                ...db.igreja
            };
            setData(prev => ({
                ...defaults,
                ...prev,
                ...db.igreja,
                foto_fachada:
                    db.igreja.foto_fachada !== undefined
                        ? db.igreja.foto_fachada
                        : (prev.foto_fachada || ''),
            }));
        }
    }, [db.igreja]);

    useEffect(() => {
        if (!appId) return;
        let active = true;
        if (!db.igreja?.foto_fachada) {
            getMedia(`igreja_${appId}_foto_fachada`)
                .then((cached) => {
                    if (active && cached) {
                        setData((prev: any) => (prev.foto_fachada ? prev : { ...prev, foto_fachada: cached }));
                    }
                })
                .catch(() => {});
        }
        return () => { active = false; };
    }, [appId, db.igreja?.foto_fachada]);

    const menuItems = [
        {id: 1, label: 'Sede e Diretoria', icon: Building2},
        {id: 2, label: 'Congregações e Filiais', icon: MapPin},
        {id: 3, label: 'Assinatura (Licença)', icon: ShieldCheck}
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

    const handlePrintDocument = () => {
        const printContent = document.getElementById('constitucional-document');
        if (!printContent) return;
        
        const iframe = document.createElement('iframe');
        iframe.style.position = 'fixed';
        iframe.style.right = '0';
        iframe.style.bottom = '0';
        iframe.style.width = '0';
        iframe.style.height = '0';
        iframe.style.border = '0';
        document.body.appendChild(iframe);
        
        const docObj = iframe.contentWindow?.document || iframe.contentDocument;
        if (!docObj) return;
        
        docObj.write(`
            <html>
                <head>
                    <title>Declaração de Amparo Constitucional</title>
                    <style>
                        body { font-family: 'Inter', sans-serif; background-color: white; color: #1e293b; padding: 20px; }
                        @media print {
                            body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                        }
                    </style>
                    <link href="https://cdn.jsdelivr.net/npm/tailwindcss@2.2.19/dist/tailwind.min.css" rel="stylesheet">
                </head>
                <body>
                    <div style="font-family: 'Inter', sans-serif;">
                        ${printContent.innerHTML}
                    </div>
                    <script>
                        window.onload = function() {
                            window.print();
                            setTimeout(function() {
                                window.parent.document.body.removeChild(window.frameElement);
                            }, 500);
                        };
                    </script>
                </body>
            </html>
        `);
        docObj.close();
    };

    const handleExportPDF = () => {
        const element = document.getElementById('constitucional-document');
        if (!element) return;
        
        addToast("Gerando PDF oficial de alta resolução...", "info");
        
        html2canvas(element, {
            scale: 2,
            useCORS: true,
            backgroundColor: '#ffffff'
        }).then((canvas) => {
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF('p', 'mm', 'a4');
            const imgWidth = 210;
            const pageHeight = 297;
            const imgHeight = (canvas.height * imgWidth) / canvas.width;
            let heightLeft = imgHeight;
            let position = 0;

            pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
            heightLeft -= pageHeight;

            while (heightLeft >= 0) {
                position = heightLeft - imgHeight;
                pdf.addPage();
                pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
                heightLeft -= pageHeight;
            }
            
            pdf.save(`Declaracao_Amparo_CF88_${data.nome ? data.nome.replace(/\\s+/g, '_') : 'Igreja'}.pdf`);
            addToast("PDF baixado com sucesso!", "success");
        }).catch(e => {
            console.error(e);
            addToast("Erro ao gerar arquivo PDF.", "error");
        });
    };

    const sanitizeFirestorePayload = (rawObj: any) => {
        try {
            return JSON.parse(JSON.stringify(rawObj || {}));
        } catch {
            const clean: Record<string, any> = {};
            Object.entries(rawObj || {}).forEach(([k, v]) => {
                if (v !== undefined) clean[k] = v;
            });
            return clean;
        }
    };

    const persistFachadaPhoto = async (photoValue: string) => {
        setData((prev: any) => ({ ...prev, foto_fachada: photoValue }));
        if (setDbState) {
            setDbState((prev: any) => ({
                ...prev,
                igreja: { ...(prev?.igreja || {}), foto_fachada: photoValue },
            }));
        }
        try {
            if (photoValue) {
                await storeMedia(`igreja_${appId}_foto_fachada`, photoValue);
            }
        } catch {}

        let savedCloud = false;
        // 1. Documento dedicado (imune ao limite de 1MB do settings/config caso haja estatuto PDF ou papel de parede pesado)
        try {
            await setDoc(
                doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'settings', 'fachada'),
                { foto_fachada: photoValue, updated_at: new Date().toISOString() },
                { merge: true }
            );
            savedCloud = true;
        } catch (err) {
            console.warn('Falha ao gravar settings/fachada:', err);
        }

        // 2. Espelha também em settings/config quando dentro do limite do documento
        try {
            await setDoc(
                doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'settings', 'config'),
                { foto_fachada: photoValue },
                { merge: true }
            );
            savedCloud = true;
        } catch (err) {
            console.warn('settings/config próximo do limite de tamanho; fachada mantida em settings/fachada:', err);
        }

        return savedCloud;
    };

    const handleSave = async () => {
        if (!requireMasterEdit()) return;
        try {
            const { icone_sistema: _ignoreSysIcon, saas_nome_sistema: _ignoreSysName, ...rawPayload } = data || {};
            const churchDataPayload = sanitizeFirestorePayload(rawPayload);

            // Sempre garante a foto da fachada no documento dedicado antes de gravar o config principal
            if (typeof churchDataPayload.foto_fachada === 'string') {
                try {
                    await setDoc(
                        doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'settings', 'fachada'),
                        { foto_fachada: churchDataPayload.foto_fachada, updated_at: new Date().toISOString() },
                        { merge: true }
                    );
                } catch (err) {
                    console.warn('Sync fachada dedicado falhou:', err);
                }
            }

            // Se o documento config estiver muito grande (> 850KB), evita estourar o limite de 1MB do Firestore mantendo a fachada em settings/fachada
            const serializedBytes = new Blob([JSON.stringify(churchDataPayload)]).size;
            const configPayload =
                serializedBytes > 850000
                    ? (() => {
                          const { foto_fachada: _keptInDedicatedDoc, ...rest } = churchDataPayload;
                          return rest;
                      })()
                    : churchDataPayload;

            await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'settings', 'config'), configPayload, { merge: true });

            if (setDbState) {
                setDbState((prev: any) => ({
                    ...prev,
                    igreja: { ...(prev?.igreja || {}), ...churchDataPayload },
                }));
            }
            
            // --- REGISTO MASTER PARA O DESENVOLVEDOR ---
            try {
                await setDoc(doc(dbFirestore, 'artifacts', 'GIPP_MASTER', 'public', 'data', 'tenants', appId), {
                    id: appId,
                    nome: data.nome || 'Igreja Sem Nome',
                    pastor: data.pastor || '',
                    cidade: data.cidade || '',
                    uf: data.uf || '',
                    telefone: data.telefone || '',
                    licenca_status: data.licenca_status || db.igreja?.licenca_status || 'ativo',
                    ultimo_atualizacao: new Date().toISOString()
                }, { merge: true });
            } catch (err) { console.warn("Sync Master Firestore falhou", err); }

            // --- REGISTRO RESILIENTE NO BACKEND SERVER (IMUNE A QUEDAS DO FIREBASE) ---
            try {
                fetch('/api/tenants', {
                    method: 'POST',
                    headers: getAdminAuthHeaders({ 'Content-Type': 'application/json' }),
                    body: JSON.stringify({
                        id: appId,
                        nome: data.nome || 'Igreja Sem Nome',
                        pastor: data.pastor || '',
                        cidade: data.cidade || '',
                        uf: data.uf || '',
                        telefone: data.telefone || '',
                        licenca_status: data.licenca_status || db.igreja?.licenca_status || 'ativo'
                    })
                }).catch(() => {});
            } catch (err) {}
            // -------------------------------------------

            addToast("Dados da igreja atualizados!", "success");
        } catch (e: any) {
            console.error(e);
            addToast("Erro ao salvar os dados da igreja. Verifique o tamanho dos anexos e tente novamente.", "error");
        }
    };

    const handleEstatutoUpload = (e) => {
        if (!requireMasterEdit()) return;
        const file = e.target.files[0];
        if (file) {
             if (file.size > 2 * 1024 * 1024) { 
                 appAlert("O arquivo do Estatuto deve ter no máximo 2MB.", "warning");
                 return; 
             }
             const reader = new FileReader();
             reader.onloadend = () => {
                 setData({...data, estatuto_nome: file.name, estatuto_base64: reader.result});
                 addToast("Documento de estatuto importado com sucesso!", "success");
             };
             reader.readAsDataURL(file);
        }
    };

    const handleDownloadEstatuto = () => {
        if (!data.estatuto_base64) return;
        const link = document.createElement('a');
        link.href = data.estatuto_base64;
        link.download = data.estatuto_nome || 'estatuto_igreja.pdf';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleLogoUpload = (e) => {
        if (!requireMasterEdit()) return;
        const file = e.target.files[0];
        if (file) {
             if (file.size > 10 * 1024 * 1024) { 
                 addToast("A imagem deve ter no máximo 10MB.", "error");
                 return; 
             }
             const reader = new FileReader();
             reader.onloadend = async () => {
                 try {
                     const rawResult = reader.result as string;
                     const compressed = await resizeImageAndCompress(rawResult, 300, 300, 0.8);
                     setData({...data, logo: compressed});
                     addToast("Logo carregada e otimizada!", "success");
                 } catch (err) {
                     addToast("Erro ao processar imagem.", "error");
                 }
             };
             reader.readAsDataURL(file);
        }
    };

    const handleFachadaSedeUpload = (e: any) => {
        if (!requireMasterEdit()) return;
        const inputEl = e.target;
        const file = inputEl?.files?.[0];
        if (!file) return;
        if (file.size > 10 * 1024 * 1024) {
            addToast("A foto da fachada deve ter no máximo 10MB.", "error");
            inputEl.value = '';
            return;
        }
        setSalvandoFachada(true);
        const reader = new FileReader();
        reader.onloadend = async () => {
            try {
                const rawResult = reader.result as string;
                const compressed = await resizeImageAndCompress(rawResult, 760, 480, 0.72);
                const savedCloud = await persistFachadaPhoto(compressed);
                addToast(
                    savedCloud
                        ? "Foto da fachada salva com sucesso!"
                        : "Foto da fachada carregada localmente. Clique em Salvar Alterações para sincronizar.",
                    savedCloud ? "success" : "warning"
                );
            } catch {
                addToast("Erro ao processar a foto da fachada.", "error");
            } finally {
                setSalvandoFachada(false);
                if (inputEl) inputEl.value = '';
            }
        };
        reader.onerror = () => {
            setSalvandoFachada(false);
            if (inputEl) inputEl.value = '';
            addToast("Não foi possível ler o arquivo selecionado.", "error");
        };
        reader.readAsDataURL(file);
    };

    const handleRemoverFachadaSede = async () => {
        if (!requireMasterEdit()) return;
        setSalvandoFachada(true);
        try {
            await persistFachadaPhoto('');
            addToast("Foto da fachada removida!", "info");
        } finally {
            setSalvandoFachada(false);
        }
    };

    const handleBuscarCepSede = async () => {
        if (!requireMasterEdit()) return;
        const cepLimpo = String(data.cep || '').replace(/\D/g, '');
        if (cepLimpo.length !== 8) {
            addToast("Informe um CEP válido com 8 dígitos.", "warning");
            return;
        }
        setBuscandoCepSede(true);
        try {
            const found = await lookupBrazilianCep(cepLimpo);
            if (!found) {
                addToast("CEP não encontrado.", "warning");
                return;
            }
            setData((prev: any) => ({
                ...prev,
                endereco: found.logradouro || prev.endereco || '',
                bairro: found.bairro || prev.bairro || '',
                cidade: found.localidade || prev.cidade || '',
                uf: found.uf || prev.uf || '',
            }));
            addToast("Endereço preenchido pelo CEP! Clique em 'Buscar pelo Endereço' para marcar no mapa.", "success");
        } finally {
            setBuscandoCepSede(false);
        }
    };

    const handleIconeSistemaUpload = (e) => {
        if (!requireMasterEdit()) return;
        const file = e.target.files[0];
        if (file) {
             if (file.size > 10 * 1024 * 1024) { 
                 addToast("A imagem deve ter no máximo 10MB.", "error");
                 return; 
             }
             const reader = new FileReader();
             reader.onloadend = async () => {
                 try {
                     const rawResult = reader.result as string;
                     const compressed = await resizeImageAndCompress(rawResult, 150, 150, 0.8);
                     setData({...data, icone_sistema: compressed});
                     addToast("Ícone do sistema atualizado e otimizado!", "success");
                 } catch (err) {
                     addToast("Erro ao processar imagem.", "error");
                 }
             };
             reader.readAsDataURL(file);
        }
    };

    const handleBancoLogoUpload = (e) => {
        if (!requireMasterEdit()) return;
        const file = e.target.files[0];
        if (file) {
             if (file.size > 10 * 1024 * 1024) { 
                 addToast("A imagem deve ter no máximo 10MB.", "error");
                 return; 
             }
             const reader = new FileReader();
             reader.onloadend = async () => {
                 try {
                     const rawResult = reader.result as string;
                     const compressed = await resizeImageAndCompress(rawResult, 200, 100, 0.8);
                     setData({...data, banco_logo_base64: compressed, banco_logo: compressed});
                     addToast("Logo do banco alterada e otimizada com sucesso!", "success");
                 } catch (err) {
                     addToast("Erro ao processar imagem.", "error");
                 }
             };
             reader.readAsDataURL(file);
        }
    };

    const bancosList = [
        'Banco do Brasil (001)', 
        'Bradesco (237)', 
        'Caixa Econômica (104)', 
        'Itaú (341)', 
        'Nubank (260)', 
        'Santander (033)', 
        'Banco Inter (077)', 
        'C6 Bank (336)', 
        'Sicredi (748)', 
        'Sicoob (756)', 
        'Outro'
    ];
    
    const getBancoLogo = (banco) => {
        const domains = {
            'Banco do Brasil (001)': 'bb.com.br',
            'Bradesco (237)': 'bradesco.com.br',
            'Caixa Econômica (104)': 'caixa.gov.br',
            'Itaú (341)': 'itau.com.br',
            'Nubank (260)': 'nubank.com.br',
            'Santander (033)': 'santander.com.br',
            'Banco Inter (077)': 'bancointer.com.br',
            'C6 Bank (336)': 'c6bank.com.br',
            'Sicredi (748)': 'sicredi.com.br',
            'Sicoob (756)': 'sicoob.com.br'
        };
        const domain = domains[banco];
        // Busca a imagem oficial diretamente do site do banco
        return domain ? `https://icon.horse/icon/${domain}` : null;
    };

    const handleBancoSelect = async (v) => {
        if (!requireMasterEdit()) return;
        const logoUrl = getBancoLogo(v);

        // Verifica se a logo já está guardada na base de dados para a instituição selecionada
        if (db.igreja?.banco === v && db.igreja?.banco_logo_base64) {
            bancoLogoCache[v] = db.igreja.banco_logo_base64;
        }

        // Otimização: Se já tivermos a imagem em cache na memória, usamos instantaneamente
        if (bancoLogoCache[v]) {
            setData(prev => ({...prev, banco: v, banco_logo: logoUrl, banco_logo_base64: bancoLogoCache[v]}));
            return;
        }

        setData(prev => ({...prev, banco: v, banco_logo: logoUrl, banco_logo_base64: logoUrl})); // Feedback visual imediato
        
        if (logoUrl) {
            addToast("A capturar a logomarca no site oficial...", "info");
            try {
                const response = await fetch(logoUrl);
                const blob = await response.blob();
                const reader = new FileReader();
                reader.onloadend = () => {
                    bancoLogoCache[v] = reader.result; // Guarda em cache para não voltar a descarregar
                    setData(prev => ({...prev, banco_logo_base64: reader.result}));
                    addToast("Logo do banco guardada no sistema!", "success");
                };
                reader.readAsDataURL(blob);
            } catch (err) {
                console.warn("CORS bloqueou download direto. Usando link em tempo real.", err);
                addToast("Logo vinculada com sucesso!", "success");
            }
        } else {
            setData(prev => ({...prev, banco_logo_base64: null, banco_logo: null}));
        }
    };

    // A renovação de licença é processada exclusivamente por verificação bancária real no LicensePaymentPanel (sem liberação simulada).

    const lideresList = [
        { key: 'pastor', label: 'Pastor Presidente', defaultCargo: 'PASTOR PRESIDENTE' },
        { key: 'vice_presidente1', label: '1º Vice-Presidente', defaultCargo: 'VICE-PRESIDENTE' },
        { key: 'vice_presidente2', label: '2º Vice-Presidente', defaultCargo: 'VICE-PRESIDENTE' },
        { key: 'secretario1', label: '1º Secretário', defaultCargo: '1º SECRETÁRIO' },
        { key: 'secretario2', label: '2º Secretário', defaultCargo: '2º SECRETÁRIO' },
        { key: 'tesoureiro1', label: '1º Tesoureiro', defaultCargo: '1º TESOUREIRO' },
        { key: 'tesoureiro2', label: '2º Tesoureiro', defaultCargo: '2º TESOUREIRO' }
    ];

    return (
        <div className="h-full flex flex-col space-y-5 animate-entrance max-w-6xl mx-auto w-full">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-950/60 rounded-xl text-indigo-600 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-800/60 flex items-center justify-center shrink-0">
                        <Building2 size={24}/>
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">Igreja & Congregações</h2>
                        <p className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">Informações institucionais, diretoria e filiais.</p>
                    </div>
                </div>
                <div className="bg-slate-100/90 dark:bg-slate-800/80 p-1.5 rounded-2xl flex overflow-x-auto custom-scrollbar gap-1.5 border border-slate-200/80 dark:border-slate-700/80 w-full md:w-auto shrink-0">
                    {menuItems.map(item => <TabButton key={item.id} item={item} />)}
                </div>
            </div>

            <div className="flex-1 overflow-hidden">
                {tab === 1 && (
                    <div className={`p-6 md:p-8 rounded-2xl border shadow-xs overflow-y-auto custom-scrollbar h-full transition-colors ${isReadOnly ? 'bg-slate-100/85 dark:bg-slate-900/75 border-slate-200 dark:border-slate-800' : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800'}`}>
                        {isReadOnly && (
                            <div className="mb-6 flex items-center gap-3 rounded-xl bg-slate-200/75 dark:bg-slate-800/90 border border-slate-300/80 dark:border-slate-700 px-4 py-3 text-xs text-slate-700 dark:text-slate-300">
                                <Lock size={16} className="text-slate-600 dark:text-slate-400 shrink-0" />
                                <p className="leading-relaxed">
                                    <strong className="font-bold text-slate-900 dark:text-slate-100">Modo somente leitura:</strong> os dados da igreja só podem ser alterados pelo usuário <strong>Master</strong>. Você pode consultar todas as informações abaixo, mas a edição está bloqueada.
                                </p>
                            </div>
                        )}
                        <div className={`grid grid-cols-1 lg:grid-cols-2 gap-8 ${isReadOnly ? 'opacity-85' : ''}`}>
                            <div className="space-y-7">
                                <div className="space-y-5">
                                    <h3 className="font-bold text-sm text-indigo-700 dark:text-indigo-400 border-b border-slate-200 dark:border-slate-800 pb-2.5">1. Cadastro Institucional</h3>
                                    <div className="flex justify-center mb-4">
                                         {isReadOnly ? (
                                             <div className="w-32 h-32 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center bg-slate-200/60 dark:bg-slate-800/70 relative overflow-hidden cursor-not-allowed" title="Somente o usuário Master pode alterar a logo">
                                                 {data.logo ? <img src={data.logo} referrerPolicy="no-referrer" className="w-full h-full object-contain p-2 opacity-90" alt="Logo da Igreja" /> : <div className="text-center text-slate-400"><ImageIcon size={30} className="mx-auto mb-1"/><span className="text-xs font-medium">Logo</span></div>}
                                             </div>
                                         ) : (
                                             <label className="w-32 h-32 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-800/60 hover:bg-white dark:hover:bg-slate-800 transition-colors cursor-pointer relative overflow-hidden group">
                                                 {data.logo ? <img src={data.logo} referrerPolicy="no-referrer" className="w-full h-full object-contain p-2" alt="Logo da Igreja" /> : <div className="text-center text-slate-400"><ImageIcon size={30} className="mx-auto mb-1"/><span className="text-xs font-medium">Logo</span></div>}
                                                 <input type="file" className="hidden" accept="image/*" onChange={handleLogoUpload}/>
                                                 <div className="absolute inset-0 bg-slate-950/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white text-xs font-semibold">Alterar</div>
                                             </label>
                                         )}
                                    </div>
                                    <FormInput label="Nome Oficial da Igreja" value={data.nome} onChange={v=>setData({...data, nome:v})} required placeholder="Ex: Catedral da Assembleia de Deus..." disabled={isReadOnly} />
                                    <FormInput label="CNPJ" value={data.cnpj} onChange={v=>setData({...data, cnpj:v})} placeholder="00.000.000/0000-00" disabled={isReadOnly} />
                                    <div className="grid grid-cols-2 gap-4">
                                        <FormInput label="Data de Fundação" type="date" value={data.data_fundacao} onChange={v=>setData({...data, data_fundacao:v})} disabled={isReadOnly} />
                                        <FormInput label="Data de Emancipação" type="date" value={data.data_emancipacao} onChange={v=>setData({...data, data_emancipacao:v})} disabled={isReadOnly} />
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                                        <FormInput label="CEP" value={data.cep} onChange={v=>setData({...data, cep:v})} placeholder="00000-000" disabled={isReadOnly} className="!mb-0" />
                                        {!isReadOnly && (
                                            <button
                                                type="button"
                                                onClick={handleBuscarCepSede}
                                                disabled={buscandoCepSede}
                                                className="h-11 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                                            >
                                                {buscandoCepSede ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
                                                Buscar CEP
                                            </button>
                                        )}
                                        <FormInput label="Número" value={data.numero} onChange={v=>setData({...data, numero:v})} placeholder="Ex: 1500" disabled={isReadOnly} className="!mb-0" />
                                    </div>
                                    <FormInput label="Logradouro / Endereço" value={data.endereco} onChange={v=>setData({...data, endereco:v})} placeholder="Rua, Avenida..." disabled={isReadOnly} />
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <FormInput label="Bairro" value={data.bairro} onChange={v=>setData({...data, bairro:v})} placeholder="Ex: Centro" disabled={isReadOnly} className="!mb-0" />
                                        <FormInput label="Complemento / Referência" value={data.ponto_referencia} onChange={v=>setData({...data, ponto_referencia:v})} placeholder="Ex: Próximo à praça central" disabled={isReadOnly} className="!mb-0" />
                                    </div>
                                    <div className="grid grid-cols-3 gap-4">
                                        <div className="col-span-2"><FormInput label="Cidade" value={data.cidade} onChange={v=>setData({...data, cidade:v})} disabled={isReadOnly} /></div>
                                        <FormInput label="UF" value={data.uf} onChange={v=>setData({...data, uf:v})} disabled={isReadOnly} />
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <FormInput label="Telefone" value={data.telefone} onChange={v=>setData({...data, telefone:v})} placeholder="(00) 0000-0000" disabled={isReadOnly} className="!mb-0" />
                                        <FormInput label="WhatsApp da Secretaria" value={data.whatsapp} onChange={v=>setData({...data, whatsapp:v})} placeholder="(00) 90000-0000" disabled={isReadOnly} className="!mb-0" />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Horários dos Cultos (Exibido no Mapa do Portal)</label>
                                        <textarea
                                            value={data.horarios_cultos || ''}
                                            disabled={isReadOnly}
                                            onChange={e => { if (!isReadOnly) setData({ ...data, horarios_cultos: e.target.value }); }}
                                            rows={2}
                                            placeholder="Ex: Domingos 09h (EBD) e 18h30 • Quartas 19h30 (Ensino) • Sextas 19h30 (Oração)"
                                            className="w-full rounded-xl p-3 text-xs font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:border-indigo-500 outline-none transition-colors disabled:opacity-60"
                                        />
                                    </div>

                                    {/* Localização GPS & Mapa da Igreja Sede */}
                                    <div className="space-y-3 pt-2">
                                        <LocationPickerMap
                                            latitude={data.latitude}
                                            longitude={data.longitude}
                                            endereco={data.endereco}
                                            numero={data.numero}
                                            bairro={data.bairro}
                                            cidade={data.cidade}
                                            uf={data.uf}
                                            cep={data.cep}
                                            title="Localização GPS da Igreja Sede"
                                            isSede={true}
                                            disabled={isReadOnly}
                                            onCoordsChange={(lat, lng) =>
                                                setData((prev: any) => ({ ...prev, latitude: lat, longitude: lng }))
                                            }
                                            onNotify={(msg, type) => addToast(msg, type || 'info')}
                                        />
                                        <div className="grid grid-cols-2 gap-3">
                                            <FormInput
                                                label="Latitude"
                                                value={data.latitude ?? ''}
                                                onChange={v => setData({ ...data, latitude: v })}
                                                placeholder="-23.550520"
                                                disabled={isReadOnly}
                                                className="!mb-0"
                                            />
                                            <FormInput
                                                label="Longitude"
                                                value={data.longitude ?? ''}
                                                onChange={v => setData({ ...data, longitude: v })}
                                                placeholder="-46.633308"
                                                disabled={isReadOnly}
                                                className="!mb-0"
                                            />
                                        </div>
                                        <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
                                            <div className="flex items-center gap-3 min-w-0">
                                                {data.foto_fachada ? (
                                                    <img src={data.foto_fachada} alt="Fachada da Sede" className="w-14 h-10 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0" />
                                                ) : (
                                                    <div className="w-14 h-10 rounded-lg bg-slate-200/70 dark:bg-slate-700 flex items-center justify-center text-slate-400 shrink-0">
                                                        <Camera size={16} />
                                                    </div>
                                                )}
                                                <div className="min-w-0">
                                                    <p className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">Foto da Fachada da Sede (Opcional)</p>
                                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">Exibida no cartão de localização do Portal de Membros</p>
                                                </div>
                                            </div>
                                            {!isReadOnly && (
                                                <div className="flex items-center gap-1.5 shrink-0">
                                                    <label className={`px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:hover:bg-indigo-500/25 text-indigo-700 dark:text-indigo-300 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${salvandoFachada ? 'opacity-60 pointer-events-none' : ''}`}>
                                                        {salvandoFachada && <Loader2 size={12} className="animate-spin" />}
                                                        {salvandoFachada ? 'Salvando...' : (data.foto_fachada ? 'Trocar' : 'Enviar Foto')}
                                                        <input type="file" accept="image/*" className="hidden" onChange={handleFachadaSedeUpload} disabled={salvandoFachada} />
                                                    </label>
                                                    {data.foto_fachada && (
                                                        <button
                                                            type="button"
                                                            disabled={salvandoFachada}
                                                            onClick={handleRemoverFachadaSede}
                                                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/15 cursor-pointer disabled:opacity-50"
                                                            title="Remover foto da fachada"
                                                        >
                                                            <Trash2 size={14} />
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-slate-50/70 dark:bg-slate-800/50 p-5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-4">
                                    <div className="flex items-center gap-2 border-b border-slate-200/80 dark:border-slate-700 pb-2.5">
                                        <ScrollText size={16} className="text-amber-600 dark:text-amber-400"/>
                                        <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">2. Dados Canônicos da Denominação</h3>
                                    </div>
                                    <FormInput label="Organização Eclesiástica" value={data.canon_denom} onChange={v=>setData({...data, canon_denom:v})} placeholder="Ex: Assembleia de Deus" disabled={isReadOnly} />
                                    <FormInput label="Convenção Geral / Nacional" value={data.canon_convencao_nacional} onChange={v=>setData({...data, canon_convencao_nacional:v})} placeholder="Ex: Convenção Geral" disabled={isReadOnly} />
                                    <FormInput label="Convenção Estadual / Regional" value={data.canon_convencao_estadual} onChange={v=>setData({...data, canon_convencao_estadual:v})} placeholder="Ex: Convenção de Pastores do Estado" disabled={isReadOnly} />
                                    <FormInput label="Declaração de Fé Canônica" value={data.canon_declaracao_fe} onChange={v=>setData({...data, canon_declaracao_fe:v})} disabled={isReadOnly} />
                                    <div className="grid grid-cols-2 gap-4">
                                        <FormInput label="Pioneiros / Fundadores" value={data.canon_fundadores} onChange={v=>setData({...data, canon_fundadores:v})} disabled={isReadOnly} />
                                        <FormInput label="Ano de Introdução no BR" value={data.canon_ano_introducao} onChange={v=>setData({...data, canon_ano_introducao:v})} disabled={isReadOnly} />
                                    </div>
                                    <FormInput label="Registro Eclesiástico Consocial" value={data.canon_registro_geral} onChange={v=>setData({...data, canon_registro_geral:v})} placeholder="Inscrição Oficial da Sede" disabled={isReadOnly} />
                                </div>

                                <div className="bg-slate-50/70 dark:bg-slate-800/50 p-5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-4">
                                    <div className="flex items-center gap-2 border-b border-slate-200/80 dark:border-slate-700 pb-2.5">
                                        <FileText size={16} className="text-blue-600 dark:text-blue-400"/>
                                        <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">3. Estatuto Social & Regimento Interno</h3>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Resumo do Estatuto ou Regimento</label>
                                        <textarea 
                                            value={data.estatuto_resumo || ''} 
                                            disabled={isReadOnly}
                                            onChange={e=>{ if (!isReadOnly) setData({...data, estatuto_resumo: e.target.value.toUpperCase()}); }}
                                            className="w-full rounded-xl p-3.5 text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:border-indigo-500 outline-none h-32 uppercase transition-colors disabled:bg-slate-200/75 dark:disabled:bg-slate-800/80 disabled:text-slate-500 dark:disabled:text-slate-400 disabled:border-slate-300/70 dark:disabled:border-slate-700/70 disabled:cursor-not-allowed"
                                            placeholder="REGISTRE AQUI O RESUMO DO ESTATUTO OU DO REGIMENTO INTERNO..."
                                        />
                                    </div>
                                    <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200/80 dark:border-slate-700 space-y-3">
                                        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 block">Cópia do Estatuto Oficial (PDF/DOC)</span>
                                        <div className="flex items-center gap-3">
                                            {!isReadOnly && (
                                                <>
                                                    <input type="file" id="estatuto-upload" className="hidden" accept=".pdf,.doc,.docx" onChange={handleEstatutoUpload} />
                                                    <label htmlFor="estatuto-upload" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer flex items-center gap-2 shrink-0 whitespace-nowrap">
                                                        <UploadCloud size={15}/> Escolher Arquivo
                                                    </label>
                                                </>
                                            )}
                                            <div className="text-xs text-slate-600 dark:text-slate-400 truncate flex-1 font-medium">
                                                {data.estatuto_nome ? data.estatuto_nome : "Nenhum arquivo anexado"}
                                            </div>
                                            {data.estatuto_base64 && (
                                                <button type="button" onClick={handleDownloadEstatuto} className="p-2 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/70 dark:border-indigo-800/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-600 dark:text-indigo-400 rounded-lg transition-colors cursor-pointer" title="Baixar Estatuto Social">
                                                    <Download size={15}/>
                                                </button>
                                            )}
                                        </div>
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400">Arquivos salvos de forma privada no banco de dados (máx 2MB).</p>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-7">
                                <div className="space-y-4">
                                    <h3 className="font-bold text-sm text-purple-700 dark:text-purple-400 border-b border-slate-200 dark:border-slate-800 pb-2.5">4. Diretoria Executiva</h3>
                                    <div className="bg-slate-50/70 dark:bg-slate-800/50 p-5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-4 max-h-[700px] overflow-y-auto custom-scrollbar">
                                        <p className="text-xs text-slate-600 dark:text-slate-400">Configure o nome completo, o CPF e o cargo eclesiástico oficial dos responsáveis.</p>
                                        <div className="space-y-4">
                                            {lideresList.map(l => {
                                                const nameKey = l.key;
                                                const cpfKey = `${l.key}_cpf`;
                                                const cargoKey = `${l.key}_cargo`;
                                                return (
                                                    <div key={l.key} className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-3">
                                                        <span className="text-xs font-bold text-purple-700 dark:text-purple-400 block">{l.label}</span>
                                                        <FormInput 
                                                            label="Nome Computado" 
                                                            value={data[nameKey] || ''} 
                                                            onChange={v => setData({...data, [nameKey]: v})} 
                                                            placeholder={`Nome do ${l.label}`}
                                                            className="!mb-0"
                                                            disabled={isReadOnly}
                                                        />
                                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                                            <FormInput 
                                                                label="CPF" 
                                                                value={data[cpfKey] || ''} 
                                                                onChange={v => setData({...data, [cpfKey]: formatCPF(v)})} 
                                                                placeholder="000.000.000-00"
                                                                className="!mb-0"
                                                                disabled={isReadOnly}
                                                            />
                                                            <FormInput 
                                                                label="Cargo Eclesiástico" 
                                                                value={data[cargoKey] || l.defaultCargo} 
                                                                onChange={v => setData({...data, [cargoKey]: v})} 
                                                                placeholder="Ex: Pastor, Evangelista..."
                                                                className="!mb-0"
                                                                disabled={isReadOnly}
                                                            />
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <h3 className="font-bold text-sm text-emerald-700 dark:text-emerald-400 border-b border-slate-200 dark:border-slate-800 pb-2.5">5. Dados Bancários & PIX</h3>
                                    <div className="bg-slate-50/70 dark:bg-slate-800/50 p-5 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
                                        <div className="flex items-center gap-5 mb-5">
                                            <div className="flex-1">
                                                <FormSelect label="Instituição Bancária" value={data.banco} onChange={handleBancoSelect} options={bancosList} className="!mb-0" disabled={isReadOnly} />
                                            </div>
                                            {isReadOnly ? (
                                                <div className="w-24 h-24 bg-slate-200/70 dark:bg-slate-800/70 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center p-2 shrink-0 relative overflow-hidden cursor-not-allowed" title="Somente o usuário Master pode alterar a logo do banco">
                                                    {(data.banco_logo_base64 || data.banco_logo || getBancoLogo(data.banco)) ? (
                                                        <img src={data.banco_logo_base64 || data.banco_logo || getBancoLogo(data.banco)} referrerPolicy="no-referrer" alt={data.banco} className="w-full h-full object-contain rounded-lg p-1 opacity-85" onError={(e: any) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'block'; }} />
                                                    ) : null}
                                                    <Landmark size={30} className="text-slate-400 absolute" style={{ display: (data.banco_logo_base64 || data.banco_logo || getBancoLogo(data.banco)) ? 'none' : 'block' }}/>
                                                </div>
                                            ) : (
                                                <label className="w-24 h-24 bg-white dark:bg-slate-900 rounded-xl border-2 border-dashed border-emerald-300 dark:border-emerald-700 flex flex-col items-center justify-center p-2 shrink-0 relative overflow-hidden group cursor-pointer hover:bg-emerald-50 dark:hover:bg-slate-800 transition-colors" title="Clique para alterar a logo do banco manualmente">
                                                    {(data.banco_logo_base64 || data.banco_logo || getBancoLogo(data.banco)) ? (
                                                        <img src={data.banco_logo_base64 || data.banco_logo || getBancoLogo(data.banco)} referrerPolicy="no-referrer" alt={data.banco} className="w-full h-full object-contain rounded-lg p-1" onError={(e: any) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'block'; }} />
                                                    ) : null}
                                                    <Landmark size={30} className="text-emerald-500 absolute" style={{ display: (data.banco_logo_base64 || data.banco_logo || getBancoLogo(data.banco)) ? 'none' : 'block' }}/>
                                                    <input type="file" className="hidden" accept="image/*" onChange={handleBancoLogoUpload}/>
                                                    <div className="absolute inset-0 bg-slate-950/65 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white text-[10px] font-semibold text-center p-1">
                                                        <UploadCloud size={15} className="mb-1"/>
                                                        Alterar Logo
                                                    </div>
                                                </label>
                                            )}
                                        </div>
                                        <div className="grid grid-cols-2 gap-4 mb-4">
                                            <FormInput label="Agência" value={data.agencia} onChange={v=>setData({...data, agencia:v})} placeholder="Ex: 0001" className="!mb-0" disabled={isReadOnly} />
                                            <FormInput label="Conta" value={data.conta} onChange={v=>setData({...data, conta:v})} placeholder="Ex: 12345-6" className="!mb-0" disabled={isReadOnly} />
                                        </div>
                                        <FormSelect label="Tipo de Conta" value={data.tipo_conta} onChange={v=>setData({...data, tipo_conta:v})} options={['Corrente', 'Poupança']} className="!mb-0" disabled={isReadOnly} />
                                        
                                        <div className="mt-5 pt-5 border-t border-slate-200 dark:border-slate-700">
                                            <h4 className="text-xs font-bold text-emerald-700 dark:text-emerald-400 mb-3 flex items-center gap-2"><Zap size={15}/> Chave PIX Oficial</h4>
                                            <div className="flex flex-col sm:flex-row gap-5 items-center">
                                                <div className="flex-1 w-full">
                                                    <FormInput label="Chave PIX (CNPJ, Celular, E-mail)" preserveCase value={data.chave_pix} onChange={v=>setData({...data, chave_pix:v})} placeholder="CNPJ, E-mail, Celular ou Chave Aleatória" className="!mb-0" disabled={isReadOnly} />
                                                </div>
                                                {data.chave_pix && (
                                                    <div className="bg-white p-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800 flex flex-col items-center shrink-0">
                                                        <img src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(generatePixPayload(data.chave_pix, data.nome, data.cidade))}&color=047857`} referrerPolicy="no-referrer" alt="QR Code PIX" className="w-24 h-24 object-contain rounded-lg" />
                                                        <span className="text-[10px] font-semibold text-emerald-700 mt-1.5">QR Code Gerado</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="mt-8 flex justify-end pt-5 border-t border-slate-200 dark:border-slate-800 pb-6">
                            {isMaster ? (
                                <Button onClick={handleSave} variant="primary" className="px-6 py-3 text-sm font-semibold whitespace-nowrap shrink-0"><Save size={18}/> Salvar Alterações</Button>
                            ) : (
                                <div className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                                    <Lock size={14} /> Somente o usuário Master pode alterar os dados da igreja
                                </div>
                            )}
                        </div>
                    </div>
                )}
                
                {tab === 2 && (
                    <div className="h-full flex flex-col animate-entrance">
                        {isReadOnly && (
                            <div className="mb-4 flex items-center gap-3 rounded-xl bg-slate-200/75 dark:bg-slate-800/90 border border-slate-300/80 dark:border-slate-700 px-4 py-3 text-xs text-slate-700 dark:text-slate-300">
                                <Lock size={16} className="text-slate-600 dark:text-slate-400 shrink-0" />
                                <span>
                                    <strong className="font-bold text-slate-900 dark:text-slate-100">Modo somente leitura:</strong> apenas o usuário <strong>Master</strong> pode cadastrar, editar ou excluir congregações.
                                </span>
                            </div>
                        )}
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Sub-Sedes e Congregações</h3>
                            {isMaster && (
                                <Button onClick={() => openModal('congregacao')} variant="primary" className="whitespace-nowrap shrink-0"><Plus size={16}/> Nova Congregação</Button>
                            )}
                        </div>
                        <GenericTable 
                            title="" 
                            type="congregacao" 
                            data={db.congregacoes || []} 
                            readOnly={isReadOnly}
                            columns={[
                                {header: 'Congregação', key: 'nome', render: c => <span className="font-semibold text-slate-900 dark:text-slate-100">{c.nome}</span>},
                                {header: 'Dirigente', key: 'dirigente_id', render: c => db.membros.find(m=>m.id===c.dirigente_id)?.nome || <span className="text-slate-400 dark:text-slate-500 italic">Sem Dirigente</span>},
                                {header: 'Telefone', key: 'telefone'},
                                {header: 'Endereço', key: 'endereco', render: c => (
                                    <span className="text-xs text-slate-600 dark:text-slate-300">
                                        {[c.endereco, c.numero ? `nº ${c.numero}` : '', c.bairro, c.cidade].filter(Boolean).join(', ') || '—'}
                                    </span>
                                )},
                                {header: 'Mapa / GPS', key: 'latitude', render: c => {
                                    const ok = isValidLatLng(parseCoordinate(c.latitude ?? c.lat), parseCoordinate(c.longitude ?? c.lng));
                                    return ok ? (
                                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                                            <MapPin size={13} /> Mapeada
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-400">
                                            Sem GPS
                                        </span>
                                    );
                                }},
                                {header: 'Abertura', key: 'data_abertura', render: c => <span className="tabular-nums">{formatDateLocal(c.data_abertura)}</span>}
                            ]} 
                        />
                    </div>
                )}

                {tab === 3 && (
                    <div className="h-full overflow-y-auto custom-scrollbar pb-6 animate-entrance max-w-3xl mx-auto">
                        <div className="bg-slate-900 dark:bg-slate-950 rounded-2xl p-6 md:p-8 text-white shadow-sm relative overflow-hidden border border-slate-800">
                            <div className="text-center mb-8">
                                <div className="w-16 h-16 bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 rounded-2xl flex items-center justify-center mx-auto mb-4">
                                    <ShieldCheck size={32}/>
                                </div>
                                <h3 className="text-2xl font-bold mb-1 tracking-tight">Licença do Sistema</h3>
                                <p className="text-slate-400 text-sm">Situação atual da sua assinatura GIPP.</p>
                            </div>

                            <div className="bg-slate-800/70 p-5 rounded-xl border border-slate-700/80 flex justify-between items-center mb-8 gap-4 flex-wrap">
                                <div>
                                    <p className="text-xs text-slate-400 font-medium mb-1">Status da Assinatura</p>
                                    <p className={`font-bold text-lg flex items-center gap-2 ${db.igreja?.licenca_status === 'bloqueado' ? 'text-rose-400' : 'text-emerald-400'}`}>
                                        {db.igreja?.licenca_status === 'bloqueado' ? <><Ban size={18}/> Bloqueada</> : <><CheckCircle size={18}/> Ativa</>}
                                    </p>
                                </div>
                                <div className="text-right">
                                    <p className="text-xs text-slate-400 font-medium mb-1">Válida até</p>
                                    <p className="font-mono font-semibold text-base text-white tabular-nums">
                                        {db.igreja?.licenca_vencimento ? formatDateLocal(db.igreja.licenca_vencimento) : 'Vitalícia / Indefinida'}
                                    </p>
                                </div>
                            </div>

                            <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-6 md:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 text-center flex flex-col items-center">
                                <h4 className="font-bold text-lg mb-1.5 flex items-center gap-2 justify-center">
                                    <Zap size={20} className="text-emerald-600 dark:text-emerald-400"/> Renovar Assinatura (PIX)
                                </h4>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 max-w-md">
                                    Escaneie o QR Code ou utilize a chave PIX oficial. A renovação só é ativada após confirmação bancária real do gateway ou validação do comprovante pela controladoria.
                                </p>
                                
                                <LicensePaymentPanel
                                    appId={appId}
                                    churchName={db.igreja?.nome || appId}
                                    saasPixKey={db.igreja?.saas_chave_pix}
                                    saasOwnerName={db.igreja?.saas_nome_desenvolvedor || 'PATRICK PESSOA'}
                                    saasValor={Number(db.igreja?.saas_valor_mensalidade) || 99.9}
                                    userName={user?.nome || 'Administrador'}
                                    pagamentoPendenteFlag={Boolean(db.igreja?.licenca_pagamento_pendente)}
                                    addToast={addToast}
                                />
                            </div>
                        </div>
                    </div>
                )}

                {false && tab === 4 && (
                    <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 md:p-8 rounded-2xl overflow-y-auto custom-scrollbar h-full space-y-6 animate-entrance shadow-xs">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                            {/* Card 1: Aparência e Identidade */}
                            <div className="space-y-5 bg-slate-50/70 dark:bg-slate-800/50 p-6 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
                                <span className="text-xs font-bold tracking-wider text-indigo-700 dark:text-indigo-400 uppercase block mb-1">Aparência da Assistente Virtual</span>
                                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium pb-4 border-b border-slate-200 dark:border-slate-700">Customize a imagem facial, o nome e o modelo de atendimento do chatbot de suporte técnico para os operadores.</p>
                                
                                <FormInput 
                                    label="Nome da Assistente Virtual" 
                                    value={data.bot_name || ''} 
                                    onChange={v=>setData({...data, bot_name: v})} 
                                    placeholder="Ex: Mary (Assistente Virtual)" 
                                />

                                <div className="space-y-3">
                                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Selecionar Avatar da Assistente</label>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                        {[
                                            { name: "Mary", url: data.custom_mary_avatar || "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=200", tag: "PADRÃO", isMary: true },
                                            { name: "Sofia", url: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=200" },
                                            { name: "Gabriel", url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200" },
                                            { name: "Graça", url: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200" }
                                        ].map((av) => (
                                            <div key={av.name} className="relative group overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 transition-colors p-0">
                                                <button 
                                                    type="button"
                                                    onClick={() => setData({
                                                        ...data, 
                                                        bot_avatar: av.url,
                                                        bot_name: av.name === "Mary" ? "Mary (Assistente Virtual)" : av.name + " (Assistente Virtual)"
                                                    })}
                                                    className={`p-2 rounded-xl w-full h-full transition-colors flex flex-col items-center gap-1.5 bg-white dark:bg-slate-900 border-0 relative cursor-pointer ${data.bot_avatar === av.url ? 'ring-2 ring-indigo-500 opacity-100' : 'opacity-75 hover:opacity-100'}`}
                                                >
                                                    <img src={av.url} referrerPolicy="no-referrer" alt={av.name} className="w-12 h-12 rounded-lg object-cover" />
                                                    <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1 whitespace-nowrap">
                                                        {av.name}
                                                        {av.tag && <span className="text-emerald-600 dark:text-emerald-400 text-[9px] font-bold">· {av.tag}</span>}
                                                    </span>
                                                    {data.bot_avatar === av.url && (
                                                        <span className="absolute top-1 right-1 w-4 h-4 bg-indigo-600 text-white rounded-full flex items-center justify-center text-[9px] font-bold">✓</span>
                                                    )}
                                                </button>

                                                {av.isMary && (
                                                    <label className="absolute inset-x-0 bottom-0 bg-indigo-900/90 hover:bg-slate-900 text-white text-[9px] py-1 text-center font-semibold uppercase tracking-wider cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1">
                                                        <UploadCloud size={10}/> Importar
                                                        <input 
                                                            type="file" 
                                                            className="hidden" 
                                                            accept="image/*" 
                                                            onChange={(e) => {
                                                                const file = e.target.files?.[0];
                                                                if (file) {
                                                                    if (file.size > 10 * 1024 * 1024) { 
                                                                        addToast("A imagem do avatar deve ter no máximo 10MB.", "error");
                                                                        return; 
                                                                    }
                                                                    const reader = new FileReader();
                                                                    reader.onloadend = async () => {
                                                                        try {
                                                                            const rawResult = reader.result as string;
                                                                            const compressed = await resizeImageAndCompress(rawResult, 150, 150, 0.75);
                                                                            setData(prev => ({
                                                                                ...prev, 
                                                                                custom_mary_avatar: compressed,
                                                                                bot_avatar: compressed,
                                                                                bot_name: "Mary (Assistente Virtual)"
                                                                            }));
                                                                            addToast("Imagem da Mary customizada com sucesso!", "success");
                                                                        } catch (err) {
                                                                            addToast("Erro ao processar imagem.", "error");
                                                                        }
                                                                    };
                                                                    reader.readAsDataURL(file);
                                                                }
                                                            }}
                                                        />
                                                    </label>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-2 pt-2">
                                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Mensagem Inicial de Boas-vindas</label>
                                    <textarea 
                                        value={data.bot_welcome || ''} 
                                        onChange={e=>setData({...data, bot_welcome: e.target.value})}
                                        className="w-full text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-3.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 h-20"
                                        placeholder="Ex: Olá! Sou o assistente virtual..."
                                    />
                                </div>

                                <div className="space-y-2 pt-2">
                                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Instruções Customizadas para IA (Prompt de Sistema)</label>
                                    <textarea 
                                        value={data.bot_instructions || ''} 
                                        onChange={e=>setData({...data, bot_instructions: e.target.value})}
                                        className="w-full text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-3.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 h-28"
                                        placeholder="Diga à inteligência como se comportar ou regras internas adicionais da sua igreja (ex: horários dos cultos, regras de membresia)."
                                    />
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Estes dados alimentarão o modelo Gemini AI quando o usuário solicitar suporte técnico.</p>
                                </div>
                            </div>

                            {/* Card 2: Base de Conhecimento e FAQ */}
                            <div className="space-y-5 bg-slate-50/70 dark:bg-slate-800/50 p-6 rounded-xl border border-slate-200/80 dark:border-slate-700/80 flex flex-col h-full">
                                <div>
                                    <span className="text-xs font-bold tracking-wider text-indigo-700 dark:text-indigo-400 uppercase block mb-1">Base de Conhecimento (FAQ Automatizado)</span>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium pb-4 border-b border-slate-200 dark:border-slate-700">Configure respostas instantâneas automáticas mapeando palavras-chave específicas encontradas na dúvida do usuário.</p>
                                </div>

                                <div className="space-y-4 bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200/80 dark:border-slate-700">
                                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200 block">Adicionar Regra de FAQ</span>
                                    <FormInput 
                                        label="Palavras-chave (Separadas por vírgulas)" 
                                        value={newKeywords} 
                                        onChange={setNewKeywords} 
                                        placeholder="ex: pix, pagar, conta, dízimos" 
                                        className="!mb-3 text-xs"
                                    />
                                    <div className="space-y-1.5">
                                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Resposta Automatizada Instantânea</label>
                                        <textarea
                                            value={newResponse}
                                            onChange={e=>setNewResponse(e.target.value)}
                                            rows={3}
                                            className="w-full text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
                                            placeholder="Digite a resposta que a IA retornará imediatamente..."
                                        />
                                    </div>
                                    <Button onClick={handleAddFaq} variant="primary" className="w-full py-2.5 text-xs">
                                        <Plus size={14}/> Adicionar Regra
                                    </Button>
                                </div>

                                <div className="flex-1 space-y-3 max-h-[300px] overflow-y-auto custom-scrollbar pr-1 pt-2">
                                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">Regras Cadastradas</span>
                                    
                                    {(!data.bot_faq || data.bot_faq.length === 0) ? (
                                        <div className="text-center py-6 text-slate-400 dark:text-slate-500 bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl flex flex-col items-center px-4">
                                            <Newspaper size={28} className="mb-2 opacity-40"/>
                                            <span className="text-xs font-medium">Nenhuma regra customizada. O chatbot usará as regras padrão do sistema e a Inteligência Artificial.</span>
                                        </div>
                                    ) : (
                                        data.bot_faq.map((rule: any) => (
                                            <div key={rule.id} className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 rounded-xl p-4 flex justify-between items-start gap-4 animate-entrance">
                                                <div className="space-y-1 flex-1">
                                                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                                                        {(rule.keywords || '').split(',').map((kw: string, idx: number, arr: string[]) => (
                                                            <React.Fragment key={idx}>
                                                                <span>{kw.trim()}</span>
                                                                {idx < arr.length - 1 && <span aria-hidden="true" className="text-slate-400">·</span>}
                                                            </React.Fragment>
                                                        ))}
                                                    </div>
                                                    <p className="text-xs text-slate-600 dark:text-slate-300 font-medium leading-relaxed pt-1 whitespace-pre-wrap">{rule.response}</p>
                                                </div>
                                                <button 
                                                    type="button" 
                                                    onClick={() => handleRemoveFaq(rule.id)}
                                                    className="p-1.5 text-rose-500 hover:text-white hover:bg-rose-500 rounded-lg border border-rose-200 dark:border-rose-800/60 hover:border-transparent transition-colors shrink-0 cursor-pointer"
                                                    title="Excluir Regra"
                                                >
                                                    <Trash size={14}/>
                                                </button>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Save Trigger Card */}
                        <div className="mt-6 flex justify-end pt-5 border-t border-slate-200 dark:border-slate-800 pb-6">
                            <Button onClick={handleSave} variant="primary" className="px-6 py-3 text-sm font-semibold">
                                <Save size={18}/> Salvar Alterações
                            </Button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ModuleIgreja;
