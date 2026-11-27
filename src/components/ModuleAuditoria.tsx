import React, { useState, useContext, memo } from 'react';
import { 
  ShieldCheck, Check, GitBranch, ArrowUpCircle, ArrowDownCircle, User, Clock, 
  X, AlertCircle, FileText, Landmark, Calendar, Badge, Info, CheckCircle2, AlertTriangle
} from 'lucide-react';

import {
  ChurchContext, GenericTable, Button
} from '../App';

// Helper to check and retrieve diff array
const getDiffFields = (tipoItem: string, antes: any, depois: any) => {
  const fieldsToCompare = tipoItem === 'financeiro' 
      ? ['descricao', 'valor', 'tipo', 'status', 'data_vencimento', 'data_competencia', 'categoria', 'forma_pagamento', 'obs']
      : ['nome', 'email', 'telefone', 'cargo', 'status', 'data_nascimento', 'cpf', 'congregacao_id', 'sexo', 'estado_civil', 'bairro'];
      
  const diffs: { field: string; antesVal: any; depoisVal: any; changed: boolean }[] = [];
  
  const keys = Array.from(new Set([
      ...fieldsToCompare, 
      ...Object.keys(antes || {}), 
      ...Object.keys(depois || {})
  ])).filter(k => !['id', 'historico', 'alteracoes', 'created_at', 'deleted', '_collection_key', '_type_label', 'foto', 'logo', 'comprovante'].includes(k));

  keys.forEach(k => {
      const aVal = antes ? antes[k] : undefined;
      const dVal = depois ? depois[k] : undefined;
      
      let isDifferent = false;
      if (typeof aVal === 'number' && typeof dVal === 'number') {
          isDifferent = aVal !== dVal;
      } else {
          isDifferent = String(aVal || '') !== String(dVal || '');
      }
      
      if (aVal !== undefined || dVal !== undefined) {
          diffs.push({
              field: k,
              antesVal: aVal,
              depoisVal: dVal,
              changed: isDifferent
          });
      }
  });
  
  return diffs;
};

// Simple parser for legacy details strings if direct data is missing
const parseDetailsForDiff = (detalhes: string, liveItem: any) => {
  let antes = liveItem ? { ...liveItem } : {};
  let depois = liveItem ? { ...liveItem } : {};
  
  if (!detalhes) return { antes, depois };
  
  const valorMatch = detalhes.match(/Valor alterado de R\$\s*([\d.,]+)\s*para R\$\s*([\d.,]+)/i);
  if (valorMatch) {
      antes.valor = parseFloat(valorMatch[1].replace('.', '').replace(',', '.'));
      depois.valor = parseFloat(valorMatch[2].replace('.', '').replace(',', '.'));
  }
  
  const statusMatch = detalhes.match(/Status alterado de ["']?([^"']+)["']?\s*para\s*["']?([^"']+)["']?/i);
  if (statusMatch) {
      antes.status = statusMatch[1].toLowerCase();
      depois.status = statusMatch[2].toLowerCase();
  }
  
  const descMatch = detalhes.match(/Descrição alterada de ["']?([^"']+)["']?\s*para\s*["']?([^"']+)["']?/i);
  if (descMatch) {
      antes.descricao = descMatch[1];
      depois.descricao = descMatch[2];
  }
  
  return { antes, depois };
};

// Exporting component
const ModuleAuditoria = memo(() => {
    const { db } = useContext(ChurchContext);
    const [selectedLog, setSelectedLog] = useState<any | null>(null);
    
    // Sort logs from most recent to oldest
    const logsOrdenados = [...(db.auditoria || [])].sort((a, b) => new Date(b.data_hora).getTime() - new Date(a.data_hora).getTime());

    const findLiveItem = (tipoItem: string, id: string) => {
        if (!id) return null;
        if (tipoItem === 'financeiro') {
            return db.financeiro?.find((f: any) => f.id === id);
        }
        if (tipoItem === 'membros') {
            return db.membros?.find((m: any) => m.id === id);
        }
        return null;
    };

    const handleShowDiff = (log: any) => {
        setSelectedLog(log);
    };

    const columns = [
        { header: 'Data/Hora', key: 'data_hora', render: l => { const d = new Date(l.data_hora); return <div className="text-xs tabular-nums"><strong className="text-slate-900 dark:text-slate-100">{d.toLocaleDateString('pt-BR')}</strong><br/><span className="text-slate-500 dark:text-slate-400">{d.toLocaleTimeString('pt-BR')}</span></div>; } },
        { header: 'Usuário', key: 'usuario_nome', render: l => <span className="font-semibold text-slate-800 dark:text-slate-200">{l.usuario_nome}</span> },
        { header: 'Ação', key: 'acao', render: l => {
            const colors = {
                'CRIAÇÃO': 'text-emerald-700 dark:text-emerald-400',
                'EDIÇÃO': 'text-blue-700 dark:text-blue-400',
                'EXCLUSÃO_LÓGICA': 'text-amber-700 dark:text-amber-400',
                'RESTAURAÇÃO': 'text-indigo-700 dark:text-indigo-400',
                'EXCLUSÃO_PERMANENTE': 'text-rose-700 dark:text-rose-400',
                'BAIXA_FINANCEIRA': 'text-teal-700 dark:text-teal-400',
                'BAIXA_CARNE': 'text-teal-700 dark:text-teal-400',
                'LOGIN': 'text-slate-700 dark:text-slate-300'
            };
            return <span className={`text-xs font-semibold ${colors[l.acao] || 'text-slate-700 dark:text-slate-300'}`}>{l.acao.replace('_', ' ')}</span>;
        } },
        { header: 'Módulo/Tabela', key: 'tipo_item', render: l => <span className="text-xs text-slate-500 dark:text-slate-400 font-medium capitalize">{l.tipo_item}</span> },
        { header: 'Detalhes', key: 'detalhes', render: l => <span className="text-xs text-slate-700 dark:text-slate-300">{l.detalhes}</span> }
    ];

    // Compute diff data for the modal
    const diffData = React.useMemo(() => {
        if (!selectedLog) return null;
        
        let antes = selectedLog.dados_antes;
        let depois = selectedLog.dados_depois;
        
        // If data properties are missing, try to locate live item and parse details description
        if (!antes && !depois) {
            const liveItem = findLiveItem(selectedLog.tipo_item, selectedLog.item_id);
            if (selectedLog.acao === 'CRIAÇÃO') {
                depois = liveItem || {};
                antes = null;
            } else if (selectedLog.acao === 'EDIÇÃO') {
                const parsed = parseDetailsForDiff(selectedLog.detalhes, liveItem);
                antes = parsed.antes;
                depois = parsed.depois;
            } else if (selectedLog.acao.includes('EXCLUSÃO')) {
                antes = liveItem || {};
                depois = null;
            }
        }

        const fields = getDiffFields(selectedLog.tipo_item, antes, depois);
        return {
            antes,
            depois,
            fields
        };
    }, [selectedLog, db]);

    return (
        <div className="h-full flex flex-col space-y-5 animate-entrance">
            <div className="flex flex-wrap justify-between items-center gap-4 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 bg-slate-900 dark:bg-slate-800 rounded-xl text-white border border-slate-800 dark:border-slate-700 flex items-center justify-center shrink-0">
                        <ShieldCheck size={24}/>
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">Auditoria & Logs</h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                            Rastreamento de atividades e alterações de dados no sistema · {logsOrdenados.length} {logsOrdenados.length === 1 ? 'registro' : 'registros'}
                        </p>
                    </div>
                </div>
            </div>
            
            <div className="flex-1 overflow-hidden">
                <GenericTable 
                    title="" 
                    type="auditoria" 
                    data={logsOrdenados} 
                    columns={columns} 
                    customActions={(l) => {
                        const canShowDiff = l.tipo_item === 'membros' || l.tipo_item === 'financeiro';
                        if (!canShowDiff) return null;
                        return (
                            <Button 
                                onClick={() => handleShowDiff(l)} 
                                variant="secondary" 
                                className="flex items-center gap-1.5 py-1.5 px-3 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                                title="Ver Alterações Detalhadas"
                            >
                                <GitBranch size={13} className="text-indigo-600 dark:text-indigo-400"/> DIFF
                            </Button>
                        );
                    }} 
                    showDeleted={true} 
                />
            </div>

            {/* Visual Diff Checker Modal */}
            {selectedLog && diffData && (
                <div className="fixed inset-0 bg-slate-950/75 z-[10000] flex items-center justify-center p-4 backdrop-blur-xs animate-fade-in">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col border border-slate-200 dark:border-slate-800">
                        {/* Modal Header */}
                        <div className="bg-slate-900 dark:bg-slate-950 text-white px-6 py-4 flex justify-between items-center border-b border-slate-800">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-white/10 rounded-xl text-indigo-400">
                                    <GitBranch size={20}/>
                                </div>
                                <div>
                                    <h3 className="text-base font-bold">Visualizador de Alterações</h3>
                                    <p className="text-xs text-slate-400 font-mono tabular-nums">ID do Registro: {selectedLog.item_id || 'N/A'}</p>
                                </div>
                            </div>
                            <button 
                                onClick={() => setSelectedLog(null)} 
                                className="p-2 hover:bg-white/10 rounded-xl transition-colors text-slate-400 hover:text-white cursor-pointer"
                                aria-label="Fechar modal"
                            >
                                <X size={18}/>
                            </button>
                        </div>

                        {/* Log Metadata Header */}
                        <div className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200/80 dark:border-slate-800 px-6 py-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                            <div className="space-y-1">
                                <span className="text-slate-500 dark:text-slate-400 font-medium block text-[11px]">Ação Executada</span>
                                <span className="font-bold text-slate-900 dark:text-slate-100 text-xs">{selectedLog.acao.replace('_', ' ')}</span>
                            </div>
                            <div className="space-y-1">
                                <span className="text-slate-500 dark:text-slate-400 font-medium block text-[11px]">Operador</span>
                                <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 text-xs">
                                    <User size={13} className="text-slate-400 shrink-0" /> {selectedLog.usuario_nome}
                                </span>
                            </div>
                            <div className="space-y-1">
                                <span className="text-slate-500 dark:text-slate-400 font-medium block text-[11px]">Data & Hora</span>
                                <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 text-xs tabular-nums">
                                    <Clock size={13} className="text-slate-400 shrink-0" /> {new Date(selectedLog.data_hora).toLocaleString('pt-BR')}
                                </span>
                            </div>
                            <div className="space-y-1">
                                <span className="text-slate-500 dark:text-slate-400 font-medium block text-[11px]">Tabela / Módulo</span>
                                <span className="font-semibold text-indigo-600 dark:text-indigo-400 text-xs capitalize inline-block">
                                    {selectedLog.tipo_item}
                                </span>
                            </div>
                        </div>

                        {/* Content Scroll Area */}
                        <div className="flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar">
                            {/* Short Summary Description */}
                            <div className="flex items-start gap-3 bg-indigo-50/60 dark:bg-indigo-950/40 border border-indigo-200/60 dark:border-indigo-800/60 rounded-xl p-4">
                                <Info size={16} className="text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                                <div className="space-y-1 text-xs">
                                    <span className="font-bold text-indigo-900 dark:text-indigo-200 block">Descrição Sumária</span>
                                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{selectedLog.detalhes}</p>
                                </div>
                            </div>

                            {/* Diff Table */}
                            <div className="border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-900">
                                <div className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200/80 dark:border-slate-800 px-4 py-3 grid grid-cols-3 gap-4 text-xs font-bold text-slate-600 dark:text-slate-300">
                                    <div>Campo / Propriedade</div>
                                    <div>Estado Anterior</div>
                                    <div>Novo Estado</div>
                                </div>
                                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {diffData.fields.map((fieldObj, i) => {
                                        const { field, antesVal, depoisVal, changed } = fieldObj;
                                        
                                        // Display labels for cleaner UI
                                        const displayField = field.replace('_', ' ').replace('id', 'ID').toUpperCase();
                                        
                                        // Format value based on field type
                                        const formatVal = (v: any) => {
                                            if (v === null || v === undefined || v === '') {
                                                return <span className="text-slate-400 dark:text-slate-500 italic">Vazio</span>;
                                            }
                                            if (typeof v === 'boolean') {
                                                return v ? 'SIM' : 'NÃO';
                                            }
                                            if (field === 'valor') {
                                                return <span className="tabular-nums">R$ {Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>;
                                            }
                                            return String(v);
                                        };

                                        return (
                                            <div 
                                                key={i} 
                                                className={`px-4 py-3 grid grid-cols-1 md:grid-cols-3 gap-2 md:gap-4 items-center text-xs transition-colors ${
                                                    changed ? 'bg-amber-50/40 dark:bg-amber-950/20' : ''
                                                }`}
                                            >
                                                {/* Field Name */}
                                                <div className="font-semibold text-slate-700 dark:text-slate-300">
                                                    {displayField}
                                                </div>

                                                {/* Estado Anterior (Red highlight if changed) */}
                                                <div className="font-medium">
                                                    {changed ? (
                                                        <span className="inline-flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950/50 border border-rose-200/80 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 px-2 py-1 rounded-lg font-semibold line-through">
                                                            <ArrowDownCircle size={12} className="shrink-0" /> {formatVal(antesVal)}
                                                        </span>
                                                    ) : (
                                                        <span className="text-slate-600 dark:text-slate-400">{formatVal(antesVal)}</span>
                                                    )}
                                                </div>

                                                {/* Estado Novo (Green highlight if changed) */}
                                                <div className="font-medium">
                                                    {changed ? (
                                                        <span className="inline-flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 px-2 py-1 rounded-lg font-semibold">
                                                            <ArrowUpCircle size={12} className="shrink-0" /> {formatVal(depoisVal)}
                                                        </span>
                                                    ) : (
                                                        <span className="text-slate-600 dark:text-slate-400">{formatVal(depoisVal)}</span>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}

                                    {diffData.fields.length === 0 && (
                                        <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400 italic">
                                            Nenhum campo estrutural foi modificado neste evento.
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div className="bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-6 py-4 flex justify-end items-center">
                            <Button onClick={() => setSelectedLog(null)} variant="secondary" className="py-2 px-5 text-xs font-semibold rounded-xl cursor-pointer">
                                Fechar Painel
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
});

export default ModuleAuditoria;
