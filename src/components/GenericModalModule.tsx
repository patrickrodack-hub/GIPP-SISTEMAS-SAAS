import React, { useState, useEffect, useContext, useRef, lazy, Suspense } from 'react';
import { createPortal } from 'react-dom';
import {
  Users, Building2, CreditCard, FileText, ChevronDown, Plus, Edit, Trash2, Search, X,
  DollarSign, BookOpen, Globe, Calendar, CheckCircle, ArrowUpCircle, ArrowDownCircle,
  MapPin, Briefcase, Heart, Shield, Upload, Image as ImageIcon, Database, Save, Phone,
  Share2, HeartHandshake, Camera, CheckSquare, User, UserPlus, Type, Bell, Truck, Lock,
  Award, Paperclip, UploadCloud, Check, TrendingUp, Sparkles, Loader2, Wallet, Landmark,
  Package, BookOpenText
} from 'lucide-react';
import { ChurchContext } from '../context/ChurchContext';
import { Button, FormInput, FormSelect, formatDateLocal, formatCPF } from '../utils/sharedHelpers';
import { InteractiveWindow } from './InteractiveWindow';
import { fetchAndCacheEbdCoverFromEscolaBiblica, EBDCoverCandidate, preprocessImage, storeMedia } from '../lib/indexedDbService';
import { appAlert } from '../utils/appDialogs';
import { getMemberFuncoesAdm } from '../constants/portalPermissions';
import { callGeminiAI } from '../services/geminiService';

const ProntuarioMinisterial = lazy(() =>
  import('./ProntuarioMinisterial').then((m) => ({ default: m.ProntuarioMinisterial }))
);

// --- GENERIC MODAL ---
export const GenericModal = ({ isOpen, onClose, type, data, setData, onSave }) => {
    if (!isOpen) return null;
    const { db, user, addToast } = useContext(ChurchContext); 
    const fileInputRef = useRef(null);
    const [tempMember, setTempMember] = useState({ id: '', funcao: '' });
    const [loadingAiPlan, setLoadingAiPlan] = useState(false);
    const [loadingEbdOnline, setLoadingEbdOnline] = useState(false);
    const [loadingEbdCoverOnline, setLoadingEbdCoverOnline] = useState(false);
    const [ebdCoverCandidates, setEbdCoverCandidates] = useState<EBDCoverCandidate[]>([]);
    const [ebdCoverCachedKey, setEbdCoverCachedKey] = useState<string>('');
    const [isSaving, setIsSaving] = useState(false);

    // Crescimento Eclesiástico States
    const [membroFormTab, setMembroFormTab] = useState<'dados' | 'crescimento' | 'prontuario'>('dados');
    const [histDate, setHistDate] = useState('');
    const [histType, setHistType] = useState('Consagração');
    const [histTargetCargo, setHistTargetCargo] = useState('');
    const [histResponsible, setHistResponsible] = useState('');
    const [histAta, setHistAta] = useState('');
    const [editingHistId, setEditingHistId] = useState<string | null>(null);

    const handleAddOrUpdateHistory = () => {
        if (!histDate || !histType || !histResponsible || !histAta) {
            addToast("Por favor, preencha todos os campos obrigatórios do histórico.", "warning");
            return;
        }

        const currentHistory = Array.isArray(data.crescimento_eclesiastico) ? data.crescimento_eclesiastico : [];

        if (editingHistId) {
            const updated = currentHistory.map(item => {
                if (item.id === editingHistId) {
                    return {
                        ...item,
                        data: histDate,
                        tipo: histType,
                        cargo_alvo: histTargetCargo || '',
                        responsavel: histResponsible,
                        ata: histAta
                    };
                }
                return item;
            });
            setData({ ...data, crescimento_eclesiastico: updated });
            addToast("Histórico de crescimento eclesiástico atualizado com sucesso!", "success");
            setEditingHistId(null);
        } else {
            const newRecord = {
                id: `hist_${Date.now()}`,
                data: histDate,
                tipo: histType,
                cargo_alvo: histTargetCargo || '',
                responsavel: histResponsible,
                ata: histAta
            };
            setData({ ...data, crescimento_eclesiastico: [...currentHistory, newRecord] });
            addToast("Histórico de crescimento eclesiástico adicionado!", "success");
        }

        setHistDate('');
        setHistType('Consagração');
        setHistTargetCargo('');
        setHistResponsible('');
        setHistAta('');
    };

    const handleEditHistory = (record) => {
        setEditingHistId(record.id);
        setHistDate(record.data || '');
        setHistType(record.tipo || 'Consagração');
        setHistTargetCargo(record.cargo_alvo || '');
        setHistResponsible(record.responsavel || '');
        setHistAta(record.ata || '');
    };

    const handleDeleteHistory = (recordId) => {
        const currentHistory = Array.isArray(data.crescimento_eclesiastico) ? data.crescimento_eclesiastico : [];
        const filtered = currentHistory.filter(item => item.id !== recordId);
        setData({ ...data, crescimento_eclesiastico: filtered });
        addToast("Histórico de crescimento eclesiástico removido.", "info");
        if (editingHistId === recordId) {
            setEditingHistId(null);
            setHistDate('');
            setHistType('Consagração');
            setHistTargetCargo('');
            setHistResponsible('');
            setHistAta('');
        }
    };

    const handleInternalSave = async () => {
        setIsSaving(true);
        try { await onSave(); } finally { setIsSaving(false); }
    };

    const getModalTheme = (t) => {
        const themes = {
            membro: { icon: Users, color: 'indigo', title: 'Membro', bg: 'from-indigo-600 via-blue-600 to-indigo-800' },
            visitante: { icon: HeartHandshake, color: 'rose', title: 'Visitante', bg: 'from-rose-500 via-pink-500 to-rose-700' },
            celula: { icon: Share2, color: 'purple', title: 'Célula', bg: 'from-purple-600 via-fuchsia-600 to-purple-800' },
            financeiro: { icon: DollarSign, color: 'emerald', title: 'Lançamento', bg: 'from-emerald-500 via-teal-500 to-emerald-700' },
            entrada: { icon: ArrowUpCircle, color: 'emerald', title: 'Entrada', bg: 'from-emerald-500 via-teal-500 to-emerald-700' },
            saida: { icon: ArrowDownCircle, color: 'rose', title: 'Despesa', bg: 'from-rose-500 via-red-500 to-rose-700' },
            gestao_despesa: { icon: ArrowDownCircle, color: 'rose', title: 'Despesa', bg: 'from-rose-500 via-red-500 to-rose-700' },
            carne: { icon: CreditCard, color: 'pink', title: 'Carnê', bg: 'from-pink-500 via-rose-500 to-pink-700' },
            tarefa: { icon: CheckSquare, color: 'amber', title: 'Tarefa/Escala', bg: 'from-amber-500 via-orange-500 to-amber-700' },
            agenda: { icon: Calendar, color: 'indigo', title: 'Evento', bg: 'from-indigo-500 via-purple-500 to-indigo-700' },
            ebd_turma: { icon: Users, color: 'blue', title: 'Turma EBD', bg: 'from-blue-500 via-indigo-500 to-blue-700' },
            ebd_aluno: { icon: UserPlus, color: 'indigo', title: 'Matrícula EBD', bg: 'from-indigo-500 via-purple-500 to-indigo-700' },
            ebd_licao: { icon: BookOpen, color: 'emerald', title: 'Lição EBD', bg: 'from-emerald-500 via-teal-500 to-emerald-700' },
            missionario: { icon: Globe, color: 'indigo', title: 'Missionário', bg: 'from-indigo-500 via-blue-500 to-indigo-700' },
            agencia_missoes: { icon: Building2, color: 'blue', title: 'Agência', bg: 'from-blue-500 via-cyan-500 to-blue-700' },
            missoes_colaborador: { icon: HeartHandshake, color: 'emerald', title: 'Colaborador', bg: 'from-emerald-500 via-teal-500 to-emerald-700' },
            missoes_financeiro: { icon: DollarSign, color: 'emerald', title: 'Caixa Missões', bg: 'from-emerald-500 via-teal-500 to-emerald-700' },
            missoes_agenda: { icon: Calendar, color: 'amber', title: 'Evento Missões', bg: 'from-amber-500 via-orange-500 to-amber-700' },
            congregacao: { icon: MapPin, color: 'indigo', title: 'Congregação', bg: 'from-indigo-600 via-blue-600 to-indigo-800' },
            fornecedor: { icon: Truck, color: 'slate', title: 'Fornecedor', bg: 'from-slate-600 via-slate-700 to-slate-800' },
            centro_custo: { icon: Landmark, color: 'slate', title: 'Centro de Custo', bg: 'from-slate-600 via-slate-700 to-slate-800' },
            patrimonio: { icon: Package, color: 'emerald', title: 'Patrimônio', bg: 'from-emerald-500 via-teal-500 to-emerald-700' },
            usuario: { icon: Shield, color: 'slate', title: 'Usuário', bg: 'from-slate-700 via-slate-800 to-slate-900' },
            ministerio: { icon: Briefcase, color: 'indigo', title: 'Ministério', bg: 'from-indigo-500 via-blue-500 to-indigo-700' },
            ministerio_membro: { icon: UserPlus, color: 'blue', title: 'Membro de Ministério', bg: 'from-blue-500 via-cyan-500 to-blue-700' },
            ministerio_evento: { icon: Calendar, color: 'amber', title: 'Evento de Ministério', bg: 'from-amber-500 via-orange-500 to-amber-700' },
            celula_membro: { icon: UserPlus, color: 'purple', title: 'Membro de Célula', bg: 'from-purple-500 via-pink-500 to-purple-700' },
            celula_evento: { icon: Calendar, color: 'amber', title: 'Evento de Célula', bg: 'from-amber-500 via-orange-500 to-amber-700' },
            celula_relatorio: { icon: FileText, color: 'blue', title: 'Relatório', bg: 'from-blue-500 via-indigo-500 to-blue-700' },
            fin_entrada_novo: { icon: ArrowUpCircle, color: 'emerald', title: 'Nova Entrada', bg: 'from-emerald-500 via-teal-500 to-emerald-700' },
            fin_saida_novo: { icon: ArrowDownCircle, color: 'rose', title: 'Nova Despesa', bg: 'from-rose-500 via-red-500 to-rose-700' },
            carne_novo: { icon: CreditCard, color: 'pink', title: 'Novo Carnê', bg: 'from-pink-500 via-rose-500 to-pink-700' },
        };
        return themes[t] || { icon: Database, color: 'indigo', title: 'Registro', bg: 'from-slate-700 via-slate-800 to-slate-900' };
    };

    const themeInfo = getModalTheme(type);
    const IconComponent = themeInfo.icon;

    const handleImageUpload = async (e, field) => {
        const file = e.target.files[0];
        if (file) {
            try {
                const compressedBase64 = await preprocessImage(file, { maxWidth: 400, maxHeight: 400, quality: 0.75 });
                const cacheKey = data?.id ? `modal_${type}_${data.id}_${field}` : `temp_${type || 'misc'}_${field}_${Date.now()}`;
                await storeMedia(cacheKey, compressedBase64);
                setData(prev => ({ 
                    ...prev, 
                    [field]: compressedBase64,
                    [`${field}_cache_key`]: cacheKey
                }));
            } catch (err) {
                console.error("Erro ao pré-processar imagem de upload:", err);
                const reader = new FileReader(); 
                reader.onloadend = () => { 
                    setData(prev => ({ ...prev, [field]: reader.result })); 
                }; 
                reader.readAsDataURL(file);
            }
        }
    };

    const handleFileUpload = (e, field) => {
        const file = e.target.files[0];
        if (file) {
            if (file.size > 500 * 1024) { appAlert("O ficheiro deve ter no máximo 500KB.", "warning"); return; }
            const reader = new FileReader(); reader.onloadend = () => { setData(prev => ({ ...prev, [field]: reader.result })); }; reader.readAsDataURL(file);
        }
    };

    const renderComprovanteUpload = () => (
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 mt-2 animate-entrance">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2"><Paperclip size={14}/> Comprovativo / Fatura</h4>
            {data.comprovante ? (
                <div className="flex items-center justify-between bg-white p-3 rounded-xl border border-emerald-200 shadow-sm">
                    <span className="text-xs font-bold text-emerald-600 flex items-center gap-2 truncate pr-2"><CheckCircle size={14} className="shrink-0"/> Anexo Guardado</span>
                    <div className="flex gap-2 shrink-0">
                        <button type="button" onClick={() => { const a = document.createElement('a'); a.href = data.comprovante; a.download = `comprovativo_${Date.now()}`; a.click(); }} className="text-indigo-500 hover:text-indigo-700 text-xs font-bold px-2 py-1 bg-indigo-50 border border-indigo-100 rounded-lg shadow-sm transition-colors">Ver / Baixar</button>
                        <button type="button" onClick={() => setData({...data, comprovante: null})} className="text-rose-500 hover:text-rose-700 text-xs font-bold px-2 py-1 bg-rose-50 border border-rose-100 rounded-lg shadow-sm transition-colors">Remover</button>
                    </div>
                </div>
            ) : (
                <label className="w-full flex flex-col items-center justify-center gap-2 bg-white border-2 border-dashed border-slate-300 hover:border-indigo-400 text-slate-500 py-4 rounded-xl cursor-pointer transition-colors text-xs font-bold group px-4 text-center">
                    <UploadCloud size={18} className="group-hover:text-indigo-500 shrink-0"/> <span>Clique para anexar foto ou PDF<br/><span className="text-[10px] text-slate-400 font-medium">Tamanho máximo: 500KB</span></span>
                    <input type="file" className="hidden" accept="image/*,application/pdf" onChange={(e) => handleFileUpload(e, 'comprovante')}/>
                </label>
            )}
        </div>
    );

    const renderForm = () => {
        const formType = type === 'financeiro' ? (data.tipo || 'saida') : type;
        const isMaster = String(user?.nivel).toLowerCase() === 'master';
        
        switch(formType) {
             case 'tarefa':
                 return (
                     <div className="space-y-4">
                        <div className="grid grid-cols-1 gap-4">
                            <FormInput label="Descrição da Tarefa" value={data.descricao} onChange={v=>setData({...data, descricao:v})} required/>
                            <FormSelect label="Categoria / Tipo" value={data.categoria} onChange={v=>setData({...data, categoria:v})} options={[
                                'Escala de Culto', 'Trabalho Evangelístico', 'Obra Social', 'Congresso / Conferência', 'Casamento', 'Batismo', 'Culto / Celebração', 'Administrativo'
                            ]} />
                            <div className="grid grid-cols-2 gap-4">
                                 <FormInput label="Data" type="date" value={data.data} onChange={v=>setData({...data, data:v})} />
                                 <FormSelect label="Prioridade" value={data.prioridade} onChange={v=>setData({...data, prioridade:v})} options={['Alta', 'Normal', 'Baixa']} />
                            </div>
                            <FormSelect label="Status" value={data.status} onChange={v=>setData({...data, status:v})} options={['Pendente', 'Em Andamento', 'Concluido']} />
                        </div>
                        
                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2"><Users size={14}/> Escala / Equipe</h4>
                            <div className="flex gap-2 mb-3 items-end">
                                <div className="flex-1">
                                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Membro</label>
                                    <div className="relative">
                                        <select className="input-futuristic w-full p-2.5 rounded-xl text-sm appearance-none bg-white" value={tempMember.id} onChange={e => setTempMember({...tempMember, id: e.target.value})}>
                                            <option value="">Selecione...</option>
                                            {db.membros.map(m => <option key={m.id} value={m.id}>{m.nome} ({m.cargo})</option>)}
                                        </select>
                                        <ChevronDown size={14} className="absolute right-2 top-3 text-slate-400 pointer-events-none"/>
                                    </div>
                                </div>
                                <div className="flex-1">
                                     <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Função na Escala</label>
                                     <input type="text" className="input-futuristic w-full p-2.5 rounded-xl text-sm uppercase" placeholder="Ex: Dirigente, Louvor..." value={tempMember.funcao} onChange={e => setTempMember({...tempMember, funcao: ((e.target.value || "").toUpperCase() || "").toUpperCase()})}/>
                                </div>
                                <button onClick={() => { if(!tempMember.id) return; const memberObj = db.membros.find(m => m.id === tempMember.id); const newTeam = [...(data.equipe || [])]; if(newTeam.find(t => t.id === tempMember.id)) { appAlert("Membro já adicionado.", "warning"); return; } newTeam.push({ id: tempMember.id, nome: memberObj.nome || 'Membro', cargo_eclesiastico: memberObj.cargo || 'Membro', funcao_escala: tempMember.funcao || memberObj.cargo || 'Membro' }); setData({...data, equipe: newTeam}); setTempMember({id: '', funcao: ''}); }} className="bg-indigo-500 text-white p-2.5 rounded-xl hover:bg-indigo-600 transition-colors shadow-lg shadow-indigo-200" type="button"><Plus size={20}/></button>
                            </div>
                            
                            <div className="space-y-2 max-h-40 overflow-y-auto custom-scrollbar">
                                {(data.equipe || []).map((member, idx) => (
                                    <div key={idx} className="flex justify-between items-center bg-white p-3 rounded-xl border border-slate-100 shadow-sm">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-xs font-bold">{member.nome ? member.nome.charAt(0) : '?'}</div>
                                            <div><p className="font-bold text-sm text-slate-700 leading-tight">{member.nome}</p><p className="text-[10px] text-slate-500">{member.funcao_escala} <span className="opacity-50">• {member.cargo_eclesiastico}</span></p></div>
                                        </div>
                                        <button onClick={() => { const newTeam = [...data.equipe]; newTeam.splice(idx, 1); setData({...data, equipe: newTeam}); }} className="text-rose-400 hover:text-rose-600 p-2 hover:bg-rose-50 rounded-lg transition-colors" type="button"><Trash2 size={16}/></button>
                                    </div>
                                ))}
                                {(!data.equipe || data.equipe.length === 0) && <p className="text-xs text-slate-400 text-center py-4 italic">Nenhum membro escalado.</p>}
                            </div>
                        </div>
                     </div>
                 );
             case 'agenda':
                 return (
                    <div className="grid grid-cols-1 gap-4">
                        <FormInput label="Título do Evento" value={data.titulo} onChange={v=>setData({...data, titulo:v})} required/>
                        <div className="grid grid-cols-2 gap-4">
                             <FormInput label="Data" type="date" value={data.data} onChange={v=>setData({...data, data:v})} required/>
                             <FormInput label="Hora" type="time" value={data.hora} onChange={v=>setData({...data, hora:v})} required/>
                        </div>
                        <FormInput label="Local" value={data.local} onChange={v=>setData({...data, local:v})} placeholder="Ex: Templo Principal"/>
                        <FormSelect label="Tipo de Evento" value={data.tipo} onChange={v=>setData({...data, tipo:v})} options={['Culto', 'Reunião', 'Evento Externo', 'Festividade', 'Ensaio']} />
                        
                        <div className="mt-2 p-4 bg-slate-50 border border-slate-200 rounded-2xl animate-entrance">
                            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Banner / Imagem do Evento (Opcional)</label>
                            <div className="flex items-center gap-4">
                                <div className="w-24 h-24 bg-white rounded-lg border-2 border-dashed border-slate-300 flex items-center justify-center overflow-hidden relative group shadow-sm shrink-0">
                                    {data.imagem ? <img src={data.imagem} className="w-full h-full object-cover" /> : <ImageIcon size={24} className="text-slate-300"/>}
                                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                        <label className="cursor-pointer text-white text-[10px] font-bold uppercase tracking-widest text-center w-full h-full flex items-center justify-center">
                                            Upload<input type="file" className="hidden" accept="image/*" onChange={(e) => handleImageUpload(e, 'imagem')} />
                                        </label>
                                    </div>
                                </div>
                                <div className="flex-1">
                                    <p className="text-[10px] text-slate-500 font-medium leading-relaxed">Adicione uma imagem de divulgação do evento. Ela aparecerá em destaque no Informativo Digital dos membros.</p>
                                    {data.imagem && <button type="button" onClick={() => setData({...data, imagem: null})} className="text-[10px] font-bold text-rose-500 mt-2 hover:text-rose-700 transition-colors uppercase tracking-wider">Remover Imagem</button>}
                                </div>
                            </div>
                        </div>

                        <div className="mt-2 p-5 bg-gradient-to-br from-indigo-50 to-purple-50/50 border border-indigo-150 rounded-2xl animate-entrance space-y-4 shadow-xs">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="p-2.5 bg-indigo-600 text-white rounded-xl shadow-md">
                                        <Bell size={18} className="animate-bounce" />
                                    </div>
                                    <div>
                                        <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">Lembrete Push Automático (24h)</h4>
                                        <p className="text-[10px] text-slate-500 font-medium leading-tight">Disparar lembrete push automatizado aos membros inscritos 24h antes</p>
                                    </div>
                                </div>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input type="checkbox" checked={data.lembrete_push_ativo || false} onChange={e => setData({...data, lembrete_push_ativo: e.target.checked})} className="sr-only peer" />
                                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                                </label>
                            </div>
                            
                            {data.lembrete_push_ativo && (
                                <div className="space-y-3 pt-3 border-t border-indigo-150 animate-entrance">
                                    <div>
                                        <label className="block text-[10px] font-black text-indigo-900 uppercase tracking-wider mb-2 ml-1">Template de Mensagem Customizado</label>
                                        <textarea 
                                            value={data.lembrete_push_mensagem || ""} 
                                            onChange={e => setData({...data, lembrete_push_mensagem: e.target.value})}
                                            placeholder="Ex: Amanhã às {hora} teremos nosso {evento} no {local}! Não falte."
                                            rows={2} 
                                            className="w-full p-3 rounded-xl border border-indigo-200 outline-none text-xs font-bold bg-white focus:border-indigo-500 transition-all text-slate-700 resize-none" 
                                        />
                                        <p className="text-[9px] text-indigo-500/80 font-bold mt-1.5 ml-1">
                                            Sugestão de variáveis: <code className="bg-indigo-150/60 px-1 py-0.5 rounded text-indigo-700">{`{evento}`}</code>, <code className="bg-indigo-150/60 px-1.5 py-0.5 rounded text-indigo-700">{`{hora}`}</code>, <code className="bg-indigo-150/60 px-1.5 py-0.5 rounded text-indigo-700">{`{local}`}</code>, <code className="bg-indigo-150/60 px-1.5 py-0.5 rounded text-indigo-700">{`{data}`}</code>
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                 );
             case 'fin_entrada_novo':
             case 'entrada':
                 return (
                    <div className="grid grid-cols-1 gap-4">
                        <FormInput label="Descrição / Motivo" value={data.descricao} onChange={v=>setData({...data, descricao:v})} required/>
                        <div className="grid grid-cols-2 gap-4">
                            <FormInput label="Valor (R$)" type="number" step="0.01" value={data.valor} onChange={v=>setData({...data, valor:parseFloat(v)})} required/>
                            <FormInput label="Data Referência" type="date" value={data.data_competencia} onChange={v=>setData({...data, data_competencia:v})} required/>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <FormSelect label="Categoria" value={data.categoria} onChange={v=>setData({...data, categoria:v})} options={['Dízimo', 'Oferta', 'Doação', 'Campanha', 'Vendas', 'Missões', 'Outros']} />
                            <FormSelect label="Forma de Entrada" value={data.forma_pagamento} onChange={v=>setData({...data, forma_pagamento:v})} options={['Dinheiro', 'PIX', 'Cartão', 'Transferência']} />
                        </div>
                        
                        {isMaster && (
                            <FormSelect label="Congregação / Filial" value={data.congregacao_id || 'sede'} onChange={v=>setData({...data, congregacao_id:v})} options={[{label: 'Sede Principal (Matriz)', value: 'sede'}, ...db.congregacoes.map(c=>({label: c.nome, value: c.id}))]} />
                        )}
                        
                        <div className="bg-indigo-50 p-4 rounded-2xl border border-indigo-100">
                            <p className="text-xs font-bold text-indigo-500 uppercase mb-2">Vínculo de Membro (Opcional)</p>
                            <FormSelect label="Selecione o Membro" value={data.membro_id} onChange={v=>setData({...data, membro_id:v})} options={db.membros.map(m=>({label:m.nome, value:m.id}))} />
                        </div>
                        {renderComprovanteUpload()}
                        <input type="hidden" value="entrada" />
                    </div>
                 );
             case 'fin_saida_novo':
             case 'saida':
             case 'gestao_despesa':
                return (
                    <div className="grid grid-cols-1 gap-4">
                        <FormInput label="Descrição da Despesa" value={data.descricao} onChange={v=>setData({...data, descricao:v})} required/>
                        <FormInput label="Especificação Detalhada" value={data.especificacao} onChange={v=>setData({...data, especificacao:v})} placeholder="Detalhes do serviço ou produto..."/>
                        
                        <div className="grid grid-cols-2 gap-4">
                             <FormInput label="Valor (R$)" type="number" step="0.01" value={data.valor} onChange={v=>setData({...data, valor:parseFloat(v)})} required/>
                             <FormSelect label="Status Inicial" value={data.status} onChange={v=>setData({...data, status:v})} options={[{label:'Pago', value:'pago'}, {label:'Pendente', value:'pendente'}]} />
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4">
                            <FormInput 
                                label="Data Vencimento" 
                                type="date" 
                                value={data.data_vencimento} 
                                onChange={v => setData({...data, data_vencimento:v})} 
                                required
                            />
                            {data.status === 'pago' && (
                                <FormInput 
                                    label="Data Pagamento" 
                                    type="date" 
                                    value={data.data_pagamento} 
                                    onChange={v => setData({...data, data_pagamento:v})} 
                                />
                            )}
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <FormSelect label="Fornecedor" value={data.fornecedor_id} onChange={v=>setData({...data, fornecedor_id:v})} options={db.fornecedores.map(f=>({label: f.nome, value: f.id}))} />
                            <FormSelect label="Centro de Custo" value={data.centro_custo_id} onChange={v=>setData({...data, centro_custo_id:v})} options={db.centro_custo.map(c=>({label: c.nome, value: c.id}))} />
                        </div>

                        {isMaster && (
                            <FormSelect label="Congregação / Filial" value={data.congregacao_id || 'sede'} onChange={v=>setData({...data, congregacao_id:v})} options={[{label: 'Sede Principal (Matriz)', value: 'sede'}, ...db.congregacoes.map(c=>({label: c.nome, value: c.id}))]} />
                        )}

                        {renderComprovanteUpload()}
                        <input type="hidden" value="saida" />
                    </div>
                );
             case 'ministerio': 
                return (
                    <div className="grid grid-cols-1 gap-4">
                        <FormInput label="Nome do Ministério" value={data.nome} onChange={v=>setData({...data, nome:v})} required/>
                        <h4 className="font-bold text-slate-600 mt-2">Liderança</h4>
                        <FormSelect label="Líder Principal" value={data.lider1_id} onChange={v=>setData({...data, lider1_id:v})} options={db.membros.map(m=>({label: m.nome, value: m.id}))} />
                        <FormSelect label="Segundo Líder (Opcional)" value={data.lider2_id} onChange={v=>setData({...data, lider2_id:v})} options={db.membros.map(m=>({label: m.nome, value: m.id}))} />
                    </div>
                );
             case 'ministerio_membro': 
                return (
                    <div className="grid grid-cols-1 gap-4">
                        <FormSelect label="Selecione o Ministério" value={data.departamento_id} onChange={v=>setData({...data, departamento_id:v})} options={db.departamentos.map(d=>({label: d.nome, value: d.id}))} />
                        <FormSelect label="Selecione o Membro" value={data.membro_id} onChange={v=>setData({...data, membro_id:v})} options={db.membros.map(m=>({label: m.nome, value: m.id}))} />
                        <FormInput label="Função no Ministério" value={data.funcao} onChange={v=>setData({...data, funcao:v})} placeholder="Ex: Secretário, Vogal, Regente" required/>
                    </div>
                );
             case 'ministerio_evento': 
                return (
                    <div className="grid grid-cols-1 gap-4">
                        <FormSelect label="Ministério Responsável" value={data.departamento_id} onChange={v=>setData({...data, departamento_id:v})} options={db.departamentos.map(d=>({label: d.nome, value: d.id}))} />
                        <FormInput label="Título do Evento/Tarefa" value={data.titulo} onChange={v=>setData({...data, titulo:v})} required/>
                        <div className="grid grid-cols-2 gap-4">
                            <FormInput label="Data" type="date" value={data.data} onChange={v=>setData({...data, data:v})} required/>
                            <FormInput label="Horário" type="time" value={data.hora} onChange={v=>setData({...data, hora:v})}/>
                        </div>
                        <FormInput label="Mensagem WhatsApp (Opcional)" value={data.whatsapp_msg} onChange={v=>setData({...data, whatsapp_msg:v})} placeholder="Texto padrão para envio"/>
                    </div>
                );
             case 'carne_novo': 
             case 'carne':
                return (
                    <div className="grid grid-cols-1 gap-4">
                         <FormInput label="Título da Campanha / Carnê" value={data.titulo} onChange={v=>setData({...data, titulo:v})} required/>
                         <FormSelect label="Membro Responsável" value={data.membro_id} onChange={v=>setData({...data, membro_id:v, nome_membro: db.membros.find(m=>m.id===v)?.nome})} options={db.membros.map(m=>({label: m.nome, value: m.id}))} />
                         {!data.id ? (
                             <>
                                 <div className="grid grid-cols-2 gap-4">
                                     <FormInput label="Valor Total (R$)" type="number" step="0.01" value={data.valor_total} onChange={v=>setData({...data, valor_total:v})} required/>
                                     <FormInput label="Qtd. Parcelas" type="number" value={data.qtd_parcelas} onChange={v=>setData({...data, qtd_parcelas:v})} required/>
                                 </div>
                                 <FormInput label="Data 1º Vencimento" type="date" value={data.primeiro_vencimento} onChange={v => setData({...data, primeiro_vencimento: v})} required/>
                             </>
                         ) : (
                             <div className="bg-amber-50 p-4 border border-amber-200 rounded-2xl text-xs text-amber-700 font-bold mt-2">
                                 Atenção: Apenas o título e o membro podem ser alterados após o carnê ser gerado. Valores e parcelas são fixos.
                             </div>
                         )}
                    </div>
                );
             case 'celula_relatorio':
                 const selectedCel = (db.celulas || []).find(c => c.id === data.celula_id);
                 const togglePresenca = (memId) => { setData(prev => ({ ...prev, presencas: { ...(prev.presencas || {}), [memId]: !(prev.presencas || {})[memId] } })); };
                 return (
                     <div className="grid grid-cols-1 gap-6">
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                             <FormSelect label="Selecione a Célula" value={data.celula_id} onChange={v => { const sel = (db.celulas||[]).find(c => c.id === v); const initPres = {}; if (sel && sel.membros) { sel.membros.forEach(m => initPres[m.integrante_id] = true); } setData({...data, celula_id: v, presencas: initPres}); }} options={(db.celulas||[]).map(c=>({label: c.nome, value: c.id}))} required />
                             <FormInput label="Data da Reunião" type="date" value={data.data} onChange={v=>setData({...data, data:v})} required/>
                         </div>

                         {selectedCel && (
                             <div className="bg-slate-50 p-4 border border-slate-200 rounded-2xl">
                                 <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Lista de Presença (Chamada)</h4>
                                 <div className="space-y-2 max-h-48 overflow-y-auto custom-scrollbar">
                                     {(selectedCel.membros || []).map((m, idx) => {
                                         const memId = m.integrante_id;
                                         const isVisitante = m.tipo === 'visitante';
                                         const nome = isVisitante ? db.visitantes?.find(v => v.id === memId)?.nome : db.membros?.find(mem => mem.id === memId)?.nome;
                                         const isPresente = data.presencas ? data.presencas[memId] : false;
                                         return (
                                             <label key={idx} className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-colors ${isPresente ? 'bg-emerald-50 border-emerald-200' : 'bg-white border-slate-200'}`}>
                                                 <div className="flex items-center gap-3">
                                                     <div className={`w-5 h-5 rounded border flex items-center justify-center ${isPresente ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-300'}`}>{isPresente && <Check size={14} strokeWidth={3}/>}</div>
                                                     <div><p className="text-sm font-bold text-slate-800">{nome || 'Não encontrado'}</p><p className="text-[10px] text-slate-500 uppercase tracking-widest">{isVisitante ? 'Visitante' : 'Membro'} • {m.funcao}</p></div>
                                                 </div>
                                                 <input type="checkbox" className="hidden" checked={isPresente || false} onChange={() => togglePresenca(memId)} />
                                                 <span className={`text-[10px] font-black uppercase px-2 py-1 rounded ${isPresente ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>{isPresente ? 'Presente' : 'Ausente'}</span>
                                             </label>
                                         );
                                     })}
                                     {(!selectedCel.membros || selectedCel.membros.length === 0) && <p className="text-xs text-slate-400 italic">Nenhum participante vinculado a esta célula.</p>}
                                 </div>
                             </div>
                         )}

                         <div className="mb-2">
                             <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2.5 ml-1">Relatório Detalhado (Testemunhos, Ofertas, Oração)</label>
                             <textarea className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm focus:ring-2 focus:ring-indigo-500 outline-none resize-y min-h-[150px] shadow-sm uppercase" value={data.relatorio || ''} onChange={e => setData({...data, relatorio: ((e.target.value || "").toUpperCase() || "").toUpperCase()})} placeholder="Descreva como foi a reunião..." required></textarea>
                         </div>
                     </div>
                 );
             case 'membro': {
                 const currentFuncoesAdm = getMemberFuncoesAdm(data);
                 const handleAddFuncaoAdm = (val: string) => {
                     const trimmed = (val || '').trim().toUpperCase();
                     if (!trimmed || trimmed === 'NENHUMA') return;
                     if (currentFuncoesAdm.includes(trimmed)) return;
                     const updated = [...currentFuncoesAdm, trimmed];
                     setData({
                         ...data,
                         funcoes_administrativas: updated,
                         funcao_administrativa: updated.join(', ')
                     });
                 };
                 const handleRemoveFuncaoAdm = (funcaoToRemove: string) => {
                     const updated = currentFuncoesAdm.filter(f => f !== funcaoToRemove);
                     setData({
                         ...data,
                         funcoes_administrativas: updated,
                         funcao_administrativa: updated.length > 0 ? updated.join(', ') : 'NENHUMA'
                     });
                 };

                 return (
                    <div className="space-y-6">
                        {/* Navegação de Abas do Membro */}
                        <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200/60 shadow-inner mb-2 gap-1">
                            <button
                                type="button"
                                onClick={() => setMembroFormTab('dados')}
                                className={`flex-1 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer ${membroFormTab === 'dados' ? 'bg-white text-indigo-600 shadow-sm border border-slate-200/40' : 'text-slate-500 hover:text-slate-700 hover:bg-white/40'}`}
                            >
                                <User size={14} /> Dados Cadastrais
                            </button>
                            <button
                                type="button"
                                onClick={() => setMembroFormTab('crescimento')}
                                className={`flex-1 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer ${membroFormTab === 'crescimento' ? 'bg-white text-indigo-600 shadow-sm border border-slate-200/40' : 'text-slate-500 hover:text-slate-700 hover:bg-white/40'}`}
                            >
                                <TrendingUp size={14} /> Crescimento
                            </button>
                            <button
                                type="button"
                                onClick={() => setMembroFormTab('prontuario')}
                                className={`flex-1 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer ${membroFormTab === 'prontuario' ? 'bg-white text-amber-600 shadow-sm border border-slate-200/40' : 'text-slate-500 hover:text-slate-700 hover:bg-white/40'}`}
                            >
                                <Award size={14} /> Prontuário Ministerial
                            </button>
                        </div>

                        {membroFormTab === 'dados' ? (
                            <div className="space-y-6 animate-entrance">
                                <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-200">
                                    <h4 className="text-sm font-black text-slate-600 uppercase tracking-widest mb-4 flex items-center gap-2"><User size={16} /> 1. Dados Pessoais & Filiação</h4>
                            <div className="flex gap-4 items-center mb-4">
                                <div className="w-24 h-24 rounded-2xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden relative group">
                                    {data.foto ? <img src={data.foto} className="w-full h-full object-cover" /> : <Camera size={32} className="text-slate-300"/>}
                                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                        <label className="cursor-pointer text-white text-xs font-bold p-2 text-center">Alterar<input type="file" className="hidden" accept="image/*" onChange={(e) => handleImageUpload(e, 'foto')} /></label>
                                    </div>
                                </div>
                                <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <FormInput label="Nome Completo" value={data.nome} onChange={v=>setData({...data, nome:v})} required placeholder="Ex: João da Silva" className="!mb-0"/>
                                    <FormInput label="CPF" value={data.cpf} onChange={v=>setData({...data, cpf:formatCPF(v)})} required placeholder="000.000.000-00" className="!mb-0"/>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <FormInput label="Nome do Pai" value={data.nome_pai} onChange={v=>setData({...data, nome_pai:v})} placeholder="Filiação"/>
                                <FormInput label="Nome da Mãe" value={data.nome_mae} onChange={v=>setData({...data, nome_mae:v})} placeholder="Filiação"/>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <FormInput label="Data Nascimento" type="date" value={data.data_nascimento} onChange={v=>setData({...data, data_nascimento:v})} />
                                <FormInput label="Naturalidade" value={data.naturalidade} onChange={v=>setData({...data, naturalidade:v})} placeholder="Ex: Rio de Janeiro - RJ"/>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <FormInput label="Endereço Residencial" value={data.endereco} onChange={v=>setData({...data, endereco:v})} placeholder="Rua e Número"/>
                                <FormInput label="Bairro" value={data.bairro} onChange={v=>setData({...data, bairro:v})} placeholder="Bairro"/>
                            </div>
                            <div className="grid grid-cols-3 gap-4">
                                <FormInput label="Cidade" value={data.cidade} onChange={v=>setData({...data, cidade:v})} placeholder="Cidade" className="col-span-2"/>
                                <FormInput label="CEP" value={data.cep} onChange={v=>setData({...data, cep:v})} placeholder="00000-000"/>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <FormInput label="Telefone / WhatsApp" value={data.telefone} onChange={v=>setData({...data, telefone:v})} placeholder="(21) 9..." />
                                <FormInput label="E-mail" value={data.email} onChange={v=>setData({...data, email:v})} />
                            </div>
                            <FormInput label="Profissão / Ocupação" value={data.profissao} onChange={v=>setData({...data, profissao:v})} placeholder="Ex: Engenheiro, Professor, Autônomo" />
                        </div>

                        <div className="bg-rose-50/50 p-4 rounded-2xl border border-rose-100">
                             <h4 className="text-sm font-black text-rose-600 uppercase tracking-widest mb-4 flex items-center gap-2"><Heart size={16} /> 2. Família & Estado Civil</h4>
                            <div className="grid grid-cols-2 gap-4">
                                <FormSelect label="Estado Civil" value={data.estado_civil} onChange={v=>setData({...data, estado_civil:v})} options={['Solteiro(a)', 'Casado(a)', 'Viúvo(a)', 'Divorciado(a)', 'União Estável']} />
                                {data.estado_civil === 'Casado(a)' && <FormInput label="Nome do Cônjuge" value={data.nome_conjuge} onChange={v=>setData({...data, nome_conjuge:v})} />}
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <FormSelect label="Tem Filhos?" value={data.tem_filhos} onChange={v=>setData({...data, tem_filhos:v})} options={[{label:'Sim', value:'sim'}, {label:'Não', value:'nao'}]} />
                                {data.tem_filhos === 'sim' && <FormInput label="Quantos Filhos?" type="number" value={data.qtd_filhos} onChange={v=>setData({...data, qtd_filhos:v})} />}
                            </div>
                        </div>

                        <div className="bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100">
                             <h4 className="text-sm font-black text-indigo-600 uppercase tracking-widest mb-4 flex items-center gap-2"><Building2 size={16} /> 3. Dados Eclesiásticos</h4>
                            <div className="grid grid-cols-2 gap-4">
                                {isMaster && <FormSelect label="Congregação / Filial" value={data.congregacao_id || 'sede'} onChange={v=>setData({...data, congregacao_id:v})} options={[{label: 'Sede Principal (Matriz)', value: 'sede'}, ...db.congregacoes.map(c=>({label: c.nome, value: c.id}))]} />}
                                <FormSelect label="Cargo Eclesiástico" value={data.cargo} onChange={v=>setData({...data, cargo:v})} options={['Membro', 'Professor', 'Auxiliar', 'Diácono', 'Presbítero', 'Evangelista', 'Missionário', 'Pastor']} />
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between ml-1">
                                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                                            <span>Função Administrativa</span>
                                            <span className="text-[9px] text-indigo-600 font-black bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-100 uppercase tracking-wider">
                                                Múltiplas
                                            </span>
                                        </label>
                                        {currentFuncoesAdm.length > 0 && (
                                            <span className="text-[10px] text-slate-400 font-bold">
                                                {currentFuncoesAdm.length} {currentFuncoesAdm.length === 1 ? 'função' : 'funções'}
                                            </span>
                                        )}
                                    </div>

                                    <div className="p-2.5 bg-white border border-slate-200 rounded-xl shadow-2xs space-y-2.5 min-h-[62px]">
                                        {/* Badges / Chips das Funções Atribuídas */}
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            {currentFuncoesAdm.length === 0 ? (
                                                <span className="text-xs text-slate-400 italic py-1 px-1">
                                                    Nenhuma função atribuída (Membro Comum)
                                                </span>
                                            ) : (
                                                currentFuncoesAdm.map(fn => {
                                                    const isMusico = fn === 'MUSICO' || fn === 'MÚSICO';
                                                    const isPastor = fn.includes('PASTOR');
                                                    const isTesour = fn.includes('TESOUR') || fn.includes('CONTAD');
                                                    return (
                                                        <span 
                                                            key={fn} 
                                                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-black uppercase tracking-wide border shadow-2xs transition-all ${
                                                                isMusico
                                                                    ? 'bg-purple-50 text-purple-700 border-purple-200'
                                                                    : isPastor 
                                                                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                                                                    : isTesour
                                                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                                                    : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                                            }`}
                                                        >
                                                            {isMusico ? '🎵 ' : isPastor ? '✝️ ' : isTesour ? '💼 ' : '🛡️ '}
                                                            <span>{fn}</span>
                                                            <button 
                                                                type="button" 
                                                                onClick={() => handleRemoveFuncaoAdm(fn)} 
                                                                className="text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded p-0.5 transition-colors cursor-pointer ml-0.5"
                                                                title={`Remover ${fn}`}
                                                            >
                                                                <X size={12} strokeWidth={2.5}/>
                                                            </button>
                                                        </span>
                                                    );
                                                })
                                            )}
                                        </div>

                                        {/* Linha de Seletor para Adicionar Funções */}
                                        <div className="flex items-center gap-1.5 pt-1.5 border-t border-slate-100">
                                            <select 
                                                value="" 
                                                onChange={(e) => {
                                                    if (e.target.value) {
                                                        handleAddFuncaoAdm(e.target.value);
                                                    }
                                                }}
                                                className="flex-1 bg-slate-50 hover:bg-slate-100/80 border border-slate-200 text-slate-700 text-xs font-bold rounded-lg px-2.5 py-1.5 outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer transition-colors"
                                            >
                                                <option value="">+ Adicionar Função Administrativa...</option>
                                                <option value="MUSICO" className="font-black text-purple-600">🎵 MÚSICO (Repertório & Louvor)</option>
                                                <option disabled className="text-slate-300">──────────</option>
                                                <option value="PASTOR PRESIDENTE">PASTOR PRESIDENTE</option>
                                                <option value="PASTOR AUXILIAR">PASTOR AUXILIAR</option>
                                                <option value="COORDENADOR">COORDENADOR</option>
                                                <option value="SUPERINTENDENTE">SUPERINTENDENTE</option>
                                                <option value="SECRETARIO">SECRETÁRIO</option>
                                                <option value="TESOUREIRO">TESOUREIRO</option>
                                                <option value="CONTADOR">CONTADOR</option>
                                                <option value="ADMINISTRADOR">ADMINISTRADOR</option>
                                                <option value="ADVOGADO">ADVOGADO</option>
                                                <option value="AUXILIAR">AUXILIAR</option>
                                                <option value="LIDER DE DEPARTAMENTO">LÍDER DE DEPARTAMENTO</option>
                                                <option value="PROFESSOR">PROFESSOR</option>
                                                <option value="LOUVOR">LOUVOR</option>
                                                <option value="CANTO">CANTO / VOCAL</option>
                                                <option value="SOM">OPERADOR DE SOM</option>
                                                <option value="MIDIA">MÍDIA & TRANSMISSÃO</option>
                                                <option value="INFANTIL">MINISTÉRIO INFANTIL</option>
                                                <option value="RECEPCAO">RECEPÇÃO</option>
                                                <option value="PORTARIA">PORTARIA</option>
                                                <option value="DIACONATO">DIACONATO</option>
                                                <option value="ZELEADOR">ZELADORIA</option>
                                                <option value="SEGURANCA">SEGURANÇA</option>
                                            </select>

                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const custom = window.prompt('Digite o nome da função administrativa personalizada:');
                                                    if (custom && custom.trim()) {
                                                        handleAddFuncaoAdm(custom.trim());
                                                    }
                                                }}
                                                className="px-2 py-1.5 text-[11px] font-bold text-slate-500 hover:text-indigo-600 bg-slate-100 hover:bg-indigo-50 rounded-lg border border-slate-200 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                                                title="Digitar outra função personalizada"
                                            >
                                                + Outra
                                            </button>
                                        </div>
                                    </div>
                                </div>
                                <FormInput label="Nº Carteirinha" value={data.numero_registro} onChange={v=>setData({...data, numero_registro:v})} />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <FormSelect label="Status de Atividade" value={data.status} onChange={v=>setData({...data, status:v})} options={['Ativo', 'Inativo']} />
                                <FormInput label="Data de Batismo" type="date" value={data.data_batismo} onChange={v=>setData({...data, data_batismo:v})} />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <FormInput label="Data de Admissão" type="date" value={data.data_admissao} onChange={v=>setData({...data, data_admissao:v})} />
                                <div />
                            </div>

                            {/* Procedencia, Historico & Funcoes do Membro */}
                            <div className="mt-6 pt-6 border-t border-indigo-100 space-y-4">
                                <h5 className="text-[11px] font-black text-indigo-600 uppercase tracking-wider">Procedência, Histórico & Funções Anteriores</h5>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <FormSelect 
                                        label="Procedência do Membro" 
                                        value={data.procedencia || 'novo'} 
                                        onChange={v => setData({...data, procedencia: v})} 
                                        options={[
                                            { label: 'Novo Convertido / Decisão', value: 'novo' },
                                            { label: 'Veio de outra Congregação', value: 'outra_congregacao' },
                                            { label: 'Veio de outra Igreja (Por Carta)', value: 'outra_igreja' }
                                        ]} 
                                    />
                                    <FormInput 
                                        label="Função Eclesiástica Exercida" 
                                        value={data.funcao_eclesiastica_exercida} 
                                        onChange={v => setData({...data, funcao_eclesiastica_exercida: v})} 
                                        placeholder="Ex: Obreiro, Diácono da Casa..." 
                                    />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <FormInput 
                                        label="Desempenhava Função Administrativa?" 
                                        value={data.funcoes_administrativas_exercidas} 
                                        onChange={v => setData({...data, funcoes_administrativas_exercidas: v})} 
                                        placeholder="Ex: Secretário, Tesoureiro..." 
                                    />
                                    <FormInput 
                                        label="Participava de algum Ministério?" 
                                        value={data.ministerios_anteriores} 
                                        onChange={v => setData({...data, ministerios_anteriores: v})} 
                                        placeholder="Ex: Louvor, Infantil, Jovens..." 
                                    />
                                </div>

                                {data.procedencia === 'outra_igreja' && (
                                    <div className="p-4 bg-indigo-50/70 rounded-xl border border-indigo-100 space-y-4 animate-entrance">
                                        <p className="text-[10px] font-black text-indigo-700 uppercase tracking-widest flex items-center gap-1.5">
                                            <Building2 size={14} /> Igreja de Origem & Recomendação
                                        </p>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <FormInput 
                                                label="Nome da Igreja de Origem" 
                                                value={data.igreja_origem} 
                                                onChange={v => setData({...data, igreja_origem: v})} 
                                                required 
                                                placeholder="Ex: Assembleia de Deus Central" 
                                            />
                                            <FormInput 
                                                label="Pastor Presidente" 
                                                value={data.pastor_origem_presidente} 
                                                onChange={v => setData({...data, pastor_origem_presidente: v})} 
                                                required 
                                                placeholder="Ex: Pr. Geraldo de Souza" 
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider ml-1">Anexar Carta de Recomendação</label>
                                            <div className="flex items-center flex-wrap gap-3">
                                                <label className="cursor-pointer bg-white hover:bg-slate-50 border border-slate-200 px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 inline-flex items-center gap-2 shadow-xs transition-colors">
                                                    <Paperclip size={14} /> {data.carta_recomendacao ? 'Substituir Documento' : 'Escolher Arquivo'}
                                                    <input type="file" className="hidden" accept="image/*,application/pdf" onChange={(e) => handleFileUpload(e, 'carta_recomendacao')} />
                                                </label>
                                                {data.carta_recomendacao ? (
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-[11px] text-indigo-600 font-bold bg-indigo-100/70 px-2.5 py-1.5 rounded-lg flex items-center gap-1.5">
                                                            <CheckCircle size={14} className="text-emerald-500" /> Carta Anexada
                                                        </span>
                                                        <button 
                                                            type="button" 
                                                            onClick={() => setData({...data, carta_recomendacao: null})} 
                                                            className="text-xs font-bold text-rose-500 hover:text-rose-600 px-2 py-1 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors cursor-pointer"
                                                        >
                                                            Remover
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <span className="text-[11px] text-slate-400 font-medium italic">Nenhum arquivo anexado (Limite: 500KB)</span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                        </div>
                        ) : membroFormTab === 'crescimento' ? (
                            <div className="space-y-6 animate-entrance">
                                {/* Form para Registrar Crescimento */}
                                <div className="bg-gradient-to-br from-indigo-50/50 to-white p-5 rounded-2xl border border-indigo-100 shadow-sm space-y-4 text-left">
                                    <div className="flex justify-between items-center pb-2 border-b border-indigo-100">
                                        <h4 className="text-xs font-black text-indigo-700 uppercase tracking-widest flex items-center gap-1.5">
                                            <Award size={14} /> {editingHistId ? 'Editar Cerimônia' : 'Registrar Nova Cerimônia'}
                                        </h4>
                                        {editingHistId && (
                                            <button 
                                                type="button" 
                                                onClick={() => {
                                                    setEditingHistId(null);
                                                    setHistDate('');
                                                    setHistType('Consagração');
                                                    setHistTargetCargo('');
                                                    setHistResponsible('');
                                                    setHistAta('');
                                                }} 
                                                className="text-[10px] font-bold text-rose-500 hover:bg-rose-50 px-2 py-1 rounded transition-colors cursor-pointer"
                                            >
                                                Cancelar Edição
                                            </button>
                                        )}
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <FormInput 
                                            label="Data da Cerimônia" 
                                            type="date" 
                                            value={histDate} 
                                            onChange={v => setHistDate(v)} 
                                            required 
                                        />
                                        <FormSelect 
                                            label="Tipo de Cerimônia" 
                                            value={histType} 
                                            onChange={v => setHistType(v)} 
                                            options={['Batismo em Águas', 'Consagração', 'Ordenação', 'Separação de cargos eclesiais', 'Outro']} 
                                            required 
                                        />
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <FormInput 
                                            label="Responsável (Quem Realizou)" 
                                            value={histResponsible} 
                                            onChange={v => setHistResponsible(v)} 
                                            required 
                                            placeholder="Ex: Pr. Geraldo de Souza" 
                                        />
                                        <FormInput 
                                            label="Nº da Ata da Assembleia" 
                                            value={histAta} 
                                            onChange={v => setHistAta(v)} 
                                            required 
                                            placeholder="Ex: Ata 142/2026" 
                                        />
                                    </div>
                                    <div className="grid grid-cols-1 gap-4">
                                        <FormInput 
                                            label="Cargo Alvo / Detalhes (Opcional)" 
                                            value={histTargetCargo} 
                                            onChange={v => setHistTargetCargo(v)} 
                                            placeholder="Ex: Auxiliar, Diácono, Presbítero, etc." 
                                        />
                                    </div>
                                    <div className="flex justify-end pt-2">
                                        <button 
                                            type="button" 
                                            onClick={handleAddOrUpdateHistory} 
                                            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black shadow-md shadow-indigo-100 transition-all flex items-center gap-1.5 cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
                                        >
                                            {editingHistId ? (
                                                <><Check size={14} /> Atualizar Registro</>
                                            ) : (
                                                <><Plus size={14} /> Adicionar ao Histórico</>
                                            )}
                                        </button>
                                    </div>
                                </div>

                                {/* Listagem de Crescimento Eclesiástico */}
                                <div className="space-y-3 text-left">
                                    <h4 className="text-xs font-black text-slate-500 uppercase tracking-widest px-1">Histórico de Crescimento Eclesiástico</h4>
                                    <div className="space-y-2 max-h-[300px] overflow-y-auto custom-scrollbar pr-1">
                                        {Array.isArray(data.crescimento_eclesiastico) && data.crescimento_eclesiastico.length > 0 ? (
                                            data.crescimento_eclesiastico.map((record, index) => {
                                                const getCeremonyBadgeClass = (tipo) => {
                                                    const t = String(tipo).toLowerCase();
                                                    if (t.includes('batismo')) return 'bg-blue-50 text-blue-600 border-blue-100';
                                                    if (t.includes('consagra')) return 'bg-emerald-50 text-emerald-600 border-emerald-100';
                                                    if (t.includes('ordena')) return 'bg-purple-50 text-purple-600 border-purple-100';
                                                    if (t.includes('separa')) return 'bg-amber-50 text-amber-600 border-amber-100';
                                                    return 'bg-slate-50 text-slate-600 border-slate-150';
                                                };
                                                return (
                                                    <div 
                                                        key={record.id || index} 
                                                        className="flex items-center justify-between p-4 bg-white border border-slate-150 rounded-2xl shadow-sm hover:border-slate-300 transition-colors"
                                                    >
                                                        <div className="text-left space-y-1">
                                                            <div className="flex items-center gap-2 flex-wrap">
                                                                <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 border rounded-md ${getCeremonyBadgeClass(record.tipo)}`}>
                                                                    {record.tipo}
                                                                </span>
                                                                <span className="text-xs font-black text-slate-700">
                                                                    {formatDateLocal(record.data)}
                                                                </span>
                                                                {record.cargo_alvo && (
                                                                    <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50/50 border border-indigo-100/50 px-1.5 py-0.5 rounded uppercase">
                                                                        Cargo: {record.cargo_alvo}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <p className="text-xs text-slate-600 font-medium">
                                                                Realizado por: <strong className="text-slate-800 uppercase">{record.responsavel}</strong>
                                                            </p>
                                                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                                                                Ata da Assembleia: {record.ata}
                                                            </p>
                                                        </div>
                                                        <div className="flex gap-2">
                                                            <button 
                                                                type="button" 
                                                                onClick={() => handleEditHistory(record)} 
                                                                className="p-2 text-indigo-500 hover:bg-indigo-50 hover:text-indigo-700 rounded-xl transition-colors border border-indigo-100 bg-white cursor-pointer" 
                                                                title="Editar"
                                                            >
                                                                <Edit size={14}/>
                                                            </button>
                                                            <button 
                                                                type="button" 
                                                                onClick={() => handleDeleteHistory(record.id)} 
                                                                className="p-2 text-rose-500 hover:bg-rose-50 hover:text-rose-700 rounded-xl transition-colors border border-rose-100 bg-white cursor-pointer" 
                                                                title="Excluir"
                                                            >
                                                                <Trash2 size={14}/>
                                                            </button>
                                                        </div>
                                                    </div>
                                                );
                                            })
                                        ) : (
                                            <div className="text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                                                <TrendingUp className="mx-auto text-slate-300 mb-2 animate-pulse" size={32} />
                                                <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">Nenhum registro de crescimento</p>
                                                <p className="text-[10px] text-slate-400 mt-1">Preencha o formulário acima para registrar cerimônias, batismos ou consagrações.</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-6 animate-entrance">
                                <Suspense fallback={<div className="p-8 text-center"><Loader2 className="animate-spin text-indigo-600 mx-auto" size={28} /></div>}><ProntuarioMinisterial initialMembroId={data.id} /></Suspense>
                            </div>
                        )}
                    </div>
                 );
             }
             case 'usuario':
                 const gruposPermissoes = [
                     { 
                         titulo: "Administrativo & Cadastros", 
                         opcoes: [ 
                             { id: 'access_membros', label: 'Gestão de Membros (Rol & Fichas)' }, 
                             { id: 'access_acessos_portal', label: 'Acessos do Portal de Membros' }, 
                             { id: 'access_visitantes', label: 'CRM de Visitantes & Consolidação' }, 
                             { id: 'access_igreja', label: 'Matriz, Filiais & Contas Bancárias' }, 
                             { id: 'access_patrimonio', label: 'Gestão de Patrimônio & Inventário' }, 
                             { id: 'access_frotas', label: 'Controle de Frotas & Veículos' }, 
                             { id: 'access_loja_virtual', label: 'Loja Virtual Eclesiástica & Retaguarda DAV' }, 
                             { id: 'access_celulas', label: 'Células e Pequenos Grupos' }, 
                             { id: 'access_ministerios', label: 'Ministérios & Departamentos Gerais' } 
                         ] 
                     },
                     { 
                         titulo: "Ministérios Específicos & Cuidado", 
                         opcoes: [ 
                             { id: 'access_ministerio_louvor', label: 'Ministério de Louvor (Músicas & Escalas)' }, 
                             { id: 'access_ministerio_midia', label: 'Ministério de Mídia (Equipamentos & Escalas)' }, 
                             { id: 'access_ministerio_familia', label: 'Ministério da Família & Aconselhamento' }, 
                             { id: 'access_salinha_kids', label: 'Salinha Kids & Berçário (Check-In)' }, 
                             { id: 'access_missoes', label: 'Departamento de Missões & Projetos' } 
                         ] 
                     },
                     { 
                         titulo: "Financeiro, RH & Tesouraria", 
                         opcoes: [ 
                             { id: 'access_fin_entradas', label: 'Receitas (Dízimos & Ofertas)' }, 
                             { id: 'access_fin_saidas', label: 'Despesas (Saídas & Pagamentos)' }, 
                             { id: 'access_fin_analise', label: 'DRE Gerencial & Balancetes' }, 
                             { id: 'access_fin_conciliacao', label: 'Conciliação Bancária & DDA Boletos' }, 
                             { id: 'access_fin_carnes', label: 'Gestão de Carnês & Campanhas' }, 
                             { id: 'access_fin_cadastros', label: 'Fornecedores & Centros de Custo' }, 
                             { id: 'access_dp_contabilidade', label: 'Recursos Humanos (RH) & D.P.' } 
                         ] 
                     },
                     { 
                         titulo: "Secretaria, Relatórios & Ensino", 
                         opcoes: [ 
                             { id: 'access_sec_agenda', label: 'Secretaria & Agenda de Tarefas' }, 
                             { id: 'access_sec_livro_atas', label: 'Livro Oficial de Atas' }, 
                             { id: 'access_sec_certificados', label: 'Emissão de Certificados' }, 
                             { id: 'access_carteirinha_studio', label: 'Estúdio de Carteirinhas' }, 
                             { id: 'access_credencial_lote', label: 'Credenciais em Lote' }, 
                             { id: 'access_sec_relatorios', label: 'Central de Relatórios Oficiais (PDF)' }, 
                             { id: 'access_ebd', label: 'Gestão EBD (Turmas & Chamadas)' }, 
                             { id: 'access_gestao_cursos', label: 'Capacitações EAD (Cursos Online)' }, 
                             { id: 'access_teologia', label: 'Estudo de Teologia Básico GIPP & Formação' }, 
                             { id: 'access_ebooks_teologia', label: 'E-books & Apostilas Teológicas (CGADB/CPAD)' }, 
                             { id: 'access_biblia', label: 'Bíblia de Estudos & Comentários' } 
                         ] 
                     },
                     { 
                         titulo: "Comunicação, Escritório & IA Pastoral", 
                         opcoes: [ 
                             { id: 'access_midia', label: 'Estúdio de Artes & Mídia' }, 
                             { id: 'access_docs_editor', label: 'GIPP DOCs (Editor de Documentos)' }, 
                             { id: 'access_sheets_editor', label: 'GIPP Planilhas (Editor de Tabelas)' }, 
                             { id: 'access_boletim', label: 'Gestão do Boletim Digital' }, 
                             { id: 'access_email', label: 'Webmail Direto (Caixa de Entrada)' }, 
                             { id: 'access_ia', label: 'Assistente Pastoral IA & Sermões' }, 
                             { id: 'access_interativo', label: 'Módulo Interativo & Gamificação' } 
                         ] 
                     },
                     { 
                         titulo: "Configurações Globais, Proteção & Governança", 
                         opcoes: [ 
                             { id: 'access_config_sistema', label: 'Configurações Gerais do Sistema' }, 
                             { id: 'access_config_visual', label: 'Personalização Visual & Temas' }, 
                             { id: 'access_config_backup', label: 'Backup Geral de Dados (Local/Nuvem)' }, 
                             { id: 'access_permissoes_planos', label: 'Permissões de Planos SaaS' }, 
                             { id: 'access_auditoria', label: 'Auditoria & Logs de Segurança' }, 
                             { id: 'access_auditoria_aparelhos', label: 'Auditoria de Aparelhos SaaS & Telemetria Real' }, 
                             { id: 'access_lixeira', label: 'Lixeira Virtual do Sistema' }, 
                             { id: 'access_manual', label: 'Manual do Usuário GIPP' }, 
                             { id: 'access_amparo_legal', label: 'Amparo Constitucional & Jurídico' }, 
                             { id: 'access_registro_software', label: 'Registro do Software & Licença' } 
                         ] 
                     }
                 ];
                 const togglePermissao = (permId) => { const atuais = data.permissoes || []; if (atuais.includes(permId)) { setData({ ...data, permissoes: atuais.filter(p => p !== permId) }); } else { setData({ ...data, permissoes: [...atuais, permId] }); } };
                 const toggleAllInGroup = (opcoes) => { const atuais = data.permissoes || []; const todosIds = opcoes.map(o => o.id); const todosPresentes = todosIds.every(id => atuais.includes(id)); if (todosPresentes) { setData({ ...data, permissoes: atuais.filter(id => !todosIds.includes(id)) }); } else { const novos = [...new Set([...atuais, ...todosIds])]; setData({ ...data, permissoes: novos }); } };

                 return (
                     <div className="space-y-4">
                        <div className="grid grid-cols-1 gap-4">
                            <FormInput label="Nome" value={data.nome} onChange={v=>setData({...data, nome:v})} required/>
                            <FormInput label="Usuário (Login)" preserveCase value={data.usuario} onChange={v=>setData({...data, usuario:v})} required/>
                            <FormInput label="Senha" type="password" value={data.senha} onChange={v=>setData({...data, senha:v})} required/>
                            {isMaster && <FormSelect label="Congregação / Filial" value={data.congregacao_id || 'sede'} onChange={v=>setData({...data, congregacao_id:v})} options={[{label: 'Sede Principal (Matriz)', value: 'sede'}, ...db.congregacoes.map(c=>({label: c.nome, value: c.id}))]} />}
                            <FormSelect label="Nível de Acesso" value={data.nivel} onChange={v=>setData({...data, nivel:v})} options={[{label:'Master (Acesso Total)', value:'master'}, {label:'Restrito (Personalizado)', value:'restrito'}]} />
                        </div>
                        {data.nivel === 'restrito' && (
                            <div className="space-y-4 animate-entrance">
                                <div className="bg-indigo-50 p-4 rounded-xl border border-indigo-100 mb-2"><p className="text-xs font-bold text-indigo-700 flex items-center gap-2"><Lock size={14}/> Selecione os módulos que este usuário poderá acessar:</p></div>
                                {gruposPermissoes.map((grupo, idx) => (
                                    <div key={idx} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                                        <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100"><h4 className="text-xs font-black text-slate-500 uppercase tracking-widest">{grupo.titulo}</h4><button onClick={(e) => { e.preventDefault(); toggleAllInGroup(grupo.opcoes); }} className="text-[10px] font-bold text-indigo-600 hover:bg-indigo-50 px-2 py-1 rounded transition-colors">Selecionar Tudo</button></div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            {grupo.opcoes.map(perm => (
                                                <label key={perm.id} className={`flex items-center gap-3 p-3 border rounded-xl cursor-pointer transition-all ${data.permissoes?.includes(perm.id) ? 'bg-indigo-50 border-indigo-200 shadow-sm' : 'bg-white border-slate-200 hover:border-slate-300'}`}>
                                                    <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors shrink-0 ${data.permissoes?.includes(perm.id) ? 'bg-indigo-500 border-indigo-500 text-white' : 'border-slate-300 bg-white'}`}>{data.permissoes?.includes(perm.id) && <Check size={12} strokeWidth={4}/>}</div>
                                                    <input type="checkbox" className="hidden" checked={data.permissoes?.includes(perm.id) || false} onChange={() => togglePermissao(perm.id)} />
                                                    <span className={`text-sm font-medium ${data.permissoes?.includes(perm.id) ? 'text-indigo-900' : 'text-slate-600'}`}>{perm.label}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                     </div>
                 );
             case 'celula':
                 return (
                     <div className="grid grid-cols-1 gap-4">
                        <FormInput label="Nome da Célula / Grupo" value={data.nome} onChange={v=>setData({...data, nome:v})} required/>
                        <div className="grid grid-cols-2 gap-4">
                            <FormSelect label="Líder Principal" value={data.lider1_id} onChange={v=>setData({...data, lider1_id:v})} options={db.membros.map(m=>({label: m.nome, value: m.id}))} required />
                            <FormSelect label="Líder Auxiliar (Opcional)" value={data.lider2_id} onChange={v=>setData({...data, lider2_id:v})} options={db.membros.map(m=>({label: m.nome, value: m.id}))} />
                        </div>
                        <FormInput label="Endereço / Local da Reunião" value={data.endereco} onChange={v=>setData({...data, endereco:v})} placeholder="Ex: Rua A, 123 - Casa do Irmão João" />
                        <FormInput label="Dia e Horário" value={data.horario} onChange={v=>setData({...data, horario:v})} placeholder="Ex: Toda Quinta-feira às 20:00" />
                     </div>
                 );
             case 'celula_membro':
                 return (
                     <div className="grid grid-cols-1 gap-4">
                        <FormSelect label="Selecione a Célula" value={data.celula_id} onChange={v=>setData({...data, celula_id:v})} options={db.celulas.map(c=>({label: c.nome, value: c.id}))} required />
                        <FormSelect label="Tipo de Integrante" value={data.tipo_integrante} onChange={v=>setData({...data, tipo_integrante:v})} options={[{label:'Membro Oficial', value:'membro'}, {label:'Visitante / Convidado', value:'visitante'}]} required />
                        {data.tipo_integrante === 'visitante' ? <FormSelect label="Selecione o Visitante" value={data.integrante_id} onChange={v=>setData({...data, integrante_id:v})} options={db.visitantes.map(v=>({label: v.nome, value: v.id}))} required /> : <FormSelect label="Selecione o Membro" value={data.integrante_id} onChange={v=>setData({...data, integrante_id:v})} options={db.membros.map(m=>({label: m.nome, value: m.id}))} required />}
                        <FormInput label="Função na Célula" value={data.funcao} onChange={v=>setData({...data, funcao:v})} placeholder="Ex: Anfitrião, Louvor, Participante" required/>
                     </div>
                 );
             case 'celula_evento':
                 return (
                     <div className="grid grid-cols-1 gap-4">
                        <FormSelect label="Célula Responsável" value={data.celula_id} onChange={v=>setData({...data, celula_id:v})} options={db.celulas.map(c=>({label: c.nome, value: c.id}))} required />
                        <FormInput label="Título da Programação/Tarefa" value={data.titulo} onChange={v=>setData({...data, titulo:v})} required placeholder="Ex: Culto Festivo, Evangelismo, Jantar..."/>
                        <div className="grid grid-cols-2 gap-4"><FormInput label="Data" type="date" value={data.data} onChange={v=>setData({...data, data:v})} required/><FormInput label="Horário" type="time" value={data.hora} onChange={v=>setData({...data, hora:v})}/></div>
                        <FormInput label="Mensagem WhatsApp (Opcional)" value={data.whatsapp_msg} onChange={v=>setData({...data, whatsapp_msg:v})} placeholder="Convite padrão para envio aos membros"/>
                     </div>
                 );
             case 'congregacao':
                 return (
                     <div className="grid grid-cols-1 gap-4">
                         <FormInput label="Nome da Congregação" value={data.nome} onChange={v=>setData({...data, nome:v})} required placeholder="Ex: Congregação Betel"/>
                         <FormSelect label="Dirigente / Pastor Local" value={data.dirigente_id} onChange={v=>setData({...data, dirigente_id:v})} options={db.membros.map(m=>({label: m.nome, value: m.id}))} />
                         <FormInput label="Endereço Completo" value={data.endereco} onChange={v=>setData({...data, endereco:v})} placeholder="Ex: Rua das Flores, 123 - Bairro" />
                         <div className="grid grid-cols-2 gap-4"><FormInput label="Data de Abertura" type="date" value={data.data_abertura} onChange={v=>setData({...data, data_abertura:v})} /><FormInput label="Telefone / Contato" value={data.telefone} onChange={v=>setData({...data, telefone:v})} /></div>
                     </div>
                 );
             case 'fornecedor':
                 return (
                     <div className="grid grid-cols-1 gap-4">
                         <FormInput label="Razão Social / Nome" value={data.nome} onChange={v=>setData({...data, nome:v})} required/>
                         <div className="grid grid-cols-2 gap-4"><FormInput label="CNPJ / CPF" value={data.cnpj} onChange={v=>setData({...data, cnpj:v})} /><FormSelect label="Status" value={data.status} onChange={v=>setData({...data, status:v})} options={['Ativo', 'Inativo']} /></div>
                         <FormInput label="Telefone" value={data.telefone} onChange={v=>setData({...data, telefone:v})} />
                         <FormInput label="E-mail" value={data.email} onChange={v=>setData({...data, email:v})} />
                     </div>
                 );
             case 'centro_custo':
                 return (
                     <div className="grid grid-cols-1 gap-4">
                         <FormInput label="Nome do Centro de Custo" value={data.nome} onChange={v=>setData({...data, nome:v})} required/>
                         <FormInput label="Responsável" value={data.responsavel} onChange={v=>setData({...data, responsavel:v})} />
                     </div>
                 );
             case 'solicitacao_doc':
                 return (
                    <div className="grid grid-cols-1 gap-4">
                        <FormSelect label="Membro Solicitante" value={data.membro_id} onChange={v=>setData({...data, membro_id:v, nome: db.membros.find(m=>m.id===v)?.nome})} options={db.membros.map(m=>({label:m.nome, value:m.id}))} />
                        <FormSelect label="Tipo de Documento" value={data.tipo} onChange={v=>setData({...data, tipo:v})} options={['Carta de Recomendação', 'Declaração de Membro', 'Histórico', 'Outro']}/>
                        <FormInput label="Observações" value={data.obs} onChange={v=>setData({...data, obs:v})}/>
                        <FormSelect label="Status" value={data.status} onChange={v=>setData({...data, status:v})} options={['Pendente', 'Pronto', 'Entregue']}/>
                    </div>
                );
            case 'patrimonio':
                return (
                    <div className="grid grid-cols-1 gap-4">
                        <FormInput label="Nome / Descrição do Bem" value={data.nome} onChange={v=>setData({...data, nome:v})} required placeholder="Ex: Mesa de Som Yamaha, Ar Condicionado..."/>
                        <div className="grid grid-cols-2 gap-4"><FormInput label="Nº de Tombo / Série" value={data.tombo} onChange={v=>setData({...data, tombo:v})} placeholder="Ex: PAT-001" /><FormInput label="Valor Estimado (R$)" type="number" step="0.01" value={data.valor} onChange={v=>setData({...data, valor:parseFloat(v)})} /></div>
                        <div className="grid grid-cols-2 gap-4"><FormSelect label="Categoria" value={data.categoria} onChange={v=>setData({...data, categoria:v})} options={['Eletrônicos', 'Instrumentos Musicais', 'Móveis', 'Veículos', 'Imóveis', 'Outros']} required /><FormSelect label="Estado de Conservação" value={data.estado} onChange={v=>setData({...data, estado:v})} options={['Novo', 'Bom', 'Regular', 'Ruim', 'Em Manutenção', 'Baixado']} required /></div>
                        <div className="grid grid-cols-2 gap-4"><FormInput label="Data de Aquisição" type="date" value={data.data_aquisicao} onChange={v=>setData({...data, data_aquisicao:v})} /><FormInput label="Localização / Departamento" value={data.localizacao} onChange={v=>setData({...data, localizacao:v})} placeholder="Ex: Altar, Secretaria..." /></div>
                        {renderComprovanteUpload()}
                    </div>
                );
            case 'ebd_turma':
                return (
                    <div className="grid grid-cols-1 gap-4">
                        <FormInput label="Nome da Turma" value={data.nome} onChange={v=>setData({...data, nome:v})} required/>
                        <FormInput label="Sala / Local" value={data.sala} onChange={v=>setData({...data, sala:v})} />
                        <FormSelect label="Professor 1" value={data.prof1_id} onChange={v=>setData({...data, prof1_id:v})} options={db.membros.map(m=>({label:m.nome, value:m.id}))} />
                        <FormSelect label="Professor 2" value={data.prof2_id} onChange={v=>setData({...data, prof2_id:v})} options={db.membros.map(m=>({label:m.nome, value:m.id}))} />
                        <FormSelect label="Professor 3" value={data.prof3_id} onChange={v=>setData({...data, prof3_id:v})} options={db.membros.map(m=>({label:m.nome, value:m.id}))} />
                    </div>
                );
            case 'ebd_aluno':
                return (
                    <div className="grid grid-cols-1 gap-4">
                        <FormSelect label="Selecione o Membro (Aluno)" value={data.membro_id || ''} onChange={v => setData({...data, membro_id: v, nome: db.membros.find(m => m.id === v)?.nome || ''})} options={db.membros.map(m => ({label: m.nome, value: m.id}))} />
                        <FormSelect label="Turma" value={data.turma_id} onChange={v=>setData({...data, turma_id:v})} options={db.ebd.turmas.map(t=>({label:t.nome, value:t.id}))} required/>
                    </div>
                );
            case 'ebd_licao': {
                const rawCombined = String(data.licao_numero || '').trim();
                const matchCombined = rawCombined.match(/^(?:LI[CÇ][AÃ]O\s*)?(\d{1,2})(?:\s*[-–:]\s*(.*))?$/i);
                const resolvedNumeroLicao = data.numero_licao || (matchCombined ? matchCombined[1] : '1');
                const resolvedTituloLicao = data.titulo_licao !== undefined
                    ? data.titulo_licao
                    : (data.tema || (matchCombined && matchCombined[2] ? matchCombined[2] : ''));

                const syncEbdLessonFields = (patch: Record<string, any>) => {
                    const nextNum = patch.numero_licao !== undefined ? patch.numero_licao : resolvedNumeroLicao;
                    const nextTitle = patch.titulo_licao !== undefined ? patch.titulo_licao : resolvedTituloLicao;
                    const formattedCombined = nextTitle && String(nextTitle).trim()
                        ? `Lição ${nextNum} - ${String(nextTitle).trim()}`
                        : `Lição ${nextNum}`;
                    setData({
                        ...data,
                        ...patch,
                        numero_licao: String(nextNum),
                        titulo_licao: nextTitle,
                        tema: nextTitle,
                        licao_numero: formattedCombined
                    });
                };

                const handleSearchEbdCoverOnline = async (directUrl?: string) => {
                    const revQuery = String(data.revista || '').trim();
                    const subQuery = String(data.subtitulo || '').trim();
                    const titQuery = String(resolvedTituloLicao || '').trim();
                    if (!directUrl && !revQuery && !titQuery) {
                        addToast("Informe o Título da Revista ou o Título da Lição para buscar e armazenar a capa de escolabiblicadominical.org no IndexedDB.", "warning");
                        return;
                    }
                    setLoadingEbdCoverOnline(true);
                    try {
                        const cachedCover = await fetchAndCacheEbdCoverFromEscolaBiblica({
                            revista: revQuery || titQuery,
                            subtitulo: subQuery,
                            trimestre: data.trimestre || '1º Trimestre 2026',
                            licaoNum: String(resolvedNumeroLicao),
                            tituloLicao: titQuery,
                            editora: data.editora || 'CPAD',
                            autor: data.autor || '',
                            directImageUrl: directUrl || '',
                            licaoId: data.id || undefined
                        });

                        if (cachedCover && cachedCover.base64Data) {
                            setData((prev: any) => ({
                                ...prev,
                                capa: cachedCover.base64Data,
                                capa_cache_key: cachedCover.cacheKey,
                                capa_fonte_url: cachedCover.originalUrl || 'https://escolabiblicadominical.org'
                            }));
                            setEbdCoverCachedKey(cachedCover.cacheKey);
                            if (cachedCover.candidates && cachedCover.candidates.length > 0) {
                                setEbdCoverCandidates(cachedCover.candidates);
                            }
                            addToast("Capa da revista encontrada em escolabiblicadominical.org, baixada e armazenada no cache IndexedDB do GIPP!", "success");
                        } else {
                            addToast("Não foi possível baixar a capa automaticamente. Verifique o título ou importe do computador.", "warning");
                        }
                    } catch (err) {
                        console.warn("[EBD Cover Online IndexedDB]", err);
                        addToast("Erro ao buscar e armazenar capa no IndexedDB.", "warning");
                    } finally {
                        setLoadingEbdCoverOnline(false);
                    }
                };

                const handleSearchEbdLessonMetadataOnline = async () => {
                    const revQuery = String(data.revista || '').trim();
                    const subQuery = String(data.subtitulo || '').trim();
                    const titQuery = String(resolvedTituloLicao || '').trim();
                    if (!revQuery && !titQuery) {
                        addToast("Informe ao menos o Título da Revista ou o Título da Lição para buscar os dados online.", "warning");
                        return;
                    }
                    setLoadingEbdOnline(true);
                    try {
                        const turmaNome = db.ebd?.turmas?.find((t: any) => t.id === data.turma_id)?.nome || 'Adultos';
                        const [res, coverCacheRes] = await Promise.all([
                            fetch('/api/ebd/pesquisar-revista', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                    revista: revQuery || titQuery,
                                    temaCentral: subQuery,
                                    licaoNum: resolvedNumeroLicao,
                                    tituloLicao: titQuery,
                                    editora: data.editora || 'CPAD',
                                    autor: data.autor || '',
                                    trimestre: data.trimestre || '1º Trimestre 2026',
                                    publico: turmaNome
                                })
                            }),
                            fetchAndCacheEbdCoverFromEscolaBiblica({
                                revista: revQuery || titQuery,
                                subtitulo: subQuery,
                                trimestre: data.trimestre || '1º Trimestre 2026',
                                licaoNum: String(resolvedNumeroLicao),
                                tituloLicao: titQuery,
                                editora: data.editora || 'CPAD',
                                autor: data.autor || '',
                                licaoId: data.id || undefined
                            })
                        ]);

                        if (coverCacheRes?.candidates && coverCacheRes.candidates.length > 0) {
                            setEbdCoverCandidates(coverCacheRes.candidates);
                        }
                        if (coverCacheRes?.cacheKey) {
                            setEbdCoverCachedKey(coverCacheRes.cacheKey);
                        }

                        if (res.ok) {
                            const json = await res.json();
                            const mag = json?.primaryMagazine;
                            if (mag) {
                                const numInt = parseInt(String(resolvedNumeroLicao), 10) || 1;
                                const matchedLesson = Array.isArray(mag.licoes)
                                    ? (mag.licoes.find((l: any) => Number(l.num) === numInt) || mag.licoes[0])
                                    : null;
                                const nextTitle = titQuery || matchedLesson?.titulo || '';
                                const formattedCombined = nextTitle
                                    ? `Lição ${resolvedNumeroLicao} - ${nextTitle}`
                                    : `Lição ${resolvedNumeroLicao}`;

                                const downloadedCover = coverCacheRes?.base64Data || mag.capa || null;

                                setData((prev: any) => ({
                                    ...prev,
                                    revista: prev.revista || mag.titulo || '',
                                    subtitulo: prev.subtitulo || mag.subtitulo || '',
                                    editora: prev.editora || mag.editora || 'CPAD',
                                    autor: prev.autor || mag.comentarista || '',
                                    trimestre: prev.trimestre || mag.trimestre || '1º Trimestre 2026',
                                    numero_licao: String(resolvedNumeroLicao),
                                    titulo_licao: nextTitle,
                                    tema: nextTitle,
                                    licao_numero: formattedCombined,
                                    leitura_biblica: prev.leitura_biblica || matchedLesson?.leitura || '',
                                    texto_aureo: prev.texto_aureo || matchedLesson?.aureo || '',
                                    verdade_pratica: prev.verdade_pratica || matchedLesson?.verdade || '',
                                    capa: downloadedCover || prev.capa || null,
                                    capa_cache_key: coverCacheRes?.cacheKey || prev.capa_cache_key || ''
                                }));
                                addToast("Dados da revista, subsídios e capa baixada de escolabiblicadominical.org armazenados no IndexedDB do GIPP!", "success");
                            } else {
                                addToast("Nenhuma correspondência online encontrada. Você pode preencher manualmente ou importar a capa do computador.", "info");
                            }
                        } else {
                            addToast("Não foi possível consultar o catálogo online no momento.", "warning");
                        }
                    } catch (err) {
                        console.warn("[EBD Lookup Online]", err);
                        addToast("Erro ao buscar dados online. Verifique sua conexão ou importe a capa do computador.", "warning");
                    } finally {
                        setLoadingEbdOnline(false);
                    }
                };

                return (
                    <div className="space-y-4 max-h-[72vh] overflow-y-auto pr-1.5 custom-scrollbar text-left">
                        {/* BLOCO 1: DADOS EDITORIAIS DA REVISTA, TRIMESTRE & TURMA */}
                        <div className="bg-slate-50/80 p-4 rounded-2xl border border-slate-200/90 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/70">
                                <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-2">
                                    <BookOpen size={15} className="text-emerald-600" /> 1. Dados da Revista, Trimestre & Turma
                                </h4>
                                <div className="flex flex-wrap items-center gap-2">
                                    <a
                                        href="https://escolabiblicadominical.org"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1 transition"
                                        title="Abrir site oficial https://escolabiblicadominical.org"
                                    >
                                        <Globe size={12} className="text-amber-700" />
                                        <span>escolabiblicadominical.org</span>
                                    </a>
                                    <button
                                        type="button"
                                        onClick={handleSearchEbdLessonMetadataOnline}
                                        disabled={loadingEbdOnline}
                                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                                    >
                                        {loadingEbdOnline ? <Loader2 size={13} className="animate-spin" /> : <Globe size={13} />}
                                        {loadingEbdOnline ? 'Buscando Online...' : 'Buscar Dados & Capa Online'}
                                    </button>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <FormInput
                                    label="Título da Revista / Tema Central"
                                    value={data.revista || ''}
                                    onChange={v => setData({ ...data, revista: v })}
                                    required
                                    placeholder="Ex: O ESPÍRITO SANTO E OS DONS ESPIRITUAIS"
                                    className="!mb-0"
                                />
                                <FormInput
                                    label="Subtítulo da Revista"
                                    value={data.subtitulo || ''}
                                    onChange={v => setData({ ...data, subtitulo: v })}
                                    placeholder="Ex: A PROMESSA, O PODER E A ATUALIDADE DO PENTECOSTES"
                                    className="!mb-0"
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                <FormSelect
                                    label="Trimestre"
                                    value={data.trimestre || '1º Trimestre 2026'}
                                    onChange={v => setData({ ...data, trimestre: v })}
                                    options={[
                                        '1º Trimestre 2026',
                                        '2º Trimestre 2026',
                                        '3º Trimestre 2026',
                                        '4º Trimestre 2026',
                                        '1º Trimestre 2025',
                                        '2º Trimestre 2025',
                                        '3º Trimestre 2025',
                                        '4º Trimestre 2025',
                                        'Currículo Anual / Especial'
                                    ]}
                                    required
                                    className="!mb-0"
                                />
                                <FormSelect
                                    label="Turma / Classe EBD"
                                    value={data.turma_id || ''}
                                    onChange={v => setData({ ...data, turma_id: v })}
                                    options={db.ebd.turmas.map(t => ({ label: t.nome, value: t.id }))}
                                    required
                                    className="!mb-0"
                                />
                                <FormSelect
                                    label="Editora / Fonte de Dados"
                                    value={data.editora || 'CPAD'}
                                    onChange={v => setData({ ...data, editora: v })}
                                    options={[
                                        { label: 'CPAD + escolabiblicadominical.org', value: 'CPAD' },
                                        { label: 'escolabiblicadominical.org (Portal EBD)', value: 'escolabiblicadominical.org / CPAD' },
                                        { label: 'Editora Betel', value: 'Editora Betel' },
                                        { label: 'Editora Central Gospel', value: 'Central Gospel' },
                                        { label: 'Editora Cristã Evangélica', value: 'Cristã Evangélica' },
                                        { label: 'Currículo Próprio / Outra', value: 'Currículo Próprio' }
                                    ]}
                                    required
                                    className="!mb-0"
                                />
                            </div>

                            <FormInput
                                label="Autor / Comentarista da Revista (Opcional)"
                                value={data.autor || ''}
                                onChange={v => setData({ ...data, autor: v })}
                                placeholder="Ex: PR. ELIENAI CABRAL, PR. ESEQUIAS SOARES, PR. JOSÉ GONÇALVES..."
                                className="!mb-0"
                            />
                        </div>

                        {/* BLOCO 2: DADOS DA LIÇÃO, DATA E SUBSÍDIOS DE ESTUDO */}
                        <div className="bg-slate-50/80 p-4 rounded-2xl border border-slate-200/90 space-y-3">
                            <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider pb-2 border-b border-slate-200/70 flex items-center gap-2">
                                <BookOpenText size={15} className="text-indigo-600" /> 2. Identificação da Lição, Data & Subsídios Bíblicos
                            </h4>

                            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                                <div className="md:col-span-4">
                                    <FormSelect
                                        label="Número da Lição"
                                        value={String(resolvedNumeroLicao)}
                                        onChange={v => syncEbdLessonFields({ numero_licao: v })}
                                        options={Array.from({ length: 14 }, (_, i) => ({
                                            label: `Lição ${i + 1}`,
                                            value: String(i + 1)
                                        }))}
                                        required
                                        className="!mb-0"
                                    />
                                </div>
                                <div className="md:col-span-8">
                                    <FormInput
                                        label="Título da Lição"
                                        type="text"
                                        value={resolvedTituloLicao}
                                        onChange={v => syncEbdLessonFields({ titulo_licao: v })}
                                        required
                                        placeholder="Ex: A CRIAÇÃO DOS CÉUS E DA TERRA"
                                        className="!mb-0"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <FormInput
                                    label="Data da Lição (Aula)"
                                    type="date"
                                    value={data.data || ''}
                                    onChange={v => setData({ ...data, data: v })}
                                    required
                                    className="!mb-0"
                                />
                                <FormInput
                                    label="Qtd. Presentes na Aula"
                                    type="number"
                                    value={data.qtd_presentes ?? ''}
                                    onChange={v => setData({ ...data, qtd_presentes: v })}
                                    placeholder="Ex: 25"
                                    className="!mb-0"
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <FormInput
                                    label="Leitura Bíblica em Classe (Opcional)"
                                    type="text"
                                    value={data.leitura_biblica || ''}
                                    onChange={v => setData({ ...data, leitura_biblica: v })}
                                    placeholder="Ex: GÊNESIS 1:1-27; ATOS 2:1-13"
                                    className="!mb-0"
                                />
                                <FormInput
                                    label="Texto Áureo da Lição (Opcional)"
                                    type="text"
                                    value={data.texto_aureo || ''}
                                    onChange={v => setData({ ...data, texto_aureo: v })}
                                    placeholder="Ex: NO PRINCÍPIO CRIOU DEUS OS CÉUS E A TERRA (GN 1:1)"
                                    className="!mb-0"
                                />
                            </div>
                        </div>

                        {/* BLOCO 3: IMAGEM DA CAPA DA LIÇÃO / REVISTA (ONLINE VIA ESCOLABIBLICADOMINICAL.ORG -> INDEXEDDB OU IMPORTAR DO COMPUTADOR) */}
                        <div className="p-4 bg-slate-50/80 border border-slate-200/90 rounded-2xl space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <label className="block text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-2">
                                    <ImageIcon size={15} className="text-emerald-600" /> 3. Imagem da Capa da Lição / Revista (Fonte: escolabiblicadominical.org)
                                </label>
                                <div className="flex items-center gap-2">
                                    {(ebdCoverCachedKey || data.capa_cache_key || (data.capa && String(data.capa).startsWith('data:image'))) && (
                                        <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-black flex items-center gap-1">
                                            <Database size={11} /> Salva no Cache IndexedDB GIPP
                                        </span>
                                    )}
                                    {data.capa && (
                                        <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-1">
                                            <CheckCircle size={12} /> Capa Carregada
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
                                {/* Preview da Capa */}
                                <div className="w-24 h-32 bg-white rounded-xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center overflow-hidden relative group shadow-xs shrink-0">
                                    {data.capa ? (
                                        <img src={data.capa} alt="Capa da Revista EBD" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                    ) : (
                                        <div className="flex flex-col items-center justify-center p-2 text-center text-slate-400">
                                            <BookOpen size={26} className="text-slate-300 mb-1" />
                                            <span className="text-[9px] font-bold uppercase leading-tight">Sem Capa</span>
                                        </div>
                                    )}
                                    <label className="absolute inset-0 bg-slate-900/65 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center cursor-pointer text-white text-[10px] font-bold uppercase tracking-wider p-2 text-center">
                                        <UploadCloud size={18} className="mb-1" />
                                        Trocar Imagem
                                        <input type="file" className="hidden" accept="image/*" onChange={(e) => handleImageUpload(e, 'capa')} />
                                    </label>
                                </div>

                                {/* Ações de Importação do Computador ou Busca Automática Online em escolabiblicadominical.org */}
                                <div className="flex-1 w-full space-y-2.5">
                                    <p className="text-[11px] text-slate-600 font-medium leading-relaxed">
                                        Clique em <strong>Buscar Capa Online</strong> para localizar automaticamente a capa em <strong>https://escolabiblicadominical.org</strong>, baixar a imagem e armazená-la no cache <strong>IndexedDB do GIPP</strong> para acesso rápido e offline.
                                    </p>

                                    <div className="flex flex-wrap items-center gap-2">
                                        <button
                                            type="button"
                                            id="btn-buscar-capa-online"
                                            onClick={() => handleSearchEbdCoverOnline()}
                                            disabled={loadingEbdCoverOnline || loadingEbdOnline}
                                            className="gipp-btn gipp-btn-primary !py-2 !px-3.5 !text-[11px] uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                                            title="Busca a capa em https://escolabiblicadominical.org, baixa e grava no cache IndexedDB do GIPP"
                                        >
                                            {loadingEbdCoverOnline ? <Loader2 size={14} className="animate-spin text-white" /> : <Search size={14} className="text-amber-300" />}
                                            {loadingEbdCoverOnline ? 'Baixando p/ IndexedDB...' : 'Buscar Capa Online (escolabiblicadominical.org)'}
                                        </button>

                                        <label className="px-3.5 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-[11px] font-black uppercase tracking-wider flex items-center gap-2 cursor-pointer shadow-2xs transition">
                                            <UploadCloud size={15} className="text-indigo-600" />
                                            Importar do Computador
                                            <input type="file" className="hidden" accept="image/*" onChange={(e) => handleImageUpload(e, 'capa')} />
                                        </label>

                                        {data.capa && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setData({ ...data, capa: null, capa_cache_key: '' });
                                                    setEbdCoverCachedKey('');
                                                }}
                                                className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-xl text-[11px] font-bold uppercase tracking-wider flex items-center gap-1 transition cursor-pointer"
                                            >
                                                <Trash2 size={13} /> Remover
                                            </button>
                                        )}
                                    </div>

                                    <div className="pt-1 flex gap-2">
                                        <input
                                            type="url"
                                            value={data.capa && String(data.capa).startsWith('http') ? data.capa : ''}
                                            onChange={e => setData({ ...data, capa: e.target.value.trim() || null })}
                                            placeholder="Ou cole o link (URL) da capa de escolabiblicadominical.org para baixar ao IndexedDB..."
                                            className="gipp-input !py-1.5 !px-3 !text-xs flex-1"
                                        />
                                        {data.capa && String(data.capa).startsWith('http') && (
                                            <button
                                                type="button"
                                                onClick={() => handleSearchEbdCoverOnline(String(data.capa))}
                                                disabled={loadingEbdCoverOnline}
                                                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black uppercase tracking-wider shrink-0 cursor-pointer"
                                            >
                                                Cachear URL
                                            </button>
                                        )}
                                    </div>

                                    {/* Galeria de Capas Encontradas em escolabiblicadominical.org */}
                                    {ebdCoverCandidates.length > 1 && (
                                        <div className="pt-2 border-t border-slate-200/80 space-y-1.5">
                                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                                                Capas encontradas em escolabiblicadominical.org (clique para baixar ao IndexedDB):
                                            </span>
                                            <div className="flex items-center gap-2 overflow-x-auto pb-1">
                                                {ebdCoverCandidates.map((cand, idx) => (
                                                    <button
                                                        key={cand.id || idx}
                                                        type="button"
                                                        onClick={() => handleSearchEbdCoverOnline(cand.coverUrl)}
                                                        className="group relative w-12 h-16 rounded-lg overflow-hidden border-2 border-slate-200 hover:border-indigo-600 shrink-0 transition cursor-pointer shadow-2xs"
                                                        title={`${cand.title} (Baixar e salvar no IndexedDB)`}
                                                    >
                                                        <img src={cand.coverUrl} alt={cand.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                );
            }
            case 'missionario':
                return (
                    <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-2 custom-scrollbar text-left">
                        <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-200">
                            <h4 className="text-sm font-black text-slate-700 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <User size={16} className="text-indigo-500" /> 1. Identificação Geral
                            </h4>
                            <div className="flex flex-col md:flex-row gap-4 items-center mb-4">
                                <div className="w-24 h-24 rounded-2xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden relative group shrink-0 shadow-sm">
                                    {data.foto ? <img src={data.foto} className="w-full h-full object-cover" /> : <Camera size={32} className="text-slate-300"/>}
                                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                        <label className="cursor-pointer text-white text-xs font-bold p-2 text-center">Alterar<input type="file" className="hidden" accept="image/*" onChange={(e) => handleImageUpload(e, 'foto')} /></label>
                                    </div>
                                </div>
                                <div className="flex-1 w-full grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <FormInput label="Nome Completo do Missionário" value={data.nome} onChange={v=>setData({...data, nome:v})} required placeholder="Ex: Pr. André Valadão" className="!mb-0"/>
                                    <FormSelect label="Status" value={data.status || 'No Campo'} onChange={v=>setData({...data, status:v})} options={['Preparação', 'No Campo', 'Licenciado', 'Inativo']} className="!mb-0"/>
                                </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <FormInput label="Nascimento" type="date" value={data.nascimento} onChange={v=>setData({...data, nascimento:v})} />
                                <FormInput label="CPF" value={data.cpf} onChange={v=>setData({...data, cpf:formatCPF(v)})} placeholder="000.000.000-00"/>
                                <FormSelect label="Estado Civil" value={data.estado_civil} onChange={v=>setData({...data, estado_civil:v})} options={['Solteiro(a)', 'Casado(a)', 'Divorciado(a)', 'Viúvo(a)']} />
                            </div>
                            {data.estado_civil === 'Casado(a)' && (
                                <FormInput label="Nome do Cônjuge" value={data.conjuge_nome} onChange={v=>setData({...data, conjuge_nome:v})} placeholder="Ex: Missionária Maria" />
                            )}
                        </div>

                        <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-200">
                            <h4 className="text-sm font-black text-slate-700 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <Globe size={16} className="text-indigo-500" /> 2. Campo Missionário & Envio
                            </h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <FormInput label="Campo de Atuação / Localidade" value={data.campo} onChange={v=>setData({...data, campo:v})} placeholder="Ex: Maputo, Moçambique ou Sertão Nordestino" required/>
                                <FormSelect 
                                    label="Agência de Missões Vinculada" 
                                    value={data.agencia_id || ''} 
                                    onChange={v => {
                                        const ag = db.missoes?.agencias?.find(a => a.id === v);
                                        setData({
                                            ...data, 
                                            agencia_id: v,
                                            agencia: ag ? ag.nome : ''
                                        });
                                    }} 
                                    options={[
                                        { label: '-- Sem Agência / Envio Direto --', value: '' },
                                        ...(db.missoes?.agencias || []).map(a => ({ label: a.nome, value: a.id }))
                                    ]}
                                />
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <FormInput label="Data de Envio" type="date" value={data.data_envio} onChange={v=>setData({...data, data_envio:v})} />
                                <FormInput label="Previsão de Retorno" type="date" value={data.data_retorno_previsto} onChange={v=>setData({...data, data_retorno_previsto:v})} />
                                <FormInput label="Nome do Projeto / Missão" value={data.projeto_nome} onChange={v=>setData({...data, projeto_nome:v})} placeholder="Ex: Projeto Água Viva" />
                            </div>
                        </div>

                        <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-200">
                            <h4 className="text-sm font-black text-slate-700 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <Phone size={16} className="text-indigo-500" /> 3. Contatos & Informações Gerais
                            </h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <FormInput label="WhatsApp / Telefone" value={data.telefone} onChange={v=>setData({...data, telefone:v})} placeholder="Ex: +55 (11) 98765-4321" />
                                <FormInput label="E-mail" type="email" value={data.email} onChange={v=>setData({...data, email:v})} placeholder="Ex: missionario@email.com" />
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <FormInput label="Sustento Alvo Mensal (R$)" type="number" value={data.valor_sustento} onChange={v=>setData({...data, valor_sustento:v})} placeholder="Ex: 1500" />
                                <FormInput label="Tipo de Apoio Requerido" value={data.tipo_apoio_requerido} onChange={v=>setData({...data, tipo_apoio_requerido:v})} placeholder="Ex: Financeiro e Oração" />
                            </div>

                            <div className="bg-white p-4 rounded-2xl border border-slate-200 mb-4">
                                <FormSelect 
                                    label="Oferecer Ajuda Financeira Sistemática?" 
                                    value={data.ajuda_financeira_ativa || 'nao'} 
                                    onChange={v=>setData({...data, ajuda_financeira_ativa: v})} 
                                    options={[{label: 'Não - Apenas Apoio Geral / Oração', value: 'nao'}, {label: 'Sim - Registrar Ajuda Financeira', value: 'sim'}]} 
                                />
                                {data.ajuda_financeira_ativa === 'sim' && (
                                    <div className="mt-4 pt-4 border-t border-slate-100 space-y-4">
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <FormInput 
                                                label="Valor de Cada Ajuda (R$)" 
                                                type="number" 
                                                step="0.01" 
                                                value={data.ajuda_financeira_valor} 
                                                onChange={v=>setData({...data, ajuda_financeira_valor: parseFloat(v)})} 
                                                placeholder="Ex: 500" 
                                                required
                                            />
                                            <FormSelect 
                                                label="Período da Ajuda" 
                                                value={data.ajuda_financeira_periodo || 'Mensal'} 
                                                onChange={v=>setData({...data, ajuda_financeira_periodo: v})} 
                                                options={['Mensal', 'Trimestral', 'Semestral', 'Anual', 'Único']} 
                                            />
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <FormInput 
                                                label="Primeiro Vencimento" 
                                                type="date" 
                                                value={data.ajuda_financeira_vencimento} 
                                                onChange={v=>setData({...data, ajuda_financeira_vencimento: v})} 
                                                required
                                            />
                                            <FormInput 
                                                label="Qtd. de Parcelas / Ajuda" 
                                                type="number" 
                                                value={data.ajuda_financeira_qtd || 12} 
                                                onChange={v=>setData({...data, ajuda_financeira_qtd: parseInt(v) || 12})} 
                                                placeholder="Ex: 12"
                                                disabled={data.ajuda_financeira_periodo === 'Único'}
                                            />
                                        </div>
                                        {data.ajuda_financeira_gerada && (
                                            <div className="p-2.5 bg-emerald-50 text-emerald-800 border border-emerald-100 rounded-xl text-xs font-bold leading-relaxed flex items-center gap-2">
                                                <CheckCircle size={16} className="text-emerald-500 shrink-0" />
                                                <span>Cronograma financeiro de suporte já foi gerado para este cadastro. Se alterar as datas e quiser gerar outras, desmarque a flag interna de controle `ajuda_financeira_gerada` editando o cadastro.</span>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div className="mt-4">
                                <label className="text-[10px] font-black uppercase text-slate-500 tracking-wider block mb-1.5">Desafios do Campo / Pedidos de Oração</label>
                                <textarea 
                                    className="w-full text-slate-700 bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 min-h-[80px]"
                                    value={data.descricao_campo || ''} 
                                    onChange={e=>setData({...data, descricao_campo: e.target.value})}
                                    placeholder="Escreva aqui detalhes sobre o campo, necessidades de oração e desafios enfrentados..."
                                />
                            </div>
                        </div>
                    </div>
                );
            case 'agencia_missoes':
                return (
                    <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-2 custom-scrollbar text-left">
                        <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-200">
                            <h4 className="text-sm font-black text-slate-700 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <Building2 size={16} className="text-blue-500" /> 1. Identificação da Agência
                            </h4>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="md:col-span-2">
                                    <FormInput label="Nome da Agência" value={data.nome} onChange={v=>setData({...data, nome:v})} required placeholder="Ex: Junta de Missões Mundiais"/>
                                </div>
                                <FormInput label="Sigla / Abreviação" value={data.sigla} onChange={v=>setData({...data, sigla:v})} placeholder="Ex: JMM"/>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <FormInput label="CNPJ / Registro" value={data.cnpj} onChange={v=>setData({...data, cnpj:v})} placeholder="00.000.000/0001-00"/>
                                <FormInput label="Responsável / Diretor" value={data.responsavel} onChange={v=>setData({...data, responsavel:v})} placeholder="Ex: Pr. Geraldo Junior" required/>
                                <FormSelect label="Tipo de Agência" value={data.tipo_agencia} onChange={v=>setData({...data, tipo_agencia:v})} options={['Denominacional', 'Interdenominacional', 'Junta de Missões', 'Outro']} />
                            </div>
                        </div>

                        <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-200">
                            <h4 className="text-sm font-black text-slate-700 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <Phone size={16} className="text-blue-500" /> 2. Contato & Localização Sede
                            </h4>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <FormInput label="Telefone / Celular" value={data.contato} onChange={v=>setData({...data, contato:v})} placeholder="Ex: (11) 4002-8922" required/>
                                <FormInput label="E-mail" type="email" value={data.email} onChange={v=>setData({...data, email:v})} placeholder="Ex: contato@agencia.org" />
                                <FormInput label="Website / Link" value={data.site} onChange={v=>setData({...data, site:v})} placeholder="Ex: www.agenciamissoes.org" />
                            </div>
                            <FormInput label="Endereço da Sede" value={data.endereco} onChange={v=>setData({...data, endereco:v})} placeholder="Ex: Av. Principal, 1000 - Centro, São Paulo - SP" />
                        </div>

                        <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-200">
                            <h4 className="text-sm font-black text-slate-700 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <Wallet size={16} className="text-blue-500" /> 3. Dados Bancários para Ofertas
                            </h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <FormInput label="Informações de Conta (Banco, Agência, Conta)" value={data.banco_info} onChange={v=>setData({...data, banco_info:v})} placeholder="Ex: Bradesco, Ag 1234, CC 56789-0" />
                                <FormInput label="Chave PIX da Agência" value={data.chave_pix} onChange={v=>setData({...data, chave_pix:v})} placeholder="Ex: CNPJ, E-mail, Celular..." />
                            </div>
                        </div>

                        <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-200">
                            <h4 className="text-sm font-black text-slate-700 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <Globe size={16} className="text-blue-500" /> 4. Escopo & Atuação
                            </h4>
                            <FormInput label="Países ou Regiões em Atuação" value={data.paises_atuacao} onChange={v=>setData({...data, paises_atuacao:v})} placeholder="Ex: Angola, Índia, Bolívia, Sertão Brasileiro" />
                            <div className="mt-4">
                                <label className="text-[10px] font-black uppercase text-slate-500 tracking-wider block mb-1.5">Descrição / Visão Institucional</label>
                                <textarea 
                                    className="w-full text-slate-700 bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[80px]"
                                    value={data.descricao || ''} 
                                    onChange={e=>setData({...data, descricao: e.target.value})}
                                    placeholder="Visão, foco de evangelismo e resumo dos projetos principais da agência..."
                                />
                            </div>
                        </div>

                        <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-200">
                            <h4 className="text-sm font-black text-slate-700 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <DollarSign size={16} className="text-indigo-500" /> 5. Ajuda / Apoio Financeiro Recorrente
                            </h4>
                            <div className="bg-white p-4 rounded-2xl border border-slate-200 mb-4">
                                <FormSelect 
                                    label="Oferecer Ajuda Financeira Sistemática?" 
                                    value={data.ajuda_financeira_ativa || 'nao'} 
                                    onChange={v=>setData({...data, ajuda_financeira_ativa: v})} 
                                    options={[{label: 'Não - Apenas Apoio Geral / Oração', value: 'nao'}, {label: 'Sim - Registrar Ajuda Financeira', value: 'sim'}]} 
                                />
                                {data.ajuda_financeira_ativa === 'sim' && (
                                    <div className="mt-4 pt-4 border-t border-slate-100 space-y-4">
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <FormInput 
                                                label="Valor de Cada Ajuda (R$)" 
                                                type="number" 
                                                step="0.01" 
                                                value={data.ajuda_financeira_valor} 
                                                onChange={v=>setData({...data, ajuda_financeira_valor: parseFloat(v)})} 
                                                placeholder="Ex: 500" 
                                                required
                                            />
                                            <FormSelect 
                                                label="Período da Ajuda" 
                                                value={data.ajuda_financeira_periodo || 'Mensal'} 
                                                onChange={v=>setData({...data, ajuda_financeira_periodo: v})} 
                                                options={['Mensal', 'Trimestral', 'Semestral', 'Anual', 'Único']} 
                                            />
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <FormInput 
                                                label="Primeiro Vencimento" 
                                                type="date" 
                                                value={data.ajuda_financeira_vencimento} 
                                                onChange={v=>setData({...data, ajuda_financeira_vencimento: v})} 
                                                required
                                            />
                                            <FormInput 
                                                label="Qtd. de Parcelas / Ajuda" 
                                                type="number" 
                                                value={data.ajuda_financeira_qtd || 12} 
                                                onChange={v=>setData({...data, ajuda_financeira_qtd: parseInt(v) || 12})} 
                                                placeholder="Ex: 12"
                                                disabled={data.ajuda_financeira_periodo === 'Único'}
                                            />
                                        </div>
                                        {data.ajuda_financeira_gerada && (
                                            <div className="p-2.5 bg-indigo-50 text-indigo-800 border border-indigo-100 rounded-xl text-xs font-bold leading-relaxed flex items-center gap-2">
                                                <CheckCircle size={16} className="text-emerald-500 shrink-0" />
                                                <span>Cronograma financeiro de suporte já foi gerado para este cadastro. Se alterar as datas e quiser gerar outras, desmarque a flag interna de controle `ajuda_financeira_gerada` editando o cadastro.</span>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                );
            case 'missoes_colaborador':
                return (
                    <div className="space-y-6">
                        <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-200">
                            <h4 className="text-sm font-black text-slate-700 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <Users size={16} className="text-indigo-500" /> 1. Identificação do Colaborador / Parceiro
                            </h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <FormInput label="Nome Completo / Razão Social" value={data.nome} onChange={v=>setData({...data, nome:v})} required placeholder="Ex: José da Silva ou Empresa XYZ Ltda."/>
                                <FormSelect 
                                    label="Tipo de Pessoa" 
                                    value={data.tipo_pessoa || 'pf'} 
                                    onChange={v=>setData({...data, tipo_pessoa:v})} 
                                    options={[{label: 'Pessoa Física (PF)', value: 'pf'}, {label: 'Pessoa Jurídica (PJ)', value: 'pj'}]} 
                                />
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                                <FormInput 
                                    label={data.tipo_pessoa === 'pj' ? "CNPJ" : "CPF"} 
                                    value={data.documento || ''} 
                                    onChange={v=>setData({...data, documento:v})} 
                                    placeholder={data.tipo_pessoa === 'pj' ? "Ex: 00.000.000/0001-00" : "Ex: 000.000.000-00"}
                                />
                                <FormInput label="E-mail de Contato" value={data.email || ''} onChange={v=>setData({...data, email:v})} placeholder="Ex: contato@exemplo.com"/>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                                <FormInput label="Celular / WhatsApp" value={data.telefone || data.contato || data.whatsapp || ''} onChange={v=>setData({...data, telefone:v, contato:v, whatsapp:v})} placeholder="Ex: 5511999999999"/>
                                {isMaster && <FormSelect label="Congregação / Filial" value={data.congregacao_id || 'sede'} onChange={v=>setData({...data, congregacao_id:v})} options={[{label: 'Sede Principal (Matriz)', value: 'sede'}, ...db.congregacoes.map(c=>({label: c.nome, value: c.id}))]} />}
                            </div>
                        </div>

                        <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-200">
                            <h4 className="text-sm font-black text-slate-700 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <HeartHandshake size={16} className="text-indigo-500" /> 2. Tipo de Ajuda / Apoio
                            </h4>
                            <FormSelect 
                                label="Como deseja apoiar o Departamento de Missões?" 
                                value={data.tipo || 'Oração'} 
                                onChange={v=>{
                                    const nextAct = v === 'Financeiro' ? 'sim' : 'nao';
                                    setData({...data, tipo:v, ajuda_financeira_ativa: nextAct});
                                }} 
                                options={['Oração', 'Financeiro', 'Voluntário', 'Campanhas', 'Outro']} 
                            />
                        </div>

                        {/* Se o tipo for Financeiro, ou ajuda_financeira_ativa for sim, exibe o cronograma idêntico ao da agência */}
                        {(data.tipo === 'Financeiro' || data.ajuda_financeira_ativa === 'sim') && (
                            <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-200">
                                <h4 className="text-sm font-black text-slate-700 uppercase tracking-widest mb-4 flex items-center gap-2">
                                    <DollarSign size={16} className="text-emerald-500" /> 3. Ajuda Financeira Recorrente / Programada
                                </h4>
                                <div className="bg-white p-4 rounded-2xl border border-slate-200 mb-4">
                                    <FormSelect 
                                        label="Deseja registrar contribuição financeira programada?" 
                                        value={data.ajuda_financeira_ativa || 'sim'} 
                                        onChange={v=>setData({...data, ajuda_financeira_ativa: v})} 
                                        options={[{label: 'Sim - Ativar Contribuições Programadas', value: 'sim'}, {label: 'Não - Contribuição Única / Espontânea', value: 'nao'}]} 
                                    />
                                    {data.ajuda_financeira_ativa === 'sim' && (
                                        <div className="mt-4 pt-4 border-t border-slate-100 space-y-4">
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <FormInput 
                                                    label="Valor de Cada Contribuição (R$)" 
                                                    type="number" 
                                                    step="0.01" 
                                                    value={data.ajuda_financeira_valor} 
                                                    onChange={v=>setData({...data, ajuda_financeira_valor: parseFloat(v)})} 
                                                    placeholder="Ex: 50.00" 
                                                    required
                                                />
                                                <FormSelect 
                                                    label="Período da Contribuição" 
                                                    value={data.ajuda_financeira_periodo || 'Mensal'} 
                                                    onChange={v=>setData({...data, ajuda_financeira_periodo: v})} 
                                                    options={['Mensal', 'Trimestral', 'Semestral', 'Anual', 'Único']} 
                                                />
                                            </div>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <FormInput 
                                                    label="Primeiro Vencimento" 
                                                    type="date" 
                                                    value={data.ajuda_financeira_vencimento} 
                                                    onChange={v=>setData({...data, ajuda_financeira_vencimento: v})} 
                                                    required
                                                />
                                                <FormInput 
                                                    label="Qtd. de Parcelas / Contribuições" 
                                                    type="number" 
                                                    value={data.ajuda_financeira_qtd || 12} 
                                                    onChange={v=>setData({...data, ajuda_financeira_qtd: parseInt(v) || 12})} 
                                                    placeholder="Ex: 12"
                                                    disabled={data.ajuda_financeira_periodo === 'Único'}
                                                />
                                            </div>
                                            {data.ajuda_financeira_gerada && (
                                                <div className="p-2.5 bg-emerald-50 text-emerald-800 border border-emerald-100 rounded-xl text-xs font-bold leading-relaxed flex items-center gap-2">
                                                    <CheckCircle size={16} className="text-emerald-500 shrink-0" />
                                                    <span>Cronograma de contribuições já foi gerado para este parceiro. Se alterar os dados e quiser gerar outros, desmarque a flag `ajuda_financeira_gerada` na edição para que sejam geradas novas parcelas.</span>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                );
             case 'missoes_financeiro':
                 return (
                     <div className="grid grid-cols-1 gap-4">
                          <h4 className="text-xs font-black text-indigo-600 uppercase tracking-widest mb-2 flex items-center gap-2"><DollarSign size={14}/> Lançamento de Caixa Missões</h4>
                          <FormInput label="Descrição do Lançamento" value={data.descricao} onChange={v=>setData({...data, descricao:v})} required placeholder="Ex: Oferta Culto de Missões / Sustento Missionário"/>
                          <div className="grid grid-cols-2 gap-4"><FormInput label="Valor (R$)" type="number" step="0.01" value={data.valor} onChange={v=>setData({...data, valor:parseFloat(v)})} required/><FormInput label="Data" type="date" value={data.data_competencia} onChange={v=>setData({...data, data_competencia:v})} required/></div>
                          <div className="grid grid-cols-2 gap-4">
                              <FormSelect label="Tipo" value={data.tipo} onChange={v=>setData({...data, tipo:v})} options={[{label:'Entrada (Oferta/Dízimo)', value:'entrada'}, {label:'Saída (Sustento/Despesa)', value:'saida'}]} />
                              <FormSelect label="Forma de Pagto" value={data.forma_pagamento} onChange={v=>setData({...data, forma_pagamento:v})} options={['PIX', 'Dinheiro', 'Cartão', 'Transferência']} />
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                              <FormSelect label="Vincular Missionário (Opcional)" value={data.missionario_id} onChange={v=>setData({...data, missionario_id:v})} options={db.missoes.missionarios.map(m=>({label:m.nome, value:m.id}))} />
                              {isMaster && <FormSelect label="Congregação / Filial" value={data.congregacao_id || 'sede'} onChange={v=>setData({...data, congregacao_id:v})} options={[{label: 'Sede Principal (Matriz)', value: 'sede'}, ...db.congregacoes.map(c=>({label: c.nome, value: c.id}))]} />}
                          </div>
                     </div>
                 );
             case 'missoes_agenda':
                 return (
                     <div className="space-y-4">
                        <div className="grid grid-cols-1 gap-4">
                            <FormInput label="Título do Evento / Tarefa" value={data.titulo} onChange={v=>setData({...data, titulo:v})} required/>
                            <FormSelect label="Tipo" value={data.tipo} onChange={v=>setData({...data, tipo:v})} options={['Evento', 'Tarefa', 'Escala Missionária', 'Lembrete']} />
                            <FormInput label="Descrição Detalhada" value={data.descricao} onChange={v=>setData({...data, descricao:v})} placeholder="Detalhes da ação missionária..."/>
                            <div className="grid grid-cols-2 gap-4"><FormInput label="Data" type="date" value={data.data} onChange={v=>setData({...data, data:v})} required/><FormInput label="Horário" type="time" value={data.hora} onChange={v=>setData({...data, hora:v})}/></div>
                            <div className="grid grid-cols-2 gap-4"><FormSelect label="Status" value={data.status} onChange={v=>setData({...data, status:v})} options={['Pendente', 'Em Andamento', 'Concluido', 'Cancelado']} /><FormInput label="WhatsApp (Contato Externo)" value={data.numero_whatsapp} onChange={v=>setData({...data, numero_whatsapp:v})} placeholder="Apenas números. Ex: 5511999..."/></div>
                        </div>
                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2"><Users size={14}/> Equipe / Escala</h4>
                            <div className="flex gap-2 mb-3 items-end">
                                <div className="flex-1">
                                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Pessoa (Membro/Mis.)</label>
                                    <div className="relative">
                                        <select className="input-futuristic w-full p-2.5 rounded-xl text-sm appearance-none bg-white" value={tempMember.id} onChange={e => { const val = e.target.value; if(!val) { setTempMember({id:'', nome:'', telefone:''}); return; } let person = db.membros?.find(m => m.id === val) || db.missoes?.missionarios?.find(m => m.id === val) || db.missoes?.colaboradores?.find(m => m.id === val); if(person) { setTempMember({...tempMember, id: person.id, nome: person.nome, telefone: person.telefone || person.contato || ''}); } }}>
                                            <option value="">Selecione...</option>
                                            <optgroup label="Missionários">{(db.missoes?.missionarios || []).map(m => <option key={m.id} value={m.id}>{m.nome}</option>)}</optgroup>
                                            <optgroup label="Colaboradores">{(db.missoes?.colaboradores || []).map(m => <option key={m.id} value={m.id}>{m.nome}</option>)}</optgroup>
                                            <optgroup label="Membros Igreja">{(db.membros || []).map(m => <option key={m.id} value={m.id}>{m.nome}</option>)}</optgroup>
                                        </select>
                                        <ChevronDown size={14} className="absolute right-2 top-3 text-slate-400 pointer-events-none"/>
                                    </div>
                                </div>
                                <div className="flex-1 uppercase"><label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Função</label><input type="text" className="input-futuristic w-full p-2.5 rounded-xl text-sm" placeholder="Ex: Preletor, Apoio..." value={tempMember.funcao} onChange={e => setTempMember({...tempMember, funcao: ((e.target.value || "").toUpperCase() || "").toUpperCase()})}/></div>
                                <button onClick={() => { if(!tempMember.id) return; const newTeam = [...(data.equipe || [])]; if(newTeam.find(t => t.id === tempMember.id)) { appAlert("Pessoa já adicionada.", "warning"); return; } newTeam.push({ id: tempMember.id, nome: tempMember.nome, telefone: tempMember.telefone, funcao_escala: tempMember.funcao || 'Apoio' }); setData({...data, equipe: newTeam}); setTempMember({id: '', nome: '', telefone: '', funcao: ''}); }} className="bg-indigo-500 text-white p-2.5 rounded-xl hover:bg-indigo-600 transition-colors shadow-lg shadow-indigo-200" type="button"><Plus size={20}/></button>
                            </div>
                            <div className="space-y-2 max-h-40 overflow-y-auto custom-scrollbar">
                                {(data.equipe || []).map((member, idx) => (
                                    <div key={idx} className="flex justify-between items-center bg-white p-3 rounded-xl border border-slate-100 shadow-sm">
                                        <div className="flex items-center gap-3"><div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-xs font-bold">{member.nome ? member.nome.charAt(0) : '?'}</div><div><p className="font-bold text-sm text-slate-700 leading-tight">{member.nome}</p><p className="text-[10px] text-slate-500">{member.funcao_escala}</p></div></div>
                                        <button onClick={() => { const newTeam = [...data.equipe]; newTeam.splice(idx, 1); setData({...data, equipe: newTeam}); }} className="text-rose-400 hover:text-rose-600 p-2 hover:bg-rose-50 rounded-lg transition-colors" type="button"><Trash2 size={16}/></button>
                                    </div>
                                ))}
                                {(!data.equipe || data.equipe.length === 0) && <p className="text-xs text-slate-400 text-center py-4 italic">Nenhuma pessoa escalada.</p>}
                            </div>
                        </div>
                     </div>
                 );
             case 'visitante':
                 return (
                     <div className="grid grid-cols-1 gap-4">
                         <FormInput label="Nome do Visitante" value={data.nome} onChange={v=>setData({...data, nome:v})} required/>
                         <FormInput label="Telefone / WhatsApp" value={data.telefone} onChange={v=>setData({...data, telefone:v})} required placeholder="Ex: 5521999999999"/>
                         <div className="grid grid-cols-2 gap-4"><FormInput label="Data da Visita" type="date" value={data.data_visita} onChange={v=>setData({...data, data_visita:v})} required/><FormSelect label="Status no Funil" value={data.status} onChange={v=>setData({...data, status:v})} options={['1ª Visita', 'Contato Feito', 'Em Discipulado', 'Integrado']} /></div>
                         <FormInput label="Observações / Pedido de Oração" value={data.obs} onChange={v=>setData({...data, obs:v})} placeholder="Detalhes importantes da visita..."/>
                         <div className="bg-indigo-50/50 p-4 rounded-xl border border-indigo-100 mt-2">
                             <div className="flex justify-between items-center mb-2"><label className="text-xs font-bold text-indigo-700 uppercase tracking-wider">Plano de Integração (CRM)</label><Button type="button" onClick={async () => { setLoadingAiPlan(true); const prompt = `Atue como um pastor especialista em consolidação de novos convertidos. Crie um plano de acompanhamento prático de 4 semanas para este visitante que esteve na nossa igreja: Nome: ${data.nome || 'Visitante'}. Status atual: ${data.status || 'Recente'}. Observações: ${data.obs || 'Nenhuma'}. Retorne apenas o plano passo-a-passo em formato Markdown, curto e inspirador.`; const res = await callGeminiAI(prompt); setData({...data, plano_integracao: res}); setLoadingAiPlan(false); }} disabled={loadingAiPlan} variant="ghost" className="bg-white text-indigo-600 border border-indigo-200 text-[10px] py-1.5 px-3">{loadingAiPlan ? <Loader2 size={14} className="animate-spin"/> : <Sparkles size={14}/>} ✨ Gerar Plano com IA</Button></div>
                             <textarea className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none resize-y min-h-[100px] uppercase" value={data.plano_integracao || ''} onChange={e => setData({...data, plano_integracao: ((e.target.value || "").toUpperCase() || "").toUpperCase()})} placeholder="Escreva ou gere com IA os passos sugeridos para consolidar este visitante..."></textarea>
                         </div>
                     </div>
                 );
             default: return <p className="text-slate-500 italic">Formulário padrão para {type}.</p>;
        }
    };

    return createPortal(
        <InteractiveWindow
            id={`generic_modal_${type}`}
            title={data.nome || data.titulo || data.descricao || (data.id ? 'Modificar Registro' : 'Novo Registro')}
            subtitle={`${data.id ? 'Editando Registro' : 'Novo Registro'} • ${themeInfo.title}`}
            onClose={onClose}
            icon={themeInfo.icon}
            headerBg={themeInfo.bg}
            defaultWidth={type === 'ebd_licao' ? 760 : 670}
            defaultHeight={type === 'ebd_licao' ? 750 : 670}
            footer={
                <>
                    <Button variant="ghost" onClick={onClose} disabled={isSaving} className="border border-white/60 bg-white/40 hover:bg-white cursor-pointer">Cancelar</Button>
                    <Button variant="primary" onClick={handleInternalSave} disabled={isSaving} className="shadow-indigo-500/40 cursor-pointer flex items-center gap-2">
                        {isSaving ? <Loader2 size={20} className="animate-spin inline" /> : <Save size={20} />} 
                        {isSaving ? 'A Salvar...' : 'Salvar Dados'}
                    </Button>
                </>
            }
        >
            {renderForm()}
        </InteractiveWindow>,
        document.body
    );
};
