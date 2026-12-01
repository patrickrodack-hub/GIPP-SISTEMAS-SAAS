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
const DATABASE_SECTIONS = [
  { key: 'igreja', label: 'Configurações da Igreja & Licença' },
  { key: 'membros', label: 'Rol de Membros & Fichas Eclesiásticas' },
  { key: 'visitantes', label: 'Registro de Visitantes & CRM' },
  { key: 'usuarios', label: 'Usuários, Operadores & Permissões' },
  { key: 'congregacoes', label: 'Congregações & Filiais' },
  { key: 'departamentos', label: 'Departamentos & Ministérios Gerais' },
  { key: 'louvor_musicas', label: 'Louvor: Músicas & Cifras' },
  { key: 'louvor_setlists', label: 'Louvor: Setlists & Cultos' },
  { key: 'louvor_escalas', label: 'Louvor: Escalas de Músicos' },
  { key: 'louvor_musicos', label: 'Louvor: Integrantes & Músicos' },
  { key: 'louvor_reunioes', label: 'Louvor: Ensaios & Reuniões' },
  { key: 'midia_biblioteca', label: 'Mídia: Biblioteca de Mídias' },
  { key: 'midia_equipamentos', label: 'Mídia: Equipamentos & Transmissão' },
  { key: 'midia_equipe', label: 'Mídia: Operadores & Equipe' },
  { key: 'midia_eventos', label: 'Mídia: Escalas de Eventos' },
  { key: 'projetos_midia', label: 'Projetos de Comunicação & Mídia' },
  { key: 'fornecedores', label: 'Fornecedores & Contatos Comerciais' },
  { key: 'centro_custo', label: 'Centros de Custo Financeiros' },
  { key: 'categorias', label: 'Categorias Financeiras & do Sistema' },
  { key: 'patrimonio', label: 'Patrimônio & Ativos da Igreja' },
  { key: 'financeiro', label: 'Fluxo de Caixa (Entradas & Saídas)' },
  { key: 'carnes', label: 'Carnês de Dizimistas & Campanhas' },
  { key: 'dda_boletos', label: 'Conciliação Bancária & DDA Boletos' },
  { key: 'orcamentos', label: 'Orçamentos de Compras' },
  { key: 'dp_colaboradores', label: 'D.P. & RH: Funcionários Cadastrados' },
  { key: 'dp_folhas', label: 'D.P. & RH: Folhas de Pagamento' },
  { key: 'frotas_veiculos', label: 'Frotas: Veículos Cadastrados' },
  { key: 'frotas_motoristas', label: 'Frotas: Motoristas Habilitados' },
  { key: 'frotas_despesas', label: 'Frotas: Despesas de Manutenção' },
  { key: 'frotas_multas', label: 'Frotas: Registro de Multas' },
  { key: 'celulas', label: 'Células e Pequenos Grupos' },
  { key: 'celulas_relatorios', label: 'Relatórios de Células' },
  { key: 'agenda', label: 'Agenda Geral de Eventos & Cultos' },
  { key: 'tarefas', label: 'Quadro de Tarefas & Escalas' },
  { key: 'secretaria_contatos', label: 'Secretaria: Agenda Telefônica' },
  { key: 'solicitacoes', label: 'Solicitações & Requerimentos' },
  { key: 'livro_atas_livros', label: 'Secretaria: Livros Oficiais de Atas' },
  { key: 'livro_atas_registros', label: 'Secretaria: Registros de Atas Lavradas' },
  { key: 'ebd', label: 'EBD: Turmas, Alunos, Professores & Lições' },
  { key: 'ebd_escalas', label: 'EBD: Escalas de Professores' },
  { key: 'kids_criancas', label: 'Salinha Kids: Crianças Cadastradas' },
  { key: 'kids_presencas', label: 'Salinha Kids: Listas de Presença' },
  { key: 'kids_ocorrencias', label: 'Salinha Kids: Ocorrências & Avisos' },
  { key: 'kids_voluntarios', label: 'Salinha Kids: Tias & Voluntários' },
  { key: 'missoes', label: 'Missões: Missionários, Agências, Projetos & Agenda' },
  { key: 'boletim', label: 'Boletim Informativo Digital' },
  { key: 'emails', label: 'Histórico de Mensagens & Webmail' },
  { key: 'mural', label: 'Mural de Avisos da Igreja' },
  { key: 'pedidos_oracao', label: 'Pedidos de Oração & Intercessão' },
  { key: 'pastor_agenda', label: 'Gabinete: Agenda Pastoral' },
  { key: 'pastor_mensagens', label: 'Gabinete: Mensagens de Apoio' },
  { key: 'pastor_esbocos', label: 'Gabinete: Esboços de Sermão' },
  { key: 'pastor_atas', label: 'Gabinete: Atas Pastorais' },
  { key: 'pastor_liturgias', label: 'Gabinete: Roteiros de Culto' },
  { key: 'portal_acessos', label: 'Logs de Acesso ao Portal de Membros' },
  { key: 'push_subscriptions', label: 'Notificações: Inscrições Web Push' },
  { key: 'auditoria', label: 'Auditoria: Logs de Segurança & Rastreabilidade' }
];

const getRecordCount = (dataObj: any, key: string) => {
  if (!dataObj) return 0;
  if (key === 'igreja') {
    return dataObj.igreja ? 1 : 0;
  }
  if (key === 'ebd') {
    const turmas = dataObj.ebd?.turmas?.length || 0;
    const professores = dataObj.ebd?.professores?.length || 0;
    const alunos = dataObj.ebd?.alunos?.length || 0;
    const licoes = dataObj.ebd?.licoes?.length || 0;
    return turmas + professores + alunos + licoes;
  }
  if (key === 'missoes') {
    const missionarios = dataObj.missoes?.missionarios?.length || 0;
    const agencias = dataObj.missoes?.agencias?.length || 0;
    const colaboradores = dataObj.missoes?.colaboradores?.length || 0;
    const agenda = dataObj.missoes?.agenda?.length || 0;
    return missionarios + agencias + colaboradores + agenda;
  }
  if (key === 'auditoria') {
    return (dataObj.auditoria?.length || 0) + (dataObj.auditoria_logs?.length || 0);
  }
  return Array.isArray(dataObj[key]) ? dataObj[key].length : 0;
};

const getDocsForSection = (secKey: string, targetData: any) => {
    const docs: any[] = [];
    if (secKey === 'igreja') {
        if (targetData.igreja) {
            docs.push({ collection: 'settings', id: 'config', data: targetData.igreja });
        }
    } else if (secKey === 'ebd') {
        if (targetData.ebd) {
            if (targetData.ebd.turmas) targetData.ebd.turmas.forEach((item: any) => docs.push({ collection: 'ebd_turmas', id: item.id || Date.now().toString() + Math.random().toString(36).substring(2, 6), data: item }));
            if (targetData.ebd.professores) targetData.ebd.professores.forEach((item: any) => docs.push({ collection: 'ebd_professores', id: item.id || Date.now().toString() + Math.random().toString(36).substring(2, 6), data: item }));
            if (targetData.ebd.alunos) targetData.ebd.alunos.forEach((item: any) => docs.push({ collection: 'ebd_alunos', id: item.id || Date.now().toString() + Math.random().toString(36).substring(2, 6), data: item }));
            if (targetData.ebd.licoes) targetData.ebd.licoes.forEach((item: any) => docs.push({ collection: 'ebd_licoes', id: item.id || Date.now().toString() + Math.random().toString(36).substring(2, 6), data: item }));
        }
    } else if (secKey === 'missoes') {
        if (targetData.missoes) {
            if (targetData.missoes.missionarios) targetData.missoes.missionarios.forEach((item: any) => docs.push({ collection: 'missoes_missionarios', id: item.id || Date.now().toString() + Math.random().toString(36).substring(2, 6), data: item }));
            if (targetData.missoes.agencias) targetData.missoes.agencias.forEach((item: any) => docs.push({ collection: 'missoes_agencias', id: item.id || Date.now().toString() + Math.random().toString(36).substring(2, 6), data: item }));
            if (targetData.missoes.colaboradores) targetData.missoes.colaboradores.forEach((item: any) => docs.push({ collection: 'missoes_colaboradores', id: item.id || Date.now().toString() + Math.random().toString(36).substring(2, 6), data: item }));
            if (targetData.missoes.agenda) targetData.missoes.agenda.forEach((item: any) => docs.push({ collection: 'missoes_agenda', id: item.id || Date.now().toString() + Math.random().toString(36).substring(2, 6), data: item }));
        }
    } else if (secKey === 'auditoria') {
        const logs = targetData.auditoria || targetData.auditoria_logs || [];
        if (Array.isArray(logs)) {
            logs.forEach((item: any) => {
                docs.push({ collection: 'auditoria_logs', id: item.id || Date.now().toString() + Math.random().toString(36).substring(2, 6), data: item });
            });
        }
    } else {
        const items = targetData[secKey];
        if (Array.isArray(items)) {
            items.forEach((item: any) => {
                docs.push({ 
                    collection: secKey, 
                    id: item.id || Date.now().toString() + Math.random().toString(36).substring(2, 6), 
                    data: item 
                });
            });
        }
    }
    return docs;
};

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const ModuleBackup = () => {
    const { startExport, handleImportRequest, db, dbFirestore, appId, addToast, setDoc, updateDoc, doc, collection, logAction, setConfirmDialog, user, setDbState } = useContext(ChurchContext);
    
    const [cloudBackups, setCloudBackups] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [creating, setCreating] = useState(false);
    const [restoring, setRestoring] = useState(false);
    const [restoreProgress, setRestoreProgress] = useState(0);
    const [processedLogs, setProcessedLogs] = useState<any[]>([]);
    const [currentStepText, setCurrentStepText] = useState('');
    const [restoreStage, setRestoreStage] = useState<'initial' | 'processing' | 'finished'>('initial');

    const autoHabilitado = db.igreja?.backup_auto_habilitado !== false;
    const autoFrequencia = db.igreja?.backup_auto_frequencia || 'diario';
    const ultimoAuto = db.igreja?.backup_auto_ultimo || '';

    const fetchCloudBackups = async () => {
        setLoading(true);
        try {
            const colRef = collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'cloud_backups');
            const snapList = await getDocs(colRef);
            const list: any[] = [];
            snapList.forEach((d: any) => {
                list.push({ id: d.id, ...d.data() });
            });
            list.sort((a, b) => new Date(b.data_criacao).getTime() - new Date(a.data_criacao).getTime());
            setCloudBackups(list);
        } catch (err) {
            console.error("Erro ao obter backups da nuvem:", err);
            addToast("Falha ao listar pontos de restauração.", "error");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCloudBackups();
    }, []);

    const handleCreateCloudBackup = async () => {
        setCreating(true);
        try {
            const cleanDb = JSON.parse(JSON.stringify(db));
            const cleanObject = (obj: any) => {
                if (!obj || typeof obj !== 'object') return;
                Object.keys(obj).forEach(key => {
                    if (typeof obj[key] === 'string' && (obj[key].startsWith('data:image') || obj[key].length > 10000)) {
                        obj[key] = "[IMAGEM_PESADA_REMOVIDA_DO_CLOUD_BACKUP]";
                    } else if (typeof obj[key] === 'object') {
                        cleanObject(obj[key]);
                    }
                });
            };
            cleanObject(cleanDb);

            const dadosJsonStr = JSON.stringify(cleanDb);
            const backupBytes = new Blob([dadosJsonStr]).size;
            const backupSizeKb = Math.round(backupBytes / 1024);

            if (backupBytes > 950 * 1024) {
                addToast(
                    `Backup (${backupSizeKb} KB) excede o limite de 1 MB por documento na nuvem. Utilize o botão "Backup Local (.json)" para salvar a base completa.`,
                    "warning"
                );
                return;
            }

            const backupDoc = {
                id: 'backup_manual_' + Date.now(),
                data_criacao: new Date().toISOString(),
                responsavel: user?.nome || 'Administrador',
                tipo: 'manual',
                tamanho_kb: backupSizeKb,
                observacao: 'Ponto de restauração manual criado pelo painel de controle.',
                dados_json: dadosJsonStr
            };

            const ref = doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'cloud_backups', backupDoc.id);
            await setDoc(ref, backupDoc);
            
            if (backupBytes > 750 * 1024) {
                addToast(
                    `Ponto de restauração criado (${backupSizeKb} KB). Atenção: o tamanho está próximo do limite de 1 MB da nuvem; mantenha também backups locais (.json).`,
                    "warning"
                );
            } else {
                addToast(`Ponto de restauração em Nuvem criado (${backupSizeKb} KB)!`, "success");
            }
            logAction('SISTEMA', `Criou backup em nuvem (${backupSizeKb} KB)`, 'cloud_backups', backupDoc.id);
            
            fetchCloudBackups();
        } catch (err: any) {
            console.error("Erro ao gravar backup na nuvem:", err);
            const code = String(err?.code || '');
            const msg = String(err?.message || '');
            if (code.includes('permission-denied')) {
                addToast("Sem permissão para gravar backup na nuvem. Verifique sua sessão ativa.", "error");
            } else if (code.includes('invalid-argument') || msg.toLowerCase().includes('maximum allowed size') || msg.toLowerCase().includes('exceeds')) {
                addToast("O backup excedeu o limite de 1 MB do Firestore. Utilize o Backup Local (.json).", "error");
            } else if (code.includes('unavailable') || msg.toLowerCase().includes('offline') || msg.toLowerCase().includes('network')) {
                addToast("Sem conexão com o servidor para salvar o backup na nuvem. Tente novamente.", "error");
            } else {
                addToast(`Falha ao salvar backup na nuvem: ${msg || 'erro inesperado.'}`, "error");
            }
        } finally {
            setCreating(false);
        }
    };

    const handleRestoreCloudBackup = async (backup: any) => {
        setConfirmDialog({
            isOpen: true,
            title: "⚠ RESTAURAÇÃO DE SISTEMA CRÍTICA",
            message: `ATENÇÃO: Você está prestes a restaurar a base de dados para o ponto de ${new Date(backup.data_criacao).toLocaleString('pt-BR')} (criado por ${backup.responsavel}). Esta ação substituirá seus membros, registros financeiros, escalas e configurações atuais pelos dados contidos neste backup. Deseja prosseguir?`,
            onConfirm: async () => {
                setRestoring(true);
                setRestoreStage('processing');
                setRestoreProgress(0);
                try {
                    const targetData = JSON.parse(backup.dados_json);
                    
                    const initialLogs = DATABASE_SECTIONS.map(sec => ({
                        key: sec.key,
                        label: sec.label,
                        count: getRecordCount(targetData, sec.key),
                        status: 'pending' as any
                    }));
                    setProcessedLogs(initialLogs);
                    setCurrentStepText('Iniciando conexão e gravação remota...');
                    
                    await delay(400);

                    for (let i = 0; i < DATABASE_SECTIONS.length; i++) {
                        const section = DATABASE_SECTIONS[i];
                        const docsToSave = getDocsForSection(section.key, targetData);

                        setProcessedLogs(prev => {
                            const updatedLogs = [...prev];
                            const targetIdx = updatedLogs.findIndex(l => l.key === section.key);
                            if (targetIdx !== -1) {
                                updatedLogs[targetIdx].status = 'processing';
                            }
                            return updatedLogs;
                        });
                        setCurrentStepText(`Gravando ${section.label} (${docsToSave.length} documentos)...`);
                        setRestoreProgress(Math.round((i / DATABASE_SECTIONS.length) * 100));

                        if (docsToSave.length > 0) {
                            const batchSize = 100;
                            for (let j = 0; j < docsToSave.length; j += batchSize) {
                                const batch = writeBatch(dbFirestore);
                                const chunk = docsToSave.slice(j, j + batchSize);
                                
                                for (const docObj of chunk) {
                                    const { collection: colName, id, data: itemData } = docObj;
                                    const dataToSave = { ...itemData };
                                    delete dataToSave.id;
                                    const ref = doc(dbFirestore, 'artifacts', appId, 'public', 'data', colName, String(id));
                                    batch.set(ref, dataToSave, { merge: true });
                                }
                                
                                await batch.commit();
                            }
                        } else {
                            await delay(30);
                        }

                        setProcessedLogs(prev => {
                            const updatedLogs = [...prev];
                            const targetIdx = updatedLogs.findIndex(l => l.key === section.key);
                            if (targetIdx !== -1) {
                                updatedLogs[targetIdx].status = 'success';
                            }
                            return updatedLogs;
                        });
                    }

                    setRestoreProgress(100);
                    setCurrentStepText('Finalizando atualização dos índices de cache...');
                    await delay(300);

                    setDbState(targetData);
                    addToast("Ponto de restauração em Nuvem aplicado com sucesso!", "success");
                    logAction('SISTEMA', `Restaurou banco de dados da nuvem para o ponto: ${backup.data_criacao}`, 'cloud_backups', backup.id);
                    setRestoreStage('finished');
                } catch (err) {
                    console.error("Erro ao aplicar backup da nuvem:", err);
                    addToast("Falha ao restaurar dados da nuvem.", "error");
                    setRestoring(false);
                }
            }
        });
    };

    const handleDeleteCloudBackup = async (id: string) => {
        setConfirmDialog({
            isOpen: true,
            title: "Remover Ponto de Restauração",
            message: "Tem certeza de que deseja excluir permanentemente este ponto de restauração da nuvem? Esta ação é irreversível.",
            onConfirm: async () => {
                try {
                    const ref = doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'cloud_backups', id);
                    await deleteDoc(ref);
                    addToast("Ponto de restauração excluído da nuvem.", "success");
                    fetchCloudBackups();
                } catch (err) {
                    console.error("Erro ao excluir backup da nuvem:", err);
                    addToast("Falha ao excluir ponto de backup.", "error");
                }
            }
        });
    };

    const handleToggleAutoBackup = async (checked: boolean) => {
        try {
            const configRef = doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'settings', 'config');
            await updateDoc(configRef, {
                backup_auto_habilitado: checked
            });
            addToast(checked ? "Backup automático habilitado!" : "Backup automático desativado.", "success");
        } catch (err) {
            console.error("Erro ao atualizar config de backup:", err);
            addToast("Falha ao salvar alterações.", "error");
        }
    };

    const handleUpdateAutoFreq = async (freq: string) => {
        try {
            const configRef = doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'settings', 'config');
            await updateDoc(configRef, {
                backup_auto_frequencia: freq
            });
            addToast(`Frequência ajustada para: ${freq.toUpperCase()}`, "success");
        } catch (err) {
            console.error("Erro ao atualizar frequencia de backup:", err);
            addToast("Falha ao salvar frequência.", "error");
        }
    };

    return (
        <div className="h-full flex flex-col space-y-5 animate-entrance">
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-wrap justify-between items-center gap-4">
                <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-500/20 flex items-center justify-center shrink-0">
                        <Database size={24} />
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">Central de Backups GIPP</h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Garanta a integridade, segurança e restauração simplificada da sua igreja.</p>
                    </div>
                </div>
                <Button variant="ghost" onClick={fetchCloudBackups} className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer">
                    <RefreshCw size={15} className={`mr-2 ${loading ? 'animate-spin' : ''}`} /> Sincronizar
                </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                
                {/* 1. Backup Local */}
                <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between">
                    <div>
                        <div className="w-11 h-11 bg-sky-50 dark:bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-500/20 rounded-xl flex items-center justify-center mb-4">
                            <DownloadCloud size={22} />
                        </div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-1.5">Backup Local (Ficheiro JSON)</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-6">
                            Gere e faça download imediato de uma cópia em texto estruturado diretamente para o seu computador ou smartphone. Ideal para segurança offline extra rápida.
                        </p>
                    </div>
                    <div className="flex flex-col gap-2 pt-4 border-t border-slate-100 dark:border-slate-800">
                        <div className="flex flex-col sm:flex-row gap-2">
                            <Button className="flex-1 justify-center items-center gap-2 cursor-pointer" variant="primary" onClick={startExport}>
                                <DownloadCloud size={15} /> Exportar Completo
                            </Button>
                            <Button 
                                className="flex-1 justify-center items-center gap-2 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 border border-emerald-200 dark:border-emerald-500/30 cursor-pointer" 
                                variant="ghost" 
                                onClick={() => {
                                    const leanDb = JSON.parse(JSON.stringify(db));
                                    // Remove heavy transient fields
                                    delete leanDb.portal_acessos;
                                    delete leanDb.auditoria_logs;
                                    const cleanObject = (obj: any) => {
                                        if (!obj || typeof obj !== 'object') return;
                                        Object.keys(obj).forEach(key => {
                                            if (typeof obj[key] === 'string' && obj[key].length > 50000) {
                                                obj[key] = "[FOTO_OTIMIZADA]";
                                            } else if (typeof obj[key] === 'object') {
                                                cleanObject(obj[key]);
                                            }
                                        });
                                    };
                                    cleanObject(leanDb);
                                    const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(leanDb))}`;
                                    const downloadAnchor = document.createElement('a');
                                    downloadAnchor.setAttribute("href", jsonString);
                                    downloadAnchor.setAttribute("download", `GIPP_Backup_Otimizado_${new Date().toISOString().slice(0, 10)}.json`);
                                    document.body.appendChild(downloadAnchor);
                                    downloadAnchor.click();
                                    downloadAnchor.remove();
                                    addToast("Backup Compactado gerado com sucesso!", "success");
                                }}
                            >
                                <Zap size={14} /> Backup Compacto
                            </Button>
                        </div>
                        <Button className="w-full justify-center items-center gap-2 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 cursor-pointer" variant="ghost" onClick={handleImportRequest}>
                            <UploadCloud size={15} /> Importar Ficheiro Local
                        </Button>
                    </div>
                </div>

                {/* 2. Backup Inteligente (Automático) */}
                <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between col-span-1 lg:col-span-2">
                    <div>
                        <div className="flex flex-wrap justify-between items-start gap-3 mb-4">
                            <div className="w-11 h-11 bg-violet-50 dark:bg-violet-500/15 text-violet-600 dark:text-violet-400 border border-violet-100 dark:border-violet-500/20 rounded-xl flex items-center justify-center">
                                <Clock size={22} />
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Status do Agendador:</span>
                                <span className={`px-2.5 py-0.5 text-[11px] font-semibold rounded-md border ${autoHabilitado ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-500/25' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'}`}>
                                    {autoHabilitado ? 'Ativado e Ativo' : 'Pausado'}
                                </span>
                            </div>
                        </div>
                        
                        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-1.5">Backup Automático Silencioso</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-5">
                            O GIPP executa backups silenciosos de forma autônoma em background na nuvem, sem interferir na usabilidade do operador. Defina a periodicidade abaixo:
                        </p>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-4 bg-slate-50/80 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
                            <div>
                                <label className="block text-[11px] font-semibold uppercase text-slate-500 dark:text-slate-400 tracking-wider mb-2">Habilitar Rotina</label>
                                <div className="flex items-center gap-3">
                                    <input 
                                        type="checkbox" 
                                        id="toggle_auto" 
                                        checked={autoHabilitado} 
                                        onChange={(e) => handleToggleAutoBackup(e.target.checked)}
                                        className="w-10 h-5 bg-slate-200 dark:bg-slate-700 rounded-full appearance-none cursor-pointer relative checked:bg-indigo-600 transition-colors duration-200 before:content-[''] before:absolute before:w-4 before:h-4 before:bg-white before:rounded-full before:top-0.5 before:left-0.5 checked:before:translate-x-5 before:transition-transform before:duration-200 shadow-inner" 
                                    />
                                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">{autoHabilitado ? 'Rotina Autônoma Ativada' : 'Rotina Autônoma Desativada'}</span>
                                </div>
                            </div>
                            <div>
                                <label className="block text-[11px] font-semibold uppercase text-slate-500 dark:text-slate-400 tracking-wider mb-2">Frequência de Backup</label>
                                <select 
                                    value={autoFrequencia} 
                                    onChange={(e) => handleUpdateAutoFreq(e.target.value)}
                                    disabled={!autoHabilitado}
                                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 outline-none w-full focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 disabled:opacity-50"
                                >
                                    <option value="diario">Diário (A cada 24 Horas)</option>
                                    <option value="semanal">Semanal (A cada 7 Dias)</option>
                                    <option value="mensal">Mensal (A cada 30 Dias)</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap justify-between items-center gap-2 text-xs">
                        <span className="font-medium text-slate-500 dark:text-slate-400">Último backup silencioso:</span>
                        <span className="text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 px-2.5 py-1 rounded-lg font-semibold tabular-nums">
                            {ultimoAuto ? new Date(ultimoAuto).toLocaleString('pt-BR') : 'Sem registros na nuvem.'}
                        </span>
                    </div>
                </div>

            </div>

            <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-5 gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
                    <div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                            <Cloud className="text-indigo-600 dark:text-indigo-400" size={19} /> Pontos de Restauração em Nuvem
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Pontos guardados com segurança no Cloud Firestore e passíveis de reconstituição com 1 clique.</p>
                    </div>
                    <Button 
                        onClick={handleCreateCloudBackup} 
                        disabled={creating}
                        variant="primary" 
                        className="py-2.5 px-4 text-xs font-semibold rounded-xl cursor-pointer shrink-0"
                    >
                        {creating ? <Loader2 size={14} className="animate-spin mr-2"/> : <Sparkles size={14} className="mr-2"/>}
                        Criar Ponto de Restauração
                    </Button>
                </div>

                <div className="overflow-x-auto min-h-[150px]">
                    <table className="w-full text-left text-xs border-collapse">
                        <thead>
                            <tr className="border-b border-slate-200/80 dark:border-slate-800 text-[11px] uppercase font-semibold tracking-wider text-slate-500 dark:text-slate-400">
                                <th className="pb-3 pr-4 text-left">Data</th>
                                <th className="pb-3 pr-4 text-left">Tipo</th>
                                <th className="pb-3 pr-4 text-left">Criado Por</th>
                                <th className="pb-3 pr-4 text-right">Peso (KB)</th>
                                <th className="pb-3 text-center w-40">Ações de Recuperação</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                            {cloudBackups.map((bc: any) => (
                                <tr key={bc.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                                    <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                                        {new Date(bc.data_criacao).toLocaleString('pt-BR')}
                                    </td>
                                    <td className="py-3 pr-4">
                                        <span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border ${bc.tipo === 'agendado' ? 'bg-violet-50 dark:bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-200/80 dark:border-violet-500/25' : 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-500/25'}`}>
                                            {bc.tipo === 'agendado' ? 'Silencioso' : 'Manual'}
                                        </span>
                                    </td>
                                    <td className="py-3 pr-4 text-slate-700 dark:text-slate-300 font-medium">
                                        {bc.responsavel}
                                    </td>
                                    <td className="py-3 pr-4 text-right font-mono font-semibold text-slate-600 dark:text-slate-400 tabular-nums">
                                        {bc.tamanho_kb} KB
                                    </td>
                                    <td className="py-3 text-center">
                                        <div className="flex justify-center items-center gap-1.5">
                                            <button 
                                                onClick={() => handleRestoreCloudBackup(bc)}
                                                className="bg-emerald-50 dark:bg-emerald-500/15 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 font-semibold px-2.5 py-1.5 rounded-lg border border-emerald-200/80 dark:border-emerald-500/30 transition-colors text-[11px] flex items-center gap-1.5 cursor-pointer"
                                            >
                                                <RefreshCw size={12}/> Restaurar
                                            </button>
                                            <button 
                                                onClick={() => bc.id && handleDeleteCloudBackup(bc.id)}
                                                className="bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-600 hover:text-white text-rose-600 dark:text-rose-400 p-1.5 rounded-lg border border-rose-200/80 dark:border-rose-500/30 transition-colors cursor-pointer"
                                                title="Excluir ponto"
                                            >
                                                <Trash2 size={13}/>
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {cloudBackups.length === 0 && !loading && (
                                <tr>
                                    <td colSpan={5} className="py-8 text-center text-slate-500 dark:text-slate-400 font-medium">Nenhum ponto de restauração em nuvem encontrado.</td>
                                </tr>
                            )}
                            {loading && (
                                <tr>
                                    <td colSpan={5} className="py-8 text-center text-slate-500 dark:text-slate-400">
                                        <div className="inline-flex items-center justify-center gap-2">
                                            <Loader2 size={16} className="animate-spin text-indigo-500"/> Sincronizando pontos...
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {restoring && createPortal(
                <div className="fixed inset-0 bg-slate-950/85 z-[11000] flex flex-col items-center justify-center p-6 backdrop-blur-xs">
                    <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl p-6 sm:p-7 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col max-h-[90vh] animate-entrance">
                        <div className="text-center overflow-y-auto flex-1 pb-4 custom-scrollbar">
                            <div className="relative mx-auto w-16 h-16 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-500/30 rounded-2xl flex items-center justify-center mb-4">
                                <Database size={32}/>
                            </div>
                            <div>
                                <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                                    {restoreStage === 'finished' ? 'Restauração Concluída' : 'Gravando em Lotes'}
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                                    {restoreStage === 'finished' ? 'A base de dados foi restaurada com êxito!' : 'Não feche nem atualize esta aba. Sobrescrevendo tabelas estruturais de forma segura...'}
                                </p>
                            </div>

                            {/* Checklist display */}
                            {processedLogs && processedLogs.length > 0 && (
                                <div className="border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden bg-slate-50/70 dark:bg-slate-800/40 my-5 text-left">
                                    <div className="bg-slate-100/80 dark:bg-slate-800 px-4 py-2 border-b border-slate-200/80 dark:border-slate-700 flex justify-between items-center">
                                        <span className="text-[11px] font-semibold uppercase text-slate-500 dark:text-slate-400 tracking-wider">Módulo / Tabela do Sistema</span>
                                        <span className="text-[11px] font-semibold uppercase text-slate-500 dark:text-slate-400 tracking-wider">Status / Registros</span>
                                    </div>
                                    <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 font-sans text-xs custom-scrollbar">
                                        {processedLogs.map((log, idx) => (
                                            <div key={idx} className={`px-4 py-2 flex items-center justify-between transition-colors ${log.status === 'processing' ? 'bg-emerald-50/60 dark:bg-emerald-500/10' : ''}`}>
                                                <div className="flex items-center gap-2 min-w-0">
                                                    {log.status === 'success' && <Check className="text-emerald-500 shrink-0" size={14}/>}
                                                    {log.status === 'processing' && <Loader2 className="text-emerald-500 animate-spin shrink-0" size={14}/>}
                                                    {log.status === 'pending' && <div className="w-3.5 h-3.5 rounded-full border border-slate-300 dark:border-slate-600 shrink-0"></div>}
                                                    <span className={`font-medium truncate ${log.status === 'success' ? 'text-slate-800 dark:text-slate-200' : log.status === 'processing' ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-slate-400 dark:text-slate-500'}`}>
                                                        {log.label}
                                                    </span>
                                                </div>
                                                <span className={`font-mono font-semibold tabular-nums shrink-0 ml-2 ${log.status === 'success' ? 'text-emerald-600 dark:text-emerald-400' : log.status === 'processing' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'}`}>
                                                    {log.status === 'success' ? `${log.count} reg.` : log.status === 'processing' ? 'gravando...' : 'aguardando'}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {restoreStage === 'processing' && currentStepText && (
                                <p className="text-xs font-mono font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200/70 dark:border-emerald-500/25 py-1.5 px-3.5 rounded-xl inline-block mt-1">
                                    <Loader2 size={12} className="animate-spin inline mr-1.5" /> {currentStepText}
                                </p>
                            )}
                        </div>

                        <div className="space-y-4 pt-4 border-t border-slate-200/80 dark:border-slate-800">
                            {restoreStage === 'processing' && (
                                <div className="space-y-2">
                                    <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-3 relative overflow-hidden border border-slate-200 dark:border-slate-700">
                                        <div className="bg-emerald-600 h-full rounded-full transition-all duration-300" style={{ width: `${restoreProgress}%` }}></div>
                                    </div>
                                    <p className="text-center text-xs font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">{restoreProgress}% Processado</p>
                                </div>
                            )}

                            {restoreStage === 'finished' && (
                                <Button variant="success" onClick={() => { setRestoring(false); }} className="w-full py-3 rounded-xl text-xs font-bold uppercase cursor-pointer">
                                    Concluir e Fechar Janela
                                </Button>
                            )}
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
};


export default ModuleBackup;
