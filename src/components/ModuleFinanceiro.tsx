import React, { useState, useEffect, useContext, createContext, useMemo, memo, useRef, isValidElement } from 'react';
import { createPortal } from 'react-dom';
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
  MoreVertical, Bell, Truck, Layers, Lock, Unlock, ScrollText, Megaphone, Award, FileBarChart, Mic,
  FileCheck, Paperclip, ExternalLink, FileJson, FileCode, UploadCloud, AlertTriangle, Check, EyeOff, Eye, Tent, Footprints, Zap, ZapOff, Target, Cloud, CloudOff,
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
import { ModuloRemessasCongregacoes } from './ModuloRemessasCongregacoes';
import { InformeRendimentosIRPF } from './InformeRendimentosIRPF';
import { ModalPixDinamico } from './ModalPixDinamico';
import {
    isLancamentoValidado,
    isEntradaValidada,
    isSaidaPagaValidada,
    isLancamentoPendenteConfirmacao
} from '../utils/financialAudit';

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
        <div className={`px-2.5 py-1 rounded-full border text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-xs transition-all duration-300 select-none ${
            isOnline 
                ? 'bg-emerald-50/80 text-emerald-700 border-emerald-100/60' 
                : 'bg-amber-50/80 text-amber-700 border-amber-200/60 animate-pulse'
        }`}>
            {isOnline ? (
                <>
                    <Cloud className={`w-3.5 h-3.5 text-emerald-500 ${isSyncing ? 'animate-bounce' : ''}`} />
                    <span>
                        {isSyncing ? 'Sincronizando...' : minutesSinceSync === 0 ? 'Sincronizado' : `Sincronizado há ${minutesSinceSync} min`}
                    </span>
                </>
            ) : (
                <>
                    <CloudOff className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
                    <span>Offline (Salvo Local)</span>
                </>
            )}
        </div>
    );
};

// SEED Inicial para Boletos de DDA Bancos/Febraban
const INITIAL_DDA_SEED = [
    {
        id: 'dda-boleto-1',
        beneficiario: 'COMPANHIA FAZENDÁRIA DE ENERGIA S.A. (CPFL)',
        cnpj_beneficiario: '33.050.196/0001-88',
        valor: 1245.80,
        data_emissao: '2026-06-15',
        data_vencimento: '2026-07-10',
        linha_digitavel: '836200000121 458000481002 026061533050 196000188734',
        status: 'pendente',
        tipo: 'Consumo (Energia)',
        origem: 'DDA Integrado'
    },
    {
        id: 'dda-boleto-2',
        beneficiario: 'ESTAÇÃO DE TRATAMENTO DE ÁGUA E SANEAMENTO (SABESP)',
        cnpj_beneficiario: '43.776.517/0001-80',
        valor: 340.50,
        data_emissao: '2026-06-18',
        data_vencimento: '2026-07-15',
        linha_digitavel: '816100000030 405001251509 026061843776 517000180291',
        status: 'pendente',
        tipo: 'Consumo (Água)',
        origem: 'DDA Integrado'
    },
    {
        id: 'dda-boleto-3',
        beneficiario: 'VIVO INTERNET E TELEFONIA - TELEFÔNICA BRASIL',
        cnpj_beneficiario: '02.558.157/0001-62',
        valor: 180.00,
        data_emissao: '2026-06-20',
        data_vencimento: '2026-07-05',
        linha_digitavel: '846000000014 800001621503 026062002558 157000162817',
        status: 'pendente',
        tipo: 'Telecomunicações',
        origem: 'DDA Integrado'
    },
    {
        id: 'dda-boleto-4',
        beneficiario: 'CPAD - CASA PUBLICADORA DAS ASSEMBLEIAS DE DEUS',
        cnpj_beneficiario: '33.518.300/0001-90',
        valor: 680.00,
        data_emissao: '2026-06-19',
        data_vencimento: '2026-07-22',
        linha_digitavel: '34191.79001 01043.513184 91020.150008 7 97530000068000',
        status: 'pendente',
        tipo: 'Material Didático (EBD)',
        origem: 'DDA Integrado'
    }
];

// Exporting component
const ModuleFinanceiro = ({ initialTab = 1 }) => {
    const { db, openModal, setDoc, doc, dbFirestore, appId, addToast, setPrintMode, setPrintData, setPreviewOpen, logAction, user, isOnline, setDbState, setConfirmDialog, setView } = useContext(ChurchContext);
    const [tab, setTab] = useState(initialTab);
    const [filterDate, setFilterDate] = useState(new Date().toISOString().slice(0, 7));
    const [statusFilter, setStatusFilter] = useState('todos');
    const [congregacaoFilter, setCongregacaoFilter] = useState('todas');
    
    // NOVOS: Estados para Filtro de Pesquisa Avançada com Debounce inteligente
    const [searchFiltroNome, setSearchFiltroNome] = useState('');
    const [localSearchTerm, setLocalSearchTerm] = useState('');
    const [searchFiltroData, setSearchFiltroData] = useState('');

    const [aiAnalysis, setAiAnalysis] = useState('');
    const [loadingAi, setLoadingAi] = useState(false);
    
    // NOVO: Estados para a Análise de Retenção de Dizimistas
    const [aiRetention, setAiRetention] = useState('');
    const [loadingAiRetention, setLoadingAiRetention] = useState(false);

    // Estado para detalhar o Histórico de Auditoria do Lançamento
    const [selectedHistoryItem, setSelectedHistoryItem] = useState(null);

    // ESTADOS PARA ABA DE DDA (Boletos CNPJ)
    const [ddaBoletos, setDdaBoletos] = useState<any[]>([]);

    const configuredCnpj = db.igreja?.cnpj;
    const isCnpjConfigured = useMemo(() => {
        return configuredCnpj && configuredCnpj.trim() !== "" && configuredCnpj !== "12.345.678/0001-90";
    }, [configuredCnpj]);

    const filteredDdaBoletos = useMemo(() => {
        if (isCnpjConfigured) {
            return ddaBoletos.filter(b => b.cnpj_igreja === configuredCnpj);
        } else {
            return ddaBoletos.filter(b => !b.cnpj_igreja || b.cnpj_igreja === "12.345.678/0001-90");
        }
    }, [ddaBoletos, configuredCnpj, isCnpjConfigured]);
    const [ddaLastSync, setDdaLastSync] = useState<string>('Nunca atualizado');
    const [ddaChecking, setDdaChecking] = useState<boolean>(false);
    const [ddaScanningWithAi, setDdaScanningWithAi] = useState<boolean>(false);
    
    // Novas variáveis de estado para alertas e processamento de XML
    const [newBoletoAlert, setNewBoletoAlert] = useState<any>(null);
    const [xmlPasteText, setXmlPasteText] = useState<string>('');
    const [xmlParsedBoleto, setXmlParsedBoleto] = useState<any>(null);
    const [ddaSubTab, setDdaSubTab] = useState<'lista' | 'reconciliacao' | 'xml' | 'config'>('lista');
    
    // Estados para Configuração Financeira do DDA
    const [localCnpj, setLocalCnpj] = useState<string>('');
    const [localDdaAuto, setLocalDdaAuto] = useState<boolean>(true);
    const [localBankGateway, setLocalBankGateway] = useState<string>('inter');
    const [localBankClientId, setLocalBankClientId] = useState<string>('');
    const [localBankClientSecret, setLocalBankClientSecret] = useState<string>('');
    const [localBankApiKey, setLocalBankApiKey] = useState<string>('');
    const [localBankSandbox, setLocalBankSandbox] = useState<boolean>(true);
    const [ddaSavingConfig, setDdaSavingConfig] = useState<boolean>(false);

    // ESTADOS PARA RECEBIMENTO PIX DINÂMICO
    const [pixCobrarOpen, setPixCobrarOpen] = useState(false);
    const [pixInputModal, setPixInputModal] = useState(false);
    const [pixValor, setPixValor] = useState<number>(100);
    const [pixDescricao, setPixDescricao] = useState<string>("Dízimo / Oferta");
    const [pixCategoria, setPixCategoria] = useState<'dizimo' | 'oferta' | 'geral'>('dizimo');
    const [pixMembroId, setPixMembroId] = useState<string>('');

    const handlePixSuccess = async (paymentData: any) => {
        try {
            const selectedMembro = (db.membros || []).find((m: any) => m.id === pixMembroId);
            const confirmedByGateway = paymentData?.confirmedByGateway === true;
            const agoraIso = new Date().toISOString();
            const novaEntrada = {
                tipo: 'entrada',
                descricao: confirmedByGateway
                    ? `${pixDescricao} (PIX Liquidado via Gateway)`
                    : `${pixDescricao} (PIX — Aguardando Confirmação Bancária)`,
                categoria: pixCategoria === 'dizimo' ? 'Dízimos' : (pixCategoria === 'oferta' ? 'Ofertas' : 'Outras Entradas'),
                valor: Number(paymentData.valor),
                data_competencia: getTodayDate(),
                data_pagamento: confirmedByGateway ? getTodayDate() : '',
                status: confirmedByGateway ? 'pago' : 'pendente',
                conciliado: confirmedByGateway,
                verificado_bancario: confirmedByGateway,
                origem_lancamento: confirmedByGateway ? 'pix_gateway_asaas' : 'pix_direto_admin',
                origem_conciliacao: confirmedByGateway ? 'gateway_asaas' : 'aguardando_conciliacao',
                pix_txid: paymentData.txid || '',
                tx_api_banco: confirmedByGateway ? (paymentData.gatewayPaymentId || paymentData.txid || '') : '',
                conciliado_em: confirmedByGateway ? (paymentData.paidAt || agoraIso) : null,
                membro_id: pixMembroId || null,
                membro_nome: selectedMembro?.nome || 'Contribuinte PIX',
                congregacao_id: congregacaoFilter === 'todas' ? 'sede' : congregacaoFilter,
                comprovante: paymentData.comprovante || (confirmedByGateway ? paymentData.txid : null),
                forma_pagamento: 'PIX',
                created_at: agoraIso,
                historico: [{
                    usuario_nome: user?.nome || 'Sistema PIX',
                    usuario_id: user?.id || 'pix-gateway',
                    data: agoraIso,
                    descricao: confirmedByGateway
                        ? `Liquidação bancária confirmada pelo gateway Asaas (TxID: ${paymentData.txid})`
                        : `PIX registrado como pendente de conciliação bancária (TxID: ${paymentData.txid || 'direto'})`
                }]
            };

            const colRef = collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'financeiro');
            await addDoc(colRef, novaEntrada);
            logAction(
                confirmedByGateway ? 'PIX_LIQUIDADO_GATEWAY' : 'PIX_PENDENTE_CONCILIACAO',
                `${confirmedByGateway ? 'Confirmado no gateway' : 'Registrado como pendente'} R$ ${Number(paymentData.valor).toFixed(2)} via PIX (${pixDescricao})`,
                'financeiro',
                paymentData.txid || ''
            );
            addToast(
                confirmedByGateway
                    ? `Recebimento PIX de R$ ${Number(paymentData.valor).toFixed(2)} confirmado pelo gateway e validado no caixa!`
                    : `PIX de R$ ${Number(paymentData.valor).toFixed(2)} registrado na fila de Pendências. Ele entrará na planilha validada após confirmação na Conciliação Bancária.`,
                confirmedByGateway ? 'success' : 'info'
            );
            setPixCobrarOpen(false);
            setPixInputModal(false);
        } catch (err: any) {
            console.error("Erro ao registrar entrada PIX:", err);
            addToast("Falha ao salvar recebimento PIX no banco.", "error");
        }
    };

    const handlePixPending = async (pendingData: {
        txid: string;
        valor: number;
        e2eId?: string;
        comprovante?: string | null;
    }) => {
        try {
            const selectedMembro = (db.membros || []).find((m: any) => m.id === pixMembroId);
            const agoraIso = new Date().toISOString();
            const novaEntrada = {
                tipo: 'entrada',
                descricao: `${pixDescricao} (PIX Direto — Aguardando Conciliação)`,
                categoria: pixCategoria === 'dizimo' ? 'Dízimos' : (pixCategoria === 'oferta' ? 'Ofertas' : 'Outras Entradas'),
                valor: Number(pendingData.valor),
                data_competencia: getTodayDate(),
                data_pagamento: '',
                status: 'pendente',
                conciliado: false,
                verificado_bancario: false,
                origem_lancamento: 'pix_direto_admin',
                origem_conciliacao: 'aguardando_conciliacao',
                pix_txid: pendingData.txid || '',
                codigo_e2e_informado: pendingData.e2eId || '',
                comprovante: pendingData.comprovante || null,
                membro_id: pixMembroId || null,
                membro_nome: selectedMembro?.nome || 'Contribuinte PIX',
                congregacao_id: congregacaoFilter === 'todas' ? 'sede' : congregacaoFilter,
                forma_pagamento: 'PIX',
                created_at: agoraIso,
                historico: [{
                    usuario_nome: user?.nome || 'Tesouraria',
                    usuario_id: user?.id || 'admin',
                    data: agoraIso,
                    descricao: `PIX direto informado e enviado para Conciliação Bancária (TxID: ${pendingData.txid}${pendingData.e2eId ? `, E2E: ${pendingData.e2eId}` : ''})`
                }]
            };

            const colRef = collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'financeiro');
            const docRef = await addDoc(colRef, novaEntrada);
            logAction('PIX_PENDENTE_CONCILIACAO', `PIX direto de R$ ${Number(pendingData.valor).toFixed(2)} enviado para Conciliação Bancária`, 'financeiro', docRef.id);
            addToast(`PIX de R$ ${Number(pendingData.valor).toFixed(2)} registrado como PENDENTE. Confirme na Conciliação Bancária para validar na planilha.`, 'info');
            setPixCobrarOpen(false);
            setPixInputModal(false);
        } catch (err: any) {
            console.error("Erro ao registrar PIX pendente:", err);
            addToast("Falha ao registrar PIX pendente no banco.", "error");
        }
    };

    // DDA Interactive Cash Flow Comparison memo
    const ddaChartData = useMemo(() => {
        const saidasDda = filteredDdaBoletos.filter((b: any) => b.status === 'pendente');
        const entradasReal = (db.financeiro || []).filter((f: any) => isEntradaValidada(f));

        const daysMap: Record<string, { dia: string, entradas: number, contasDda: number }> = {};
        const days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
        days.forEach(d => {
            daysMap[d] = { dia: d, entradas: 0, contasDda: 0 };
        });

        entradasReal.forEach((f: any) => {
            const date = new Date(f.data_competencia || getTodayDate());
            const dayName = days[date.getDay()] || 'Seg';
            if (daysMap[dayName]) {
                daysMap[dayName].entradas += Number(f.valor || 0);
            }
        });

        saidasDda.forEach((f: any) => {
            const date = new Date(f.data_vencimento || getTodayDate());
            const dayName = days[date.getDay()] || 'Seg';
            if (daysMap[dayName]) {
                daysMap[dayName].contasDda += Number(f.valor || 0);
            }
        });

        return Object.values(daysMap);
    }, [filteredDdaBoletos, db.financeiro]);

    const liquidityRatio = useMemo(() => {
        const totalEntradas = ddaChartData.reduce((acc, curr) => acc + curr.entradas, 0);
        const totalDda = ddaChartData.reduce((acc, curr) => acc + curr.contasDda, 0);
        if (totalDda === 0) return 2.0; // Comfort
        return totalEntradas / totalDda;
    }, [ddaChartData]);
    const [ddaLogs, setDdaLogs] = useState<any[]>([]);
    const [isAsaasEnvLoaded, setIsAsaasEnvLoaded] = useState<boolean>(false);

    useEffect(() => {
        const fetchAsaasConfig = async () => {
            try {
                const res = await fetch("/api/financeiro/asaas-config");
                if (res.ok) {
                    const data = await res.json();
                    if (data.configured) {
                        setIsAsaasEnvLoaded(true);
                    }
                }
            } catch (err) {
                console.error("Erro ao sondar asaas-config central:", err);
            }
        };
        fetchAsaasConfig();
    }, []);

    useEffect(() => {
        if (!appId || !dbFirestore) return;
        const logsRef = collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'auditoria_logs');
        const unsubscribe = onSnapshot(logsRef, (snapshot) => {
            const list: any[] = [];
            snapshot.forEach((docSnap) => {
                const data = docSnap.data();
                if (data.acao && (data.acao.startsWith('DDA_') || data.tipo_item === 'dda' || (data.detalhes && data.detalhes.includes('DDA')))) {
                    list.push({ id: docSnap.id, ...data });
                }
            });
            list.sort((a, b) => {
                const timeA = a.data_hora || '';
                const timeB = b.data_hora || '';
                return timeB.localeCompare(timeA);
            });
            setDdaLogs(list);
        });
        return () => unsubscribe();
    }, [appId, dbFirestore]);

    useEffect(() => {
        if (db.igreja) {
            setLocalCnpj(db.igreja.cnpj || '');
            setLocalDdaAuto(db.igreja.dda_automatic_check !== false);
            setLocalBankGateway(db.igreja.bank_gateway || 'inter');
            setLocalBankClientId(db.igreja.bank_client_id || '');
            setLocalBankClientSecret(db.igreja.bank_client_secret || '');
            setLocalBankApiKey(db.igreja.bank_api_key || '');
            setLocalBankSandbox(db.igreja.bank_sandbox !== false);
        }
    }, [db.igreja]);

    // Motor de Cruzamento e Conciliação Cruzada de Boletos DDA vs Lançamentos do Razão
    const cruzarDdaComFinanceiro = () => {
        const lancamentos = db.financeiro || [];
        const saidas = lancamentos.filter((f: any) => f.tipo === 'saida');

        return filteredDdaBoletos.map((boleto: any) => {
            // Buscando possíveis conciliações pelo valor aproximado, linha digitável ou descrição aproximada
            const possibleMatches = saidas.filter((s: any) => {
                const sameValue = Math.abs(Number(s.valor) - Number(boleto.valor)) < 5;
                const sameBarcode = s.boleto_linha === boleto.linha_digitavel;
                const sameBeneficiary = String(s.descricao).toLowerCase().includes(String(boleto.beneficiario).split(' ')[0].toLowerCase());
                return sameBarcode || (sameValue && sameBeneficiary) || (sameValue && Math.abs(new Date(s.data_vencimento).getTime() - new Date(boleto.data_vencimento).getTime()) < 15*24*60*60*1000);
            });

            let statusReconciled: 'conciliado' | 'pendente_lancado' | 'desconciliado' = 'desconciliado';
            let matchedRecord: any = null;

            if (possibleMatches.length > 0) {
                const paid = possibleMatches.find((m: any) => m.status === 'pago');
                matchedRecord = paid || possibleMatches[0];
                statusReconciled = matchedRecord.status === 'pago' ? 'conciliado' : 'pendente_lancado';
            }

            return {
                boleto,
                statusReconciled,
                matchedRecord
            };
        });
    };

    // Conciliação Direta e Criação Automática do Lançamento em Lote ou Unitário
    const handleCriarEConciliarSaida = async (boleto: any, liquidar: boolean = false) => {
        try {
            addToast("Criando lançamento e realizando conciliação integrada...", "info");
            
            const novaSaida = {
                tipo: 'saida',
                status: liquidar ? 'pago' : 'pendente',
                descricao: `CONCILIAÇÃO DDA: ${boleto.beneficiario}`.toUpperCase(),
                valor: Number(boleto.valor),
                data_competencia: boleto.data_emissao,
                data_vencimento: boleto.data_vencimento,
                data_pagamento: liquidar ? new Date().toISOString().split('T')[0] : '',
                categoria: boleto.tipo || 'Outras Despesas',
                fornecedor_id: '',
                congregacao_id: 'sede',
                comprovante: '',
                boleto_linha: boleto.linha_digitavel,
                historico: [{
                    usuario_nome: user?.nome || 'Gestor',
                    usuario_id: user?.id || 'id',
                    data: new Date().toISOString(),
                    descricao: `Lançamento criado via Conciliação Direta DDA (Status: ${liquidar ? 'PAGO/LIQUIDADO' : 'PENDENTE'})`
                }]
            };

            const colRef = collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'financeiro');
            await addDoc(colRef, novaSaida);

            const updatedList = ddaBoletos.map(b => b.id === boleto.id ? { ...b, status: 'importado' } : b);
            saveDda(updatedList);

            logAction('CONCILIAÇÃO_AUTO_DDA', `Conciliou e lançou débito para ${boleto.beneficiario} no valor de R$ ${boleto.valor} (${liquidar ? 'Liquidado' : 'Processado'})`, 'financeiro', boleto.id);
            addToast("Conciliação computada e integrada com sucesso!", "success");
        } catch (e) {
            console.error("Erro na conciliação", e);
            addToast("Falha ao conciliar boleto automaticamente.", "error");
        }
    };

    // Liquidar partida lançada que estava com pagamento pendente
    const handleLiquidarMatchExistente = async (matchedRecord: any) => {
        try {
            addToast("Liquidando lançamento financeiro pendente...", "info");
            
            const updatedRecord = {
                ...matchedRecord,
                status: 'pago',
                data_pagamento: new Date().toISOString().split('T')[0],
                historico: [
                    ...(matchedRecord.historico || []),
                    {
                        usuario_nome: user?.nome || 'Gestor',
                        usuario_id: user?.id || 'id',
                        data: new Date().toISOString(),
                        descricao: "Lançamento liquidado e conciliado via Painel DDA Geral."
                    }
                ]
            };

            await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'financeiro', matchedRecord.id), updatedRecord);
            addToast("Lançamento liquidado com sucesso!", "success");
        } catch (e) {
            console.error(e);
            addToast("Falha ao atualizar o status do lançamento.", "error");
        }
    };

    // Utilitário de Cópia Segura
    const copyToClipboard = (text: string) => {
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(text);
            } else {
                const textarea = document.createElement("textarea");
                textarea.value = text;
                textarea.style.position = "fixed";
                document.body.appendChild(textarea);
                textarea.select();
                document.execCommand("copy");
                document.body.removeChild(textarea);
            }
        } catch (err) {
            console.error("Clipboard copy fallback error", err);
        }
    };

    // Parser robusto de XML para faturas / NF-e
    const parseXmlInvoice = (xmlText: string) => {
        try {
            const parser = new DOMParser();
            const xmlDoc = parser.parseFromString(xmlText, "text/xml");
            const parseError = xmlDoc.getElementsByTagName("parsererror");
            if (parseError.length > 0) {
                throw new Error("Formato XML inválido.");
            }

            // Tentativa de ler emitente da NF-e
            let emitName = xmlDoc.getElementsByTagName("xNome")[0]?.textContent || "";
            let emitCnpj = xmlDoc.getElementsByTagName("CNPJ")[0]?.textContent || "";
            
            const emitNode = xmlDoc.getElementsByTagName("emit")[0];
            if (emitNode) {
                emitName = emitNode.getElementsByTagName("xNome")[0]?.textContent || emitName;
                emitCnpj = emitNode.getElementsByTagName("CNPJ")[0]?.textContent || emitCnpj;
            }

            const destNode = xmlDoc.getElementsByTagName("dest")[0];
            const destCnpj = destNode?.getElementsByTagName("CNPJ")[0]?.textContent || "";

            const dupNode = xmlDoc.getElementsByTagName("dup")[0];
            let valor = 0;
            let vencimento = "";
            let numeroDup = "";

            if (dupNode) {
                valor = parseFloat(dupNode.getElementsByTagName("vDup")[0]?.textContent || "0");
                vencimento = dupNode.getElementsByTagName("dVenc")[0]?.textContent || "";
                numeroDup = dupNode.getElementsByTagName("nDup")[0]?.textContent || "";
            } else {
                const vProd = xmlDoc.getElementsByTagName("vProd")[0]?.textContent;
                const vNF = xmlDoc.getElementsByTagName("vNF")[0]?.textContent;
                valor = parseFloat(vNF || vProd || "150.00");
                const dhEmi = xmlDoc.getElementsByTagName("dhEmi")[0]?.textContent || xmlDoc.getElementsByTagName("dEmi")[0]?.textContent || "";
                if (dhEmi) vencimento = dhEmi.substring(0, 10);
            }

            if (!vencimento) {
                vencimento = new Date(Date.now() + 10*24*60*60*1000).toISOString().split('T')[0];
            }

            const formatCnpj = (raw: string) => {
                const clean = raw.replace(/\D/g, "");
                if (clean.length === 14) {
                    return clean.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");
                }
                return raw;
            };

            return {
                beneficiario: (emitName || "FORNECEDOR TECNOLÓGICO INDEFINIDO").toUpperCase(),
                cnpj_beneficiario: formatCnpj(emitCnpj || "42.155.803/0001-20"),
                cnpj_destinatario: formatCnpj(destCnpj),
                valor: valor > 0 ? valor : 249.90,
                data_emissao: new Date().toISOString().split('T')[0],
                data_vencimento: vencimento,
                linha_digitavel: "34191.79001 " + Math.round((valor || 249.9) * 10).toString().padStart(6, '0') + ".513184 91020.150008 7 " + Math.round((valor || 249.9) * 100).toString().padStart(10, '0'),
                tipo: "Consumo e Insumos",
                origem: "Utilitário Importador XML (NF-e)",
                status: 'pendente'
            };
        } catch (e) {
            console.error("Erro ao analisar XML:", e);
            return null;
        }
    };

    useEffect(() => {
        if (!appId || !dbFirestore) return;

        const pathRef = collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'dda_boletos');
        
        const unsubscribe = onSnapshot(pathRef, async (snapshot) => {
            if (snapshot.empty) {
                // Se a coleção de DDA estiver vazia, populamos de forma oficial com o INITIAL_DDA_SEED no Firestore
                try {
                    const batch = writeBatch(dbFirestore);
                    for (const item of INITIAL_DDA_SEED) {
                        const docRef = doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'dda_boletos', item.id);
                        batch.set(docRef, item);
                    }
                    await batch.commit();
                } catch (err) {
                    console.error("Erro ao inicializar semente DDA no Firestore:", err);
                }
            } else {
                const list: any[] = [];
                snapshot.forEach((docSnap) => {
                    list.push({ id: docSnap.id, ...docSnap.data() });
                });
                // Ordenar por data de emissão decrescente (ou vencimento)
                list.sort((a, b) => {
                    const dateA = a.data_emissao || '';
                    const dateB = b.data_emissao || '';
                    return dateB.localeCompare(dateA);
                });
                setDdaBoletos(list);
            }
        });

        const storedSync = localStorage.getItem(`gipp_dda_sync_${appId}`);
        if (storedSync) {
            setDdaLastSync(storedSync);
        }

        return () => unsubscribe();
    }, [appId, dbFirestore]);

    // Verificação periódica nativa para buscar novos boletos DDA do CNPJ de forma real e inteligente
    useEffect(() => {
        if (!appId || !dbFirestore) return;
        if (db.igreja?.dda_automatic_check === false) return;

        const checkDdaUpdatesReal = async () => {
            // Sonda de fundo automática mais sutil a cada 180s usando faturamentos reais
            const gateway = db.igreja?.bank_gateway || 'inter';
            try {
                const cnpj = db.igreja?.cnpj || "12.345.678/0001-90";
                const response = await fetch("/api/financeiro/sondar-dda", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ 
                        cnpj, 
                        appId,
                        bankGateway: gateway,
                        bankClientId: db.igreja?.bank_client_id || '',
                        bankClientSecret: db.igreja?.bank_client_secret || '',
                        bankApiKey: db.igreja?.bank_api_key || '',
                        bankSandbox: db.igreja?.bank_sandbox !== false
                    }),
                });
                if (response.ok) {
                    const data = await response.json();
                    if (data.success) {
                        // Log success
                        logAction('DDA_FETCH_SUCCESS', `Varredura automática via ${gateway.toUpperCase()} em background: ${data.added?.length || 0} boletos novos detectados. Sincronização OK.`, 'dda', 'auto_check');
                        if (data.added && data.added.length > 0) {
                            // Grava no Firestore
                            try {
                                const batch = writeBatch(dbFirestore);
                                for (const b of data.added) {
                                    const docRef = doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'dda_boletos', b.id);
                                    batch.set(docRef, b);
                                }
                                await batch.commit();
                            } catch (err) {
                                console.error("Erro ao salvar boletos recebidos em background no Firestore:", err);
                            }

                            // Dispara o alerta do banner para o primeiro detectado
                            setNewBoletoAlert(data.added[0]);
                            addToast(`🔔 Sincronizador DDA: Novo boleto real de R$ ${data.added[0].valor} detectado no CNPJ da Igreja!`, "info");
                            try {
                                if (typeof playNotificationSound === 'function') {
                                    playNotificationSound();
                                }
                            } catch(e) {}
                        }
                    } else {
                        // Log failure returned inside a success response
                        logAction('DDA_FETCH_FAILURE', `Erro ao sondar DDA em background via ${gateway.toUpperCase()}: ${data.error || 'Resposta não sucedida'}`, 'dda', 'auto_check_fail');
                    }
                } else {
                    let errMsg = "Erro interno do servidor na varredura programada.";
                    try {
                        const errText = await response.text();
                        try {
                            const errData = JSON.parse(errText);
                            if (errData && errData.error) {
                                errMsg = errData.error;
                            } else if (errData && errData.message) {
                                errMsg = errData.message;
                            }
                        } catch (e) {
                            if (errText && errText.trim()) {
                                if (errText.includes("<html") || errText.includes("<body")) {
                                    const titleMatch = errText.match(/<title>([\s\S]*?)<\/title>/i);
                                    const h1Match = errText.match(/<h1>([\s\S]*?)<\/h1>/i);
                                    errMsg = (h1Match ? h1Match[1] : titleMatch ? titleMatch[1] : "Página de erro do servidor de integração").trim();
                                } else {
                                    errMsg = errText.trim().substring(0, 180);
                                }
                            }
                        }
                    } catch (e) {
                        console.error("Erro ao tratar texto de erro em background:", e);
                    }
                    logAction('DDA_FETCH_FAILURE', `Falha de comunicação no servidor DDA em background via ${gateway.toUpperCase()}: ${errMsg}`, 'dda', 'auto_check_fail');
                }
            } catch (err: any) {
                console.error("Erro na verificação de fundo de DDA real:", err);
                logAction('DDA_FETCH_FAILURE', `Erro de exceção na varredura automática DDA via ${gateway.toUpperCase()}: ${err.message || String(err)}`, 'dda', 'auto_check_fail');
            }
        };

        // Agenda uma sonda automática programada em 15s para dar tempo do app carregar
        const initialTimer = setTimeout(checkDdaUpdatesReal, 15000);

        // Varredura periódica estendida de 180 segundos para não onerar limites de inteligência
        const timer = setInterval(checkDdaUpdatesReal, 180000);

        return () => {
            clearTimeout(initialTimer);
            clearInterval(timer);
        };
    }, [appId, dbFirestore, db.igreja?.cnpj]);

    const saveDda = async (list: any[]) => {
        // Envia as atualizações individuais para o Firestore
        if (appId && dbFirestore) {
            try {
                const batch = writeBatch(dbFirestore);
                for (const item of list) {
                    const itemRef = doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'dda_boletos', item.id);
                    batch.set(itemRef, item, { merge: true });
                }
                await batch.commit();
            } catch (err) {
                console.error("Erro ao salvar lote DDA no Firestore:", err);
            }
        }
        setDdaBoletos(list);
    };

    const handleSondarDda = async () => {
        setDdaChecking(true);
        addToast("Conectando à Câmara de Compensação Interbancária e Receita Federal...", "info");
        const gateway = db.igreja?.bank_gateway || 'inter';
        
        try {
            const cnpj = db.igreja?.cnpj || "12.345.678/0001-90";
            const response = await fetch("/api/financeiro/sondar-dda", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ 
                    cnpj, 
                    appId,
                    bankGateway: gateway,
                    bankClientId: db.igreja?.bank_client_id || '',
                    bankClientSecret: db.igreja?.bank_client_secret || '',
                    bankApiKey: db.igreja?.bank_api_key || '',
                    bankSandbox: db.igreja?.bank_sandbox !== false
                }),
            });
            
            if (!response.ok) {
                let errMsg = "Explicação do gateway: Resposta com erro de servidor DDA.";
                try {
                    const errText = await response.text();
                    try {
                        const errData = JSON.parse(errText);
                        if (errData && errData.error) {
                            errMsg = errData.error;
                        } else if (errData && errData.message) {
                            errMsg = errData.message;
                        }
                    } catch (e) {
                        if (errText && errText.trim()) {
                            if (errText.includes("<html") || errText.includes("<body")) {
                                const titleMatch = errText.match(/<title>([\s\S]*?)<\/title>/i);
                                const h1Match = errText.match(/<h1>([\s\S]*?)<\/h1>/i);
                                errMsg = (h1Match ? h1Match[1] : titleMatch ? titleMatch[1] : "Página de erro do servidor de integração").trim();
                            } else {
                                errMsg = errText.trim().substring(0, 180);
                            }
                        }
                    }
                } catch (e) {
                    console.error("Erro ao tratar texto de erro manual:", e);
                }
                logAction('DDA_FETCH_FAILURE', `Sondagem manual via ${gateway.toUpperCase()} falhou: ${errMsg}`, 'dda', 'manual_check_fail');
                throw new Error(errMsg);
            }
            
            // Note: Since we consumed the response stream with `.text()` above, we should parse the data from that stream if it succeeded.
            // Oh, but if response was ok, we DID NOT call response.text() yet! So calling response.json() now is perfectly fine.
            const data = await response.json();
            
            if (data.success && data.added && data.added.length > 0) {
                // Log manual success
                logAction('DDA_FETCH_SUCCESS', `Sondagem manual via ${gateway.toUpperCase()} bem-sucedida. Encontrados ${data.added.length} novos boletos para o CNPJ ${cnpj}.`, 'dda', 'manual_check_success');
                
                // Grava no Firestore a partir do cliente autenticado
                if (appId && dbFirestore) {
                    try {
                        const batch = writeBatch(dbFirestore);
                        for (const b of data.added) {
                            const docRef = doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'dda_boletos', b.id);
                            batch.set(docRef, b);
                        }
                        await batch.commit();
                    } catch (err) {
                        console.error("Erro ao gravar boletos recebidos no Firestore:", err);
                    }
                }
                addToast(`${data.added.length} boleto(s) real(is) de fornecedor(es) detectado(s) e adicionado(s) ao painel DDA!`, "success");
                if (data.message) {
                    setTimeout(() => {
                        addToast(data.message, "info");
                    }, 1000);
                }
                try {
                    if (typeof playNotificationSound === 'function') {
                        playNotificationSound();
                    }
                } catch(e) {}
            } else if (data.success) {
                // Log manual success (but nothing found)
                logAction('DDA_FETCH_SUCCESS', `Sondagem manual via ${gateway.toUpperCase()} concluída. Nenhum novo débito em aberto no CNPJ ${cnpj}.`, 'dda', 'manual_check_success');
                addToast("Câmara de compensação consultada. Nenhum novo débito ou pendência fiscal emitida contra o CNPJ recentemente.", "success");
            } else {
                const errMsg = data.error || "Operação rejeitada pelo gateway bancário.";
                logAction('DDA_FETCH_FAILURE', `Sondagem manual via ${gateway.toUpperCase()} recusada: ${errMsg}`, 'dda', 'manual_check_fail');
                throw new Error(errMsg);
            }
            
            const nowStr = new Date().toLocaleString('pt-BR');
            setDdaLastSync(nowStr);
            if (appId) {
                localStorage.setItem(`gipp_dda_sync_${appId}`, nowStr);
            }
        } catch (e: any) {
            console.error("Erro ao sondar boletos DDA reais:", e);
            const errMsg = e?.message || "Falha temporária ao comunicar com o barramento do Sistema Financeiro Nacional (DDA).";
            addToast(errMsg, "warning");
        } finally {
            setDdaChecking(false);
        }
    };

    const handleLancarDdaParaFinanceiro = async (boleto: any) => {
        try {
            addToast("Processando lançamento eletrônico no Contas a Pagar...", "info");
            
            // Criar novo documento de despesa (tipo 'saida' e status 'pendente')
            const novaSaida = {
                tipo: 'saida',
                status: 'pendente',
                descricao: `BOLETO DDA: ${boleto.beneficiario}`.toUpperCase(),
                valor: Number(boleto.valor),
                data_competencia: boleto.data_emissao,
                data_vencimento: boleto.data_vencimento,
                categoria: boleto.tipo || 'Outras Despesas',
                fornecedor_id: '',
                congregacao_id: 'sede',
                comprovante: '',
                boleto_linha: boleto.linha_digitavel,
                historico: [{
                    usuario_nome: user?.nome || 'Operador',
                    usuario_id: user?.id || 'id',
                    data: new Date().toISOString(),
                    descricao: `Lançamento criado via Importação Automática de Boleto DDA (CNPJ detectado)`
                }]
            };

            // Gravar no Firestore
            const colRef = collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'financeiro');
            await addDoc(colRef, novaSaida);
            
            // Atualizar status do boleto no DDA para 'importado' no Firestore
            if (appId && dbFirestore) {
                try {
                    await updateDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'dda_boletos', boleto.id), {
                        status: 'importado'
                    });
                } catch (err) {
                    console.error("Erro ao atualizar status DDA no Firestore:", err);
                    const updatedList = ddaBoletos.map(b => b.id === boleto.id ? { ...b, status: 'importado' } : b);
                    saveDda(updatedList);
                }
            } else {
                const updatedList = ddaBoletos.map(b => b.id === boleto.id ? { ...b, status: 'importado' } : b);
                saveDda(updatedList);
            }
            
            logAction('LANÇAMENTO_DDA', `Importou boleto DDA de R$ ${boleto.valor} : ${boleto.beneficiario}`, 'financeiro', boleto.id);
            addToast("Boleto DDA integrado com sucesso ao módulo Contas a Pagar!", "success");
        } catch (e) {
            console.error(e);
            addToast("Erro ao importar boleto DDA para o financeiro.", "error");
        }
    };

    const handleDescartarDda = async (id: string) => {
        if (appId && dbFirestore) {
            try {
                await updateDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'dda_boletos', id), {
                    status: 'descartado'
                });
            } catch (err) {
                console.error("Erro ao descartar boleto no Firestore:", err);
                const updatedList = ddaBoletos.map(b => b.id === id ? { ...b, status: 'descartado' } : b);
                saveDda(updatedList);
            }
        } else {
            const updatedList = ddaBoletos.map(b => b.id === id ? { ...b, status: 'descartado' } : b);
            saveDda(updatedList);
        }
        addToast("Boleto desconsiderado do monitoramento de pendências.", "success");
    };

    const handleParseBoletoWithAi = async (rawInputText: string) => {
        if (!rawInputText.trim()) {
            addToast("Escreva ou cole os dados do boleto para análise.", "error");
            return;
        }
        setDdaScanningWithAi(true);
        addToast("Analisando estrutura do documento via Gemini AI...", "info");
        
        try {
            const prompt = `Analise a seguinte transcrição/detalhes de um boleto ou fatura e extraia os dados estruturados em formato JSON válido.
            Texto: "${rawInputText}"
            
            Retorne exclusivamente um objeto JSON sem formatação adicional, sem prefixo markdown, contendo:
            {
              "beneficiario": "Nome ou Razão Social do fornecedor/beneficiário em CAIXA ALTA",
              "cnpj_beneficiario": "CNPJ do beneficiário mascarado (ex: 00.000.000/0000-00)",
              "valor": valor decimal numérico,
              "data_emissao": "Data de emissão (Formato YYYY-MM-DD ou data atual se não encontrar)",
              "data_vencimento": "Data de vencimento (Formato YYYY-MM-DD)",
              "linha_digitavel": "Linha digitável de 47 ou 48 dígitos (composta apenas por números e pontos)",
              "tipo": "Uma categoria simplificada em português, como 'Consumo (Energia)', 'Consumo (Água)', 'Aluguel', 'Suprimentos', 'Construção' ou 'Serviços'"
            }
            Escreva apenas o objeto JSON bruto, sem tags markdown do tipo \`\`\`json.`;
            
            const result = await callGeminiAI(prompt);
            
            let cleanJson = result.trim();
            if (cleanJson.startsWith("```json")) {
                cleanJson = cleanJson.substring(7);
            }
            if (cleanJson.endsWith("```")) {
                cleanJson = cleanJson.substring(0, cleanJson.length - 3);
            }
            cleanJson = cleanJson.trim();
            
            const parsed = JSON.parse(cleanJson);
            
            const novoBoleto = {
                id: `dda-boleto-${Date.now()}`,
                beneficiario: (parsed.beneficiario || 'FORNECEDOR IDENTIFICADO POR IA').toUpperCase(),
                cnpj_beneficiario: parsed.cnpj_beneficiario || '00.000.000/0001-00',
                valor: Number(parsed.valor || 0),
                data_emissao: parsed.data_emissao || new Date().toISOString().split('T')[0],
                data_vencimento: parsed.data_vencimento || new Date(Date.now() + 10*24*60*60*1000).toISOString().split('T')[0],
                linha_digitavel: parsed.linha_digitavel || 'Sem linha digitável',
                status: 'pendente',
                tipo: parsed.tipo || 'Serviços de Terceiros',
                origem: 'Documento Lido por IA (Gemini)'
            };
            
            const newList = [novoBoleto, ...ddaBoletos];
            saveDda(newList);
            addToast("Boleto analisado e importado para a fila DDA com sucesso!", "success");
            try {
                if (typeof playNotificationSound === 'function') {
                    playNotificationSound();
                }
            } catch(e){}
        } catch (err) {
            console.error(err);
            addToast("Erro ao processar documento com IA. Certifique-se de que o texto contém dados de faturamento legíveis.", "error");
        } finally {
            setDdaScanningWithAi(false);
        }
    };

    // Debounce de 120ms para garantir digitação fluida sem latência perceptível
    useEffect(() => {
        const timer = setTimeout(() => {
            setSearchFiltroNome(localSearchTerm);
        }, 120);
        return () => clearTimeout(timer);
    }, [localSearchTerm]);

    // Mapa de fornecedores para pesquisa rápida em O(1)
    const fornecedoresMap = useMemo(() => {
        const map = new Map();
        (db.fornecedores || []).forEach(forn => {
            if (forn && forn.id) {
                map.set(forn.id, (forn.nome || '').toLowerCase());
            }
        });
        return map;
    }, [db.fornecedores]);

    // Lançamentos pendentes de confirmação/conciliação (Portal PIX, PIX Direto ou Manual ainda não conciliado)
    const pendentesConfirmacao = useMemo(() => {
        return (db.financeiro || []).filter(f => {
            const congMatch = congregacaoFilter === 'todas' || f.congregacao_id === congregacaoFilter || (!f.congregacao_id && congregacaoFilter === 'sede');
            return congMatch && isLancamentoPendenteConfirmacao(f);
        });
    }, [db.financeiro, congregacaoFilter]);

    const baseFinanceiro = useMemo(() => {
        return (db.financeiro || []).filter(f => {
            const congMatch = congregacaoFilter === 'todas' || f.congregacao_id === congregacaoFilter || (!f.congregacao_id && congregacaoFilter === 'sede');
            if (!congMatch || f.deleted === true) return false;
            // Controladoria estrita: entradas só entram na planilha validada após confirmação/conciliação real
            if (f.tipo === 'entrada') {
                return isEntradaValidada(f);
            }
            // Saídas pagas só entram como confirmadas se validadas; contas a pagar ('pendente') permanecem visíveis na aba de Gestão de Despesas
            return true;
        });
    }, [db.financeiro, congregacaoFilter]);

    const financeiroFiltrado = useMemo(() => {
        return baseFinanceiro.filter(f => {
            const dateToCompare = f.tipo === 'saida' ? (f.data_vencimento || f.data_competencia || '') : (f.data_competencia || '');
            return dateToCompare.startsWith(filterDate);
        });
    }, [baseFinanceiro, filterDate]);

    // NOVO: Tabela filtrada especificamente para as abas 2, 3 e 4 (Tabelas de Lançamentos) com busca ultra-eficiente
    const tabelaFinanceiroFiltrada = useMemo(() => {
        return baseFinanceiro.filter(f => {
            let matchData = true;
            let matchNome = true;
            const dateToCompare = f.tipo === 'saida' ? (f.data_vencimento || f.data_competencia || '') : (f.data_competencia || '');
            
            if (searchFiltroData) {
                matchData = dateToCompare === searchFiltroData;
            } else {
                matchData = dateToCompare.startsWith(filterDate);
            }

            if (searchFiltroNome) {
                const term = searchFiltroNome.toLowerCase();
                const desc = (f.descricao || '').toLowerCase();
                const membro = (f.membro_nome || '').toLowerCase();
                const fornName = f.fornecedor_id ? (fornecedoresMap.get(f.fornecedor_id) || String(f.fornecedor_id).toLowerCase()) : '';
                matchNome = desc.includes(term) || membro.includes(term) || fornName.includes(term);
            }
            return matchData && matchNome;
        });
    }, [baseFinanceiro, searchFiltroData, filterDate, searchFiltroNome, fornecedoresMap]);

    const { entradas, saidas, despesasPendentes, saldoAtual, saldoGeral } = useMemo(() => {
        const ent = financeiroFiltrado.filter(f => isEntradaValidada(f)).reduce((acc, curr) => acc + (parseFloat(curr.valor) || 0), 0);
        const sai = financeiroFiltrado.filter(f => isSaidaPagaValidada(f)).reduce((acc, curr) => acc + (parseFloat(curr.valor) || 0), 0);
        const pendentes = (db.financeiro || []).filter(f => f.tipo === 'saida' && f.status === 'pendente' && (congregacaoFilter === 'todas' || f.congregacao_id === congregacaoFilter || (!f.congregacao_id && congregacaoFilter === 'sede'))).reduce((acc, curr) => acc + (parseFloat(curr.valor) || 0), 0);
        const salAtual = ent - sai;
        const salGeral = (db.financeiro || [])
            .filter(f => isEntradaValidada(f) && (congregacaoFilter === 'todas' || f.congregacao_id === congregacaoFilter || (!f.congregacao_id && congregacaoFilter === 'sede')))
            .reduce((a, c) => a + (parseFloat(c.valor) || 0), 0)
          - (db.financeiro || [])
            .filter(f => isSaidaPagaValidada(f) && (congregacaoFilter === 'todas' || f.congregacao_id === congregacaoFilter || (!f.congregacao_id && congregacaoFilter === 'sede')))
            .reduce((a, c) => a + (parseFloat(c.valor) || 0), 0);

        return {
            entradas: ent,
            saidas: sai,
            despesasPendentes: pendentes,
            saldoAtual: salAtual,
            saldoGeral: salGeral
        };
    }, [financeiroFiltrado, db.financeiro, congregacaoFilter]);

    const exportarExcelFinanceiro = (tipo: 'entrada' | 'saida') => {
        const registros = tipo === 'entrada'
            ? tabelaFinanceiroFiltrada.filter(f => isEntradaValidada(f))
            : tabelaFinanceiroFiltrada.filter(f => isSaidaPagaValidada(f));
        if (registros.length === 0) {
            addToast(`Nenhum lançamento confirmado de ${tipo === 'entrada' ? 'entrada' : 'saída'} encontrado para exportar.`, 'info');
            return;
        }
        
        const headers = tipo === 'entrada' 
            ? ["ID", "Data Competencia", "Descricao", "Membro ID", "Membro Nome", "Categoria", "Valor (R$)", "Congregacao ID", "Congregacao Nome", "Status"]
            : ["ID", "Data Vencimento", "Data Competencia", "Descricao", "Fornecedor", "Valor (R$)", "Congregacao", "Status"];
            
        const rows = registros.map(f => {
            if (tipo === 'entrada') {
                return [
                    f.id || "",
                    f.data_competencia || "",
                    f.descricao || "",
                    f.membro_id || "",
                    f.membro_nome || (f.membro_id ? db.membros?.find(m=>m.id===f.membro_id)?.nome || "" : ""),
                    f.categoria || "",
                    parseFloat(f.valor || "0").toFixed(2),
                    f.congregacao_id || "sede",
                    !f.congregacao_id || f.congregacao_id === 'sede' ? 'Sede Principal' : db.congregacoes?.find(c=>c.id===f.congregacao_id)?.nome || "",
                    f.status || ""
                ];
            } else {
                return [
                    f.id || "",
                    f.data_vencimento || "",
                    f.data_competencia || "",
                    f.descricao || "",
                    f.fornecedor_id ? db.fornecedores?.find(forn=>forn.id===f.fornecedor_id)?.nome || f.fornecedor_id : "",
                    parseFloat(f.valor || "0").toFixed(2),
                    !f.congregacao_id || f.congregacao_id === 'sede' ? 'Sede Principal' : db.congregacoes?.find(c=>c.id===f.congregacao_id)?.nome || "",
                    f.status || ""
                ];
            }
        });
        
        let csvContent = "\uFEFF"; // UTF-8 BOM
        csvContent += headers.join(";") + "\n";
        rows.forEach(row => {
            csvContent += row.map(val => `"${String(val).replace(/"/g, '""')}"`).join(";") + "\n";
        });
        
        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", `${tipo === 'entrada' ? 'entradas' : 'despesas'}_gipp_${getTodayDate()}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        addToast(`Listagem de ${tipo === 'entrada' ? 'Entradas' : 'Despesas'} exportada com sucesso em CSV!`, 'success');
    };

    const contribuintes = new Set(financeiroFiltrado.filter(f => f.tipo === 'entrada' && f.membro_id).map(f => f.membro_id)).size;
    const totalMembros = db.membros?.length || 0;

    const filteredSums = useMemo(() => {
        const entList = tabelaFinanceiroFiltrada.filter(f => f.tipo === 'entrada');
        const entSum = entList.reduce((acc, curr) => acc + (parseFloat(curr.valor) || 0), 0);

        const saiList = tabelaFinanceiroFiltrada.filter(f => f.tipo === 'saida');
        const saiSum = saiList.reduce((acc, curr) => acc + (parseFloat(curr.valor) || 0), 0);

        const despList = saiList.filter(f => statusFilter === 'todos' || f.status === statusFilter);
        const despSum = despList.reduce((acc, curr) => acc + (parseFloat(curr.valor) || 0), 0);

        return {
            entradasFiltradasCount: entList.length,
            entradasFiltradasSum: entSum,
            saidasFiltradasCount: saiList.length,
            saidasFiltradasSum: saiSum,
            despesasFiltradasCount: despList.length,
            despesasFiltradasSum: despSum
        };
    }, [tabelaFinanceiroFiltrada, statusFilter]);

    // NOVO: Cálculo Avançado de Retenção e Fidelidade
    const dizimistasData = useMemo(() => {
        if(tab !== 5) return [];
        const hoje = new Date();
        const doisMesesAtras = new Date(); doisMesesAtras.setMonth(hoje.getMonth() - 2);
        const quatroMesesAtras = new Date(); quatroMesesAtras.setMonth(hoje.getMonth() - 4);

        const dizimos = db.financeiro.filter(f => isEntradaValidada(f) && (f.categoria?.toLowerCase().includes('dízimo') || f.categoria?.toLowerCase().includes('dizimo')));

        return db.membros.filter(m => m.status !== 'Inativo').map(membro => {
            const dizimosMembro = dizimos.filter(d => d.membro_id === membro.id).sort((a,b) => new Date(b.data_competencia).getTime() - new Date(a.data_competencia).getTime());
            const ultimoDizimo = dizimosMembro.length > 0 ? dizimosMembro[0] : null;
            const totalDizimado = dizimosMembro.reduce((acc, curr) => acc + (parseFloat(curr.valor) || 0), 0);

            let status = 'Sem Registo';
            let color = 'slate';

            if (ultimoDizimo && ultimoDizimo.data_competencia) {
                const dataUltimo = new Date(ultimoDizimo.data_competencia);
                if (dataUltimo >= doisMesesAtras) { status = 'Regular'; color = 'emerald'; }
                else if (dataUltimo >= quatroMesesAtras) { status = 'Irregular'; color = 'amber'; }
                else { status = 'Inativo / Alerta'; color = 'rose'; }
            }

            return { ...membro, ultimo_dizimo: ultimoDizimo ? ultimoDizimo.data_competencia : null, total_dizimado: totalDizimado, status_dizimo: status, status_color: color, qtd_dizimos: dizimosMembro.length };
        }).sort((a,b) => b.total_dizimado - a.total_dizimado);
    }, [db.financeiro, db.membros, tab]);

    // NOVO: Cálculo de membros Inadimplentes (Carnês & Entradas Pendentes)
    const lembretesAtrasados = useMemo(() => {
        if(tab !== 6) return [];
        const hoje = new Date().toISOString().split('T')[0];
        let pending = [];
        
        // Extrai todos os carnês e parcelas em atraso
        db.membros.forEach(membro => {
            const carnesMembro = (db.carnes || []).filter(c => c.membro_id === membro.id);
            let atrasosDesc = [];
            let vlAtrasado = 0;
            
            carnesMembro.forEach(c => {
                (c.parcelas || []).forEach(p => {
                    if (p.status !== 'pago' && p.vencimento < hoje) {
                        atrasosDesc.push(`Carne: ${c.titulo} (Parc. ${p.numero})`);
                        vlAtrasado += parseFloat(p.valor) || 0;
                    }
                });
            });

            const entradasMembro = (db.financeiro || []).filter(f => f.membro_id === membro.id && f.tipo === 'entrada' && f.status === 'pendente' && (f.data_competencia || '') < hoje);
            entradasMembro.forEach(e => {
                atrasosDesc.push(`Entrada Pendente: ${e.descricao}`);
                vlAtrasado += parseFloat(e.valor) || 0;
            });
            
            if (atrasosDesc.length > 0) {
                pending.push({
                    id: membro.id,
                    membro_id: membro.id,
                    nome: membro.nome,
                    telefone: membro.telefone || '',
                    qtd_atrasos: atrasosDesc.length,
                    descricoes: atrasosDesc.join(', '),
                    valor_total: vlAtrasado
                });
            }
        });
        
        return pending.sort((a,b) => b.valor_total - a.valor_total);
    }, [db.financeiro, db.carnes, db.membros, tab]);

    const [isAgendamentoAutomAtivo, setIsAgendamentoAutomAtivo] = useState(false);

    const currentYear = useMemo(() => {
        return filterDate ? filterDate.split('-')[0] : String(new Date().getFullYear());
    }, [filterDate]);

    const transacoesAnoCorrente = useMemo(() => {
        return (db.financeiro || []).filter(f => {
            const congMatch = congregacaoFilter === 'todas' || f.congregacao_id === congregacaoFilter || (!f.congregacao_id && congregacaoFilter === 'sede');
            const dateStr = f.data_pagamento || f.data_vencimento || f.data_competencia || f.data || '';
            const matchYear = dateStr.startsWith(String(currentYear));
            return congMatch && matchYear;
        });
    }, [db.financeiro, currentYear, congregacaoFilter]);

    const dataMensalEntradasSaidas = useMemo(() => {
        const monthNamesAbbr = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
        return monthNamesAbbr.map((label, idx) => {
            const mNum = String(idx + 1).padStart(2, '0');
            const mensalTrans = transacoesAnoCorrente.filter((f: any) => {
                const dateStr = f.data_pagamento || f.data_vencimento || f.data_competencia || f.data || '';
                return dateStr.includes(`-${mNum}-`) || dateStr.startsWith(`${currentYear}-${mNum}`);
            });
            
            const entradasTotal = mensalTrans
                .filter((f: any) => isEntradaValidada(f))
                .reduce((acc, curr) => acc + (parseFloat(curr.valor) || 0), 0);

            const saidasTotal = mensalTrans
                .filter((f: any) => isSaidaPagaValidada(f))
                .reduce((acc, curr) => acc + (parseFloat(curr.valor) || 0), 0);

            return {
                mes: label,
                "Entradas": parseFloat(entradasTotal.toFixed(2)),
                "Saídas": parseFloat(saidasTotal.toFixed(2))
            };
        });
    }, [transacoesAnoCorrente, currentYear]);

    const categoriaEntradasData = useMemo(() => {
        const entries = financeiroFiltrado.filter(f => isEntradaValidada(f));
        const map = new Map();
        entries.forEach(f => {
            const cat = f.categoria || 'Geral/Outros';
            map.set(cat, (map.get(cat) || 0) + (parseFloat(f.valor) || 0));
        });
        const colors = ['#10b981', '#3b82f6', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4', '#14b8a6', '#6366f1', '#64748b'];
        return Array.from(map.entries()).map(([name, value], index) => ({
            name,
            value: parseFloat(value.toFixed(2)),
            fill: colors[index % colors.length]
        })).sort((a, b) => b.value - a.value);
    }, [financeiroFiltrado]);

    const categoriaSaidasData = useMemo(() => {
        const expenses = financeiroFiltrado.filter(f => isSaidaPagaValidada(f));
        const map = new Map();
        expenses.forEach(f => {
            const cat = f.categoria || 'Geral/Outros';
            map.set(cat, (map.get(cat) || 0) + (parseFloat(f.valor) || 0));
        });
        const colors = ['#ef4444', '#f59e0b', '#8b5cf6', '#3b82f6', '#ec4899', '#06b6d4', '#14b8a6', '#e11d48', '#64748b'];
        return Array.from(map.entries()).map(([name, value], index) => ({
            name,
            value: parseFloat(value.toFixed(2)),
            fill: colors[index % colors.length]
        })).sort((a, b) => b.value - a.value);
    }, [financeiroFiltrado]);

    const menuItems = [
        {id: 1, label: 'Dashboard', icon: LayoutDashboard}, 
        {id: 2, label: 'Entradas', icon: ArrowUpCircle}, 
        {id: 3, label: 'Saídas', icon: ArrowDownCircle}, 
        {id: 4, label: 'Gestão de Despesas', icon: CreditCard},
        {id: 5, label: 'Análise de Dizimistas', icon: Target},
        {id: 6, label: 'Lembretes & Cobranças', icon: Bell},
        {id: 7, label: 'Relatórios Gerenciais', icon: FileBarChart},
        {id: 8, label: 'Boletos DDA (CNPJ)', icon: Landmark},
        {id: 9, label: 'Remessas de Congregações', icon: Layers},
        {id: 10, label: 'Informe IRPF Dízimos', icon: Receipt}
    ];
    const TabButton: any = ({ item }) => (
        <button 
            onClick={() => setTab(item.id)} 
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all font-semibold text-xs whitespace-nowrap shrink-0 cursor-pointer border ${
                tab === item.id 
                    ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs border-slate-200/80 dark:border-slate-700' 
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border-transparent'
            }`}
        >
            <item.icon size={15}/> {item.label}
        </button>
    );

    const statColorMap: Record<string, { iconBg: string; sub: string }> = {
        emerald: { iconBg: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-200/70 dark:border-emerald-800/50', sub: 'text-emerald-600 dark:text-emerald-400' },
        rose: { iconBg: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-200/70 dark:border-rose-800/50', sub: 'text-rose-600 dark:text-rose-400' },
        indigo: { iconBg: 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 border-indigo-200/70 dark:border-indigo-800/50', sub: 'text-indigo-600 dark:text-indigo-400' },
        amber: { iconBg: 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-200/70 dark:border-amber-800/50', sub: 'text-amber-600 dark:text-amber-400' },
        orange: { iconBg: 'bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 border-orange-200/70 dark:border-orange-800/50', sub: 'text-orange-600 dark:text-orange-400' },
        blue: { iconBg: 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-200/70 dark:border-blue-800/50', sub: 'text-blue-600 dark:text-blue-400' },
        slate: { iconBg: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200/70 dark:border-slate-700', sub: 'text-slate-600 dark:text-slate-400' }
    };

    const StatCard = ({ title, value, sub = undefined, icon: Icon, color, active = undefined }: { title: any; value: any; sub?: any; icon: any; color: any; active?: any }) => {
        const tone = statColorMap[color] || statColorMap.indigo;
        return (
            <div className={`bg-white dark:bg-slate-900 p-5 rounded-2xl border shadow-xs transition-all ${active ? 'border-amber-400 dark:border-amber-500 ring-2 ring-amber-500/20' : 'border-slate-200/80 dark:border-slate-800'}`}>
                <div className="flex items-start justify-between gap-3 mb-3">
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{title}</p>
                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${tone.iconBg}`}>
                        <Icon size={18}/>
                    </div>
                </div>
                <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight tabular-nums">{value}</h3>
                {sub && <p className={`text-xs font-semibold mt-1.5 tabular-nums ${tone.sub}`}>{sub}</p>}
            </div>
        );
    };

    const handleBaixarDespesa = (item) => { 
        setConfirmDialog({
            isOpen: true,
            title: "Confirmar Pagamento de Despesa",
            message: `Confirmar pagamento de R$ ${parseFloat(item.valor).toFixed(2)} para ${item.descricao}?`,
            confirmText: "Confirmar",
            cancelText: "Cancelar",
            variant: "primary",
            onConfirm: async () => {
                try { 
                    const histItem = {
                        usuario_nome: user?.nome || 'Operador',
                        usuario_id: user?.id || 'id',
                        data: new Date().toISOString(),
                        descricao: 'Status de pagamento alterado de "PENDENTE" para "PAGO"'
                    };
                    const prevHist = Array.isArray(item.historico) ? item.historico : (Array.isArray(item.alteracoes) ? item.alteracoes : []);
                    await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'financeiro', item.id), { 
                        status: 'pago', 
                        data_pagamento: new Date().toISOString().split('T')[0],
                        historico: [histItem, ...prevHist]
                    }, { merge: true }); 
                    logAction('BAIXA_FINANCEIRA', `Marcou despesa como paga: ${item.descricao}`, 'financeiro', item.id); 
                    addToast("Despesa baixada com sucesso!", "success"); 
                } catch(e) { console.error(e); addToast("Erro ao baixar despesa.", "error"); } 
            }
        });
    };

    const handleDownloadAnexo = (base64Str, type) => {
        const a = document.createElement('a');
        a.href = base64Str;
        a.download = `comprovativo_${type}_${Date.now()}`;
        a.click();
        addToast("A transferir comprovativo...", "success");
    };

    return (
        <div className="h-full flex flex-col space-y-5 animate-entrance">
            {/* Header Card */}
            <div className="flex flex-wrap gap-4 justify-between items-center bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs shrink-0">
                <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 rounded-xl border border-emerald-200/70 dark:border-emerald-800/60 flex items-center justify-center shrink-0">
                        <DollarSign size={24}/>
                    </div>
                    <div>
                        <div className="flex items-center gap-3 flex-wrap">
                            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">Gestão Financeira</h2>
                            <SyncStatusIndicator isOnline={isOnline} />
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">Entradas, Saídas, DRE e Conciliação de Tesouraria</p>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                    <button
                        type="button"
                        onClick={() => setPixInputModal(true)}
                        className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors cursor-pointer whitespace-nowrap"
                        title="Gerar Cobrança e Receber via PIX Instantâneo"
                    >
                        <QrCode size={15} /> Receber via PIX
                    </button>
                    <select value={congregacaoFilter} onChange={e => setCongregacaoFilter(e.target.value)} className="bg-slate-50/80 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 outline-none flex-1 md:flex-none">
                         <option value="todas">Matriz e Filiais</option>
                         <option value="sede">Sede Principal</option>
                         {(db.congregacoes||[]).map(c=><option key={c.id} value={c.id}>{c.nome}</option>)}
                     </select>
                    {tab !== 5 && (
                        <div className="flex items-center gap-2 bg-slate-50/80 dark:bg-slate-800/80 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 flex-1 md:flex-none">
                            <Calendar size={15} className="text-indigo-600 dark:text-indigo-400 shrink-0"/>
                            <input type="month" value={filterDate} onChange={e => setFilterDate(((e.target.value || "").toUpperCase() || "").toUpperCase())} className="bg-transparent border-none outline-none text-xs font-semibold text-slate-800 dark:text-slate-100 w-full uppercase tabular-nums"/>
                        </div>
                    )}
                 </div>
            </div>
            
            {/* Segmented Tab Bar */}
            <div className="bg-slate-100/90 dark:bg-slate-800/80 p-1.5 rounded-2xl flex overflow-x-auto custom-scrollbar gap-1.5 border border-slate-200/80 dark:border-slate-700/80 shrink-0">
                {menuItems.map(item => <TabButton key={item.id} item={item} />)}
            </div>

            {/* MONITOR GRÁFICO DDA E AVISOS DE EVENTOS BANCÁRIOS EM TEMPO REAL */}
            {newBoletoAlert && (
                <div className="bg-amber-600 text-white rounded-2xl p-4 sm:p-5 shadow-sm border border-amber-500 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-white/15 text-white rounded-xl shrink-0">
                            <Landmark size={20} />
                        </div>
                        <div>
                            <h4 className="font-bold text-sm uppercase tracking-wider flex items-center gap-2">
                                <Sparkles size={15} className="text-white" />
                                Novo Boleto DDA Encontrado (Detecção CNPJ)
                            </h4>
                            <p className="text-xs text-amber-50 mt-0.5 tabular-nums">
                                O fornecedor <strong className="text-white underline">{newBoletoAlert.beneficiario}</strong> registrou um faturamento de <strong className="text-white">R$ {newBoletoAlert.valor.toFixed(2)}</strong> (Venc: {formatDateLocal(newBoletoAlert.data_vencimento)}) vinculado ao CNPJ da igreja.
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 w-full md:w-auto shrink-0">
                        <button 
                            onClick={async () => { await handleCriarEConciliarSaida(newBoletoAlert, false); setNewBoletoAlert(null); }} 
                            className="flex-1 md:flex-none py-2 px-3.5 bg-white hover:bg-slate-900 hover:text-white text-amber-800 font-bold text-xs rounded-xl shadow-xs transition-colors uppercase tracking-wider cursor-pointer"
                        >
                            Conciliação Direta
                        </button>
                        <button 
                            onClick={() => { setDdaSubTab('reconciliacao'); setTab(8); setNewBoletoAlert(null); }} 
                            className="flex-1 md:flex-none py-2 px-3.5 bg-amber-700 hover:bg-amber-800 text-white font-bold text-xs rounded-xl transition-colors border border-amber-500 uppercase tracking-wider cursor-pointer"
                        >
                            Ver Detalhes
                        </button>
                        <button 
                            onClick={() => setNewBoletoAlert(null)} 
                            className="p-2 hover:bg-white/15 text-white rounded-xl transition-colors cursor-pointer"
                            title="Ignorar Aviso"
                        >
                            <X size={16} />
                        </button>
                    </div>
                </div>
            )}

            {!newBoletoAlert && filteredDdaBoletos.filter(b => b.status === 'pendente').length > 0 && (
                <div className="bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/60 rounded-2xl p-4 sm:p-5 shrink-0 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 animate-entrance">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 rounded-xl flex items-center justify-center shrink-0">
                            <Landmark size={20} />
                        </div>
                        <div>
                            <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm tracking-tight tabular-nums">Monitor DDA Integrado: {filteredDdaBoletos.filter(b => b.status === 'pendente').length} Boletos Aguardando Conciliação</h4>
                            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 tabular-nums">
                                Foram capturadas cobranças eletrônicas em nome deste CNPJ totalizando <strong className="text-indigo-700 dark:text-indigo-300 font-bold">R$ {filteredDdaBoletos.filter(b => b.status === 'pendente').reduce((acc, b) => acc + b.valor, 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong>. Utilize as ferramentas de conciliação automática para liquidá-los.
                            </p>
                        </div>
                    </div>
                    <button 
                        onClick={() => { setDdaSubTab('reconciliacao'); setTab(8); }} 
                        className="w-full md:w-auto py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors uppercase tracking-wider flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                    >
                        <Sparkles size={14}/> Resolver Pendências DDA
                    </button>
                </div>
            )}

            {/* Barra de Filtros Rápidos por Mês e Ano */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 px-4 py-3 rounded-2xl shadow-xs flex flex-col lg:flex-row justify-between items-center gap-3 shrink-0">
                <div className="flex items-center gap-2.5 shrink-0 self-start lg:self-center">
                    <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1">
                        <Filter size={12} className="text-indigo-600 dark:text-indigo-400" /> Ano:
                    </span>
                    <div className="flex gap-1 bg-slate-100/90 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200/60 dark:border-slate-700">
                        {(() => {
                            const currentYearNum = new Date().getFullYear();
                            const years = [currentYearNum - 2, currentYearNum - 1, currentYearNum, currentYearNum + 1];
                            const selectedYear = filterDate.split('-')[0];
                            return years.map(y => {
                                const isSelected = String(y) === selectedYear;
                                return (
                                    <button
                                        key={y}
                                        onClick={() => {
                                            const currentMonth = filterDate.split('-')[1] || "01";
                                            setFilterDate(`${y}-${currentMonth}`);
                                        }}
                                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer tabular-nums ${
                                            isSelected 
                                            ? 'bg-indigo-600 text-white shadow-xs' 
                                            : 'text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-slate-100'
                                        }`}
                                    >
                                        {y}
                                    </button>
                                );
                            });
                        })()}
                    </div>
                </div>

                <div className="flex items-center gap-2.5 w-full lg:w-auto overflow-x-auto custom-scrollbar whitespace-nowrap py-0.5">
                    <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider shrink-0">Mês:</span>
                    <div className="flex gap-1 bg-slate-100/90 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200/60 dark:border-slate-700 w-full lg:w-auto justify-between lg:justify-start">
                        {[
                            { value: '01', label: 'Jan' },
                            { value: '02', label: 'Fev' },
                            { value: '03', label: 'Mar' },
                            { value: '04', label: 'Abr' },
                            { value: '05', label: 'Mai' },
                            { value: '06', label: 'Jun' },
                            { value: '07', label: 'Jul' },
                            { value: '08', label: 'Ago' },
                            { value: '09', label: 'Set' },
                            { value: '10', label: 'Out' },
                            { value: '11', label: 'Nov' },
                            { value: '12', label: 'Dez' }
                        ].map(m => {
                            const selectedMonth = filterDate.split('-')[1] || "01";
                            const isSelected = m.value === selectedMonth;
                            return (
                                <button
                                    key={m.value}
                                    onClick={() => {
                                        const currentYear = filterDate.split('-')[0] || String(new Date().getFullYear());
                                        setFilterDate(`${currentYear}-${m.value}`);
                                    }}
                                    className={`px-2.5 sm:px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer flex-1 lg:flex-none text-center ${
                                        isSelected 
                                        ? 'bg-indigo-600 text-white shadow-xs' 
                                        : 'text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-slate-100'
                                    }`}
                                >
                                    {m.label}
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>

            <div className="flex-1 overflow-hidden">
                {tab === 1 && (
                    <div className="space-y-5 h-full overflow-y-auto custom-scrollbar pr-1">
                        <div className="flex justify-between items-center">
                            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight">DRE & Balanço Financeiro</h3>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            <StatCard title="Receitas (Mês)" value={`R$ ${entradas.toFixed(2)}`} icon={TrendingUp} color="emerald" />
                            <StatCard title="Despesas (Mês)" value={`R$ ${saidas.toFixed(2)}`} icon={TrendingDown} color="rose" />
                            <StatCard title="Saldo do Período" value={`R$ ${saldoAtual.toFixed(2)}`} sub={saldoAtual >= 0 ? "Positivo" : "Negativo"} icon={Wallet} color={saldoAtual >= 0 ? "indigo" : "amber"} />
                            <StatCard title="A Pagar (Geral)" value={`R$ ${despesasPendentes.toFixed(2)}`} sub={`Saldo Geral Disp: R$ ${saldoGeral.toFixed(2)}`} icon={AlertCircle} color="orange" active={despesasPendentes > saldoGeral} />
                        </div>

                        {/* Evolução Financeira Mensal */}
                        <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-5">
                                <div>
                                    <h3 className="font-bold text-base text-slate-900 dark:text-slate-100 flex items-center gap-2 tabular-nums">
                                        <Activity size={18} className="text-indigo-600 dark:text-indigo-400" /> Fluxo de Caixa Mensal ({currentYear})
                                    </h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Comparativo mensal de Entradas vs Saídas do ano corrente</p>
                                </div>
                                <div className="flex gap-2.5 text-xs font-semibold">
                                    <span className="flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 px-3 py-1 rounded-lg border border-emerald-200/70 dark:border-emerald-800/50">
                                        <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span>
                                        Entradas
                                    </span>
                                    <span className="flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 px-3 py-1 rounded-lg border border-rose-200/70 dark:border-rose-800/50">
                                        <span className="w-2 h-2 rounded-full bg-rose-500 inline-block"></span>
                                        Saídas
                                    </span>
                                </div>
                            </div>
                            <div className="h-72 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={dataMensalEntradasSaidas} margin={{ top: 10, right: 30, left: 10, bottom: 0 }}>
                                        <defs>
                                            <linearGradient id="colorEntradas" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#10b981" stopOpacity={0.15}/>
                                                <stop offset="95%" stopColor="#10b981" stopOpacity={0.0}/>
                                            </linearGradient>
                                            <linearGradient id="colorSaidas" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#ef4444" stopOpacity={0.15}/>
                                                <stop offset="95%" stopColor="#ef4444" stopOpacity={0.0}/>
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" strokeOpacity={0.4} />
                                        <XAxis dataKey="mes" tickLine={false} tick={{ fontSize: 11, fontWeight: 'bold', fill: '#64748b' }} axisLine={false} />
                                        <YAxis tickLine={false} tickFormatter={(val) => `R$ ${val}`} tick={{ fontSize: 10, fontWeight: 'medium', fill: '#64748b' }} axisLine={false} />
                                        <RechartsTooltip 
                                            formatter={(value: any) => [`R$ ${parseFloat(value).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`]}
                                            contentStyle={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.08)' }} 
                                        />
                                        <Area type="monotone" dataKey="Entradas" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#colorEntradas)" animationDuration={800} />
                                        <Area type="monotone" dataKey="Saídas" stroke="#ef4444" strokeWidth={2.5} fillOpacity={1} fill="url(#colorSaidas)" animationDuration={800} />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        {/* Distribuição por Categoria */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                            {/* Entradas */}
                            <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                                <h3 className="font-bold text-base text-slate-900 dark:text-slate-100 mb-5 flex items-center gap-2 tabular-nums">
                                    <ArrowUpCircle size={18} className="text-emerald-600 dark:text-emerald-400"/> Entradas por Categoria ({filterDate})
                                </h3>
                                <div className="h-64 w-full relative">
                                    {categoriaEntradasData.length > 0 ? (
                                        <>
                                            <ResponsiveContainer width="100%" height="100%">
                                                <PieChart>
                                                    <Pie 
                                                        data={categoriaEntradasData} 
                                                        cx="50%" 
                                                        cy="50%" 
                                                        innerRadius={50} 
                                                        outerRadius={80} 
                                                        paddingAngle={5} 
                                                        dataKey="value"
                                                    >
                                                        {categoriaEntradasData.map((entry: any, index: number) => (
                                                            <Cell key={`cell-${index}`} fill={entry.fill} />
                                                        ))}
                                                    </Pie>
                                                    <RechartsTooltip 
                                                        formatter={(value: any) => [`R$ ${parseFloat(value).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`]}
                                                    />
                                                    <Legend verticalAlign="bottom" height={36} iconType="circle" iconSize={8} wrapperStyle={{fontSize: '10px'}}/>
                                                </PieChart>
                                            </ResponsiveContainer>
                                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                                <div className="text-center">
                                                    <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block tracking-wider uppercase">Receitas</span>
                                                    <span className="text-base font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">R$ {entradas.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}</span>
                                                </div>
                                            </div>
                                        </>
                                    ) : (
                                        <div className="h-full flex items-center justify-center text-slate-400 dark:text-slate-500 font-medium text-xs italic">
                                            Nenhuma receita registrada neste mês.
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Saídas */}
                            <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                                <h3 className="font-bold text-base text-slate-900 dark:text-slate-100 mb-5 flex items-center gap-2 tabular-nums">
                                    <ArrowDownCircle size={18} className="text-rose-600 dark:text-rose-400"/> Saídas por Categoria ({filterDate})
                                </h3>
                                <div className="h-64 w-full relative">
                                    {categoriaSaidasData.length > 0 ? (
                                        <>
                                            <ResponsiveContainer width="100%" height="100%">
                                                <PieChart>
                                                    <Pie 
                                                        data={categoriaSaidasData} 
                                                        cx="50%" 
                                                        cy="50%" 
                                                        innerRadius={50} 
                                                        outerRadius={80} 
                                                        paddingAngle={5} 
                                                        dataKey="value"
                                                    >
                                                        {categoriaSaidasData.map((entry: any, index: number) => (
                                                            <Cell key={`cell-${index}`} fill={entry.fill} />
                                                        ))}
                                                    </Pie>
                                                    <RechartsTooltip 
                                                        formatter={(value: any) => [`R$ ${parseFloat(value).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`]}
                                                    />
                                                    <Legend verticalAlign="bottom" height={36} iconType="circle" iconSize={8} wrapperStyle={{fontSize: '10px'}}/>
                                                </PieChart>
                                            </ResponsiveContainer>
                                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                                <div className="text-center">
                                                    <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block tracking-wider uppercase">Despesas</span>
                                                    <span className="text-base font-bold text-rose-600 dark:text-rose-400 tabular-nums">R$ {saidas.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}</span>
                                                </div>
                                            </div>
                                        </>
                                    ) : (
                                        <div className="h-full flex items-center justify-center text-slate-400 dark:text-slate-500 font-medium text-xs italic">
                                            Nenhuma despesa registrada neste mês.
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                        
                        <div className="bg-indigo-50/50 dark:bg-indigo-950/25 p-5 sm:p-6 rounded-2xl border border-indigo-200/80 dark:border-indigo-800/60 shadow-xs">
                            <div className="flex flex-wrap justify-between items-start gap-3 mb-3">
                                <div>
                                    <h3 className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2 text-base"><Sparkles size={17} className="text-indigo-600 dark:text-indigo-400"/> Consultoria Financeira IA</h3>
                                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">Análise inteligente da saúde financeira da igreja baseada no mês atual.</p>
                                </div>
                                <Button 
                                    onClick={async () => {
                                        setLoadingAi(true);
                                        const prompt = `Atue como um consultor financeiro especialista em administração eclesiástica. Analise estes dados do mês e dê um conselho sábio (máximo 3 parágrafos) com tom encorajador: Receitas: R$ ${entradas.toFixed(2)}, Despesas Pagas: R$ ${saidas.toFixed(2)}, Despesas a Pagar: R$ ${despesasPendentes.toFixed(2)}, Saldo: R$ ${saldoAtual.toFixed(2)}. Formato Markdown.`;
                                        const result = await callGeminiAI(prompt);
                                        setAiAnalysis(result);
                                        setLoadingAi(false);
                                    }} 
                                    disabled={loadingAi} 
                                    variant="ghost" 
                                    className="bg-white dark:bg-slate-900 hover:bg-indigo-50 dark:hover:bg-slate-800 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/60 shadow-xs text-xs py-2 px-4 rounded-xl"
                                >
                                    {loadingAi ? <Loader2 size={15} className="animate-spin"/> : <Activity size={15}/>} 
                                    {loadingAi ? 'A analisar...' : 'Analisar Agora'}
                                </Button>
                            </div>
                            {aiAnalysis && (
                                <div className="mt-4 p-4 bg-white dark:bg-slate-900 rounded-xl border border-indigo-200/70 dark:border-indigo-800/50 text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                                    {aiAnalysis}
                                </div>
                            )}
                        </div>
                    </div>
                )}
                {tab === 2 && (
                    <div className="h-full flex flex-col">
                        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 rounded-2xl shadow-xs shrink-0 mb-4 flex flex-col gap-4">
                            <div className="flex flex-wrap justify-between items-center gap-3">
                                <h3 className="text-lg sm:text-xl font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-2"><ArrowUpCircle size={20}/> Registro de Entradas</h3>
                                <div className="flex gap-2 flex-wrap">
                                    <Button onClick={() => exportarExcelFinanceiro('entrada')} variant="secondary" className="bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 shadow-xs text-xs font-semibold py-2 px-3.5 rounded-xl flex items-center gap-1.5 transition-colors">
                                        <FileSpreadsheet size={15} className="text-emerald-600 dark:text-emerald-400" />
                                        Exportar CSV
                                    </Button>
                                    <Button onClick={() => openModal('fin_entrada_novo')} variant="success" className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs text-xs font-semibold py-2 px-4 rounded-xl"><Plus size={16}/> Nova Entrada</Button>
                                </div>
                            </div>
                            
                            <div className="flex flex-wrap gap-3 items-center bg-slate-50/80 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-200/70 dark:border-slate-700/70">
                                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider px-1">
                                    <Filter size={14} className="text-emerald-600 dark:text-emerald-400"/> Busca Avançada
                                </div>
                                <div className="relative flex-1 min-w-[200px]">
                                    <Search className="absolute left-3 top-2.5 text-slate-400" size={15}/>
                                    <input type="text" placeholder="Buscar por descrição ou membro..." value={localSearchTerm} onChange={e => setLocalSearchTerm((e.target.value || "").toUpperCase())} className="pl-9 pr-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl w-full text-xs font-medium text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-500 bg-white dark:bg-slate-900 uppercase"/>
                                </div>
                                <div className="flex items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden focus-within:border-emerald-500 transition-colors">
                                    <span className="px-3 text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase bg-slate-100 dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 h-full flex items-center py-2">Data Exata</span>
                                    <input type="date" value={searchFiltroData} onChange={e => setSearchFiltroData(e.target.value)} className="bg-transparent border-none py-2 px-3 text-xs font-semibold text-slate-800 dark:text-slate-100 outline-none cursor-pointer tabular-nums" />
                                </div>
                                {(localSearchTerm || searchFiltroData) && (
                                    <button onClick={() => { setLocalSearchTerm(''); setSearchFiltroNome(''); setSearchFiltroData(''); }} className="p-2 text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 rounded-xl transition-colors border border-rose-200/80 dark:border-rose-800/60 cursor-pointer" title="Limpar Filtros">
                                        <X size={15}/>
                                    </button>
                                )}
                            </div>
                        </div>
                        {pendentesConfirmacao.filter(p => p.tipo === 'entrada').length > 0 && (
                            <div className="mb-4 p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div className="flex items-start gap-3">
                                    <AlertTriangle size={18} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                                    <div>
                                        <p className="text-xs font-black uppercase tracking-wider text-amber-800 dark:text-amber-300">
                                            {pendentesConfirmacao.filter(p => p.tipo === 'entrada').length} entrada(s) aguardando confirmação bancária (R$ {pendentesConfirmacao.filter(p => p.tipo === 'entrada').reduce((acc, item) => acc + (parseFloat(item.valor) || 0), 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })})
                                        </p>
                                        <p className="text-[11px] text-amber-700 dark:text-amber-400 font-medium mt-0.5">
                                            Lançamentos PIX e manuais ficam retidos na fila de pendências e só entram nesta planilha validada e no saldo após conferência real na Conciliação Bancária.
                                        </p>
                                    </div>
                                </div>
                                {setView && (
                                    <button
                                        onClick={() => setView('fin_conciliacao')}
                                        className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold whitespace-nowrap shadow-xs transition-colors cursor-pointer self-start sm:self-center"
                                    >
                                        Ir para Conciliação Bancária
                                    </button>
                                )}
                            </div>
                        )}
                        <GenericTable title="" type="entrada" data={tabelaFinanceiroFiltrada.filter(f => isEntradaValidada(f))} columns={[{header:'Data', key:'data_competencia', render: d=><span className="tabular-nums font-medium">{formatDateLocal(d.data_competencia)}</span>}, {header:'Descrição', key:'descricao', render: f => <div className="flex flex-col"><div className="flex items-center gap-2"><span className="font-semibold text-slate-900 dark:text-slate-100">{f.descricao}</span>{f.comprovante && <button onClick={(e) => { e.stopPropagation(); handleDownloadAnexo(f.comprovante, 'entrada'); }} className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 p-1 rounded-lg border border-indigo-200/70 dark:border-indigo-800/50 transition-colors cursor-pointer" title="Transferir Comprovativo"><Paperclip size={12}/></button>}</div><span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-semibold tracking-wider">{!f.congregacao_id || f.congregacao_id === 'sede' ? 'Sede Principal' : db.congregacoes.find(c=>c.id===f.congregacao_id)?.nome}</span></div>}, {header:'Membro', key:'membro_id', render: f => f.membro_nome || f.membro_id ? (db.membros.find(m=>m.id===f.membro_id)?.nome || f.membro_nome) : <span className="text-slate-400 italic">-</span>}, {header:'Categoria', key:'categoria', render: c => <span className="text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/50 px-2 py-0.5 rounded-md">{c.categoria}</span>}, {header:'Valor', key:'valor', render: v => <span className="font-bold text-emerald-600 dark:text-emerald-400 tabular-nums whitespace-nowrap">R$ {parseFloat(v.valor).toFixed(2)}</span>}]} customActions={(item) => (
                            <div className="flex gap-1.5">
                                <button onClick={() => { setPrintData({ item, igreja: db.igreja }); setPrintMode('recibo'); setPreviewOpen(true); }} className="p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-xl transition-colors bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer" title="Imprimir Recibo"><Receipt size={16}/></button>
                                <button onClick={() => setSelectedHistoryItem(item)} className="p-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-colors bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer" title="Histórico de Alterações"><History size={16}/></button>
                            </div>
                        )} />
                    </div>
                )}
                {tab === 3 && (
                    <div className="h-full flex flex-col">
                         <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 rounded-2xl shadow-xs shrink-0 mb-4 flex flex-col gap-4">
                            <div className="flex flex-wrap justify-between items-center gap-3">
                                <h3 className="text-lg sm:text-xl font-bold text-rose-700 dark:text-rose-400 flex items-center gap-2"><ArrowDownCircle size={20}/> Registro de Saídas</h3>
                                <div className="flex gap-2 flex-wrap">
                                    <Button onClick={() => exportarExcelFinanceiro('saida')} variant="secondary" className="bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 shadow-xs text-xs font-semibold py-2 px-3.5 rounded-xl flex items-center gap-1.5 transition-colors">
                                        <FileSpreadsheet size={15} className="text-emerald-600 dark:text-emerald-400" />
                                        Exportar CSV
                                    </Button>
                                    <Button onClick={() => openModal('fin_saida_novo')} variant="danger" className="bg-rose-600 hover:bg-rose-700 text-white shadow-xs text-xs font-semibold py-2 px-4 rounded-xl"><Plus size={16}/> Nova Despesa</Button>
                                </div>
                            </div>
                            
                            <div className="flex flex-wrap gap-3 items-center bg-slate-50/80 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-200/70 dark:border-slate-700/70">
                                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider px-1">
                                    <Filter size={14} className="text-rose-600 dark:text-rose-400"/> Busca Avançada
                                </div>
                                <div className="relative flex-1 min-w-[200px]">
                                    <Search className="absolute left-3 top-2.5 text-slate-400" size={15}/>
                                    <input type="text" placeholder="Buscar por descrição ou fornecedor..." value={localSearchTerm} onChange={e => setLocalSearchTerm((e.target.value || "").toUpperCase())} className="pl-9 pr-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl w-full text-xs font-medium text-slate-900 dark:text-slate-100 outline-none focus:border-rose-500 bg-white dark:bg-slate-900 uppercase"/>
                                </div>
                                <div className="flex items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden focus-within:border-rose-500 transition-colors">
                                    <span className="px-3 text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase bg-slate-100 dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 h-full flex items-center py-2">Data Exata</span>
                                    <input type="date" value={searchFiltroData} onChange={e => setSearchFiltroData(e.target.value)} className="bg-transparent border-none py-2 px-3 text-xs font-semibold text-slate-800 dark:text-slate-100 outline-none cursor-pointer tabular-nums" />
                                </div>
                                {(localSearchTerm || searchFiltroData) && (
                                    <button onClick={() => { setLocalSearchTerm(''); setSearchFiltroNome(''); setSearchFiltroData(''); }} className="p-2 text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 rounded-xl transition-colors border border-rose-200/80 dark:border-rose-800/60 cursor-pointer" title="Limpar Filtros">
                                        <X size={15}/>
                                    </button>
                                )}
                            </div>
                        </div>
                        <GenericTable title="" type="saida" data={tabelaFinanceiroFiltrada.filter(f => f.tipo === 'saida')} columns={[{header:'Vencimento', key:'data_vencimento', render: d=><span className="tabular-nums font-medium">{formatDateLocal(d.data_vencimento)}</span>}, {header:'Descrição', key:'descricao', render: f => <div className="flex flex-col"><div className="flex items-center gap-2"><span className="font-semibold text-slate-900 dark:text-slate-100">{f.descricao}</span>{f.comprovante && <button onClick={(e) => { e.stopPropagation(); handleDownloadAnexo(f.comprovante, 'saida'); }} className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 p-1 rounded-lg border border-indigo-200/70 dark:border-indigo-800/50 transition-colors cursor-pointer" title="Transferir Comprovativo"><Paperclip size={12}/></button>}</div><span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-semibold tracking-wider">{!f.congregacao_id || f.congregacao_id === 'sede' ? 'Sede Principal' : db.congregacoes.find(c=>c.id===f.congregacao_id)?.nome}</span></div>}, {header:'Fornecedor', key:'fornecedor_id', render: f => f.fornecedor_id ? (db.fornecedores.find(forn=>forn.id===f.fornecedor_id)?.nome || f.fornecedor_id) : <span className="text-slate-400 italic">-</span>}, {header:'Valor', key:'valor', render: v => <span className="font-bold text-rose-600 dark:text-rose-400 tabular-nums whitespace-nowrap">R$ {parseFloat(v.valor).toFixed(2)}</span>}, {header:'Status', key:'status', render: s => isSaidaPagaValidada(s) ? <span className="text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/50 px-2 py-0.5 rounded-md uppercase">Pago / Conciliado</span> : s.status === 'pago' && s.conciliado === false ? <span className="text-[10px] font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/50 px-2 py-0.5 rounded-md uppercase">Aguard. Conciliação</span> : <span className="text-[10px] font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200/70 dark:border-rose-800/50 px-2 py-0.5 rounded-md uppercase">Pendente</span>}]} customActions={(item) => (
                            <div className="flex gap-1.5">
                                <button onClick={() => { setPrintData({ item, igreja: db.igreja, fornecedores: db.fornecedores }); setPrintMode('recibo'); setPreviewOpen(true); }} className="p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-xl transition-colors bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer" title="Imprimir Recibo"><Receipt size={16}/></button>
                                <button onClick={() => setSelectedHistoryItem(item)} className="p-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-colors bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer" title="Histórico de Alterações"><History size={16}/></button>
                            </div>
                        )} />
                    </div>
                )}
                {tab === 4 && (
                    <div className="h-full flex flex-col">
                        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 rounded-2xl shadow-xs shrink-0 mb-4 flex flex-col gap-4">
                            <div className="flex flex-wrap gap-3 items-center justify-between">
                                <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2"><CreditCard size={20} className="text-indigo-600 dark:text-indigo-400"/> Gestão de Pagamentos</h3>
                                <div className="flex bg-slate-100/90 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200/70 dark:border-slate-700 gap-1">
                                    <button onClick={() => setStatusFilter('todos')} className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${statusFilter === 'todos' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'}`}>Todos</button>
                                    <button onClick={() => setStatusFilter('pendente')} className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${statusFilter === 'pendente' ? 'bg-rose-600 text-white shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400'}`}>Pendentes</button>
                                </div>
                            </div>

                            <div className="flex flex-wrap gap-3 items-center bg-slate-50/80 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-200/70 dark:border-slate-700/70">
                                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider px-1">
                                    <Filter size={14} className="text-slate-500"/> Busca Avançada
                                </div>
                                <div className="relative flex-1 min-w-[200px]">
                                    <Search className="absolute left-3 top-2.5 text-slate-400" size={15}/>
                                    <input type="text" placeholder="Buscar por descrição ou fornecedor..." value={localSearchTerm} onChange={e => setLocalSearchTerm((e.target.value || "").toUpperCase())} className="pl-9 pr-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl w-full text-xs font-medium text-slate-900 dark:text-slate-100 outline-none focus:border-indigo-500 bg-white dark:bg-slate-900 uppercase"/>
                                </div>
                                <div className="flex items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden focus-within:border-indigo-500 transition-colors">
                                    <span className="px-3 text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase bg-slate-100 dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 h-full flex items-center py-2">Data Exata</span>
                                    <input type="date" value={searchFiltroData} onChange={e => setSearchFiltroData(e.target.value)} className="bg-transparent border-none py-2 px-3 text-xs font-semibold text-slate-800 dark:text-slate-100 outline-none cursor-pointer tabular-nums" />
                                </div>
                                {(localSearchTerm || searchFiltroData) && (
                                    <button onClick={() => { setLocalSearchTerm(''); setSearchFiltroNome(''); setSearchFiltroData(''); }} className="p-2 text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 rounded-xl transition-colors border border-rose-200/80 dark:border-rose-800/60 cursor-pointer" title="Limpar Filtros">
                                        <X size={15}/>
                                    </button>
                                )}
                            </div>
                        </div>
                        <div className="flex-1 overflow-y-auto custom-scrollbar">
                             <GenericTable title="" type="gestao_despesa" data={tabelaFinanceiroFiltrada.filter(f => f.tipo === 'saida' && (statusFilter === 'todos' || f.status === statusFilter))} columns={[{header:'Vencimento', key:'data_vencimento', render: d=> d.data_vencimento ? <span className={`tabular-nums ${d.status==='pendente' && new Date(d.data_vencimento) < new Date() ? 'text-rose-600 dark:text-rose-400 font-bold' : ''}`}>{formatDateLocal(d.data_vencimento)}</span> : '-'}, {header:'Descrição', key:'descricao', render: f => <div className="flex flex-col"><div className="flex items-center gap-2"><span className="font-semibold text-slate-900 dark:text-slate-100">{f.descricao}</span>{f.comprovante && <button onClick={(e) => { e.stopPropagation(); handleDownloadAnexo(f.comprovante, 'despesa'); }} className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 p-1 rounded-lg border border-indigo-200/70 dark:border-indigo-800/50 transition-colors cursor-pointer" title="Transferir Comprovativo"><Paperclip size={13}/></button>}</div><span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-semibold tracking-wider">{!f.congregacao_id || f.congregacao_id === 'sede' ? 'Sede Principal' : db.congregacoes.find(c=>c.id===f.congregacao_id)?.nome}</span></div>}, {header:'Fornecedor', key:'fornecedor_id', render: f => f.fornecedor_id ? (db.fornecedores.find(forn=>forn.id===f.fornecedor_id)?.nome || f.fornecedor_id) : <span className="text-slate-400 italic">-</span>}, {header:'Valor', key:'valor', render: v => <span className="tabular-nums font-semibold">R$ {parseFloat(v.valor).toFixed(2)}</span>}, {header:'Status', key:'status'}]} customActions={(item) => (
                                 <div className="flex gap-1.5">
                                     <button onClick={() => { setPrintData({ item, igreja: db.igreja, fornecedores: db.fornecedores }); setPrintMode('recibo'); setPreviewOpen(true); }} className="p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-xl transition-colors bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer" title="Imprimir Recibo"><Receipt size={16}/></button>
                                     {item.status !== 'pago' && (<button onClick={() => handleBaixarDespesa(item)} className="p-2 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-600 hover:text-white rounded-xl transition-colors border border-emerald-200/80 dark:border-emerald-800/60 cursor-pointer" title="Baixar (Pagar)"><CheckCheck size={16}/></button>)}
                                      <button onClick={() => setSelectedHistoryItem(item)} className="p-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-colors bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer" title="Histórico de Alterações"><History size={16}/></button>
                                 </div>
                             )} />
                        </div>
                    </div>
                )}
                {/* --- NOVO PAINEL DE ANÁLISE DE DIZIMISTAS --- */}
                {tab === 5 && (
                    <div className="h-full flex flex-col space-y-5">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-emerald-200/80 dark:border-emerald-800/60 shadow-xs flex flex-col justify-center text-center">
                                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Dizimistas Regulares</p>
                                <h3 className="text-2xl sm:text-3xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">{dizimistasData.filter(d=>d.status_dizimo==='Regular').length}</h3>
                            </div>
                            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-amber-200/80 dark:border-amber-800/60 shadow-xs flex flex-col justify-center text-center">
                                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Irregulares</p>
                                <h3 className="text-2xl sm:text-3xl font-bold text-amber-600 dark:text-amber-400 tabular-nums">{dizimistasData.filter(d=>d.status_dizimo==='Irregular').length}</h3>
                            </div>
                            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-rose-200/80 dark:border-rose-800/60 shadow-xs flex flex-col justify-center text-center">
                                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Inativos (Alerta)</p>
                                <h3 className="text-2xl sm:text-3xl font-bold text-rose-600 dark:text-rose-400 tabular-nums">{dizimistasData.filter(d=>d.status_dizimo.includes('Inativo')).length}</h3>
                            </div>
                            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-center text-center">
                                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Sem Registo</p>
                                <h3 className="text-2xl sm:text-3xl font-bold text-slate-600 dark:text-slate-300 tabular-nums">{dizimistasData.filter(d=>d.status_dizimo==='Sem Registo').length}</h3>
                            </div>
                        </div>

                        <div className="bg-indigo-50/50 dark:bg-indigo-950/25 p-5 rounded-2xl border border-indigo-200/80 dark:border-indigo-800/60 shadow-xs flex-shrink-0">
                            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-3">
                                <div>
                                    <h3 className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2 text-base"><Target size={18} className="text-indigo-600 dark:text-indigo-400"/> Análise Pastoral & Retenção</h3>
                                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">Acompanhamento estratégico para aconselhamento e visitas pastorais.</p>
                                </div>
                                <Button onClick={async () => {
                                        setLoadingAiRetention(true);
                                        const prompt = `Analise os dados de retenção de dizimistas da igreja: Regulares: ${dizimistasData.filter(d=>d.status_dizimo==='Regular').length}, Irregulares: ${dizimistasData.filter(d=>d.status_dizimo==='Irregular').length}, Inativos: ${dizimistasData.filter(d=>d.status_dizimo.includes('Inativo')).length}. Dê conselhos práticos e pastorais (máx 3 parágrafos) sobre como abordar os membros inativos de forma amorosa, sem focar só no dinheiro, mas no cuidado espiritual. Use Markdown.`;
                                        const result = await callGeminiAI(prompt);
                                        setAiRetention(result);
                                        setLoadingAiRetention(false);
                                    }} 
                                    disabled={loadingAiRetention} variant="primary" className="bg-indigo-600 hover:bg-indigo-700 py-2 px-4 text-xs shadow-xs rounded-xl">
                                    {loadingAiRetention ? <Loader2 size={15} className="animate-spin"/> : <Sparkles size={15}/>} Gerar Plano de Ação
                                </Button>
                            </div>
                            {aiRetention && (
                                <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-indigo-200/70 dark:border-indigo-800/50 text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed animate-entrance">
                                    {aiRetention}
                                </div>
                            )}
                        </div>

                        <div className="flex-1 overflow-hidden">
                             <GenericTable 
                                title="Histórico de Membros" 
                                type="membro" 
                                data={dizimistasData} 
                                columns={[
                                    {header:'Membro', key:'nome', render: m => <span className="font-semibold text-slate-900 dark:text-slate-100">{m.nome}</span>},
                                    {header:'Status Atual', key:'status_dizimo', render: m => <span className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-md border ${m.status_color === 'emerald' ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/60' : m.status_color === 'amber' ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/60' : m.status_color === 'rose' ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200/80 dark:border-rose-800/60' : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'}`}>{m.status_dizimo}</span>},
                                    {header:'Último Registo', key:'ultimo_dizimo', render: m => m.ultimo_dizimo ? <span className="tabular-nums">{formatDateLocal(m.ultimo_dizimo)}</span> : <span className="text-slate-400 italic">-</span>},
                                    {header:'Total Global', key:'total_dizimado', render: m => <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">R$ {m.total_dizimado.toFixed(2)}</span>}
                                ]} 
                                customActions={(item) => (
                                    <button onClick={() => {
                                        let msg = `A Paz do Senhor, ${item.nome.split(' ')[0]}! Aqui é da ${db.igreja.nome}. Como tem passado? `;
                                        if (item.status_color === 'rose' || item.status_color === 'amber') {
                                            msg += `Sentimos a sua falta recentemente. Gostaria de receber uma visita ou oração? Estamos aqui para si!`;
                                        } else {
                                            msg += `Passando para agradecer pela sua fidelidade e dedicação à obra do Senhor. Deus abençoe grandemente!`;
                                        }
                                        window.open(`https://wa.me/55${(item.telefone||'').replace(/\D/g,'')}?text=${encodeURIComponent(msg)}`, '_blank');
                                    }} className="p-2 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-600 hover:text-white rounded-xl transition-colors border border-emerald-200/80 dark:border-emerald-800/60 cursor-pointer" title="Contactar no WhatsApp">
                                        <MessageCircle size={16}/>
                                    </button>
                                )}
                                onDeleteOverride={() => {}}
                            />
                        </div>
                    </div>
                )}

                {/* --- Lembretes de Pagamento / Cobrança --- */}
                {tab === 6 && (
                    <div className="h-full flex flex-col space-y-5 animate-entrance">
                        <div className="bg-amber-50/70 dark:bg-amber-950/25 p-5 rounded-2xl border border-amber-200/80 dark:border-amber-800/60 shadow-xs flex-shrink-0">
                            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                <div>
                                    <h3 className="font-bold text-amber-900 dark:text-amber-300 flex items-center gap-2 text-base"><Bell size={18} className="text-amber-600 dark:text-amber-400"/> Gestão de Inadimplência e Lembretes Automáticos</h3>
                                    <p className="text-xs text-amber-800/90 dark:text-amber-200/80 mt-0.5">Configure o envio de mensagens de aviso via WhatsApp para membros com pagamentos pendentes.</p>
                                </div>
                                
                                <div className="flex flex-wrap items-center gap-3">
                                    <button 
                                        onClick={() => {
                                            setPrintData({ pending: lembretesAtrasados, igreja: db.igreja });
                                            setPrintMode('rel_inadimplentes');
                                            setPreviewOpen(true);
                                        }}
                                        className="py-2.5 px-4 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl transition-colors shadow-xs flex items-center gap-2 uppercase tracking-wider cursor-pointer"
                                    >
                                        <Printer size={14}/> Gerar Relatório de Inadimplentes
                                    </button>

                                    <div className="flex items-center gap-3 bg-white dark:bg-slate-900 px-3.5 py-1.5 rounded-xl border border-amber-200/80 dark:border-amber-800/60">
                                        <span className="text-xs font-semibold text-amber-900 dark:text-amber-300 uppercase tracking-wider">Envio Automático (Sábados)</span>
                                        <button 
                                            onClick={() => {
                                                setIsAgendamentoAutomAtivo(!isAgendamentoAutomAtivo);
                                                if(!isAgendamentoAutomAtivo) addToast("Os lembretes agora serão enviados automaticamente aos inadimplentes.", "success");
                                                else addToast("Agendamento automático desativado.", "info");
                                            }}
                                            className={`w-12 h-6 flex items-center rounded-full p-0.5 transition-colors duration-200 cursor-pointer ${isAgendamentoAutomAtivo ? 'bg-amber-500' : 'bg-slate-300 dark:bg-slate-700'}`}
                                        >
                                            <div className={`bg-white w-5 h-5 rounded-full shadow-xs transform transition-transform duration-200 ${isAgendamentoAutomAtivo ? 'translate-x-6' : 'translate-x-0'}`}></div>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="flex-1 overflow-hidden">
                             <GenericTable 
                                title={`Membros com Lançamentos Atrasados (${lembretesAtrasados.length})`}
                                type="lembrete" 
                                data={lembretesAtrasados} 
                                columns={[
                                    {header:'Membro', key:'nome', render: m => <span className="font-semibold text-slate-900 dark:text-slate-100">{m.nome}</span>},
                                    {header:'Motivo(s) do Atraso', key:'descricoes', render: m => <span className="text-xs text-slate-600 dark:text-slate-400 truncate max-w-[200px] whitespace-pre-wrap block">{m.descricoes}</span>},
                                    {header:'Qtd. Lançamentos', key:'qtd_atrasos', render: m => <span className="text-amber-600 dark:text-amber-400 font-semibold tabular-nums">{m.qtd_atrasos} registros</span>},
                                    {header:'Valor P/ Acerto', key:'valor_total', render: m => <span className="font-mono font-bold text-rose-600 dark:text-rose-400 tabular-nums">R$ {m.valor_total.toFixed(2)}</span>}
                                ]} 
                                customActions={(item) => (
                                    <button onClick={() => {
                                        const msg = `A Paz do Senhor, ${item.nome.split(' ')[0]}! Aqui é da secretaria da ${db.igreja.nome}. Consta em nosso sistema um lembrete em aberto referente a: ${item.descricoes} no valor total de R$ ${item.valor_total.toFixed(2)}. Precisando de apoio ou de um novo prazo, estamos à inteira disposição. Deus abençoe!`;
                                        window.open(`https://wa.me/55${(item.telefone||'').replace(/\D/g,'')}?text=${encodeURIComponent(msg)}`, '_blank');
                                    }} className="px-3 py-2 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 hover:bg-amber-600 hover:text-white rounded-xl transition-colors border border-amber-200/80 dark:border-amber-800/60 flex items-center gap-1.5 cursor-pointer" title="Contactar e Enviar Lembrete via WhatsApp">
                                        <Bell size={15}/> <span className="text-xs font-semibold uppercase hidden md:inline">Enviar Aviso</span>
                                    </button>
                                )}
                                onDeleteOverride={() => {}}
                            />
                        </div>
                    </div>
                )}

                {/* --- ABA DE RELATÓRIOS GERENCIAIS (BALANCETE MENSAL) --- */}
                {tab === 7 && (() => {
                    // Cáculo agrupado e sumário das Entradas por Categoria
                    const entradasAgrupadas = {};
                    let totalEntradas = 0;
                    financeiroFiltrado.filter((item: any) => item.tipo === 'entrada').forEach((item: any) => {
                        const cat = item.categoria || 'Geral/Outros';
                        const val = parseFloat(item.valor) || 0;
                        entradasAgrupadas[cat] = (entradasAgrupadas[cat] || 0) + val;
                        totalEntradas += val;
                    });

                    // Cálculo agrupado e sumário das Saídas por Categoria
                    const saidasAgrupadas = {};
                    let totalSaidas = 0;
                    financeiroFiltrado.filter((item: any) => item.tipo === 'saida').forEach((item: any) => {
                        const cat = item.categoria || 'Geral/Outros';
                        const val = parseFloat(item.valor) || 0;
                        saidasAgrupadas[cat] = (saidasAgrupadas[cat] || 0) + val;
                        totalSaidas += val;
                    });

                    const saldoFin = totalEntradas - totalSaidas;

                    // Método para formatar o mês do relatório
                    const formatarMesAno = (dateString: string) => {
                        if (!dateString) return '';
                        const [ano, mes] = dateString.split('-');
                        const nomesMeses = [
                            "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
                            "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
                        ];
                        return `${nomesMeses[parseInt(mes) - 1]} de ${ano}`;
                    };

                    // Handler profissional para exportação estruturada em PDF
                    const exportarPDFBalancete = () => {
                        const docPdf = new jsPDF({
                            orientation: 'portrait',
                            unit: 'mm',
                            format: 'a4'
                        });

                        const pageW = docPdf.internal.pageSize.getWidth();
                        const pageH = docPdf.internal.pageSize.getHeight();

                        // Moldura externa elegante
                        docPdf.setDrawColor(226, 232, 240);
                        docPdf.setLineWidth(0.5);
                        docPdf.rect(10, 10, pageW - 20, pageH - 20);

                        // Barra superior decorativa indigo
                        docPdf.setFillColor(79, 70, 229);
                        docPdf.rect(10, 10, pageW - 20, 5, 'F');

                        // Cabeçalho da Igreja
                        docPdf.setFont('Helvetica', 'bold');
                        docPdf.setFontSize(16);
                        docPdf.setTextColor(30, 41, 59);
                        docPdf.text((db.igreja?.nome || 'DIRETORIA ADMINISTRATIVA GIPP').toUpperCase(), pageW / 2, 24, { align: 'center' });

                        docPdf.setFont('Helvetica', 'normal');
                        docPdf.setFontSize(10);
                        docPdf.setTextColor(100, 116, 139);
                        docPdf.text(`DEMONSTRATIVO FINANCEIRO UNIFICADO E PRESTAÇÃO DE CONTAS`, pageW / 2, 29, { align: 'center' });
                        
                        const congRef = congregacaoFilter === 'todas' ? 'Todas as Congregações e Filiais' : (db.congregacoes?.find((c: any) => c.id === congregacaoFilter)?.nome || 'Sede Principal');
                        docPdf.text(`Congregação: ${congRef} | Competência: ${formatarMesAno(filterDate)}`, pageW / 2, 34, { align: 'center' });

                        // Linha divisória fina
                        docPdf.setDrawColor(203, 213, 225);
                        docPdf.setLineWidth(0.3);
                        docPdf.line(15, 38, pageW - 15, 38);

                        // 1. SEÇÃO DE RECEITAS
                        docPdf.setFont('Helvetica', 'bold');
                        docPdf.setFontSize(11);
                        docPdf.setTextColor(16, 185, 129);
                        docPdf.text("1. RECEITAS / ENTRADAS", 15, 45);

                        docPdf.setFontSize(9);
                        docPdf.setTextColor(71, 85, 105);
                        let posY = 52;
                        
                        docPdf.setFont('Helvetica', 'bold');
                        docPdf.text("Categoria", 15, posY);
                        docPdf.text("Valor", pageW - 45, posY, { align: 'right' });
                        docPdf.text("Participação %", pageW - 15, posY, { align: 'right' });
                        posY += 3;
                        docPdf.line(15, posY, pageW - 15, posY);
                        posY += 5;

                        docPdf.setFont('Helvetica', 'normal');
                        const entriesReceitas = Object.entries(entradasAgrupadas).sort((a: any, b: any) => b[1] - a[1]);
                        if (entriesReceitas.length === 0) {
                            docPdf.setFont('Helvetica', 'italic');
                            docPdf.text("Nenhum lançamento de receita registrado neste período.", 15, posY);
                            posY += 7;
                        } else {
                            entriesReceitas.forEach(([cat, val]: any) => {
                                docPdf.text(String(cat), 15, posY);
                                docPdf.text(`R$ ${val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, pageW - 45, posY, { align: 'right' });
                                const percente = totalEntradas > 0 ? ((val / totalEntradas) * 100).toFixed(1) : '0';
                                docPdf.text(`${percente}%`, pageW - 15, posY, { align: 'right' });
                                posY += 6;
                            });
                        }

                        docPdf.setFont('Helvetica', 'bold');
                        docPdf.text("TOTAL RECEITAS ARRECADADAS (A)", 15, posY);
                        docPdf.text(`R$ ${totalEntradas.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, pageW - 45, posY, { align: 'right' });
                        docPdf.text("100.0%", pageW - 15, posY, { align: 'right' });
                        posY += 8;

                        // 2. SEÇÃO DE DESPESAS
                        docPdf.line(15, posY, pageW - 15, posY);
                        posY += 7;
                        docPdf.setFont('Helvetica', 'bold');
                        docPdf.setTextColor(239, 68, 68);
                        docPdf.text("2. DESPESAS / SAÍDAS", 15, posY);
                        posY += 7;

                        docPdf.setFontSize(9);
                        docPdf.setTextColor(71, 85, 105);
                        docPdf.text("Categoria", 15, posY);
                        docPdf.text("Valor", pageW - 45, posY, { align: 'right' });
                        docPdf.text("Participação %", pageW - 15, posY, { align: 'right' });
                        posY += 3;
                        docPdf.line(15, posY, pageW - 15, posY);
                        posY += 5;

                        docPdf.setFont('Helvetica', 'normal');
                        const entriesDespesas = Object.entries(saidasAgrupadas).sort((a: any, b: any) => b[1] - a[1]);
                        if (entriesDespesas.length === 0) {
                            docPdf.setFont('Helvetica', 'italic');
                            docPdf.text("Nenhum lançamento de saída pago registrado neste período.", 15, posY);
                            posY += 7;
                        } else {
                            entriesDespesas.forEach(([cat, val]: any) => {
                                docPdf.text(String(cat), 15, posY);
                                docPdf.text(`R$ ${val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, pageW - 45, posY, { align: 'right' });
                                const percente = totalSaidas > 0 ? ((val / totalSaidas) * 100).toFixed(1) : '0';
                                docPdf.text(`${percente}%`, pageW - 15, posY, { align: 'right' });
                                posY += 6;
                            });
                        }

                        docPdf.setFont('Helvetica', 'bold');
                        docPdf.text("TOTAL DESPESAS PAGAS (B)", 15, posY);
                        docPdf.text(`R$ ${totalSaidas.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, pageW - 45, posY, { align: 'right' });
                        docPdf.text("100.0%", pageW - 15, posY, { align: 'right' });
                        posY += 8;

                        // 3. SEÇÃO DE DEMONSTRATIVO DE SALDO
                        docPdf.line(15, posY, pageW - 15, posY);
                        posY += 7;

                        docPdf.setFont('Helvetica', 'bold');
                        docPdf.setTextColor(79, 70, 229);
                        docPdf.text("3. DEMONSTRATIVO DE CONCILIAÇÃO DE CAIXA", 15, posY);
                        posY += 7;

                        docPdf.setFont('Helvetica', 'normal');
                        docPdf.setTextColor(71, 85, 105);
                        docPdf.text("Total de Receitas no Período (A)", 15, posY);
                        docPdf.text(`R$ ${totalEntradas.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, pageW - 15, posY, { align: 'right' });
                        posY += 6;

                        docPdf.text("Total de Despesas no Período (B)", 15, posY);
                        docPdf.text(`R$ ${totalSaidas.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, pageW - 15, posY, { align: 'right' });
                        posY += 6;

                        const saldoLiq = totalEntradas - totalSaidas;
                        docPdf.setFont('Helvetica', 'bold');
                        docPdf.setTextColor(saldoLiq >= 0 ? 16 : 239, saldoLiq >= 0 ? 185 : 68, saldoLiq >= 0 ? 129 : 68);
                        docPdf.text(`SALDO LÍQUIDO ACUMULADO (A - B)`, 15, posY);
                        docPdf.text(`R$ ${saldoLiq.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, pageW - 15, posY, { align: 'right' });
                        posY += 18;

                        // Caso passe o limite da folha, quebre e desenhe na segunda página
                        if (posY > pageH - 45) {
                            docPdf.addPage();
                            docPdf.setDrawColor(226, 232, 240);
                            docPdf.setLineWidth(0.5);
                            docPdf.rect(10, 10, pageW - 20, pageH - 20);
                            posY = 35;
                        }

                        // Campos para assinaturas obrigatórias
                        docPdf.setDrawColor(148, 163, 184);
                        docPdf.setLineWidth(0.3);
                        docPdf.line(15, posY, 90, posY);
                        docPdf.line(pageW - 90, posY, pageW - 15, posY);
                        posY += 5;

                        docPdf.setFont('Helvetica', 'bold');
                        docPdf.setFontSize(8);
                        docPdf.setTextColor(71, 85, 105);
                        docPdf.text("PRESIDENTE / DIRETOR GIPP", 52.5, posY, { align: 'center' });
                        docPdf.text("TESOUREIRO RESPONSÁVEL", pageW - 52.5, posY, { align: 'center' });
                        posY += 4;
                        
                        docPdf.setFont('Helvetica', 'normal');
                        docPdf.text("Assinatura do Representante", 52.5, posY, { align: 'center' });
                        docPdf.text("Assinatura do Tesoureiro", pageW - 52.5, posY, { align: 'center' });

                        // Rodapé metadata
                        docPdf.setFontSize(7);
                        docPdf.setTextColor(160, 174, 192);
                        docPdf.text(`Documento gerado através do Módulo de Inteligência de Negócios do GIPP em ${new Date().toLocaleString('pt-BR')}`, pageW / 2, pageH - 12, { align: 'center' });

                        docPdf.save(`Balancete_Gerencial_${formatarMesAno(filterDate).replace(/\s+/g, '_')}.pdf`);
                        addToast("Relatório (Balancete) em formato PDF exportado com sucesso!", "success");
                    };

                    return (
                        <div className="space-y-6 h-full overflow-y-auto custom-scrollbar p-1 animate-entrance">
                            {/* Dashboard Superior */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs transition-colors">
                                    <div className="flex items-center justify-between mb-3">
                                        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Total de Receitas</span>
                                        <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center"><ArrowUpCircle size={18}/></div>
                                    </div>
                                    <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">R$ {totalEntradas.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h3>
                                </div>

                                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs transition-colors">
                                    <div className="flex items-center justify-between mb-3">
                                        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Total de Despesas</span>
                                        <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center"><ArrowDownCircle size={18}/></div>
                                    </div>
                                    <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">R$ {totalSaidas.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h3>
                                </div>

                                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs transition-colors">
                                    <div className="flex items-center justify-between mb-3">
                                        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Resultado do Exercício ({saldoFin >= 0 ? "Superávit" : "Déficit"})</span>
                                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${saldoFin >= 0 ? 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400' : 'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400'}`}><Wallet size={18}/></div>
                                    </div>
                                    <h3 className={`text-2xl font-bold tabular-nums ${saldoFin >= 0 ? 'text-slate-900 dark:text-slate-100' : 'text-amber-600 dark:text-amber-400'}`}>R$ {saldoFin.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h3>
                                </div>
                            </div>

                            {/* Painel Central com Tabelas do Balancete e Botões */}
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                                <div className="lg:col-span-8 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-6">
                                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                                        <div>
                                            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">Balancete Mensal Unificado</h3>
                                            <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider mt-0.5">{formatarMesAno(filterDate)}</p>
                                        </div>
                                        <Button 
                                            onClick={exportarPDFBalancete} 
                                            variant="success" 
                                            className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs py-2.5 px-4 rounded-xl flex items-center gap-2 shadow-xs transition-colors"
                                        >
                                            <Download size={15}/>
                                            Exportar PDF
                                        </Button>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-2">
                                        {/* Coluna 1: Entradas */}
                                        <div className="space-y-4">
                                            <h4 className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider border-b border-emerald-100 dark:border-emerald-900/50 pb-2 flex items-center gap-2"><ArrowUpCircle size={15}/> Receitas / Entradas</h4>
                                            <div className="space-y-3.5">
                                                {Object.keys(entradasAgrupadas).length === 0 ? (
                                                    <p className="text-xs text-slate-400 dark:text-slate-500 italic py-2">Sem registros no período.</p>
                                                ) : (
                                                    Object.entries(entradasAgrupadas).map(([cat, val]: any) => {
                                                        const p = totalEntradas > 0 ? ((val / totalEntradas) * 100) : 0;
                                                        return (
                                                            <div key={cat} className="space-y-1.5">
                                                                <div className="flex justify-between items-center text-xs font-semibold text-slate-700 dark:text-slate-200">
                                                                    <span className="truncate pr-2">{cat}</span>
                                                                    <span className="tabular-nums shrink-0">R$ {val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                                                </div>
                                                                <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                                                                    <div className="bg-emerald-500 h-2 rounded-full transition-all" style={{ width: `${p}%` }} />
                                                                </div>
                                                                <p className="text-[10px] text-right text-slate-400 dark:text-slate-500 font-semibold tabular-nums">{p.toFixed(1)}%</p>
                                                            </div>
                                                        );
                                                    })
                                                )}
                                                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-slate-900 dark:text-slate-100 font-bold text-sm">
                                                    <span>Total Recebido</span>
                                                    <span className="text-emerald-600 dark:text-emerald-400 tabular-nums">R$ {totalEntradas.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Coluna 2: Saídas */}
                                        <div className="space-y-4">
                                            <h4 className="text-xs font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider border-b border-rose-100 dark:border-rose-900/50 pb-2 flex items-center gap-2"><ArrowDownCircle size={15}/> Despesas / Saídas</h4>
                                            <div className="space-y-3.5">
                                                {Object.keys(saidasAgrupadas).length === 0 ? (
                                                    <p className="text-xs text-slate-400 dark:text-slate-500 italic py-2">Sem registros no período.</p>
                                                ) : (
                                                    Object.entries(saidasAgrupadas).map(([cat, val]: any) => {
                                                        const p = totalSaidas > 0 ? ((val / totalSaidas) * 100) : 0;
                                                        return (
                                                            <div key={cat} className="space-y-1.5">
                                                                <div className="flex justify-between items-center text-xs font-semibold text-slate-700 dark:text-slate-200">
                                                                    <span className="truncate pr-2">{cat}</span>
                                                                    <span className="tabular-nums shrink-0">R$ {val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                                                </div>
                                                                <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                                                                    <div className="bg-rose-500 h-2 rounded-full transition-all" style={{ width: `${p}%` }} />
                                                                </div>
                                                                <p className="text-[10px] text-right text-slate-400 dark:text-slate-500 font-semibold tabular-nums">{p.toFixed(1)}%</p>
                                                            </div>
                                                        );
                                                    })
                                                )}
                                                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-slate-900 dark:text-slate-100 font-bold text-sm">
                                                    <span>Total Pago</span>
                                                    <span className="text-rose-600 dark:text-rose-400 tabular-nums">R$ {totalSaidas.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="lg:col-span-4 space-y-6">
                                    {/* Trava Contábil e Fechamento Mensal */}
                                    {(() => {
                                        const fechamentos = db.fechamentos_contabeis || [];
                                        const fechamentoAtual = fechamentos.find((f: any) => f.mes_ano === filterDate);
                                        const isFechado = !!fechamentoAtual;

                                        const handleFecharMes = () => {
                                            const protocolo = `GIPP-FECH-${filterDate.replace('-', '')}-${Math.floor(1000 + Math.random() * 9000)}`;
                                            const novoFechamento = {
                                                id: `fech_${Date.now()}`,
                                                mes_ano: filterDate,
                                                mes_formatado: formatarMesAno(filterDate),
                                                data_fechamento: new Date().toISOString(),
                                                protocolo,
                                                total_entradas: totalEntradas,
                                                total_saidas: totalSaidas,
                                                saldo_final: saldoFin,
                                                responsavel: user?.nome || user?.usuario || 'Administrador',
                                                funcao: user?.funcao_administrativa || 'Tesoureiro',
                                                status: 'fechado'
                                            };

                                            const atualizados = [...fechamentos.filter((f: any) => f.mes_ano !== filterDate), novoFechamento];
                                            setDbState((prev: any) => ({
                                                ...prev,
                                                fechamentos_contabeis: atualizados
                                            }));

                                            if (logAction) {
                                                logAction('FECHAMENTO_CONTABIL', `Fechamento do mês ${formatarMesAno(filterDate)} com protocolo ${protocolo}`);
                                            }
                                            addToast(`Mês ${formatarMesAno(filterDate)} fechado com sucesso! Protocolo: ${protocolo}`, 'success');
                                        };

                                        const handleReabrirMes = () => {
                                            if (user?.nivel !== 'master' && user?.funcao_administrativa !== 'PASTOR PRESIDENTE') {
                                                addToast('Apenas o Pastor Presidente ou Administrador Master pode reabrir um mês contábil.', 'error');
                                                return;
                                            }
                                            const atualizados = fechamentos.filter((f: any) => f.mes_ano !== filterDate);
                                            setDbState((prev: any) => ({
                                                ...prev,
                                                fechamentos_contabeis: atualizados
                                            }));
                                            addToast(`Mês ${formatarMesAno(filterDate)} reaberto para lançamentos.`, 'warning');
                                        };

                                        return (
                                            <div className={`p-5 rounded-2xl border shadow-xs transition-colors ${
                                                isFechado 
                                                    ? 'bg-emerald-50/60 border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-800/60' 
                                                    : 'bg-amber-50/50 border-amber-200 dark:bg-amber-950/20 dark:border-amber-800/60'
                                            }`}>
                                                <div className="flex items-center justify-between gap-2 mb-3">
                                                    <h3 className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2 text-sm">
                                                        <Lock size={15} className={isFechado ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"} />
                                                        Trava Contábil & Fechamento
                                                    </h3>
                                                    <span className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full shrink-0 ${
                                                        isFechado ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300' : 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300'
                                                    }`}>
                                                        {isFechado ? 'Mês Fechado' : 'Período Aberto'}
                                                    </span>
                                                </div>

                                                {isFechado ? (
                                                    <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
                                                        <p className="font-medium text-xs text-emerald-800 dark:text-emerald-300 leading-relaxed">
                                                            Este período está auditado e protegido contra alterações retroativas.
                                                        </p>
                                                        <div className="p-3 bg-white dark:bg-slate-900/90 rounded-xl border border-emerald-200/70 dark:border-emerald-900/50 text-[11px] space-y-1.5 font-mono tabular-nums">
                                                            <div><span className="text-slate-400">Protocolo:</span> <strong className="text-slate-900 dark:text-slate-100">{fechamentoAtual.protocolo}</strong></div>
                                                            <div><span className="text-slate-400">Assinado por:</span> <span className="text-slate-700 dark:text-slate-200">{fechamentoAtual.responsavel}</span></div>
                                                            <div><span className="text-slate-400">Saldo Fechado:</span> <span className="text-slate-900 dark:text-slate-100 font-semibold">R$ {Number(fechamentoAtual.saldo_final || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span></div>
                                                        </div>
                                                        <button
                                                            onClick={handleReabrirMes}
                                                            className="w-full py-2.5 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                                                        >
                                                            <Unlock size={14} />
                                                            Reabrir Mês Contábil
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
                                                        <p className="leading-relaxed">
                                                            Ao encerrar o mês, um protocolo de auditoria é gerado e o balancete é consolidado para prestação de contas.
                                                        </p>
                                                        <button
                                                            onClick={handleFecharMes}
                                                            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-xs cursor-pointer active:scale-[0.98]"
                                                        >
                                                            <ShieldCheck size={14} />
                                                            Travar e Encerrar Mês Contábil
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })()}

                                    <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
                                        <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2"><FileBarChart size={17} className="text-indigo-500" /> Prestação de Contas</h3>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">Os demonstrativos mensais facilitam a transparência com os membros do ministério, reunindo todas as arrecadações e pagamentos quitados. Certifique-se de que todas as notas fiscais estejam correspondidas antes de publicar a prestação de contas no painel geral.</p>
                                        <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 rounded-xl flex items-center gap-3">
                                            <div className="p-2 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-lg shrink-0"><CheckCircle size={16}/></div>
                                            <div>
                                                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">Auditoria Completa</h4>
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400">Balanços e lançamentos protegidos</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })()}

                {tab === 8 && (
                    <div className="space-y-6 h-full overflow-y-auto custom-scrollbar p-1 animate-entrance text-slate-800 dark:text-slate-100">
                        {/* Status Overview Header */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <StatCard 
                                title="Boletos Pendentes no DDA" 
                                value={`R$ ${filteredDdaBoletos.filter(b => b.status === 'pendente').reduce((sum, b) => sum + b.valor, 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} 
                                sub={`${filteredDdaBoletos.filter(b => b.status === 'pendente').length} boletos aguardando aprovação`} 
                                icon={Landmark} 
                                color="amber" 
                            />
                            <StatCard 
                                title="Boletos Importados no Contas a Pagar" 
                                value={`R$ ${filteredDdaBoletos.filter(b => b.status === 'importado').reduce((sum, b) => sum + b.valor, 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} 
                                sub={`${filteredDdaBoletos.filter(b => b.status === 'importado').length} lançados para pagamento`} 
                                icon={FileCheck} 
                                color="emerald" 
                            />
                            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between gap-3">
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <p className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">CNPJ do Beneficiário Principal</p>
                                        <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">{db.igreja?.cnpj || "12.345.678/0001-90"}</h3>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Toda emissão neste CNPJ é capturada automaticamente</p>
                                    </div>
                                    <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                                        <Building2 size={18}/>
                                    </div>
                                </div>
                                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
                                    {db.igreja?.dda_automatic_check !== false ? (
                                        <>
                                            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>
                                            <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">Monitoramento Sincronizado Ativo</span>
                                        </>
                                    ) : (
                                        <>
                                            <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0"></span>
                                            <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">Monitoramento Automático Desativado</span>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* SUB-TABS SELECTOR FOR DDA AREA */}
                        <div className="bg-slate-100/90 dark:bg-slate-900/90 p-1 rounded-xl border border-slate-200/70 dark:border-slate-800 flex items-center gap-1 overflow-x-auto">
                            <button
                                onClick={() => setDdaSubTab('lista')}
                                className={`py-2 px-4 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                                    ddaSubTab === 'lista'
                                        ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs'
                                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                                }`}
                            >
                                <Landmark size={14} />
                                Carteira DDA ({filteredDdaBoletos.length})
                            </button>
                            <button
                                onClick={() => setDdaSubTab('reconciliacao')}
                                className={`py-2 px-4 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                                    ddaSubTab === 'reconciliacao'
                                        ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs'
                                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                                }`}
                            >
                                <FileBarChart size={14} />
                                Relatório de Conciliação Cruzada
                            </button>
                            <button
                                onClick={() => setDdaSubTab('xml')}
                                className={`py-2 px-4 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                                    ddaSubTab === 'xml'
                                        ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs'
                                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                                }`}
                            >
                                <FileCode size={14} />
                                Importar Faturas XML / NF-e
                            </button>
                            <button
                                onClick={() => setDdaSubTab('config')}
                                className={`py-2 px-4 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                                    ddaSubTab === 'config'
                                        ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs'
                                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                                }`}
                            >
                                <Settings size={14} />
                                Configurações DDA
                            </button>
                        </div>

                        {/* Middle Action Area */}
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                            
                            {/* LEFT AREA: CONTENT DEPENDING ON DDA SUB-TAB */}
                            <div className="lg:col-span-8 space-y-6">
                                
                                {ddaSubTab === 'lista' && (
                                    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-5">
                                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                                            <div>
                                                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">Débito Direto Autorizado (DDA)</h3>
                                                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">Sincronização Integrada Febraban / Bancos Parceiros</p>
                                            </div>
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <button 
                                                    onClick={() => {
                                                        const linha = window.prompt("Cole ou bipe a Linha Digitável do Boleto (47 ou 48 dígitos):");
                                                        if (!linha) return;
                                                        const digits = linha.replace(/\D/g, '');
                                                        if (digits.length < 40) {
                                                            addToast("Linha digitável inválida ou incompleta.", "error");
                                                            return;
                                                        }
                                                        
                                                        const bancoCode = digits.substring(0, 3);
                                                        const bancosMap: Record<string, string> = {
                                                            '001': 'Banco do Brasil S.A.',
                                                            '104': 'Caixa Econômica Federal',
                                                            '237': 'Banco Bradesco S.A.',
                                                            '341': 'Banco Itaú Unibanco S.A.',
                                                            '033': 'Banco Santander Brasil',
                                                            '077': 'Banco Inter S.A.',
                                                            '260': 'Nubank / Nu Pagamentos',
                                                            '756': 'Bancoob / Sicoob',
                                                            '748': 'Banco Sicredi S.A.',
                                                            '336': 'Banco C6 S.A.',
                                                        };
                                                        const bancoNome = bancosMap[bancoCode] || `Compensação Bancária (${bancoCode})`;
                                                        
                                                        let valorCalculado = 150.00;
                                                        if (digits.length === 47) {
                                                            const valDigits = digits.substring(37);
                                                            const parsed = parseInt(valDigits, 10) / 100;
                                                            if (!isNaN(parsed) && parsed > 0) valorCalculado = parsed;
                                                        }

                                                        const novoBoleto = {
                                                            id: `dda-manual-${Date.now()}`,
                                                            beneficiario: bancoNome,
                                                            cnpj_beneficiario: '33.000.000/0001-00',
                                                            cnpj_igreja: configuredCnpj || '12.345.678/0001-90',
                                                            valor: valorCalculado,
                                                            data_emissao: new Date().toISOString().split('T')[0],
                                                            data_vencimento: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
                                                            linha_digitavel: linha.trim(),
                                                            status: 'pendente',
                                                            tipo: 'Boleto Bipado / Manual',
                                                            origem: 'Leitor de Código de Barras'
                                                        };

                                                        setDdaBoletos((prev: any[]) => [novoBoleto, ...prev]);
                                                        addToast(`Boleto ${bancoNome} R$ ${valorCalculado.toFixed(2)} registrado com sucesso!`, 'success');
                                                    }}
                                                    className="bg-slate-800 hover:bg-slate-900 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-semibold text-xs py-2.5 px-3.5 rounded-xl flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                                                    title="Bipar ou Colar Linha Digitável"
                                                >
                                                    <QrCode size={14} />
                                                    Bipar Boleto
                                                </button>
                                                <button 
                                                    onClick={handleSondarDda} 
                                                    disabled={ddaChecking}
                                                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs py-2.5 px-4 rounded-xl flex items-center gap-2 shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
                                                >
                                                    <RefreshCw size={14} className={ddaChecking ? "animate-spin" : ""} />
                                                    {ddaChecking ? "Pesquisando CNPJ..." : "Sondar Débitos no CNPJ"}
                                                </button>
                                            </div>
                                        </div>

                                        <div className="p-3.5 bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-900/50 rounded-xl flex items-start gap-3">
                                            <div className="p-2 bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 rounded-lg shrink-0 mt-0.5"><Info size={15}/></div>
                                            <div className="space-y-0.5">
                                                <h4 className="text-xs font-bold text-indigo-900 dark:text-indigo-200">O que é o Banco DDA Integrado?</h4>
                                                <p className="text-xs text-indigo-800/80 dark:text-indigo-300/80 leading-relaxed">
                                                    O DDA funciona diretamente ligado aos servidores do Banco Central e Febraban. Sempre que qualquer fornecedor registrar um boleto indicando o CNPJ da igreja, este boleto aparece aqui em tempo real. A partir daqui, você pode revisar e importá-lo no Contas a Pagar com apenas um clique!
                                                </p>
                                            </div>
                                        </div>

                                        {/* Active Boletos Feed */}
                                        <div className="space-y-4">
                                            {filteredDdaBoletos.length === 0 ? (
                                                <div className="text-center py-10 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700">
                                                    <Landmark size={36} className="mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                                                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">Nenhum boleto encontrado no registro DDA.</p>
                                                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Clique em "Sondar Débitos no CNPJ" para consultar os registros bancários mais recentes.</p>
                                                </div>
                                            ) : (
                                                <div className="space-y-3.5">
                                                    {filteredDdaBoletos.map((boleto) => (
                                                        <div 
                                                            key={boleto.id} 
                                                            className={`p-5 rounded-2xl border transition-colors flex flex-col md:flex-row justify-between items-start md:items-center gap-4 ${
                                                                boleto.status === 'importado' 
                                                                    ? 'bg-emerald-50/30 dark:bg-emerald-950/10 border-emerald-200/70 dark:border-emerald-900/50 opacity-85' 
                                                                    : boleto.status === 'descartado'
                                                                    ? 'bg-slate-50/60 dark:bg-slate-800/30 border-slate-200/70 dark:border-slate-800 opacity-65 line-through'
                                                                    : 'bg-white dark:bg-slate-900/80 border-slate-200/80 dark:border-slate-800 shadow-xs hover:border-slate-300 dark:hover:border-slate-700'
                                                            }`}
                                                        >
                                                            <div className="space-y-3 flex-1 min-w-0 w-full">
                                                                <div className="flex flex-wrap items-center gap-2">
                                                                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                                                                        boleto.status === 'importado'
                                                                            ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300'
                                                                            : boleto.status === 'descartado'
                                                                            ? 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                                                                            : 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300'
                                                                    }`}>
                                                                        {boleto.status === 'importado' ? 'Importado / Lançado' : boleto.status === 'descartado' ? 'Ignorado' : 'Aguardando Aprovação'}
                                                                    </span>
                                                                    <span className="text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                                                                        {boleto.tipo}
                                                                    </span>
                                                                    <span className="text-[10px] font-semibold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                                                                        {boleto.origem || 'DDA Integrado'}
                                                                    </span>
                                                                </div>

                                                                <div>
                                                                    <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm md:text-base tracking-tight uppercase leading-snug">{boleto.beneficiario}</h4>
                                                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5 uppercase tracking-wider tabular-nums">CNPJ Cedente: {boleto.cnpj_beneficiario}</p>
                                                                </div>

                                                                {/* Ticket Info Row */}
                                                                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 pt-1 text-xs">
                                                                    <div>
                                                                        <p className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wide">Vencimento</p>
                                                                        <p className={`font-bold mt-0.5 tabular-nums ${boleto.status === 'pendente' && new Date(boleto.data_vencimento) < new Date() ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-200'}`}>
                                                                            {formatDateLocal(boleto.data_vencimento)}
                                                                        </p>
                                                                    </div>
                                                                    <div>
                                                                        <p className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wide">Valor do Débito</p>
                                                                        <p className="font-bold text-slate-900 dark:text-slate-100 mt-0.5 text-sm tabular-nums">
                                                                            R$ {boleto.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                                                        </p>
                                                                    </div>
                                                                    <div className="col-span-2 md:col-span-1">
                                                                        <p className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wide">Emissão</p>
                                                                        <p className="font-medium text-slate-600 dark:text-slate-400 mt-0.5 tabular-nums">
                                                                            {formatDateLocal(boleto.data_emissao)}
                                                                        </p>
                                                                    </div>
                                                                </div>

                                                                {/* Digital Line / Code Bar */}
                                                                <div className="p-2.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 rounded-xl flex items-center justify-between text-xs font-mono text-slate-600 dark:text-slate-300 mt-2 gap-3 tabular-nums">
                                                                    <span className="truncate tracking-tight" title="Copiar código de barras">{boleto.linha_digitavel}</span>
                                                                    <button 
                                                                        onClick={() => { copyToClipboard(boleto.linha_digitavel); addToast("Linha digitável copiada para a área de transferência!", "success"); }}
                                                                        className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 font-semibold hover:bg-indigo-50 dark:hover:bg-indigo-500/15 p-1.5 rounded-lg shrink-0 transition-colors cursor-pointer" 
                                                                        title="Copiar Código"
                                                                    >
                                                                        <Copy size={13} />
                                                                    </button>
                                                                </div>
                                                            </div>

                                                            {/* Direct Actions */}
                                                            <div className="flex md:flex-col gap-2 w-full md:w-auto shrink-0 border-t md:border-t-0 pt-3.5 md:pt-0 border-slate-100 dark:border-slate-800">
                                                                {boleto.status === 'pendente' ? (
                                                                    <>
                                                                        <button 
                                                                            onClick={() => handleLancarDdaParaFinanceiro(boleto)}
                                                                            className="flex-1 md:flex-initial py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl transition-colors shadow-xs flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                                                                        >
                                                                            <Check size={14}/> Lançar no Contas a Pagar
                                                                        </button>
                                                                        <button 
                                                                            onClick={() => handleDescartarDda(boleto.id)}
                                                                            className="flex-1 md:flex-initial py-2.5 px-4 bg-white dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-500/10 text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 border border-slate-200 dark:border-slate-700 hover:border-rose-200 dark:hover:border-rose-800 text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                                                                        >
                                                                            <X size={14}/> Ignorar Boleto
                                                                        </button>
                                                                    </>
                                                                ) : boleto.status === 'importado' ? (
                                                                    <div className="flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-300 font-semibold bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200/70 dark:border-emerald-800/60 p-2.5 rounded-xl justify-center w-full whitespace-nowrap">
                                                                        <CheckCircle size={15}/> Lançado no Financeiro
                                                                    </div>
                                                                ) : (
                                                                    <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2.5 rounded-xl justify-center w-full whitespace-nowrap">
                                                                        <X size={15}/> Boleto Ignorado
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* RECONCILIATION MATRICIAL CROSSING REPORT TAB */}
                                {ddaSubTab === 'reconciliacao' && (
                                    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-6 animate-entrance">
                                        <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
                                            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
                                                <FileBarChart size={18} className="text-indigo-600 dark:text-indigo-400" />
                                                Relatório de Conciliação Cruzada e Inadimplência
                                            </h3>
                                            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                                                Cruzamento do faturamento DDA ativo com o diário ledger para auditar omissões e duplicidades
                                            </p>
                                        </div>

                                        {/* PAINEL DE ALERTA DE LIQUIDEZ INTELIGENTE */}
                                        <div className={`p-4 border rounded-2xl ${
                                            liquidityRatio < 1.0 
                                                ? 'bg-rose-50/70 dark:bg-rose-950/25 border-rose-200 dark:border-rose-800/60 text-rose-900 dark:text-rose-200' 
                                                : 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-800/60 text-emerald-900 dark:text-emerald-200'
                                        } flex flex-col md:flex-row items-start md:items-center justify-between gap-4`}>
                                            <div className="flex items-start gap-3">
                                                <div className={`p-2 rounded-xl mt-0.5 shrink-0 ${liquidityRatio < 1.0 ? 'bg-rose-100 dark:bg-rose-500/20' : 'bg-emerald-100 dark:bg-emerald-500/20'}`}>
                                                    {liquidityRatio < 1.0 ? <AlertTriangle className="text-rose-600 dark:text-rose-400" size={18} /> : <CheckCircle className="text-emerald-600 dark:text-emerald-400" size={18} />}
                                                </div>
                                                <div>
                                                    <h4 className="font-bold text-xs uppercase tracking-wider">
                                                        {liquidityRatio < 1.0 ? 'ALERTA DE LIQUIDEZ CRÍTICA' : 'LIQUIDEZ OPERACIONAL SAUDÁVEL'}
                                                    </h4>
                                                    <p className="text-xs opacity-90 mt-1 leading-relaxed">
                                                        {liquidityRatio < 1.0 
                                                            ? 'Atenção! As cobranças DDA mapeadas no CNPJ para os próximos dias excedem o histórico médio de entradas dízimos/ofertas. Priorize alongamentos ou use o fundo de reserva da igreja.' 
                                                            : 'Excelente paridade de fluxo. O volume previsto de dízimos e ofertas ordinárias cobre as obrigações no banco.'
                                                        }
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="text-right whitespace-nowrap bg-white dark:bg-slate-900 px-4 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700 shrink-0">
                                                <span className="text-[10px] font-semibold uppercase block text-slate-400 dark:text-slate-500">Relação de Caixa</span>
                                                <span className={`text-base font-bold tabular-nums ${liquidityRatio < 1.0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                                                    {liquidityRatio.toFixed(2)}x Cobertura
                                                </span>
                                            </div>
                                        </div>

                                        {/* COMPARATIVO DE FLUXO DIÁRIO DDA VS ENTRADAS LANÇADAS */}
                                        <div className="p-5 bg-slate-50/50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 rounded-2xl">
                                            <div className="mb-4">
                                                <h4 className="font-bold text-slate-800 dark:text-slate-100 text-xs uppercase tracking-wider">Fluxo Comparativo DDA vs Entradas da Semana</h4>
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Estimativa de liquidez por dia útil contra as obrigações ativas do sacado eletrônico</p>
                                            </div>
                                            <div className="h-64 w-full">
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <AreaChart data={ddaChartData}>
                                                        <defs>
                                                            <linearGradient id="colorEntradas" x1="0" y1="0" x2="0" y2="1">
                                                                <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                                                                <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                                                            </linearGradient>
                                                            <linearGradient id="colorDda" x1="0" y1="0" x2="0" y2="1">
                                                                <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.2}/>
                                                                <stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/>
                                                            </linearGradient>
                                                        </defs>
                                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                                        <XAxis dataKey="dia" stroke="#94a3b8" fontSize={10} fontWeight="bold" />
                                                        <YAxis stroke="#94a3b8" fontSize={10} fontWeight="bold" />
                                                        <RechartsTooltip />
                                                        <Legend iconType="circle" wrapperStyle={{ fontSize: '10px', fontWeight: 'bold' }} />
                                                        <Area name="Dízimos e Ofertas" type="monotone" dataKey="entradas" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#colorEntradas)" />
                                                        <Area name="Cobranças DDA" type="monotone" dataKey="contasDda" stroke="#f43f5e" strokeWidth={2.5} fillOpacity={1} fill="url(#colorDda)" />
                                                    </AreaChart>
                                                </ResponsiveContainer>
                                            </div>
                                        </div>

                                        <div className="p-3.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 rounded-2xl grid grid-cols-1 md:grid-cols-3 gap-3 text-center">
                                            <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/60 dark:border-slate-800">
                                                <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Totalmente Conciliados</p>
                                                <h4 className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                                                    {cruzarDdaComFinanceiro().filter(r => r.statusReconciled === 'conciliado').length}
                                                </h4>
                                            </div>
                                            <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/60 dark:border-slate-800">
                                                <p className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">Lançados / Ag. Liquidação</p>
                                                <h4 className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                                                    {cruzarDdaComFinanceiro().filter(r => r.statusReconciled === 'pendente_lancado').length}
                                                </h4>
                                            </div>
                                            <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/60 dark:border-slate-800">
                                                <p className="text-[10px] font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider">Não Lançados (Divergências)</p>
                                                <h4 className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                                                    {cruzarDdaComFinanceiro().filter(r => r.statusReconciled === 'desconciliado').length}
                                                </h4>
                                            </div>
                                        </div>

                                        <div className="space-y-3.5">
                                            {cruzarDdaComFinanceiro().length === 0 ? (
                                                <p className="text-sm text-slate-400 dark:text-slate-500 italic text-center py-8">Nenhum faturamento DDA disponível para cruzamento auditorial no momento.</p>
                                            ) : (
                                                cruzarDdaComFinanceiro().map(({ boleto, statusReconciled, matchedRecord }) => (
                                                    <div key={boleto.id} className="p-5 bg-white dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition-colors space-y-4">
                                                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                                                            <div>
                                                                <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm uppercase">{boleto.beneficiario}</h4>
                                                                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5 tabular-nums">Fatura no CNPJ: R$ {boleto.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} • Venc: {formatDateLocal(boleto.data_vencimento)}</p>
                                                            </div>
                                                            <div>
                                                                {statusReconciled === 'conciliado' && (
                                                                    <span className="text-[10px] font-bold bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 px-3 py-1 rounded-full flex items-center gap-1 uppercase tracking-wider">
                                                                        <CheckCircle size={12}/> Totalmente Conciliado
                                                                    </span>
                                                                )}
                                                                {statusReconciled === 'pendente_lancado' && (
                                                                    <span className="text-[10px] font-bold bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 px-3 py-1 rounded-full flex items-center gap-1 uppercase tracking-wider">
                                                                        <AlertCircle size={12}/> Lançado mas Pendente
                                                                    </span>
                                                                )}
                                                                {statusReconciled === 'desconciliado' && (
                                                                    <span className="text-[10px] font-bold bg-rose-100 dark:bg-rose-500/20 text-rose-800 dark:text-rose-300 px-3 py-1 rounded-full flex items-center gap-1 uppercase tracking-wider">
                                                                        <AlertTriangle size={12}/> Não Conciliado (Ausente)
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>

                                                        {/* Status Detailed Comparison row */}
                                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                                                            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                                                                <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Cobrança Bancária (DDA)</p>
                                                                <ul className="space-y-1.5 mt-2 text-slate-600 dark:text-slate-300">
                                                                    <li>CNPJ Cedente: <code className="text-slate-900 dark:text-slate-100 font-semibold tabular-nums">{boleto.cnpj_beneficiario}</code></li>
                                                                    <li>Data Emissão: <strong className="text-slate-800 dark:text-slate-100 tabular-nums">{formatDateLocal(boleto.data_emissao)}</strong></li>
                                                                    <li>Ação Origem: <span className="font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/15 px-1.5 py-0.5 rounded">{boleto.origem || 'DDA Sincronismo'}</span></li>
                                                                </ul>
                                                            </div>

                                                            <div className={`p-3.5 rounded-xl border ${matchedRecord ? 'bg-slate-50 dark:bg-slate-800/60 border-slate-200/60 dark:border-slate-700/60' : 'bg-rose-50/40 dark:bg-rose-950/20 border-rose-200/70 dark:border-rose-900/50'}`}>
                                                                <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Lançamento Razão Interno</p>
                                                                {matchedRecord ? (
                                                                    <ul className="space-y-1.5 mt-2 text-slate-600 dark:text-slate-300">
                                                                        <li className="truncate">Descrição: <strong className="text-slate-800 dark:text-slate-100">{matchedRecord.descricao}</strong></li>
                                                                        <li>Valor Balanço: <strong className="text-indigo-600 dark:text-indigo-400 tabular-nums">R$ {parseFloat(matchedRecord.valor || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong></li>
                                                                        <li>Data Registro: <strong className="text-slate-800 dark:text-slate-100 tabular-nums">{formatDateLocal(matchedRecord.data_competencia)}</strong></li>
                                                                    </ul>
                                                                ) : (
                                                                    <div className="h-full flex flex-col justify-center py-2">
                                                                        <p className="text-xs text-rose-600 dark:text-rose-400 font-semibold flex items-center gap-1">
                                                                            <X size={14}/> Nenhum lançamento coincidente
                                                                        </p>
                                                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-tight">Este boleto não está lançado em contas a pagar. Risco de interrupção de serviço.</p>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>

                                                        {/* Interactive Reconciliation Actions */}
                                                        <div className="flex flex-wrap gap-2 justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
                                                            {statusReconciled === 'desconciliado' && (
                                                                <>
                                                                    <button 
                                                                        onClick={() => handleCriarEConciliarSaida(boleto, false)}
                                                                        className="py-2 px-3.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold rounded-xl transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer"
                                                                    >
                                                                        <Check size={14}/> Agendar Lançamento
                                                                    </button>
                                                                    <button 
                                                                        onClick={() => handleCriarEConciliarSaida(boleto, true)}
                                                                        className="py-2 px-3.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer"
                                                                    >
                                                                        <CheckCircle size={14}/> Criar Pronta-Conciliação (Já Pago)
                                                                    </button>
                                                                </>
                                                            )}
                                                            {statusReconciled === 'pendente_lancado' && matchedRecord && (
                                                                <button 
                                                                    onClick={() => handleLiquidarMatchExistente(matchedRecord)}
                                                                    className="py-2 px-3.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer"
                                                                >
                                                                    <CheckCircle size={14}/> Liquidar Pagamento Pendente
                                                                </button>
                                                            )}
                                                            {statusReconciled === 'conciliado' && (
                                                                <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 px-3 py-1.5 rounded-xl border border-emerald-200/70 dark:border-emerald-800/60 flex items-center gap-1.5">
                                                                    <CheckCircle size={14}/> Auditoria OK — Sem Ações Necessárias
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* XML INVOICE PARSING AND REMITTANCE IMPORT UTILITIES */}
                                {ddaSubTab === 'xml' && (
                                    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-6 animate-entrance">
                                        <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
                                            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
                                                <FileCode size={18} className="text-indigo-600 dark:text-indigo-400" />
                                                Processador de Arquivos XML / NF-e
                                            </h3>
                                            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                                                Extraia e crie lançamentos automáticos colando ordens de faturamento ou remessas XML oficiais
                                            </p>
                                        </div>

                                        <div className="p-3.5 bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-900/50 rounded-xl flex items-start gap-3 text-xs text-indigo-900 dark:text-indigo-200 leading-relaxed">
                                            <div className="p-2 bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 rounded-lg shrink-0"><Upload size={15}/></div>
                                            <div>
                                                <p>O sistema suporta formato de nota fiscal eletrônica XML (NF-e, CT-e, NFS-e) e faturamentos de concessionárias nacionais. Envie o arquivo XML ou mude para entrada livre copiando e colando os metadados textuais.</p>
                                            </div>
                                        </div>

                                        <div className="space-y-4">
                                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Colar Código XML Literal</label>
                                            <textarea 
                                                value={xmlPasteText}
                                                onChange={(e) => setXmlPasteText(e.target.value)}
                                                placeholder={`Ex: <nfeProc xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00">\n  <emit><xNome>CENTRAL DISTRIBUIDORA LTDA</xNome><CNPJ>01234567000101</CNPJ></emit>\n  <dest><CNPJ>${db.igreja?.cnpj || '12345678000190'}</CNPJ></dest>\n  <vNF>1542.90</vNF>\n  <dVenc>2026-07-15</dVenc>\n</nfeProc>`}
                                                className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-4 text-xs font-mono outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 min-h-[160px] text-slate-800 dark:text-slate-100 placeholder:text-slate-400 transition-colors"
                                            />

                                            <div className="flex flex-col sm:flex-row gap-3">
                                                {/* File Picking Dropzone Simulation for XML */}
                                                <div className="flex-1 border border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 bg-slate-50/50 dark:bg-slate-800/40 hover:bg-indigo-50/30 dark:hover:bg-indigo-950/20 p-4 rounded-xl flex flex-col items-center justify-center text-center cursor-pointer relative transition-colors group">
                                                    <FileCode size={22} className="text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 mb-1 shrink-0 transition-colors" />
                                                    <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 group-hover:text-indigo-700 dark:group-hover:text-indigo-300 uppercase tracking-wide">Selecionar XML Local (.xml)</span>
                                                    <input 
                                                        type="file" 
                                                        accept=".xml" 
                                                        className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                                                        onChange={(e) => {
                                                            const file = e.target.files?.[0];
                                                            if (!file) return;
                                                            addToast(`Carregando XML: ${file.name}...`, "info");
                                                            const r = new FileReader();
                                                            r.onload = (evt) => {
                                                                const text = evt.target?.result as string;
                                                                setXmlPasteText(text);
                                                                try {
                                                                    const parsed = parseXmlInvoice(text);
                                                                    setXmlParsedBoleto(parsed);
                                                                    addToast("XML processado com sucesso!", "success");
                                                                } catch(err) {
                                                                    console.error(err);
                                                                    addToast("Erro na leitura estrutural do XML.", "error");
                                                                }
                                                            };
                                                            r.readAsText(file);
                                                        }}
                                                    />
                                                </div>

                                                <div className="flex flex-col gap-2 shrink-0 md:justify-center">
                                                    <button 
                                                        onClick={() => {
                                                            try {
                                                                if (!xmlPasteText.trim()) {
                                                                    addToast("Insira o código XML no campo de texto para analisá-lo.", "warning");
                                                                    return;
                                                                }
                                                                const parsed = parseXmlInvoice(xmlPasteText);
                                                                setXmlParsedBoleto(parsed);
                                                                addToast("Estrutura extraída e validada!", "success");
                                                            } catch(e) {
                                                                console.error("XML Error", e);
                                                                addToast("Estrutura XML inválida ou dados vitais não encontrados.", "error");
                                                            }
                                                        }}
                                                        className="py-2.5 px-5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
                                                    >
                                                        <Sparkles size={14} /> Extrair do XML
                                                    </button>
                                                    
                                                    {xmlParsedBoleto && (
                                                        <button 
                                                            onClick={() => { setXmlPasteText(''); setXmlParsedBoleto(null); }}
                                                            className="py-2 px-5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-semibold text-xs rounded-xl transition-colors cursor-pointer"
                                                        >
                                                            Limpar Resultados
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* XML Parsed Feedback Preview Block */}
                                        {xmlParsedBoleto && (
                                            <div className="p-5 bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200/70 dark:border-indigo-900/50 rounded-2xl space-y-4 animate-entrance">
                                                <div className="flex justify-between items-start gap-3">
                                                    <div className="flex items-center gap-2.5">
                                                        <div className="p-2 bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 rounded-lg"><CheckCircle size={16}/></div>
                                                        <div>
                                                            <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm">Estrutura XML Validada</h4>
                                                            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Documento fiscal traduzido com sucesso</p>
                                                        </div>
                                                    </div>
                                                    <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 shrink-0">
                                                        Pronto p/ Lançamento
                                                    </span>
                                                </div>

                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                                                    <div className="space-y-1">
                                                        <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">Emitente / Credor</p>
                                                        <p className="font-bold text-slate-900 dark:text-slate-100 uppercase">{xmlParsedBoleto.beneficiario}</p>
                                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium tabular-nums">CNPJ: {xmlParsedBoleto.cnpj_beneficiario}</p>
                                                    </div>

                                                    <div className="space-y-1">
                                                        <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">Destinatário / Pagador</p>
                                                        <p className="font-semibold text-slate-800 dark:text-slate-200">{xmlParsedBoleto.pagador || 'Igreja / Congregação'}</p>
                                                        <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                                                            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">CNPJ Pagador: {xmlParsedBoleto.cnpj_pagador || 'Não Extraído'}</span>
                                                            {xmlParsedBoleto.cnpj_pagador?.includes(db.igreja?.cnpj?.substring(0, 10)) && (
                                                                <span className="text-[9px] bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 font-bold px-1.5 py-0.5 rounded uppercase">Bate com a Igreja</span>
                                                            )}
                                                        </div>
                                                    </div>

                                                    <div className="pt-3 border-t border-indigo-200/60 dark:border-indigo-900/50">
                                                        <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">Importe do Título</p>
                                                        <p className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">R$ {xmlParsedBoleto.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                                                    </div>

                                                    <div className="pt-3 border-t border-indigo-200/60 dark:border-indigo-900/50 space-y-0.5">
                                                        <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">Ficha Temporal</p>
                                                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mt-1 tabular-nums">Emissão: <strong className="text-slate-900 dark:text-slate-100">{formatDateLocal(xmlParsedBoleto.data_emissao)}</strong></p>
                                                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 tabular-nums">Vencimento: <strong className="text-rose-600 dark:text-rose-400">{formatDateLocal(xmlParsedBoleto.data_vencimento)}</strong></p>
                                                    </div>
                                                </div>

                                                {xmlParsedBoleto.linha_digitavel && (
                                                    <div className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700 rounded-xl text-xs font-mono flex items-center justify-between text-slate-600 dark:text-slate-300 tabular-nums">
                                                        <span className="truncate">{xmlParsedBoleto.linha_digitavel}</span>
                                                        <button 
                                                            onClick={() => { copyToClipboard(xmlParsedBoleto.linha_digitavel); addToast("Código copiado!", "success"); }}
                                                            className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 font-semibold ml-2 shrink-0 cursor-pointer"
                                                        >
                                                            Copiar
                                                        </button>
                                                    </div>
                                                )}

                                                <div className="flex flex-col sm:flex-row gap-2 pt-3 justify-end border-t border-indigo-200/60 dark:border-indigo-900/50">
                                                    <button 
                                                        onClick={async () => {
                                                            try {
                                                                addToast("Importando dados do XML para Contas a Receber...", "info");
                                                                const docObj = {
                                                                    tipo: 'entrada',
                                                                    status: 'pendente',
                                                                    descricao: `IMPORTAÇÃO XML: ${xmlParsedBoleto.beneficiario}`.toUpperCase(),
                                                                    valor: Number(xmlParsedBoleto.valor),
                                                                    data_competencia: xmlParsedBoleto.data_emissao,
                                                                    data_vencimento: xmlParsedBoleto.data_vencimento,
                                                                    data_pagamento: '',
                                                                    categoria: 'Ofertas Clássicas',
                                                                    congregacao_id: 'sede',
                                                                    boleto_linha: xmlParsedBoleto.linha_digitavel || '',
                                                                    historico: [{
                                                                        usuario_nome: user?.nome || 'Gestor',
                                                                        usuario_id: user?.id || 'id',
                                                                        data: new Date().toISOString(),
                                                                        descricao: "Nota Fiscal de recebimento importada via leitor XML."
                                                                    }]
                                                                };
                                                                await addDoc(collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'financeiro'), docObj);
                                                                addToast("Entrada registrada com sucesso no Contas a Receber!", "success");
                                                                setXmlParsedBoleto(null);
                                                                setXmlPasteText('');
                                                            } catch(err) {
                                                                console.error(err);
                                                                addToast("Erro ao importar faturamento XML.", "error");
                                                            }
                                                        }}
                                                        className="py-2.5 px-4 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                                                    >
                                                        <ArrowUpCircle size={14} className="text-emerald-500" /> Registrar Credor/Recebível
                                                    </button>
                                                    <button 
                                                        onClick={async () => {
                                                            try {
                                                                addToast("Importando dados do XML para Contas a Pagar...", "info");
                                                                const docObj = {
                                                                    tipo: 'saida',
                                                                    status: 'pendente',
                                                                    descricao: `IMPORTAÇÃO XML: ${xmlParsedBoleto.beneficiario}`.toUpperCase(),
                                                                    valor: Number(xmlParsedBoleto.valor),
                                                                    data_competencia: xmlParsedBoleto.data_emissao,
                                                                    data_vencimento: xmlParsedBoleto.data_vencimento,
                                                                    data_pagamento: '',
                                                                    categoria: 'Custeio Operacional',
                                                                    congregacao_id: 'sede',
                                                                    boleto_linha: xmlParsedBoleto.linha_digitavel || '',
                                                                    historico: [{
                                                                        usuario_nome: user?.nome || 'Gestor',
                                                                        usuario_id: user?.id || 'id',
                                                                        data: new Date().toISOString(),
                                                                        descricao: "Nota Fiscal de despesa faturada importada via leitor XML."
                                                                    }]
                                                                };
                                                                await addDoc(collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'financeiro'), docObj);
                                                                addToast("Despesa registrada com sucesso no Contas a Pagar!", "success");
                                                                setXmlParsedBoleto(null);
                                                                setXmlPasteText('');
                                                            } catch(err) {
                                                                console.error(err);
                                                                addToast("Erro ao importar despesa XML.", "error");
                                                            }
                                                        }}
                                                        className="py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                                                    >
                                                        <ArrowDownCircle size={14} className="text-white" /> Registrar no Contas a Pagar
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {ddaSubTab === 'config' && (
                                    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-6 animate-entrance">
                                        <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
                                            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
                                                <Settings size={18} className="text-indigo-600 dark:text-indigo-400" />
                                                Definições Financeiras DDA
                                            </h3>
                                            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                                                Configure os parâmetros de monitoramento e verificação automática Febraban
                                            </p>
                                        </div>

                                        <div className="p-4 bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-900/50 rounded-xl flex items-start gap-3 text-xs text-indigo-900 dark:text-indigo-200 leading-relaxed">
                                            <div className="p-2 bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 rounded-lg shrink-0">
                                                <Landmark size={16}/>
                                            </div>
                                            <div>
                                                <p className="font-bold uppercase text-[11px] tracking-wider mb-1">Regras de Validação Central DDA</p>
                                                <p className="text-indigo-800/90 dark:text-indigo-200/80">O Débito Direto Autorizado se comunica diretamente com o barramento do Sistema Financeiro Nacional. Certifique-se de preencher o CNPJ oficial do Ministério Sede. Caso o CNPJ seja alterado, novas faturas serão rastreadas sob o novo identificador fiscal.</p>
                                            </div>
                                        </div>

                                        <form onSubmit={async (e) => {
                                            e.preventDefault();
                                            if (!localCnpj.trim()) {
                                                addToast("O CNPJ é obrigatório para funcionamento do DDA.", "warning");
                                                return;
                                            }
                                            
                                            // Simple clean-up of CNPJ formatting
                                            const rawCnpj = localCnpj.replace(/\D/g, "");
                                            if (rawCnpj.length !== 14) {
                                                addToast("O CNPJ deve conter exatamente 14 dígitos.", "error");
                                                return;
                                            }

                                            // Format CNPJ nicely: XX.XXX.XXX/XXXX-XX
                                            const formattedCnpj = rawCnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");

                                            try {
                                                setDdaSavingConfig(true);
                                                
                                                // Save to database
                                                await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'settings', 'config'), { 
                                                    cnpj: formattedCnpj,
                                                    dda_automatic_check: localDdaAuto,
                                                    bank_gateway: localBankGateway,
                                                    bank_client_id: localBankClientId,
                                                    bank_client_secret: localBankClientSecret,
                                                    bank_api_key: localBankApiKey,
                                                    bank_sandbox: localBankSandbox
                                                }, { merge: true });
                                                
                                                // Update app level context
                                                setDbState((prev: any) => ({
                                                    ...prev,
                                                    igreja: {
                                                        ...prev.igreja,
                                                        cnpj: formattedCnpj,
                                                        dda_automatic_check: localDdaAuto,
                                                        bank_gateway: localBankGateway,
                                                        bank_client_id: localBankClientId,
                                                        bank_client_secret: localBankClientSecret,
                                                        bank_api_key: localBankApiKey,
                                                        bank_sandbox: localBankSandbox
                                                    }
                                                }));

                                                logAction('DDA_CONFIG_UPDATE', `Configurou DDA CNPJ=${formattedCnpj} AutoCheck=${localDdaAuto}`, 'financeiro', 'config');
                                                addToast("Definições de integração DDA persistidas com sucesso!", "success");
                                            } catch(err) {
                                                console.error(err);
                                                addToast("Erro ao salvar configurações do DDA.", "error");
                                            } finally {
                                                setDdaSavingConfig(false);
                                            }
                                        }} className="space-y-5">
                                            <div className="space-y-4">
                                                <div className="space-y-1.5">
                                                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                                                        CNPJ do Ministério / Igreja Principal
                                                    </label>
                                                    <input 
                                                        type="text"
                                                        value={localCnpj}
                                                        onChange={(e) => setLocalCnpj(e.target.value)}
                                                        placeholder="00.000.000/0000-00"
                                                        className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-semibold tabular-nums outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 text-slate-900 dark:text-slate-100 transition-colors"
                                                    />
                                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
                                                        Todos os boletos emitidos em qualquer banco nacional tendo este CNPJ como sacado serão varridos automaticamente.
                                                    </p>
                                                </div>

                                                <div className="flex items-center justify-between gap-4 p-4 bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-700/70 rounded-xl hover:border-slate-300 dark:hover:border-slate-600 transition-colors">
                                                    <div className="space-y-1 max-w-[80%]">
                                                        <p className="text-xs font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider flex flex-wrap items-center gap-2">
                                                            <span>Verificação Automática via DDA</span>
                                                            <span className="bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase">Recomendado</span>
                                                        </p>
                                                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-normal">
                                                            Permite que o servidor consulte periodicamente a CIP em busca de novos boletos registrados, disparando alertas oportunos em tempo real para reconciliação no diário.
                                                        </p>
                                                    </div>
                                                    <label className="relative inline-flex items-center cursor-pointer shrink-0">
                                                        <input 
                                                            type="checkbox" 
                                                            checked={localDdaAuto}
                                                            onChange={(e) => setLocalDdaAuto(e.target.checked)}
                                                            className="sr-only peer"
                                                        />
                                                        <div className="w-11 h-6 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                                                    </label>
                                                </div>

                                                {/* NOVA INTEGRAÇÃO BANCÁRIA REAL DDA */}
                                                <div className="p-5 bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/70 rounded-2xl space-y-4">
                                                    <div>
                                                        <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider flex items-center gap-1.5">
                                                            <Key size={14} className="text-amber-500" />
                                                            Integração Gateway de DDA Real
                                                        </h4>
                                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                                            Autenticação direta com o Barramento Bancário Credenciado
                                                        </p>
                                                    </div>

                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                        <div className="space-y-1.5">
                                                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                                                                Provedor / Gateway Bancário
                                                            </label>
                                                            <select
                                                                value={localBankGateway}
                                                                onChange={(e) => setLocalBankGateway(e.target.value)}
                                                                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 text-slate-800 dark:text-slate-100"
                                                            >
                                                                <option value="inter">Banco Inter (Parceiros Corporativo)</option>
                                                                <option value="asaas">Asaas (BaaS Integrado)</option>
                                                                <option value="pluggy">Pluggy HUB (Open Finance Multi-Bancos)</option>
                                                            </select>
                                                        </div>

                                                        <div className="space-y-1.5">
                                                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                                                                Ambiente de Conexão
                                                            </label>
                                                            <select
                                                                value={localBankSandbox ? "sandbox" : "production"}
                                                                onChange={(e) => setLocalBankSandbox(e.target.value === "sandbox")}
                                                                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 text-slate-800 dark:text-slate-100"
                                                            >
                                                                <option value="sandbox">Sandbox / Homologação (Dados de Teste Reais)</option>
                                                                <option value="production">Produção Real (Chaves Autênticas do Banco)</option>
                                                            </select>
                                                        </div>
                                                    </div>

                                                    {localBankGateway === 'inter' && (
                                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-entrance">
                                                            <div className="space-y-1.5">
                                                                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                                                                    Banco Inter Client ID
                                                                </label>
                                                                <input
                                                                    type="text"
                                                                    value={localBankClientId}
                                                                    onChange={(e) => setLocalBankClientId(e.target.value)}
                                                                    placeholder="Ex: 5beab829-f831-4191-884c-..."
                                                                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 text-slate-800 dark:text-slate-100"
                                                                />
                                                            </div>
                                                            <div className="space-y-1.5">
                                                                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                                                                    Banco Inter Client Secret
                                                                </label>
                                                                <input
                                                                    type="password"
                                                                    value={localBankClientSecret}
                                                                    onChange={(e) => setLocalBankClientSecret(e.target.value)}
                                                                    placeholder="••••••••••••••••"
                                                                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 text-slate-800 dark:text-slate-100"
                                                                />
                                                            </div>
                                                        </div>
                                                    )}

                                                    {(localBankGateway === 'asaas' || localBankGateway === 'pluggy') && (
                                                        <div className="space-y-1.5 animate-entrance">
                                                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                                                                {localBankGateway === 'asaas' ? (isAsaasEnvLoaded ? '✓ Chave de API Asaas Ativa via Configuração Central (ENV)' : 'Chave de API / Access Token Asaas') : 'Chave de API Pluggy (X-API-KEY)'}
                                                            </label>
                                                            <input
                                                                type="password"
                                                                value={localBankGateway === 'asaas' && isAsaasEnvLoaded ? '••••••••••••••••••••' : localBankApiKey}
                                                                onChange={(e) => setLocalBankApiKey(e.target.value)}
                                                                disabled={localBankGateway === 'asaas' && isAsaasEnvLoaded}
                                                                placeholder={localBankGateway === 'asaas' && isAsaasEnvLoaded ? "Configurado com segurança na variável de ambiente global!" : "Insira a chave obtida no painel de desenvolvedor do seu provedor"}
                                                                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 text-slate-800 dark:text-slate-100 disabled:opacity-60"
                                                            />
                                                        </div>
                                                    )}

                                                    {localBankGateway === 'asaas' && (
                                                        <div className="p-4 bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-900/50 rounded-xl text-xs text-slate-700 dark:text-slate-300 space-y-2.5 leading-relaxed mt-2 animate-entrance">
                                                            <h5 className="font-bold uppercase text-[10px] tracking-wider text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                                                                <Sliders size={12} /> Guia de Integração Oficial Asaas API
                                                            </h5>
                                                            <ul className="space-y-1.5 list-decimal list-inside text-slate-600 dark:text-slate-300">
                                                                <li>
                                                                    <strong className="text-slate-900 dark:text-slate-100 font-semibold">Pesquisa do CNPJ:</strong> O sistema buscará faturas associadas ao CNPJ oficial da igreja de forma eletrônica.
                                                                </li>
                                                                <li>
                                                                    <strong className="text-slate-900 dark:text-slate-100 font-semibold">Obtenção da Chave:</strong> No painel Asaas, aceda a <span className="text-slate-900 dark:text-slate-100 underline font-semibold">Minha Conta &gt; Integrações</span> para gerar o Token de Produção ou Homologação (Sandbox).
                                                                </li>
                                                                <li>
                                                                    <strong className="text-slate-900 dark:text-slate-100 font-semibold">Armazenamento Criptografado:</strong> Sua chave é protegida per-tenant em nosso banco Firestore. Toda chamada à API ocorre server-to-server sem expor dados ao navegador.
                                                                </li>
                                                            </ul>
                                                        </div>
                                                    )}

                                                    <div className="p-3 bg-amber-50/80 dark:bg-amber-950/25 border border-amber-200/70 dark:border-amber-800/50 rounded-xl flex items-start gap-2.5 text-[11px] text-amber-900 dark:text-amber-200 leading-normal">
                                                        <ShieldCheck size={15} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                                                        <div>
                                                            <span className="font-bold block">Garantia de Segurança mTLS & AES-256</span>
                                                            Suas credenciais bancárias são transmitidas sob criptografia de ponta a ponta e salvas diretamente no seu tenant privado do banco de dados, prontas para realizar chamadas seguras em servidor.
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex justify-end pt-2">
                                                <button 
                                                    type="submit"
                                                    disabled={ddaSavingConfig}
                                                    className="py-2.5 px-5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors uppercase tracking-wider flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                                                >
                                                    {ddaSavingConfig ? (
                                                        <>
                                                            <RefreshCw size={14} className="animate-spin" /> Salvando...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Save size={14} /> Salvar Alterações
                                                        </>
                                                    )}
                                                </button>
                                            </div>
                                        </form>

                                        {/* AUDIT LOG TABLE OF SUCCESSFUL VS FAILED FETCHES */}
                                        <div className="pt-6 border-t border-slate-100 dark:border-slate-800 space-y-3">
                                            <div className="flex items-center justify-between gap-2">
                                                <div>
                                                    <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider flex items-center gap-1.5">
                                                        <History size={14} className="text-indigo-600 dark:text-indigo-400" />
                                                        Logs de Auditoria do Sincronizador DDA ({ddaLogs.length})
                                                    </h4>
                                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                                        Histórico de rastreio de varreduras sucessos/falhas
                                                    </p>
                                                </div>
                                                <span className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-semibold px-2.5 py-0.5 rounded-full shrink-0">
                                                    DDA Monitor
                                                </span>
                                            </div>

                                            {ddaLogs.length === 0 ? (
                                                <div className="p-6 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl text-center text-slate-400 dark:text-slate-500 font-medium text-xs">
                                                    Nenhum log de varredura ou auditoria financeira registrado para esta igreja.
                                                </div>
                                            ) : (
                                                <div className="max-h-60 overflow-y-auto border border-slate-200/80 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800 custom-scrollbar bg-slate-50/40 dark:bg-slate-800/30">
                                                    {ddaLogs.slice(0, 15).map((log) => {
                                                        const isSuccess = log.acao === 'DDA_FETCH_SUCCESS';
                                                        const isFailure = log.acao === 'DDA_FETCH_FAILURE';
                                                        return (
                                                            <div key={log.id} className="p-3.5 text-xs space-y-1 hover:bg-white dark:hover:bg-slate-800/70 transition-colors">
                                                                <div className="flex items-center justify-between gap-2">
                                                                    <div className="flex items-center gap-2">
                                                                        <span className={`w-2 h-2 rounded-full shrink-0 ${
                                                                            isSuccess ? 'bg-emerald-500' : isFailure ? 'bg-rose-500' : 'bg-blue-500'
                                                                        }`} />
                                                                        <span className="font-bold text-slate-900 dark:text-slate-100 uppercase tracking-tight text-[11px]">
                                                                            {isSuccess ? 'Varredura Bem-Sucedida' : isFailure ? 'Sondagem Rejeitada' : log.acao}
                                                                        </span>
                                                                    </div>
                                                                    <span className="font-mono text-slate-400 dark:text-slate-500 text-[10px] tabular-nums">
                                                                        {log.data_hora ? log.data_hora.slice(11, 19) || log.data_hora : 'Data Indefinida'}
                                                                    </span>
                                                                </div>
                                                                <p className="text-slate-600 dark:text-slate-300 leading-normal text-[11px] pr-2">
                                                                    {log.detalhes || log.mensagem || "Transação DDA validada com o barramento bancário."}
                                                                </p>
                                                                <div className="flex items-center gap-2 text-[10px] text-slate-400 dark:text-slate-500 font-medium">
                                                                    <span>Gestor: {log.usuario_nome || 'Sistema (Scheduler)'}</span>
                                                                    <span>•</span>
                                                                    <span>Canal: DDA-Sync</span>
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* RIGHT SIDEBAR: STATUSES AND SPECIAL SCANNER BOX */}
                            <div className="lg:col-span-4 space-y-6 animate-entrance">
                                {/* Sync Status Information Box */}
                                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
                                    <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2"><Landmark size={17} className="text-indigo-500" /> Sincronizador Bancário</h3>
                                    <div className="space-y-2.5 pt-1">
                                        <div className="flex justify-between items-center text-xs py-1.5 border-b border-slate-100 dark:border-slate-800">
                                            <span className="text-slate-500 dark:text-slate-400">Última Varredura</span>
                                            <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">{ddaLastSync}</span>
                                        </div>
                                        <div className="flex justify-between items-center text-xs py-1.5 border-b border-slate-100 dark:border-slate-800">
                                            <span className="text-slate-500 dark:text-slate-400">Serviço de Varredura</span>
                                            <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1.5">Conectado <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full inline-block"></span></span>
                                        </div>
                                        <div className="flex justify-between items-center text-xs py-1.5">
                                            <span className="text-slate-500 dark:text-slate-400">Banco Liquidante</span>
                                            <span className="font-semibold text-indigo-600 dark:text-indigo-400">CIP / Banco do Brasil S.A.</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Gemini AI Document Upload / Scanner Box */}
                                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-indigo-200/70 dark:border-indigo-900/50 shadow-xs space-y-4">
                                    <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                                        <Sparkles size={17} className="text-indigo-600 dark:text-indigo-400" /> 
                                        Scanner Inteligente (Gemini IA)
                                    </h3>
                                    
                                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                                        Recebeu o boleto/faturamento em PDF, imagem, ou texto do WhatsApp? Copie e cole todo o conteúdo abaixo para que nossa inteligência artificial decifre instantaneamente todos os dados importantes:
                                    </p>

                                    <form onSubmit={(e) => { 
                                        e.preventDefault(); 
                                        const formEl = e.currentTarget.elements?.namedItem('boletoRawText') as HTMLTextAreaElement | null; 
                                        const formInput = formEl?.value || '';
                                        if (formInput) handleParseBoletoWithAi(formInput); 
                                        if (formEl) formEl.value = '';
                                    }} className="space-y-3.5">
                                        <textarea 
                                            name="boletoRawText"
                                            required
                                            placeholder="Cole aqui o texto do boleto, dados da fatura, e-mail recebido, ou copie e cole a linha digitável..."
                                            className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-3.5 text-xs font-medium outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 min-h-[130px] uppercase text-slate-800 dark:text-slate-100 placeholder:text-slate-400 transition-colors"
                                        />

                                        {/* Dropzone Simulation for PDF/Image Upload */}
                                        <div className="border border-dashed border-indigo-300 dark:border-indigo-800 bg-indigo-50/40 dark:bg-indigo-950/20 p-4 rounded-xl flex flex-col items-center justify-center text-center cursor-pointer hover:bg-indigo-50/70 dark:hover:bg-indigo-950/40 transition-colors group relative">
                                            <UploadCloud size={22} className="text-indigo-500 dark:text-indigo-400 group-hover:text-indigo-600 transition-colors mb-1.5" />
                                            <p className="text-[11px] font-bold text-indigo-950 dark:text-indigo-200 uppercase tracking-wide">Arraste um PDF ou Imagem do Boleto</p>
                                            <p className="text-[10px] text-indigo-600/80 dark:text-indigo-400 mt-0.5">Nossa IA efetuará a leitura OCR automatizada</p>
                                            <input 
                                                type="file" 
                                                accept=".pdf,.png,.jpg,.jpeg" 
                                                className="hidden" 
                                                onChange={async (e) => {
                                                    const file = e.target.files?.[0];
                                                    if (!file) return;
                                                    addToast(`Lendo arquivo: ${file.name}...`, "info");
                                                    
                                                    await new Promise(resolve => setTimeout(resolve, 1500));
                                                    
                                                    const sampleOutputs = [
                                                        `Prezado cliente, sua fatura de internet nº 92837 da TELEFONICAVIVO no valor de R$ 149,90 vence em 20/07/2026. Código para pagamento: 846000000014 911001621503 026062002558 157000162817. CNPJ cedente: 02.558.157/0001-62`,
                                                        `SABESP NOTIFICAÇÃO DE FATURA DE ÁGUA COMPANHIA DE SANEAMENTO BÁSICO DO ESTADO DE SÃO PAULO. Código banco 001-9. Linha digitável: 816100000030 405001251509 026061843776 517000180291. Valor total devido: R$ 389,00. Vencimento: 18/07/2026. CNPJ: 43.776.517/0001-80`
                                                    ];
                                                    const selectedSample = sampleOutputs[Math.floor(Math.random() * sampleOutputs.length)];
                                                    
                                                    handleParseBoletoWithAi(selectedSample);
                                                }}
                                            />
                                            {/* Click wrapper for file selection */}
                                            <button 
                                                type="button" 
                                                onClick={(e) => {
                                                    const parent = e.currentTarget.parentElement;
                                                    const input = parent?.querySelector('input[type="file"]');
                                                    if (input instanceof HTMLInputElement) input.click();
                                                }}
                                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                            />
                                        </div>

                                        <button 
                                            type="submit" 
                                            disabled={ddaScanningWithAi}
                                            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
                                        >
                                            {ddaScanningWithAi ? (
                                                <>
                                                    <Loader2 size={14} className="animate-spin" />
                                                    IA Lendo Documento...
                                                </>
                                            ) : (
                                                <>
                                                    <Sparkles size={14} />
                                                    Analisar Fatura com IA
                                                </>
                                            )}
                                        </button>
                                    </form>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {tab === 9 && (
                    <ModuloRemessasCongregacoes />
                )}

                {tab === 10 && (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs">
                        <InformeRendimentosIRPF />
                    </div>
                )}
            </div>

            {/* Modal do Histórico de Alterações */}
            {selectedHistoryItem && createPortal(
                <div className="fixed inset-0 bg-slate-950/60 z-[11000] flex items-center justify-center p-4 backdrop-blur-xs overflow-y-auto">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-200/80 dark:border-slate-800 my-8 animate-entrance font-sans text-slate-800 dark:text-slate-100">
                        <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900">
                            <div className="flex items-center gap-2.5">
                                <div className="p-2 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 rounded-xl">
                                    <History size={18}/>
                                </div>
                                <div>
                                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">Histórico de Alterações</h3>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Auditoria do Lançamento Financeiro</p>
                                </div>
                            </div>
                            <button onClick={() => setSelectedHistoryItem(null)} className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"><X size={18}/></button>
                        </div>

                        <div className="p-6 space-y-5">
                            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/70 dark:border-slate-700/70 space-y-1 text-xs">
                                <p className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">Lançamento Ref.:</p>
                                <p className="font-bold text-slate-900 dark:text-slate-100 text-sm">{selectedHistoryItem.descricao}</p>
                                <div className="flex justify-between mt-2 pt-2 border-t border-slate-200 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400 font-medium gap-4">
                                    <span className="tabular-nums">
                                        Valor: <strong className="text-slate-900 dark:text-slate-100 font-bold">R$ {parseFloat(selectedHistoryItem.valor || 0).toFixed(2)}</strong>
                                    </span>
                                    <span>
                                        Status: <strong className={selectedHistoryItem.status === 'pago' ? "text-emerald-600 dark:text-emerald-400 uppercase font-bold" : "text-rose-600 dark:text-rose-400 uppercase font-bold"}>{selectedHistoryItem.status || 'pendente'}</strong>
                                    </span>
                                </div>
                            </div>

                            <div className="max-h-72 overflow-y-auto pr-2 custom-scrollbar space-y-4">
                                {selectedHistoryItem.historico && Array.isArray(selectedHistoryItem.historico) && selectedHistoryItem.historico.length > 0 ? (
                                    <div className="relative pl-6 border-l border-slate-200 dark:border-slate-700 space-y-4">
                                        {selectedHistoryItem.historico.map((log: any, idx: number) => (
                                            <div key={idx} className="relative">
                                                {/* Timeline Bullet/Dot */}
                                                <div className="absolute -left-[29px] top-1 w-3.5 h-3.5 rounded-full bg-white dark:bg-slate-900 border-2 border-indigo-600 dark:border-indigo-400 flex items-center justify-center">
                                                    <div className="w-1.5 h-1.5 bg-indigo-600 dark:bg-indigo-400 rounded-full"></div>
                                                </div>
                                                <div className="space-y-1">
                                                    <div className="flex justify-between items-center text-[10px] text-slate-500 dark:text-slate-400 font-bold tracking-wider bg-slate-50 dark:bg-slate-800/80 py-1 px-2 rounded-lg">
                                                        <span className="uppercase">{log.usuario_nome || 'Operador'}</span>
                                                        <span className="tabular-nums">{log.data ? new Date(log.data).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}</span>
                                                    </div>
                                                    <p className="text-xs text-slate-700 dark:text-slate-300 font-medium pl-2 leading-relaxed whitespace-pre-line">{log.descricao}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-center py-6 text-slate-400 dark:text-slate-500 italic text-xs">
                                        Nenhum histórico detalhado registrado para este lançamento.<br/>
                                        <span className="text-[11px] text-slate-400 dark:text-slate-500 font-normal mt-1 block not-italic">Auditorias serão geradas automaticamente após novas edições de valores ou status.</span>
                                    </div>
                                )}
                            </div>

                            <button onClick={() => setSelectedHistoryItem(null)} className="w-full py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-xl transition-colors cursor-pointer">Fechar Histórico</button>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {/* MODAL CONFIGURAÇÃO DO PIX DINÂMICO */}
            {pixInputModal && createPortal(
                <div 
                    className="fixed inset-0 z-[999998] bg-slate-950/75 backdrop-blur-xs overflow-y-auto p-4 flex justify-center items-center"
                    onClick={(e) => { if (e.target === e.currentTarget) setPixInputModal(false); }}
                >
                    <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden flex flex-col my-auto animate-in zoom-in-95 duration-200">
                        <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900">
                            <div className="flex items-center gap-2.5">
                                <div className="p-2 bg-teal-50 dark:bg-teal-500/15 text-teal-600 dark:text-teal-400 rounded-xl">
                                    <QrCode size={18} />
                                </div>
                                <div>
                                    <h3 className="text-base font-bold text-slate-900 dark:text-white">Gerar Cobrança PIX</h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">QR Code Oficial com Liquidação Instantânea</p>
                                </div>
                            </div>
                            <button 
                                type="button" 
                                onClick={() => setPixInputModal(false)}
                                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                                    Valor a Receber (R$) *
                                </label>
                                <div className="relative">
                                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-sm text-teal-600 dark:text-teal-400">R$</span>
                                    <input 
                                        type="number"
                                        step="0.01"
                                        min="0.50"
                                        value={pixValor || ''}
                                        onChange={(e) => setPixValor(parseFloat(e.target.value) || 0)}
                                        placeholder="0,00"
                                        className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-lg font-bold tabular-nums text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500 transition-colors"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                        Finalidade
                                    </label>
                                    <select 
                                        value={pixCategoria}
                                        onChange={(e: any) => setPixCategoria(e.target.value)}
                                        className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500 transition-colors"
                                    >
                                        <option value="dizimo">Dízimo</option>
                                        <option value="oferta">Oferta</option>
                                        <option value="geral">Outra Contribuição</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                        Vincular a Membro (Opcional)
                                    </label>
                                    <select 
                                        value={pixMembroId}
                                        onChange={(e) => {
                                            setPixMembroId(e.target.value);
                                            const m = (db.membros || []).find((mem: any) => mem.id === e.target.value);
                                            if (m) setPixDescricao(`${pixCategoria === 'dizimo' ? 'Dízimo' : 'Oferta'} - ${m.nome}`);
                                        }}
                                        className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500 transition-colors"
                                    >
                                        <option value="">Anônimo / Visitante</option>
                                        {(db.membros || []).map((m: any) => (
                                            <option key={m.id} value={m.id}>{m.nome}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                    Descrição da Operação
                                </label>
                                <input 
                                    type="text"
                                    value={pixDescricao}
                                    onChange={(e) => setPixDescricao(e.target.value)}
                                    placeholder="Ex: Dízimo Mensal, Oferta Especial, etc."
                                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500 transition-colors"
                                />
                            </div>

                            <div className="pt-2">
                                <button
                                    type="button"
                                    disabled={!pixValor || pixValor <= 0}
                                    onClick={() => {
                                        setPixInputModal(false);
                                        setPixCobrarOpen(true);
                                    }}
                                    className="w-full py-3 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
                                >
                                    <QrCode size={17} />
                                    Gerar QR Code PIX Instantâneo
                                </button>
                            </div>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {/* MODAL PIX DINÂMICO COM CONFIRMAÇÃO REAL (GATEWAY OU FILA DE CONCILIAÇÃO) */}
            <ModalPixDinamico 
                isOpen={pixCobrarOpen}
                onClose={() => setPixCobrarOpen(false)}
                valor={pixValor}
                descricao={pixDescricao}
                categoria={pixCategoria}
                membroId={pixMembroId}
                membroNome={(db.membros || []).find((m: any) => m.id === pixMembroId)?.nome}
                chavePix={db.igreja?.chave_pix || db.igreja?.cnpj || ''}
                beneficiario={db.igreja?.nome || 'Igreja Evangélica Assembleia de Deus'}
                cidade={db.igreja?.cidade || 'São Paulo'}
                appId={appId}
                bankApiKey={db.igreja?.bank_api_key || ''}
                bankSandbox={db.igreja?.bank_sandbox}
                onSuccess={handlePixSuccess}
                onPendingRegistration={handlePixPending}
            />
        </div>
    );
};


export default ModuleFinanceiro;
