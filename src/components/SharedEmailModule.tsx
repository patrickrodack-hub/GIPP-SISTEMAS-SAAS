import React, { useState, useContext, useMemo, useRef } from 'react';
import {
  FileText, Plus, Trash2, Search, X, RefreshCw, Mail, Info, Paperclip, Check,
  Inbox, Send as SendIcon, Reply, Forward
} from 'lucide-react';
import { ChurchContext } from '../context/ChurchContext';
import { formatDateLocal } from '../utils/sharedHelpers';
import { safeText } from '../utils/appFormatters';
import { appAlert } from '../utils/appDialogs';

// --- NOVO: MÓDULO DE EMAIL INTERNO (ESTILO GMAIL) ---
// Componente de Autocomplete para Seleção de Destinatários
export const AutocompleteRecipient = ({ db, isAdmin, onSelect, selectedRecipients }) => {
    const [query, setQuery] = useState('');
    const [showDropdown, setShowDropdown] = useState(false);

    // Filtro de destinatários permitidos
    const allowedRecipients = useMemo(() => {
        let list = [];
        if (isAdmin) {
            // Admin pode enviar para todos (Usuários e Membros)
            const usuarios = db.usuarios.map(u => ({ ...u, type: 'usuario' }));
            const membros = db.membros.map(m => ({ ...m, type: 'membro' }));
            list = [...usuarios, ...membros];
        } else {
            // Membros só podem enviar para Usuários (Administração/Secretaria/Tesouraria)
            list = db.usuarios.map(u => ({ ...u, type: 'usuario' }));
        }
        // Remove os já selecionados
        return list.filter(r => !selectedRecipients.find(sr => sr.id === r.id));
    }, [db.usuarios, db.membros, isAdmin, selectedRecipients]);

    const filteredRecipients = useMemo(() => {
        if (!query) return allowedRecipients;
        return allowedRecipients.filter(r => safeText(r.nome).toLowerCase().includes(query.toLowerCase()));
    }, [query, allowedRecipients]);

    return (
        <div className="relative w-full">
            <div className="flex flex-wrap gap-2 items-center min-h-[40px] border-b border-slate-200 py-2">
                <span className="text-slate-500 text-sm font-semibold w-12 shrink-0">Para</span>
                {selectedRecipients.map(r => (
                    <div key={r.id} className="flex items-center gap-1 bg-[#E1DFDD] hover:bg-[#D2D0CE] text-slate-800 px-2 py-1 rounded-md text-xs transition-colors">
                        {r.nome}
                        <button type="button" onClick={() => onSelect(selectedRecipients.filter(sr => sr.id !== r.id))} className="hover:text-black ml-1"><X size={12}/></button>
                    </div>
                ))}
                <input 
                    type="text" 
                    className="flex-1 bg-transparent outline-none text-sm min-w-[150px]" 
                    value={query}
                    onChange={(e) => { setQuery((e.target.value || "").toUpperCase()); setShowDropdown(true); }}
                    onFocus={() => setShowDropdown(true)}
                    placeholder={selectedRecipients.length === 0 ? "Pesquisar pessoas..." : ""}
                />
            </div>
            {showDropdown && filteredRecipients.length > 0 && (
                <div className="absolute z-50 top-full left-12 w-[calc(100%-3rem)] max-h-60 overflow-y-auto bg-white border border-slate-200 rounded-md shadow-lg mt-1 custom-scrollbar">
                    {filteredRecipients.map(r => (
                        <button 
                            key={r.id}
                            type="button"
                            className="w-full text-left px-4 py-2 hover:bg-[#F3F2F1] flex items-center justify-between border-b border-slate-100 last:border-0"
                            onClick={() => {
                                onSelect([...selectedRecipients, { id: r.id, nome: r.nome, type: r.type }]);
                                setQuery('');
                                setShowDropdown(false);
                            }}
                        >
                            <div>
                                <span className="font-semibold text-sm text-slate-800 block">{r.nome}</span>
                                {r.type === 'usuario' && <span className="text-[10px] uppercase font-bold text-[#0F6CBD] tracking-wider">Administração</span>}
                            </div>
                        </button>
                    ))}
                </div>
            )}
            {/* Overlay para fechar o dropdown se clicar fora */}
            {showDropdown && <div className="fixed inset-0 z-40" onClick={() => setShowDropdown(false)}></div>}
        </div>
    );
};

export const SharedEmailModule = ({ user, isAdmin }) => {
    const { db, setDoc, doc, collection, dbFirestore, appId, addToast, addDoc, updateDoc, deleteDoc } = useContext(ChurchContext);
    const [currentFolder, setCurrentFolder] = useState('inbox'); // inbox, sent, trash
    const [selectedEmail, setSelectedEmail] = useState(null);
    const [composeData, setComposeData] = useState(null); // null = fechado, object = aberto (pode ser vazio ou pre-preenchido)
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedIds, setSelectedIds] = useState([]);

    const fileInputRef = useRef(null);
    
    // Cores oficiais do MS Outlook
    const OUTLOOK_BLUE = "#0F6CBD";
    const OUTLOOK_BG_SIDEBAR = "#F3F2F1";
    const OUTLOOK_HOVER = "#EDEBE9";

    // Configurar Compose Inicial
    const startCompose = (replyTo = null, forward = null) => {
        if (replyTo) {
            setComposeData({
                recipients: [{ id: replyTo.senderId, nome: replyTo.senderName, type: replyTo.senderType }],
                subject: `Re: ${replyTo.subject}`,
                body: `\n\n--- De: ${replyTo.senderName} ---\nEnviado: ${formatDateLocal(replyTo.timestamp)}\n\n> ${replyTo.body.replace(/\n/g, '\n> ')}`,
                attachments: []
            });
        } else if (forward) {
            setComposeData({
                recipients: [],
                subject: `Enc: ${forward.subject}`,
                body: `\n\n--- Mensagem encaminhada de ${forward.senderName} ---\n\n${forward.body}`,
                attachments: forward.attachments || [] // Inclui anexos originais (opcional)
            });
        } else {
            setComposeData({ recipients: [], subject: '', body: '', attachments: [] });
        }
    };

    const handleAttachment = (e) => {
        const file = e.target.files[0];
        if (file) {
            if (file.size > 2 * 1024 * 1024) { // Limite de 2MB para simular anexo leve
                appAlert("O anexo deve ter no máximo 2MB.", "warning");
                return;
            }
            const reader = new FileReader();
            reader.onloadend = () => {
                setComposeData(prev => ({
                    ...prev,
                    attachments: [...(prev.attachments || []), { name: file.name, data: reader.result }]
                }));
            };
            reader.readAsDataURL(file);
        }
        if (fileInputRef.current) fileInputRef.current.value = ''; // Reset input
    };

    const removeAttachment = (index) => {
        setComposeData(prev => {
            const newAtt = [...prev.attachments];
            newAtt.splice(index, 1);
            return { ...prev, attachments: newAtt };
        });
    };

    const downloadAttachment = (att) => {
        const a = document.createElement('a');
        a.href = att.data;
        a.download = att.name;
        a.click();
    };

    const sendEmail = async () => {
        if (composeData.recipients.length === 0) return addToast("Adicione pelo menos um destinatário.", "warning");
        if (!composeData.subject.trim()) return addToast("O assunto não pode estar vazio.", "warning");

        const timestamp = new Date().toISOString();
        
        try {
            // Para cada destinatário, cria um email
            for (const rec of composeData.recipients) {
                const emailDoc = {
                    senderId: user.id,
                    senderName: user.nome,
                    senderType: isAdmin ? 'usuario' : 'membro',
                    recipientId: rec.id,
                    recipientName: rec.nome,
                    recipientType: rec.type,
                    subject: composeData.subject,
                    body: composeData.body,
                    timestamp,
                    readByRecipient: false,
                    deletedBySender: false,
                    deletedByRecipient: false,
                    attachments: composeData.attachments || []
                };
                await addDoc(collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'emails'), emailDoc);
            }
            addToast("Mensagem enviada.", "success");
            setComposeData(null);
        } catch (error) {
            console.error(error);
            addToast("Erro ao enviar mensagem.", "error");
        }
    };

    // Lógica de Filtro dos Emails
    const allEmails = db.emails || [];
    
    const filteredEmails = useMemo(() => {
        let list = [];
        
        if (isAdmin) {
            if (currentFolder === 'inbox') {
                list = allEmails.filter(e => e.recipientType === 'usuario' && !e.deletedByRecipient);
            } else if (currentFolder === 'sent') {
                list = allEmails.filter(e => e.senderId === user.id && !e.deletedBySender);
            } else if (currentFolder === 'trash') {
                list = allEmails.filter(e => 
                    (e.recipientType === 'usuario' && e.deletedByRecipient) || 
                    (e.senderId === user.id && e.deletedBySender)
                );
            }
        } else {
            if (currentFolder === 'inbox') {
                list = allEmails.filter(e => e.recipientId === user.id && !e.deletedByRecipient);
            } else if (currentFolder === 'sent') {
                list = allEmails.filter(e => e.senderId === user.id && !e.deletedBySender);
            } else if (currentFolder === 'trash') {
                list = allEmails.filter(e => 
                    (e.recipientId === user.id && e.deletedByRecipient) || 
                    (e.senderId === user.id && e.deletedBySender)
                );
            }
        }

        if (searchQuery) {
            const sq = searchQuery.toLowerCase();
            list = list.filter(e => 
                e.subject.toLowerCase().includes(sq) || 
                e.senderName.toLowerCase().includes(sq) || 
                e.recipientName.toLowerCase().includes(sq) ||
                e.body.toLowerCase().includes(sq)
            );
        }

        return list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    }, [allEmails, currentFolder, isAdmin, user.id, searchQuery]);

    const unreadCount = allEmails.filter(e => 
        (isAdmin ? e.recipientType === 'usuario' : e.recipientId === user.id) && 
        !e.deletedByRecipient && 
        !e.readByRecipient
    ).length;

    const handleAction = async (action, ids) => {
        try {
            for (const id of ids) {
                const email = allEmails.find(e => e.id === id);
                if (!email) continue;
                
                const updates: any = {};
                const isSender = email.senderId === user.id;
                const isRecipient = isAdmin ? email.recipientType === 'usuario' : email.recipientId === user.id;

                if (action === 'delete') {
                    if (isSender) updates.deletedBySender = true;
                    if (isRecipient) updates.deletedByRecipient = true;
                } else if (action === 'restore') {
                    if (isSender) updates.deletedBySender = false;
                    if (isRecipient) updates.deletedByRecipient = false;
                } else if (action === 'hard_delete') {
                    await deleteDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'emails', id));
                    continue;
                } else if (action === 'mark_read') {
                    if (isRecipient) updates.readByRecipient = true;
                } else if (action === 'mark_unread') {
                    if (isRecipient) updates.readByRecipient = false;
                }

                if (Object.keys(updates).length > 0) {
                    await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'emails', id), updates, { merge: true });
                }
            }
            setSelectedIds([]);
            addToast("Ação concluída.", "success");
        } catch (error) {
            console.error(error);
            addToast("Erro ao executar ação.", "error");
        }
    };

    const openEmail = async (email) => {
        setSelectedEmail(email);
        const isRecipient = isAdmin ? email.recipientType === 'usuario' : email.recipientId === user.id;
        if (isRecipient && !email.readByRecipient) {
            try {
                await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'emails', email.id), { readByRecipient: true }, { merge: true });
            } catch (e) { console.error("Erro ao marcar lido", e); }
        }
    };

    const toggleSelect = (id) => {
        setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
    };

    return (
        <div className="h-[calc(100vh-140px)] min-h-[600px] flex flex-col md:flex-row bg-white rounded-lg shadow-xl border border-slate-300 overflow-hidden animate-entrance font-[Segoe UI,sans-serif]">
            
            {/* SIDEBAR OUTLOOK-LIKE */}
            <div className={`w-full md:w-60 flex flex-col shrink-0 border-r border-slate-200 ${selectedEmail || composeData ? 'hidden md:flex' : 'flex'}`} style={{ backgroundColor: OUTLOOK_BG_SIDEBAR }}>
                <div className="p-4 border-b border-transparent">
                    <button 
                        onClick={() => { setSelectedEmail(null); startCompose(); }}
                        className="w-full text-white rounded-[4px] py-2 px-4 flex items-center justify-center gap-2 text-sm font-semibold shadow-sm transition-colors hover:brightness-95"
                        style={{ backgroundColor: OUTLOOK_BLUE }}
                    >
                        <Plus size={16}/> Nova mensagem
                    </button>
                </div>
                <div className="flex-1 py-2 space-y-0.5 overflow-y-auto custom-scrollbar">
                    <div className="px-4 py-2 text-[11px] font-bold text-slate-500 uppercase tracking-wider">Favoritos</div>
                    {[
                        { id: 'inbox', label: 'Caixa de Entrada', icon: Inbox, badge: unreadCount > 0 ? unreadCount : null },
                        { id: 'sent', label: 'Itens Enviados', icon: SendIcon },
                        { id: 'trash', label: 'Itens Excluídos', icon: Trash2 }
                    ].map(f => {
                        const isActive = currentFolder === f.id;
                        return (
                            <button 
                                key={f.id}
                                onClick={() => { setCurrentFolder(f.id); setSelectedEmail(null); setSelectedIds([]); setComposeData(null); }}
                                className={`w-full flex items-center justify-between px-4 py-2 transition-colors text-sm relative ${isActive ? 'bg-white font-semibold text-slate-900' : 'text-slate-700 hover:bg-[#EDEBE9]'}`}
                            >
                                {isActive && <div className="absolute left-0 top-1/2 transform -translate-y-1/2 w-1 h-3/5 rounded-r-md" style={{ backgroundColor: OUTLOOK_BLUE }}></div>}
                                <div className="flex items-center gap-3">
                                    <f.icon size={16} strokeWidth={isActive ? 2.5 : 1.5} className={isActive ? 'text-[#0F6CBD]' : 'text-slate-500'}/>
                                    {f.label}
                                </div>
                                {f.badge && <span className="text-[#0F6CBD] text-xs font-bold">{f.badge}</span>}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* MAIN CONTENT AREA */}
            <div className="flex-1 flex flex-col min-w-0 bg-white relative">
                
                {/* TOOLBAR / RIBBON OUTLOOK */}
                <div className="h-14 border-b border-slate-200 flex items-center justify-between px-2 bg-white shrink-0 z-10">
                    <div className="flex items-center gap-1">
                        {/* Ações Visíveis dependendo do contexto */}
                        {!selectedEmail && !composeData && selectedIds.length > 0 && (
                            <>
                                {currentFolder !== 'trash' && (
                                    <button onClick={() => handleAction('delete', selectedIds)} className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-[#F3F2F1] rounded-md text-sm text-slate-700 transition-colors">
                                        <Trash2 size={16} strokeWidth={1.5}/> Excluir
                                    </button>
                                )}
                                {currentFolder === 'inbox' && (
                                    <button onClick={() => handleAction('mark_read', selectedIds)} className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-[#F3F2F1] rounded-md text-sm text-slate-700 transition-colors">
                                        <Mail size={16} strokeWidth={1.5}/> Marcar como lida
                                    </button>
                                )}
                                {currentFolder === 'trash' && (
                                    <>
                                        <button onClick={() => handleAction('restore', selectedIds)} className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-[#F3F2F1] rounded-md text-sm text-slate-700 transition-colors">
                                            <RefreshCw size={16} strokeWidth={1.5}/> Restaurar
                                        </button>
                                        <button onClick={() => handleAction('hard_delete', selectedIds)} className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-[#F3F2F1] rounded-md text-sm text-slate-700 transition-colors">
                                            <X size={16} strokeWidth={1.5}/> Esvaziar
                                        </button>
                                    </>
                                )}
                            </>
                        )}

                        {selectedEmail && !composeData && (
                            <>
                                <button onClick={() => startCompose(selectedEmail)} className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-[#F3F2F1] rounded-md text-sm text-slate-700 transition-colors">
                                    <Reply size={16} strokeWidth={1.5}/> Responder
                                </button>
                                <button onClick={() => startCompose(null, selectedEmail)} className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-[#F3F2F1] rounded-md text-sm text-slate-700 transition-colors">
                                    <Forward size={16} strokeWidth={1.5}/> Encaminhar
                                </button>
                                <div className="w-px h-6 bg-slate-300 mx-1"></div>
                                {currentFolder !== 'trash' && (
                                    <button onClick={() => { handleAction('delete', [selectedEmail.id]); setSelectedEmail(null); }} className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-[#F3F2F1] rounded-md text-sm text-slate-700 transition-colors">
                                        <Trash2 size={16} strokeWidth={1.5}/> Excluir
                                    </button>
                                )}
                            </>
                        )}
                        
                        {composeData && (
                            <>
                                <button onClick={sendEmail} className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm text-white font-semibold transition-colors" style={{ backgroundColor: OUTLOOK_BLUE }}>
                                    <SendIcon size={16} strokeWidth={2}/> Enviar
                                </button>
                                <label className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-[#F3F2F1] rounded-md text-sm text-slate-700 transition-colors cursor-pointer">
                                    <Paperclip size={16} strokeWidth={1.5}/> Anexar
                                    <input type="file" className="hidden" ref={fileInputRef} onChange={handleAttachment} />
                                </label>
                                <button onClick={() => setComposeData(null)} className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-[#F3F2F1] rounded-md text-sm text-slate-700 transition-colors">
                                    <Trash2 size={16} strokeWidth={1.5}/> Descartar
                                </button>
                            </>
                        )}
                    </div>

                    {/* Barra de Pesquisa Integrada no Header */}
                    {!selectedEmail && !composeData && (
                        <div className="relative w-64 mr-2">
                            <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none">
                                <Search size={14} className="text-slate-400" />
                            </div>
                            <input 
                                type="text" 
                                placeholder="Pesquisar..." 
                                value={searchQuery}
                                onChange={(e) => setSearchQuery((e.target.value || "").toUpperCase())}
                                className="block w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded-md leading-5 bg-[#F3F2F1] placeholder-slate-500 focus:outline-none focus:bg-white focus:border-[#0F6CBD] focus:ring-1 focus:ring-[#0F6CBD] sm:text-sm transition-all"
                            />
                        </div>
                    )}
                </div>

                {/* MODAL DE COMPOR (SOBREPÕE O CONTEÚDO) */}
                {composeData && (
                    <div className="absolute inset-0 top-14 z-50 bg-white flex flex-col animate-entrance">
                        <div className="flex-1 flex flex-col px-8 py-6 overflow-y-auto custom-scrollbar">
                            
                            <AutocompleteRecipient 
                                db={db} 
                                isAdmin={isAdmin} 
                                selectedRecipients={composeData.recipients}
                                onSelect={(recs) => setComposeData({...composeData, recipients: recs})}
                            />
                            
                            <div className="border-b border-slate-200 flex items-center py-2">
                                <span className="text-slate-500 text-sm font-semibold w-12 shrink-0">Cc</span>
                                <input type="text" className="flex-1 bg-transparent outline-none text-sm uppercase" placeholder="" disabled />
                            </div>

                            <div className="border-b border-slate-200 py-3">
                                <input 
                                    type="text" 
                                    placeholder="Adicione um assunto" 
                                    value={composeData.subject}
                                    onChange={(e) => setComposeData({...composeData, subject: (e.target.value || "").toUpperCase()})}
                                    className="w-full text-lg font-semibold text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-400"
                                />
                            </div>
                            
                            {/* Anexos Compor */}
                            {composeData.attachments && composeData.attachments.length > 0 && (
                                <div className="border-b border-slate-200 py-3 flex flex-wrap gap-2">
                                    {composeData.attachments.map((att, idx) => (
                                        <div key={idx} className="flex items-center gap-2 bg-[#F3F2F1] border border-slate-300 rounded-md px-3 py-1.5 text-xs text-slate-800 shadow-sm">
                                            <Paperclip size={14}/>
                                            <span className="max-w-[200px] truncate">{att.name}</span>
                                            <button onClick={() => removeAttachment(idx)} className="text-slate-500 hover:text-slate-900 ml-1"><X size={14}/></button>
                                        </div>
                                    ))}
                                </div>
                            )}

                            <textarea 
                                className="flex-1 w-full py-6 text-slate-800 outline-none resize-none text-sm font-[Arial,sans-serif]"
                                value={composeData.body}
                                onChange={(e) => setComposeData({...composeData, body: (e.target.value || "").toUpperCase()})}
                            ></textarea>
                            
                        </div>
                    </div>
                )}

                {/* VISTA DE LEITURA (EMAIL SELECIONADO) */}
                {selectedEmail && !composeData && (
                    <div className="absolute inset-0 top-14 z-40 bg-white flex flex-col animate-entrance border-t border-slate-200">
                        <div className="flex items-center gap-2 px-4 py-2 bg-[#F3F2F1] border-b border-slate-200">
                            <button onClick={() => setSelectedEmail(null)} className="p-1 hover:bg-[#D2D0CE] rounded text-slate-600 transition-colors" title="Fechar painel de leitura"><X size={18}/></button>
                        </div>
                        <div className="flex-1 overflow-y-auto custom-scrollbar p-8">
                            <div className="max-w-4xl">
                                <h2 className="text-2xl font-semibold text-slate-900 mb-6">{selectedEmail.subject}</h2>
                                
                                <div className="flex items-center gap-4 mb-8">
                                    <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-lg" style={{ backgroundColor: OUTLOOK_BLUE }}>
                                        {selectedEmail.senderName.charAt(0)}
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex justify-between items-baseline">
                                            <p className="font-semibold text-slate-900 text-sm">{selectedEmail.senderName}</p>
                                            <p className="text-xs text-slate-500">{new Date(selectedEmail.timestamp).toLocaleString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute:'2-digit'})}</p>
                                        </div>
                                        <p className="text-xs text-slate-500 mt-0.5">Para: {selectedEmail.recipientName}</p>
                                    </div>
                                </div>

                                <div className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed font-[Arial,sans-serif] pb-10">
                                    {selectedEmail.body}
                                </div>

                                {/* Anexos Lidos */}
                                {selectedEmail.attachments && selectedEmail.attachments.length > 0 && (
                                    <div className="mt-8 border-t border-slate-200 pt-4">
                                        <p className="text-xs font-semibold text-slate-600 mb-3">{selectedEmail.attachments.length} anexo(s)</p>
                                        <div className="flex flex-wrap gap-3">
                                            {selectedEmail.attachments.map((att, idx) => (
                                                <button key={idx} onClick={() => downloadAttachment(att)} className="flex items-center gap-3 p-3 bg-white border border-slate-300 rounded-md hover:shadow-sm transition-shadow text-left max-w-[240px] group">
                                                    <div className="bg-[#F3F2F1] p-2 rounded"><FileText size={20} className="text-slate-500"/></div>
                                                    <span className="text-xs font-semibold text-slate-700 truncate flex-1">{att.name}</span>
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* LISTA DE EMAILS (COLUNA CENTRAL SE FOSSE 3 COLUNAS, AQUI É 2) */}
                {!selectedEmail && !composeData && (
                    <div className="flex-1 flex flex-col bg-white">
                        <div className="flex-1 overflow-y-auto custom-scrollbar">
                            {filteredEmails.length > 0 ? (
                                <div className="divide-y divide-[#EDEBE9]">
                                    {filteredEmails.map(email => {
                                        const isUnread = (isAdmin ? email.recipientType === 'usuario' : email.recipientId === user.id) && !email.readByRecipient;
                                        const isSelected = selectedIds.includes(email.id);
                                        const showSender = currentFolder === 'inbox' || currentFolder === 'trash';
                                        
                                        return (
                                            <div 
                                                key={email.id} 
                                                className={`flex items-start p-3 cursor-pointer group relative transition-colors ${isSelected ? 'bg-[#E7F3FF]' : 'hover:bg-[#F3F2F1]'} ${isUnread ? 'bg-white' : 'bg-white'}`}
                                            >
                                                {/* Blue Bar for Unread Outlook Style */}
                                                {isUnread && <div className="absolute left-0 top-0 bottom-0 w-1" style={{ backgroundColor: OUTLOOK_BLUE }}></div>}
                                                
                                                {/* Checkbox Area */}
                                                <div className="w-8 shrink-0 flex justify-center pt-1" onClick={(e) => e.stopPropagation()}>
                                                    <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${isSelected ? 'border-[#0F6CBD] bg-[#0F6CBD]' : 'border-slate-400 group-hover:border-[#0F6CBD]'}`}>
                                                        {isSelected && <Check size={10} className="text-white" strokeWidth={3}/>}
                                                        <input 
                                                            type="checkbox" 
                                                            checked={isSelected}
                                                            onChange={() => toggleSelect(email.id)}
                                                            className="absolute opacity-0 w-4 h-4 cursor-pointer"
                                                        />
                                                    </div>
                                                </div>

                                                {/* Info Container (Click opens email) */}
                                                <div className="flex-1 min-w-0 pr-4" onClick={() => openEmail(email)}>
                                                    <div className="flex justify-between items-baseline mb-0.5">
                                                        <div className={`text-sm truncate pr-2 ${isUnread ? 'font-bold text-[#0F6CBD]' : 'font-semibold text-slate-800'}`}>
                                                            {showSender ? email.senderName : email.recipientName}
                                                        </div>
                                                        <div className={`text-xs shrink-0 ${isUnread ? 'font-bold text-[#0F6CBD]' : 'text-slate-500'}`}>
                                                            {new Date(email.timestamp).toLocaleDateString('pt-BR') === new Date().toLocaleDateString('pt-BR') 
                                                                ? new Date(email.timestamp).toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'})
                                                                : new Date(email.timestamp).toLocaleDateString('pt-BR', {day: '2-digit', month: 'short'})}
                                                        </div>
                                                    </div>
                                                    
                                                    <div className="flex items-center justify-between">
                                                        <span className={`text-[13px] truncate pr-2 block ${isUnread ? 'font-semibold text-slate-900' : 'text-slate-800'}`}>
                                                            {email.subject || '(Sem assunto)'}
                                                        </span>
                                                        {email.attachments && email.attachments.length > 0 && (
                                                            <Paperclip size={14} className="text-slate-400 shrink-0"/>
                                                        )}
                                                    </div>
                                                    
                                                    <span className="text-[13px] text-slate-500 truncate block mt-0.5">
                                                        {email.body.replace(/\n/g, ' ')}
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="h-full flex flex-col items-center justify-center text-slate-500">
                                    <Inbox size={48} strokeWidth={1} className="mb-4 text-slate-300"/>
                                    <p className="text-lg">Nada para ver aqui</p>
                                    <p className="text-sm mt-1">A pasta está vazia.</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
