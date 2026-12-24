import { generatePixPayload } from "../utils/pixHelper";
import { InformeRendimentosIRPF } from "./InformeRendimentosIRPF";
import React, { useState, useContext, useMemo } from "react";
import { createPortal } from "react-dom";
import { 
  DollarSign, TrendingUp, TrendingDown, ArrowUpCircle, ArrowDownCircle, 
  Printer, Download, Calendar, CheckCircle, AlertCircle, FileText, 
  Filter, Receipt, RefreshCw, Sparkles, User, CreditCard, ShieldCheck, 
  PieChart as PieChartIcon, Check, Copy, Clock, Layers,
  Heart, Zap, Loader2, Search, X, CheckCheck, Eye, Upload
} from "lucide-react";
import { ChurchContext } from "../context/ChurchContext";
import { Button, formatDateLocal, getTodayDate, copyToClipboard } from "../utils/sharedHelpers";
import { isLancamentoValidado, isLancamentoPendenteConfirmacao } from "../utils/financialAudit";

const PortalFinanceiro = ({ user, db, isTesoureiro }) => {
    const { addToast, dbFirestore, appId, collection, addDoc, logAction, setDoc, doc, setPrintMode, setPrintData, setPreviewOpen } = useContext(ChurchContext);
    const [showInformeIRPF, setShowInformeIRPF] = useState(false);

    const handleGerarRelatorioAuditoria = () => {
        const currentDate = new Date();
        const currentYear = currentDate.getFullYear();
        const currentMonth = currentDate.getMonth();

        // filtrar todos os lançamentos financeiros do mês atual
        const lancamentosMesAtual = (db.financeiro || []).filter((item: any) => {
            const dStr = item.data_competencia || item.data_vencimento || item.data_pagamento || item.created_at;
            if (!dStr) return false;
            const dateOfItem = new Date(dStr);
            return dateOfItem.getFullYear() === currentYear && dateOfItem.getMonth() === currentMonth;
        });

        setPrintData({
            financeiro: lancamentosMesAtual,
            igreja: db.igreja
        });
        setPrintMode('rel_auditoria_financeira');
        setPreviewOpen(true);
        addToast("A gerar relatório de auditoria...", "success");
    };
    
    // Helpres para máscara de moeda BRL (BRL Currency Mask Helpers)
    const parseBRLToFloat = (value: string | number) => {
        if (!value) return 0;
        if (typeof value === 'number') return value;
        const cleanValue = value.replace(/\D/g, "");
        if (!cleanValue) return 0;
        return parseInt(cleanValue, 10) / 100;
    };

    const formatBRL = (value: string | number) => {
        if (value === undefined || value === null) return "";
        let cleanValue = "";
        if (typeof value === 'number') {
            cleanValue = Math.round(value * 100).toString();
        } else {
            cleanValue = value.replace(/\D/g, "");
        }
        if (!cleanValue) return "";
        const cents = parseInt(cleanValue, 10);
        const floatValue = cents / 100;
        return floatValue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    };

    // Funções para manipular comprovantes de contribuição pelo membro
    const handleUploadComprovante = (e, item) => {
        const file = e.target.files?.[0];
        if (!file) return;
        
        if (file.size > 500 * 1024) {
            addToast("O comprovante deve ter no máximo 500KB.", "warning");
            return;
        }
        
        const reader = new FileReader();
        reader.onloadend = async () => {
            try {
                const base64Data = reader.result;
                if (!item.id) {
                    addToast("Não foi possível encontrar a ID do registro.", "error");
                    return;
                }
                await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'financeiro', item.id), { comprovante: base64Data }, { merge: true });
                logAction('EDIÇÃO', `Membro alterou/enviou comprovante das dízimas/oferta: R$ ${item.valor}`, 'financeiro', item.id);
                addToast("Comprovante enviado com sucesso!", "success");
            } catch (error) {
                console.error(error);
                addToast("Erro ao guardar o comprovante no sistema.", "error");
            }
        };
        reader.readAsDataURL(file);
    };

    const downloadComprovante = (base64Str, category) => {
        try {
            const a = document.createElement('a');
            a.href = base64Str;
            a.download = `comprovante_${category.toLowerCase()}_${Date.now()}`;
            a.click();
            addToast("A abrir comprovativo...", "success");
        } catch (e) {
            addToast("Erro ao abrir comprovativo.", "error");
        }
    };

    // Estado para o fluxo de nova contribuição PIX Inteligente
    const [novaOferta, setNovaOferta] = useState({ valor: '', categoria: 'Dízimo', etapa: 1, payload: '', descricao: '', e2eId: '', comprovante: '' });
    const [isSaving, setIsSaving] = useState(false);
    const [buscaTermo, setBuscaTermo] = useState('');
    const chavePix = db.igreja?.chave_pix;

    const minhasContribuicoes = (db.financeiro || [])
        .filter(f => f.tipo === 'entrada' && (f.membro_id === user.id || f.membro_nome === user.nome))
        .sort((a, b) => new Date(b.data_competencia || 0).getTime() - new Date(a.data_competencia || 0).getTime());
    
    const minhasContribuicoesFiltradas = useMemo(() => {
        const term = buscaTermo.toLowerCase();
        return minhasContribuicoes.filter(f => {
            if (!term) return true;
            const cat = (f.categoria || '').toLowerCase();
            const desc = (f.descricao || '').toLowerCase();
            const forma = (f.forma_pagamento || '').toLowerCase();
            const valorStr = String(f.valor || '');
            return cat.includes(term) || desc.includes(term) || forma.includes(term) || valorStr.includes(term);
        });
    }, [minhasContribuicoes, buscaTermo]);

    // Controladoria: somente lançamentos confirmados pela Tesouraria/Banco entram nos totais reconhecidos
    const somaFiltrada = useMemo(() => {
        return minhasContribuicoesFiltradas
            .filter(f => isLancamentoValidado(f))
            .reduce((acc, curr) => acc + (parseFloat(curr.valor) || 0), 0);
    }, [minhasContribuicoesFiltradas]);
    
    const contribuicoesValidadas = minhasContribuicoes.filter(f => isLancamentoValidado(f));
    const contribuicoesPendentes = minhasContribuicoes.filter(f => isLancamentoPendenteConfirmacao(f));
    const totalContribuido = contribuicoesValidadas.reduce((acc, curr) => acc + (parseFloat(curr.valor) || 0), 0);
    const totalPendenteValidacao = contribuicoesPendentes.reduce((acc, curr) => acc + (parseFloat(curr.valor) || 0), 0);

    // NOVO: Filtrar Carnês/Campanhas do membro logado
    const meusCarnes = (db.carnes || []).filter(c => c.membro_id === user.id);

    const handleGerarPix = () => {
        if (!chavePix) return addToast("A igreja ainda não configurou uma chave PIX.", "warning");
        const numericValue = parseBRLToFloat(novaOferta.valor);
        if (numericValue <= 0) return addToast("Introduza um valor válido.", "warning");
        
        // Gera o payload exato com o valor preenchido pelo membro
        const payload = generatePixPayload(chavePix, db.igreja?.nome, db.igreja?.cidade, numericValue.toString());
        setNovaOferta({ ...novaOferta, etapa: 2, payload });
    };

    const handleSelectComprovanteEtapa2 = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 500 * 1024) {
            addToast("O comprovante deve ter no máximo 500KB.", "warning");
            return;
        }
        const reader = new FileReader();
        reader.onloadend = () => {
            setNovaOferta(prev => ({ ...prev, comprovante: String(reader.result || '') }));
            addToast("Comprovante anexado ao aviso de PIX.", "success");
        };
        reader.readAsDataURL(file);
    };

    const copyPix = () => {
        if (!novaOferta.payload) return;
        copyToClipboard(novaOferta.payload);
        addToast("Código PIX 'Copia e Cola' gerado e copiado com sucesso!", "success");
    };

    const handleConfirmarPagamento = async () => {
        setIsSaving(true);
        const dataAtual = new Date().toISOString().split('T')[0];
        try {
            const numericValue = parseBRLToFloat(novaOferta.valor);
            const descPersonalizada = novaOferta.descricao ? ` - Metadados: ${novaOferta.descricao.toUpperCase()}` : '';
            const novaEntrada = {
                tipo: 'entrada',
                valor: numericValue,
                categoria: novaOferta.categoria,
                descricao: `Contribuição via Portal (${novaOferta.categoria})${descPersonalizada}`,
                data_competencia: dataAtual,
                data_pagamento: '',
                forma_pagamento: 'PIX',
                status: 'pendente', // Controladoria: permanece pendente até confirmação bancária/tesouraria
                conciliado: false,
                verificado_bancario: false,
                origem_lancamento: 'portal_membro_pix',
                origem_conciliacao: 'aguardando_conciliacao',
                codigo_e2e_informado: novaOferta.e2eId.trim(),
                comprovante: novaOferta.comprovante || null,
                membro_id: user.id,
                membro_nome: user.nome,
                congregacao_id: user.congregacao_id || 'sede',
                created_at: new Date().toISOString()
            };

            const docRef = await addDoc(collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'financeiro'), novaEntrada);
            logAction('CRIAÇÃO', `Membro enviou aviso de pagamento PIX de ${formatBRL(novaOferta.valor)} (aguardando conciliação)`, 'financeiro', docRef.id);
            
            addToast('Aviso registrado como PENDENTE! O valor será validado após conferência bancária pela Tesouraria.', 'success');
            setNovaOferta({ valor: '', categoria: 'Dízimo', etapa: 1, payload: '', descricao: '', e2eId: '', comprovante: '' });
        } catch (e) {
            console.error(e);
            addToast('Erro ao comunicar com a secretaria.', 'error');
        }
        setIsSaving(false);
    };

    return (
        <div id="portal_financas" className="space-y-6 animate-entrance pb-10">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200/70 dark:border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                        <DollarSign size={22}/>
                    </div>
                    <div>
                        <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">Meus Dízimos e Ofertas</h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">Contribua via PIX, acompanhe comprovantes e emita seu informe anual.</p>
                    </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
                    <button 
                        onClick={() => setShowInformeIRPF(true)}
                        className="flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-colors shadow-xs cursor-pointer"
                    >
                        <Receipt size={15}/> Comprovante Anual IRPF
                    </button>
                    {isTesoureiro && (
                        <button 
                            onClick={handleGerarRelatorioAuditoria}
                            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-colors shadow-xs cursor-pointer"
                        >
                            <ShieldCheck size={15}/> Relatório de Auditoria (Mês Atual)
                        </button>
                    )}
                </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-6 sm:p-7 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-xs flex items-center justify-between border border-emerald-500/40 md:col-span-1">
                    <div className="min-w-0">
                        <p className="text-emerald-100 text-[11px] font-bold uppercase tracking-wider mb-1.5">Total Confirmado</p>
                        <h3 className="text-3xl font-black truncate tabular-nums tracking-tight">R$ {totalContribuido.toFixed(2)}</h3>
                        <p className="text-[11px] text-emerald-100/80 font-medium mt-1.5 tabular-nums">{contribuicoesValidadas.length} contribuição(ões) validada(s)</p>
                        {contribuicoesPendentes.length > 0 && (
                            <p className="text-[10px] text-amber-200 font-bold mt-2 bg-black/15 px-2 py-1 rounded-lg inline-block tabular-nums">
                                + R$ {totalPendenteValidacao.toFixed(2)} aguardando conciliação ({contribuicoesPendentes.length})
                            </p>
                        )}
                    </div>
                    <div className="p-3.5 bg-white/15 rounded-xl border border-white/20 shrink-0"><Heart size={24}/></div>
                </div>

                {/* --- MÓDULO INOVADOR DE PIX COM VALOR EXATO --- */}
                <div className="md:col-span-2 bg-white dark:bg-slate-900 rounded-2xl shadow-xs border border-slate-200/80 dark:border-slate-800 overflow-hidden relative">
                    <div className="p-6 sm:p-7 relative z-10">
                        {novaOferta.etapa === 1 ? (
                            <>
                                <h3 className="font-extrabold text-lg text-slate-900 dark:text-white flex items-center gap-2 mb-1">
                                    <Zap size={18} className="text-emerald-500 fill-emerald-500"/> Realizar Contribuição (PIX)
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mb-5">Preencha o valor e escolha o destino. O sistema irá gerar um código PIX com a quantia exata para o seu banco.</p>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
                                    <div className="space-y-3.5">
                                        <div className="space-y-1.5">
                                            <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">Valor a Transferir</label>
                                            <input 
                                                type="text" 
                                                inputMode="numeric"
                                                placeholder="R$ 0,00"
                                                value={novaOferta.valor}
                                                onChange={(e) => {
                                                    const raw = e.target.value;
                                                    const formatted = formatBRL(raw);
                                                    setNovaOferta({...novaOferta, valor: formatted});
                                                }}
                                                className="w-full bg-slate-50/70 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 rounded-xl py-2.5 px-4 text-emerald-600 dark:text-emerald-400 font-black text-lg focus:border-emerald-500 outline-none tabular-nums transition-colors"
                                            />
                                        </div>
                                        
                                        {/* Botões de Valores Rápidos (Presets) */}
                                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                                            {[20, 50, 100, 200, 500].map((val) => (
                                                <button 
                                                    key={val}
                                                    type="button"
                                                    onClick={() => {
                                                        const brixValue = formatBRL((val * 100).toString());
                                                        setNovaOferta(prev => ({...prev, valor: brixValue}));
                                                    }}
                                                    className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-500/15 border border-slate-200 dark:border-slate-700 hover:border-emerald-300 dark:hover:border-emerald-500/40 hover:text-emerald-700 dark:hover:text-emerald-400 rounded-lg text-[11px] font-bold tracking-tight text-slate-600 dark:text-slate-300 transition-colors cursor-pointer tabular-nums"
                                                >
                                                    R$ {val}
                                                </button>
                                            ))}
                                            <button 
                                                type="button"
                                                onClick={() => setNovaOferta(prev => ({...prev, valor: ''}))}
                                                className="px-3 py-1.5 bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 border border-rose-200/70 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 rounded-lg text-[11px] font-bold tracking-tight transition-colors cursor-pointer"
                                            >
                                                Limpar
                                            </button>
                                        </div>
                                    </div>
                                    
                                    <div className="space-y-3.5">
                                        <div className="space-y-1.5">
                                            <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">Destino / Categoria</label>
                                            <select 
                                                value={novaOferta.categoria}
                                                onChange={(e) => setNovaOferta({...novaOferta, categoria: e.target.value || ""})}
                                                className="w-full bg-slate-50/70 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 rounded-xl py-3 px-4 text-slate-800 dark:text-slate-100 font-bold text-sm focus:border-emerald-500 outline-none cursor-pointer transition-colors"
                                            >
                                                <option value="Dízimo">Dízimo Mensal</option>
                                                <option value="Oferta">Oferta Alçada</option>
                                                <option value="Missões">Carnê / Voto de Missões</option>
                                                <option value="Construção">Campanha de Construção</option>
                                            </select>
                                        </div>

                                        <div className="space-y-1.5">
                                            <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">Observação / Descrição (Opcional)</label>
                                            <input 
                                                type="text" 
                                                placeholder="Ex: Dízimo de Maio, Oferta de Missões..."
                                                value={novaOferta.descricao}
                                                onChange={e => setNovaOferta({...novaOferta, descricao: e.target.value})}
                                                className="w-full bg-slate-50/70 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 rounded-xl py-3 px-4 text-slate-800 dark:text-slate-100 text-xs font-semibold focus:border-emerald-500 outline-none transition-colors"
                                            />
                                        </div>
                                    </div>
                                </div>
                                <Button onClick={handleGerarPix} variant="success" className="w-full py-3 cursor-pointer flex items-center justify-center gap-2">
                                    <Zap size={16} /> Gerar Código PIX
                                </Button>
                            </>
                        ) : (
                            <div className="flex flex-col md:flex-row items-center gap-6 animate-scale-in">
                                <div className="bg-white p-2.5 rounded-2xl shrink-0 border border-emerald-200 dark:border-emerald-500/30 shadow-xs">
                                    <img src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(novaOferta.payload)}&color=047857`} alt="QR Code PIX" className="w-32 h-32 object-contain rounded-xl"/>
                                </div>
                                <div className="flex-1 text-center md:text-left w-full">
                                    <h3 className="font-extrabold text-emerald-600 dark:text-emerald-400 text-lg mb-1">PIX Pronto a Pagar</h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 font-bold mb-4 uppercase tracking-wider tabular-nums">
                                        {novaOferta.categoria} · <span className="text-slate-900 dark:text-white">{formatBRL(novaOferta.valor)}</span>
                                    </p>
                                    
                                    <Button onClick={copyPix} variant="secondary" className="w-full justify-center mb-2.5">
                                        <Copy size={16}/> Copiar "PIX Copia e Cola"
                                    </Button>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3 text-left">
                                        <input
                                            type="text"
                                            value={novaOferta.e2eId}
                                            onChange={(e) => setNovaOferta(prev => ({ ...prev, e2eId: e.target.value }))}
                                            placeholder="ID E2E do comprovante (opcional)"
                                            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-slate-800 dark:text-slate-100 outline-none focus:border-emerald-500"
                                        />
                                        <label className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-dashed border-emerald-300 dark:border-emerald-700 bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-300 text-xs font-bold cursor-pointer hover:bg-emerald-50 transition-colors">
                                            <Upload size={14} />
                                            <span>{novaOferta.comprovante ? 'Comprovante anexado' : 'Anexar comprovante'}</span>
                                            <input
                                                type="file"
                                                accept="image/*,application/pdf"
                                                onChange={handleSelectComprovanteEtapa2}
                                                className="hidden"
                                            />
                                        </label>
                                    </div>
                                    
                                    <Button onClick={handleConfirmarPagamento} disabled={isSaving} variant="success" className="w-full justify-center">
                                        {isSaving ? <Loader2 size={18} className="animate-spin"/> : <CheckCircle size={18}/>} 
                                        {isSaving ? 'A Enviar...' : 'Já Paguei — Enviar para Conciliação Bancária'}
                                    </Button>
                                    <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-2 font-medium">
                                        O lançamento ficará em <strong>Em Análise</strong> e só entrará no saldo oficial e no informe IRPF após confirmação real pela Tesouraria.
                                    </p>
                                    
                                    <button onClick={() => setNovaOferta({...novaOferta, etapa: 1})} className="w-full mt-2.5 text-[11px] font-bold text-slate-400 hover:text-rose-500 uppercase tracking-wider transition-colors cursor-pointer">
                                        Cancelar / Voltar
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xs border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 overflow-hidden">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
                    <div>
                        <h3 className="font-extrabold text-slate-900 dark:text-white text-base sm:text-lg">Meu Histórico Financeiro</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Verifique os registos das suas contribuições</p>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                        <div className="relative flex-1 sm:flex-none">
                            <Search className="absolute left-3 top-2.5 text-slate-400" size={15}/>
                            <input 
                                type="text" 
                                placeholder="Buscar dízimo, oferta ou valor..." 
                                value={buscaTermo} 
                                onChange={e => setBuscaTermo(e.target.value)} 
                                className="pl-9 pr-8 py-2 border border-slate-200 dark:border-slate-700 rounded-xl w-full sm:w-64 text-sm outline-none focus:border-emerald-500 bg-slate-50/70 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 text-slate-900 dark:text-slate-100 transition-colors"
                            />
                            {buscaTermo && (
                                <button onClick={() => setBuscaTermo('')} className="absolute right-2.5 top-2.5 text-slate-400 hover:text-rose-500 cursor-pointer">
                                    <X size={14}/>
                                </button>
                            )}
                        </div>
                        <span className="bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold px-2.5 py-1.5 rounded-lg uppercase tracking-wider border border-emerald-200/70 dark:border-emerald-500/30">Transações</span>
                    </div>
                </div>

                {/* CARD DE RESUMO DINÂMICO NO TOPO DA TABELA */}
                <div className="bg-emerald-50/60 dark:bg-emerald-500/10 border border-emerald-200/70 dark:border-emerald-500/20 rounded-xl p-4 mb-5 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <span className="p-2.5 bg-emerald-600 text-white rounded-xl shrink-0">
                            <TrendingUp size={17}/>
                        </span>
                        <div>
                            <p className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider leading-none mb-1">Soma dos Valores Confirmados (Filtrados)</p>
                            <p className="text-xs text-slate-600 dark:text-slate-400">Somente contribuições conciliadas pela Tesouraria entram neste total</p>
                        </div>
                    </div>
                    <div className="text-right flex flex-col items-center sm:items-end tabular-nums">
                        <span className="text-xl font-black text-emerald-700 dark:text-emerald-400 leading-none">R$ {somaFiltrada.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold mt-1">{minhasContribuicoesFiltradas.filter(f => isLancamentoValidado(f)).length} confirmado(s) de {minhasContribuicoesFiltradas.length}</span>
                    </div>
                </div>

                {minhasContribuicoesFiltradas.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="text-[11px] uppercase font-bold text-slate-400 dark:text-slate-500 border-b border-slate-200/80 dark:border-slate-800">
                                <tr>
                                    <th className="pb-3 pr-4">Data</th>
                                    <th className="pb-3 pr-4">Tipo/Categoria</th>
                                    <th className="pb-3 pr-4 text-right">Valor (R$)</th>
                                    <th className="pb-3 text-center">Status (Tesouraria)</th>
                                    <th className="pb-3 text-center">Ação</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                                {minhasContribuicoesFiltradas.map((f, i) => {
                                    const pendenteValidacao = isLancamentoPendenteConfirmacao(f);
                                    return (
                                    <tr key={i} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                                        <td className="py-3.5 pr-4 font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap tabular-nums">{formatDateLocal(f.data_competencia)}</td>
                                        <td className="py-3.5 pr-4">
                                            <span className="font-bold text-slate-900 dark:text-white block leading-tight">{f.categoria}</span>
                                            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold uppercase">{f.forma_pagamento || 'PIX'}</span>
                                        </td>
                                        <td className="py-3.5 pr-4 text-right font-black text-emerald-600 dark:text-emerald-400 whitespace-nowrap tabular-nums">R$ {parseFloat(f.valor).toFixed(2)}</td>
                                        <td className="py-3.5 text-center">
                                            {pendenteValidacao ? (
                                                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400 px-2 py-1 rounded-md border border-amber-200/70 dark:border-amber-500/30">
                                                    <Clock size={10}/> Em Análise
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 px-2 py-1 rounded-md border border-emerald-200/70 dark:border-emerald-500/30">
                                                    <CheckCheck size={10}/> Confirmado
                                                </span>
                                            )}
                                        </td>
                                        <td className="py-3.5 text-center">
                                            <div className="flex items-center justify-center gap-2">
                                                {f.comprovante ? (
                                                    <button
                                                        onClick={() => downloadComprovante(f.comprovante, f.categoria)}
                                                        className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/15 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 px-2.5 py-1.5 rounded-lg border border-indigo-200/70 dark:border-indigo-500/30 transition-colors select-none cursor-pointer"
                                                        title="Ver Comprovante"
                                                    >
                                                        <Eye size={13} />
                                                        <span>Ver</span>
                                                    </button>
                                                ) : (
                                                    <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium italic">Sem anexo</span>
                                                )}

                                                {pendenteValidacao && (
                                                    <>
                                                        <label
                                                            htmlFor={`replace-file-${f.id || i}`}
                                                            className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 bg-emerald-50 dark:bg-emerald-500/15 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 px-2.5 py-1.5 rounded-lg border border-emerald-200/70 dark:border-emerald-500/30 cursor-pointer transition-colors select-none"
                                                            title={f.comprovante ? "Substituir Comprovante" : "Anexar Comprovante"}
                                                        >
                                                            <Upload size={13} />
                                                            <span>{f.comprovante ? "Substituir" : "Enviar"}</span>
                                                        </label>
                                                        <input
                                                            type="file"
                                                            id={`replace-file-${f.id || i}`}
                                                            className="hidden"
                                                            accept="image/*,application/pdf"
                                                            onChange={(e) => handleUploadComprovante(e, f)}
                                                        />
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="text-center py-10 flex flex-col items-center">
                        <Receipt size={38} className="text-slate-300 dark:text-slate-700 mb-3"/>
                        <p className="text-slate-500 dark:text-slate-400 text-sm font-bold">Nenhum registo de contribuição encontrado.</p>
                    </div>
                )}
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xs border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 overflow-hidden">
                <h3 className="font-extrabold text-slate-900 dark:text-white text-base mb-5">Minhas Campanhas e Carnês</h3>
                {meusCarnes.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {meusCarnes.map(carne => {
                            const totalPago = (carne.parcelas || []).filter(p => p.status === 'pago').reduce((a, b) => a + (parseFloat(b.valor) || 0), 0);
                            const totalEsperado = parseFloat(carne.valor_total) || 0;
                            const perc = totalEsperado > 0 ? Math.round((totalPago / totalEsperado) * 100) : 0;
                            
                            return (
                                <div key={carne.id} className="p-4 border border-slate-200/80 dark:border-slate-800 rounded-xl bg-slate-50/70 dark:bg-slate-800/40">
                                    <h4 className="font-extrabold text-slate-900 dark:text-white uppercase tracking-wider text-xs mb-2">{carne.titulo}</h4>
                                    <div className="flex justify-between items-end mb-2 tabular-nums">
                                        <span className="text-sm font-bold text-slate-800 dark:text-slate-200">R$ {totalPago.toFixed(2)} <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">de R$ {totalEsperado.toFixed(2)}</span></span>
                                        <span className="text-xs font-black text-emerald-600 dark:text-emerald-400">{perc}%</span>
                                    </div>
                                    <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden mb-3">
                                        <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${perc}%` }}></div>
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {(carne.parcelas || []).map((p, idx) => (
                                            <div key={idx} className={`text-[9px] font-bold px-2 py-0.5 rounded-md border tabular-nums ${p.status === 'pago' ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30' : 'bg-white dark:bg-slate-900 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-700'}`} title={`Vencimento: ${formatDateLocal(p.vencimento)}`}>
                                                P{p.numero}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="text-center py-8 flex flex-col items-center">
                        <CreditCard size={36} className="text-slate-300 dark:text-slate-700 mb-3"/>
                        <p className="text-slate-500 dark:text-slate-400 text-sm font-bold">Nenhum carnê ou campanha ativa.</p>
                    </div>
                )}
            </div>

            {/* MODAL INFORME ANUAL DE RENDIMENTOS / IRPF NO PORTAL DO MEMBRO */}
            {showInformeIRPF && typeof document !== 'undefined' && createPortal(
                <div 
                    className="fixed inset-0 bg-slate-950/80 z-[11000] overflow-y-auto p-3 sm:p-5 md:p-8 backdrop-blur-xs flex justify-center items-start"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) setShowInformeIRPF(false);
                    }}
                >
                    <div className="w-full max-w-5xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl p-4 md:p-6 my-auto border border-slate-200/80 dark:border-slate-800">
                        <InformeRendimentosIRPF isPortalView={true} initialMembroId={user?.id} onClose={() => setShowInformeIRPF(false)} />
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
};

export default PortalFinanceiro;
export { PortalFinanceiro };
