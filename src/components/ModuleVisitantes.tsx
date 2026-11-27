import React, { useState, useContext, useMemo } from 'react';
import { 
  HeartHandshake, Plus, Edit, Trash2, Phone, MessageCircle, 
  UserPlus, BookOpen, CheckCircle, Search, Filter, Calendar,
  Clock, Sparkles, Send, CheckSquare, Heart, AlertCircle, Copy,
  Check, UserCheck, ChevronRight, HelpCircle
} from 'lucide-react';

import {
  ChurchContext, Button, FormInput, FormSelect,
  getTodayDate, formatDateLocal, copyToClipboard
} from '../App';

const ModuleVisitantes = () => {
    const { db, openModal, setDoc, doc, dbFirestore, appId, addToast, deleteItem, logAction } = useContext(ChurchContext);
    const [congregacaoFilter, setCongregacaoFilter] = useState('todas');
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedTemplateModal, setSelectedTemplateModal] = useState<any | null>(null);
    const [copiedMsg, setCopiedMsg] = useState(false);

    const visitantes = (db.visitantes || []).filter(v => {
        const matchesCong = congregacaoFilter === 'todas' || 
            v.congregacao_id === congregacaoFilter || 
            (!v.congregacao_id && congregacaoFilter === 'sede');
        
        const matchesSearch = !searchTerm || 
            (v.nome || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
            (v.telefone || '').includes(searchTerm) ||
            (v.obs || '').toLowerCase().includes(searchTerm.toLowerCase());

        return matchesCong && matchesSearch;
    });

    const handleDragStart = (e: React.DragEvent, id: string) => { 
        e.dataTransfer.setData('visitanteId', id); 
    };
    
    const handleDragOver = (e: React.DragEvent) => { 
        e.preventDefault(); 
    };

    const handleDrop = async (e: React.DragEvent, newStatus: string) => {
        e.preventDefault();
        const id = e.dataTransfer.getData('visitanteId');
        if (!id) return;
        const vis = visitantes.find(v => v.id === id);
        if (vis && vis.status !== newStatus) {
            try {
                await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'visitantes', id), { 
                    status: newStatus,
                    updated_at: new Date().toISOString()
                }, { merge: true });
                logAction('EDIÇÃO', `Moveu visitante "${vis.nome}" para o funil: ${newStatus}`, 'visitantes', id);
                addToast(`Visitante movido para "${newStatus}"!`, "success");
            } catch (err) { 
                addToast("Erro ao atualizar o funil.", "error"); 
            }
        }
    };

    // Calculate days since visit
    const getDaysSinceVisit = (dateStr: string) => {
        if (!dateStr) return 0;
        const visitDate = new Date(dateStr);
        const today = new Date();
        const diffTime = Math.abs(today.getTime() - visitDate.getTime());
        return Math.floor(diffTime / (1000 * 60 * 60 * 24));
    };

    // Template Messages for Régua de Consolidação
    const getConsolidationTemplates = (vis: any) => {
        const primeiroNome = (vis.nome || 'Irmão(ã)').split(' ')[0];
        const igrejaNome = db.igreja?.nome || 'nossa Igreja';
        const pastorNome = db.igreja?.pastor || 'o Pastor';

        return [
            {
                regua: 'D+1',
                titulo: 'Boas-Vindas e Agradecimento (D+1 pós-culto)',
                desc: 'Enviar na segunda-feira ou dia seguinte ao culto',
                badgeColor: 'text-rose-700 dark:text-rose-400',
                texto: `A Paz do Senhor, ${primeiroNome}! 🙏\n\nQue alegria imensa ter você conosco no culto da ${igrejaNome}! Toda a nossa liderança e ${pastorNome} ficaram muito felizes com a sua presença.\n\nSaiba que você e sua família são sempre bem-vindos em nossa casa. Estamos orando pela sua vida e projetos esta semana!\n\nUm forte abraço na paz de Cristo!`
            },
            {
                regua: 'D+3',
                titulo: 'Cuidado & Pedido de Oração (D+3 meio de semana)',
                desc: 'Enviar na quarta-feira para apoio e intercessão',
                badgeColor: 'text-amber-700 dark:text-amber-400',
                texto: `Olá ${primeiroNome}, a Paz do Senhor!\n\nPassando para saber como está sendo a sua semana e se podemos colocar algum pedido especial de oração por você ou por sua família na nossa reunião de clamor da ${igrejaNome}.\n\nSe precisar de qualquer apoio ou conversa com a nossa equipe de acolhimento, estamos à sua inteira disposição!`
            },
            {
                regua: 'D+6',
                titulo: 'Convite Especial de Fim de Semana (D+6)',
                desc: 'Enviar na sexta ou sábado convidando para o próximo culto/célula',
                badgeColor: 'text-emerald-700 dark:text-emerald-400',
                texto: `A Paz do Senhor, querido(a) ${primeiroNome}!\n\nNeste fim de semana teremos um culto muito especial na ${igrejaNome} e gostaríamos muito de celebrar com você novamente! O Senhor tem uma palavra poderosa preparada para o seu coração.\n\nSerá um privilégio recebê-lo(a) mais uma vez. Te esperamos com muito carinho!`
            }
        ];
    };

    const handleSendWhatsApp = (telefone: string, text: string) => {
        if (!telefone) {
            addToast("Visitante não possui número de telefone cadastrado.", "warning");
            return;
        }
        const cleanNumber = telefone.replace(/\D/g, '');
        const encoded = encodeURIComponent(text);
        window.open(`https://wa.me/${cleanNumber.length <= 11 ? '55' + cleanNumber : cleanNumber}?text=${encoded}`, '_blank');
    };

    const columns = [
        { id: '1ª Visita', label: '1ª Visita', color: 'rose', bgClass: 'bg-slate-50/90 dark:bg-slate-900/60', borderClass: 'border-slate-200/80 dark:border-slate-800', headerBg: 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200/70 dark:border-rose-900/50', textClass: 'text-rose-700 dark:text-rose-400', icon: UserPlus },
        { id: 'Contato Feito', label: 'Contato Feito', color: 'amber', bgClass: 'bg-slate-50/90 dark:bg-slate-900/60', borderClass: 'border-slate-200/80 dark:border-slate-800', headerBg: 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200/70 dark:border-amber-900/50', textClass: 'text-amber-700 dark:text-amber-400', icon: MessageCircle },
        { id: 'Em Discipulado', label: 'Em Discipulado', color: 'blue', bgClass: 'bg-slate-50/90 dark:bg-slate-900/60', borderClass: 'border-slate-200/80 dark:border-slate-800', headerBg: 'bg-blue-50/70 dark:bg-blue-950/30 border-blue-200/70 dark:border-blue-900/50', textClass: 'text-blue-700 dark:text-blue-400', icon: BookOpen },
        { id: 'Integrado', label: 'Integrado', color: 'emerald', bgClass: 'bg-slate-50/90 dark:bg-slate-900/60', borderClass: 'border-slate-200/80 dark:border-slate-800', headerBg: 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200/70 dark:border-emerald-900/50', textClass: 'text-emerald-700 dark:text-emerald-400', icon: CheckCircle }
    ];

    // Funnel Analytics
    const stats = useMemo(() => {
        const total = visitantes.length;
        const primeiravisita = visitantes.filter(v => v.status === '1ª Visita').length;
        const emContato = visitantes.filter(v => v.status === 'Contato Feito').length;
        const discipulado = visitantes.filter(v => v.status === 'Em Discipulado').length;
        const integrados = visitantes.filter(v => v.status === 'Integrado').length;
        const taxaIntegracao = total > 0 ? ((integrados / total) * 100).toFixed(1) : '0';
        return { total, primeiravisita, emContato, discipulado, integrados, taxaIntegracao };
    }, [visitantes]);

    return (
        <div className="h-full flex flex-col space-y-5 animate-entrance">
            {/* Top Bar Header */}
            <div className="flex flex-wrap gap-4 justify-between items-center bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200/60 dark:border-rose-800/60 flex items-center justify-center shrink-0">
                        <HeartHandshake size={24}/>
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">Visitantes & Consolidação</h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Régua de contatos D+1, D+3, D+6 e funil de integração pastoral
                        </p>
                    </div>
                </div>
                
                <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative w-56">
                        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Buscar visitante..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            className="w-full pl-9 pr-3 py-2.5 bg-slate-50/80 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none focus:border-rose-500 transition-colors"
                        />
                    </div>
                    <select 
                        value={congregacaoFilter} 
                        onChange={e => setCongregacaoFilter(e.target.value)} 
                        className="bg-slate-50/80 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none cursor-pointer transition-colors"
                    >
                        <option value="todas">Todas as Filiais</option>
                        <option value="sede">Sede Principal</option>
                        {(db.congregacoes||[]).map((c: any)=><option key={c.id} value={c.id}>{c.nome}</option>)}
                    </select>
                    <Button 
                        onClick={() => openModal('visitante', { status: '1ª Visita', data_visita: getTodayDate() })} 
                        variant="primary" 
                        className="bg-rose-600 hover:bg-rose-700 text-white px-4 py-2.5 text-xs font-semibold rounded-xl flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                        <Plus size={15}/> Novo Visitante
                    </Button>
                </div>
            </div>

            {/* Quick Metrics Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-between shadow-xs">
                    <div>
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">Total no CRM</span>
                        <span className="text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">{stats.total}</span>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300">
                        <UserCheck size={18}/>
                    </div>
                </div>
                <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-between shadow-xs">
                    <div>
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">1ª Visita (D+1)</span>
                        <span className="text-2xl font-bold text-rose-600 dark:text-rose-400 tabular-nums">{stats.primeiravisita}</span>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950/60 flex items-center justify-center text-rose-600 dark:text-rose-400">
                        <UserPlus size={18}/>
                    </div>
                </div>
                <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-between shadow-xs">
                    <div>
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">Contato (D+3)</span>
                        <span className="text-2xl font-bold text-amber-600 dark:text-amber-400 tabular-nums">{stats.emContato}</span>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/60 flex items-center justify-center text-amber-600 dark:text-amber-400">
                        <MessageCircle size={18}/>
                    </div>
                </div>
                <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-between shadow-xs">
                    <div>
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">Em Discipulado</span>
                        <span className="text-2xl font-bold text-blue-600 dark:text-blue-400 tabular-nums">{stats.discipulado}</span>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 flex items-center justify-center text-blue-600 dark:text-blue-400">
                        <BookOpen size={18}/>
                    </div>
                </div>
                <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-between shadow-xs">
                    <div>
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">Taxa Integração</span>
                        <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">{stats.taxaIntegracao}%</span>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                        <CheckCircle size={18}/>
                    </div>
                </div>
            </div>

            {/* Funnel Board Columns */}
            <div className="flex-1 flex gap-4 overflow-x-auto custom-scrollbar pb-3 pt-1 items-start min-h-[500px]">
                {columns.map(col => {
                    const colVisitantes = visitantes.filter(v => v.status === col.id);
                    return (
                        <div 
                            key={col.id} 
                            className={`w-[320px] shrink-0 h-full max-h-[calc(100vh-250px)] flex flex-col ${col.bgClass} rounded-2xl border ${col.borderClass} transition-colors`} 
                            onDragOver={handleDragOver} 
                            onDrop={(e) => handleDrop(e, col.id)}
                        >
                            <div className={`px-4 py-3.5 border-b ${col.headerBg} flex justify-between items-center rounded-t-2xl`}>
                                <h4 className={`font-bold ${col.textClass} flex items-center gap-2 tracking-tight text-sm`}>
                                    <col.icon size={16} /> {col.label}
                                </h4>
                                <span className={`text-xs font-bold tabular-nums ${col.textClass}`}>
                                    {colVisitantes.length}
                                </span>
                            </div>

                            <div className="p-3 flex-1 overflow-y-auto custom-scrollbar space-y-3">
                                {colVisitantes.map(vis => {
                                    const daysAgo = getDaysSinceVisit(vis.data_visita);
                                    let reguaLabel = 'Recente';
                                    let reguaColor = 'text-slate-500 dark:text-slate-400';
                                    if (daysAgo === 1) { reguaLabel = 'D+1 · Agradecer'; reguaColor = 'text-rose-600 dark:text-rose-400'; }
                                    else if (daysAgo >= 2 && daysAgo <= 4) { reguaLabel = `D+${daysAgo} · Oração`; reguaColor = 'text-amber-600 dark:text-amber-400'; }
                                    else if (daysAgo >= 5 && daysAgo <= 7) { reguaLabel = `D+${daysAgo} · Convidar`; reguaColor = 'text-blue-600 dark:text-blue-400'; }
                                    else if (daysAgo > 7) { reguaLabel = `${daysAgo}d atrás`; reguaColor = 'text-slate-500 dark:text-slate-400'; }

                                    return (
                                        <div 
                                            key={vis.id} 
                                            draggable 
                                            onDragStart={(e) => handleDragStart(e, vis.id)} 
                                            className="bg-white dark:bg-slate-900 p-4 rounded-xl shadow-xs border border-slate-200/80 dark:border-slate-800 cursor-grab active:cursor-grabbing hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-150 group relative overflow-hidden"
                                        >
                                            <div className="flex justify-between items-start mb-1.5 gap-2">
                                                <div className="flex flex-wrap gap-1.5 items-center text-[11px] tabular-nums">
                                                    <span className="font-medium text-slate-500 dark:text-slate-400">
                                                        {formatDateLocal(vis.data_visita)}
                                                    </span>
                                                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                                                    <span className={`font-semibold ${reguaColor}`}>
                                                        {reguaLabel}
                                                    </span>
                                                </div>
                                                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <button 
                                                        onClick={() => openModal('visitante', vis)} 
                                                        className="text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 p-1 rounded-lg transition-colors cursor-pointer"
                                                        title="Editar Cadastro"
                                                    >
                                                        <Edit size={14}/>
                                                    </button>
                                                    <button 
                                                        onClick={() => deleteItem('visitante', vis.id)} 
                                                        className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 p-1 rounded-lg transition-colors cursor-pointer"
                                                        title="Remover"
                                                    >
                                                        <Trash2 size={14}/>
                                                    </button>
                                                </div>
                                            </div>

                                            <h5 className="font-bold text-slate-900 dark:text-slate-100 text-sm mb-1 leading-snug">{vis.nome}</h5>
                                            
                                            {vis.bairro && (
                                                <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                                                    {vis.bairro}{vis.cidade ? ` · ${vis.cidade}` : ''}
                                                </p>
                                            )}

                                            {vis.obs && (
                                                <p className="text-xs text-slate-600 dark:text-slate-400 mb-3 line-clamp-2 italic bg-slate-50/80 dark:bg-slate-800/50 p-2.5 rounded-lg border border-slate-200/60 dark:border-slate-700/60">
                                                    "{vis.obs}"
                                                </p>
                                            )}

                                            {/* Action bar with Régua de Consolidação button & WhatsApp */}
                                            <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center gap-2">
                                                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5 tabular-nums truncate">
                                                    <Phone size={12} className="shrink-0"/> {vis.telefone || 'Sem fone'}
                                                </span>
                                                
                                                <div className="flex items-center gap-1.5 shrink-0">
                                                    {/* Régua Pastoral Templates Trigger */}
                                                    <button
                                                        onClick={() => setSelectedTemplateModal(vis)}
                                                        className="bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-600 hover:text-white px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors flex items-center gap-1 cursor-pointer border border-indigo-200/60 dark:border-indigo-800/60 whitespace-nowrap"
                                                        title="Abrir Régua de Mensagens D+1, D+3, D+6"
                                                    >
                                                        <Sparkles size={12}/> Régua D+
                                                    </button>

                                                    {vis.telefone && (
                                                        <button 
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                const templates = getConsolidationTemplates(vis);
                                                                handleSendWhatsApp(vis.telefone, templates[0].texto);
                                                            }} 
                                                            className="bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-600 hover:text-white p-1.5 rounded-lg transition-colors border border-emerald-200/60 dark:border-emerald-800/60 cursor-pointer" 
                                                            title="WhatsApp Direto (Boas-Vindas)"
                                                        >
                                                            <MessageCircle size={15}/>
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}

                                {colVisitantes.length === 0 && (
                                    <div className="h-28 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 gap-1.5 p-4 text-center">
                                        <CheckSquare size={18} className="opacity-50"/>
                                        <span className="text-xs font-medium">Arraste um visitante para cá</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Régua de Consolidação Modal (Templates D+1, D+3, D+6) */}
            {selectedTemplateModal && (
                <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-entrance">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                        {/* Header */}
                        <div className="px-6 py-4 bg-slate-900 dark:bg-slate-950 text-white flex justify-between items-center border-b border-slate-800">
                            <div className="flex items-center gap-3">
                                <div className="p-2.5 bg-white/10 rounded-xl">
                                    <Sparkles size={18} className="text-amber-400"/>
                                </div>
                                <div>
                                    <h3 className="text-base font-bold">Régua de Consolidação Pastoral</h3>
                                    <p className="text-xs text-slate-300">Visitante: {selectedTemplateModal.nome}</p>
                                </div>
                            </div>
                            <button 
                                onClick={() => setSelectedTemplateModal(null)}
                                className="text-slate-400 hover:text-white p-2 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                                aria-label="Fechar modal"
                            >
                                ✕
                            </button>
                        </div>

                        {/* Templates List */}
                        <div className="p-5 overflow-y-auto space-y-4 custom-scrollbar flex-1 bg-slate-50/70 dark:bg-slate-950/40">
                            <div className="bg-blue-50/80 dark:bg-blue-950/40 p-3.5 rounded-xl border border-blue-200/70 dark:border-blue-800/60 flex items-start gap-2.5 text-xs text-blue-900 dark:text-blue-200">
                                <HelpCircle size={16} className="shrink-0 text-blue-600 dark:text-blue-400 mt-0.5"/>
                                <p className="leading-relaxed">
                                    A <strong>Régua de Consolidação</strong> dispara mensagens bíblicas e acolhedoras para manter o vínculo com o visitante nos momentos-chave pós-culto.
                                </p>
                            </div>

                            {getConsolidationTemplates(selectedTemplateModal).map((tmpl, idx) => (
                                <div key={idx} className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-3">
                                    <div className="space-y-0.5">
                                        <div className="flex items-center gap-2 text-xs">
                                            <span className={`font-bold tabular-nums ${tmpl.badgeColor}`}>{tmpl.regua}</span>
                                            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                                            <h5 className="font-bold text-slate-900 dark:text-slate-100">{tmpl.titulo}</h5>
                                        </div>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">{tmpl.desc}</p>
                                    </div>

                                    <div className="bg-slate-50/80 dark:bg-slate-800/60 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 text-xs text-slate-700 dark:text-slate-200 whitespace-pre-wrap font-sans leading-relaxed">
                                        {tmpl.texto}
                                    </div>

                                    <div className="flex justify-end items-center gap-2 pt-1">
                                        <button
                                            onClick={() => {
                                                copyToClipboard(tmpl.texto);
                                                addToast("Texto copiado com sucesso!", "success");
                                            }}
                                            className="px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                                        >
                                            <Copy size={13}/> Copiar
                                        </button>
                                        <button
                                            onClick={() => handleSendWhatsApp(selectedTemplateModal.telefone, tmpl.texto)}
                                            className="px-4 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                                        >
                                            <Send size={13}/> Disparar WhatsApp
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Footer */}
                        <div className="px-5 py-3.5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex justify-between items-center">
                            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium tabular-nums">
                                Fone: {selectedTemplateModal.telefone || 'Não informado'}
                            </span>
                            <button
                                onClick={() => setSelectedTemplateModal(null)}
                                className="px-4 py-2 bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 dark:hover:bg-slate-600 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                            >
                                Fechar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ModuleVisitantes;
