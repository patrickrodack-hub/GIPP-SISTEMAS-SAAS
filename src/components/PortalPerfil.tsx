import React, { useState, useContext } from "react";
import { User, Mail, Phone, Calendar, Lock, Bell, Save, Check, RefreshCw, Send, Smartphone, Loader2, Sparkles, UserCheck, ChevronLeft } from "lucide-react";
import { ChurchContext } from "../context/ChurchContext";
import { Button, FormInput, formatDateLocal, playNotificationSound } from "../utils/sharedHelpers";
import { showSafeNotification } from "../utils/safeNotification";
import { CachedImage } from "./CachedImage";

const PortalPerfil = ({ user, db, setView }) => {
    const { setDoc, doc, dbFirestore, appId, addToast, logAction } = useContext(ChurchContext);
    const [formData, setFormData] = useState({
        nome: user.nome || '',
        email: user.email || '',
        telefone: user.telefone || '',
        dataNascimento: user.dataNascimento || '',
        senha_portal: user.senha_portal || user.senha || '123',
        notify_escala: user.notify_escala !== false,
        notify_agenda: user.notify_agenda !== false,
        notify_eventos: user.notify_eventos !== false
    });
    const [saving, setSaving] = useState(false);

    const handleTestNotification = async () => {
        if (typeof window === 'undefined' || !('Notification' in window)) {
            addToast("As notificações nativas não são suportadas neste navegador.", "warning");
            return;
        }
        
        let permission = Notification.permission;
        if (permission !== 'granted') {
            addToast("Para receber o teste, por favor autorize a permissão no navegador.", "info");
            permission = await Notification.requestPermission();
        }

        if (permission === 'granted') {
            addToast("🔔 Disparando teste de Notificação Local & segundo plano! Verifique sua barra de status.", "success");
            playNotificationSound();
            
            // Tenta disparar via utilitário seguro de notificações
            showSafeNotification("🔔 Teste Alerta GIPP", {
                body: "Seu navegador está configurado para receber notificações nos portais do GIPP!",
                icon: db.igreja?.icone_sistema || "https://cdn-icons-png.flaticon.com/512/3004/3004613.png",
                badge: db.igreja?.icone_sistema || "https://cdn-icons-png.flaticon.com/512/3004/3004613.png",
            }).catch(() => {});
        } else {
            addToast("As notificações foram bloqueadas/negadas. Por favor reative-as nas configurações do site no seu navegador.", "error");
        }
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const userRef = doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'membros', user.id);
            await setDoc(userRef, {
                ...formData
            }, { merge: true });
            
            logAction('EDIÇÃO', `Membro atualizou seus dados cadastrais e preferências de notificação push`, 'membros', user.id);
            addToast("Perfil e preferências de notificação atualizados com sucesso!", "success");
            setView('portal_home');
        } catch (error) {
            console.error(error);
            addToast("Erro ao salvar alterações no perfil.", "error");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="max-w-6xl mx-auto space-y-6 animate-entrance pb-10">
            {/* Header consolidado */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                <div className="flex items-center gap-3.5">
                    <div className="p-2.5 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 rounded-xl">
                        <UserCheck size={24} />
                    </div>
                    <div>
                        <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">Perfil do Membro</h2>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium mt-0.5">Gerencie suas credenciais de segurança e atualize suas informações cadastrais em tempo real.</p>
                    </div>
                </div>
                <button onClick={() => setView('portal_home')} className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl font-semibold text-xs transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0">
                    <ChevronLeft size={16} /> Voltar ao Painel
                </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Painel Esquerdo (Dados de Resumo) */}
                <div className="lg:col-span-4 bg-white dark:bg-slate-900 p-6 sm:p-7 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col items-center justify-between min-h-[460px]">
                    <div className="w-full text-center space-y-5 flex-1 flex flex-col justify-center">
                        <div className="relative inline-block mx-auto">
                            <div className="w-24 h-24 bg-gradient-to-br from-emerald-500 to-teal-600 text-white rounded-2xl overflow-hidden flex items-center justify-center font-extrabold text-3xl mx-auto ring-4 ring-slate-100 dark:ring-slate-800 shadow-sm">
                                <CachedImage
                                    src={user?.foto || user?.fotoUrl}
                                    cacheKey={`user_${user?.id || 'current'}_foto`}
                                    mediaType="avatar"
                                    priority
                                    className="w-full h-full object-cover"
                                    alt={formData.nome || 'Membro'}
                                    fallback={<span>{formData.nome ? formData.nome.charAt(0) : '?'}</span>}
                                />
                            </div>
                        </div>
                        
                        <div>
                            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white truncate px-2">{formData.nome || 'Membro do Sistema'}</h3>
                            <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 mt-1">
                                {user.funcao_administrativa && user.funcao_administrativa !== 'NENHUMA' ? user.funcao_administrativa : (user.cargo || 'Membro Oficial')}
                            </p>
                        </div>

                        {/* Metadados do Sistema */}
                        <div className="space-y-3 pt-5 border-t border-slate-200/80 dark:border-slate-800 w-full text-left">
                            <div className="flex items-center justify-between text-xs py-1">
                                <span className="font-semibold text-slate-500 dark:text-slate-400">Congregação</span>
                                <span className="font-bold text-slate-800 dark:text-slate-200">
                                    {user.congregacao_id === 'sede' || !user.congregacao_id ? 'Templo Sede' : 'Filial Registrada'}
                                </span>
                            </div>
                            <div className="flex items-center justify-between text-xs py-1">
                                <span className="font-semibold text-slate-500 dark:text-slate-400">Admissão</span>
                                <span className="font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                                    {user.dataAdmissao ? formatDateLocal(user.dataAdmissao) : 'Não Informada'}
                                </span>
                            </div>
                            <div className="flex items-center justify-between text-xs py-1">
                                <span className="font-semibold text-slate-500 dark:text-slate-400">ID Eletrônico</span>
                                <span className="font-mono text-slate-500 dark:text-slate-400 text-[11px] truncate max-w-[140px]">{user.id}</span>
                            </div>
                        </div>
                    </div>

                    <div className="w-full pt-5 border-t border-slate-200/80 dark:border-slate-800 text-center">
                        <p className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed">
                            As atualizações de dados sensíveis devem ser protocoladas diretamente perante a secretaria administrativa de sua congregação.
                        </p>
                    </div>
                </div>

                {/* Painel Direito (Formulário) */}
                <div className="lg:col-span-8 bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between">
                    <div>
                        <div className="mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
                            <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">Ficha Informativa & Credenciais</h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">Os campos abaixo refletem sua identificação oficial sincronizada em nuvem.</p>
                        </div>

                        <form onSubmit={handleSave} className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                <div className="space-y-1.5 md:col-span-2">
                                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 ml-0.5">Nome Completo</label>
                                    <div className="relative">
                                        <input 
                                            type="text" 
                                            value={formData.nome} 
                                            onChange={e=>setFormData({...formData, nome: (e.target.value || "").toUpperCase()})} 
                                            required 
                                            className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-200 dark:border-slate-700 outline-none text-sm font-semibold bg-slate-50/70 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all text-slate-900 dark:text-slate-100 uppercase" 
                                        />
                                        <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 ml-0.5">Endereço de E-mail</label>
                                    <div className="relative">
                                        <input 
                                            type="email" 
                                            value={formData.email} 
                                            onChange={e=>setFormData({...formData, email: e.target.value})} 
                                            className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-200 dark:border-slate-700 outline-none text-sm font-semibold bg-slate-50/70 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all text-slate-900 dark:text-slate-100" 
                                        />
                                        <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 ml-0.5">Telemóvel / Celular</label>
                                    <div className="relative">
                                        <input 
                                            type="text" 
                                            value={formData.telefone} 
                                            onChange={e=>setFormData({...formData, telefone: (e.target.value || "").toUpperCase()})} 
                                            placeholder="(11) 98765-4321" 
                                            className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-200 dark:border-slate-700 outline-none text-sm font-semibold bg-slate-50/70 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all text-slate-900 dark:text-slate-100 uppercase tabular-nums" 
                                        />
                                        <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 ml-0.5">Data de Nascimento</label>
                                    <div className="relative">
                                        <input 
                                            type="date" 
                                            value={formData.dataNascimento} 
                                            onChange={e=>setFormData({...formData, dataNascimento: e.target.value})} 
                                            className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-200 dark:border-slate-700 outline-none text-sm font-semibold bg-slate-50/70 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all text-slate-900 dark:text-slate-100 tabular-nums" 
                                        />
                                        <Calendar size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 ml-0.5">Nova Senha do Portal</label>
                                    <div className="relative">
                                        <input 
                                            type="password" 
                                            value={formData.senha_portal} 
                                            onChange={e=>setFormData({...formData, senha_portal: e.target.value})} 
                                            required 
                                            className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-200 dark:border-slate-700 outline-none text-sm font-semibold bg-slate-50/70 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all text-slate-900 dark:text-slate-100" 
                                        />
                                        <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-4 border-t border-slate-200/80 dark:border-slate-800 pt-6">
                                <div>
                                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">Preferências de Notificações Push (FCM)</h4>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Selecione quais alertas instantâneos deseja que cheguem ao seu smartphone</p>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                                    <label className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 hover:border-emerald-300 dark:hover:border-emerald-500/40 flex items-center justify-between cursor-pointer select-none transition-colors">
                                        <div>
                                            <span className="text-xs font-bold text-slate-800 dark:text-slate-100 block">Minhas Escalas</span>
                                            <span className="text-[11px] text-slate-500 dark:text-slate-400">Escalas de voluntariado</span>
                                        </div>
                                        <input 
                                            type="checkbox" 
                                            checked={formData.notify_escala} 
                                            onChange={e => setFormData({ ...formData, notify_escala: e.target.checked })}
                                            className="w-4 h-4 accent-emerald-600 rounded"
                                        />
                                    </label>

                                    <label className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 hover:border-emerald-300 dark:hover:border-emerald-500/40 flex items-center justify-between cursor-pointer select-none transition-colors">
                                        <div>
                                            <span className="text-xs font-bold text-slate-800 dark:text-slate-100 block">Agenda Oficial</span>
                                            <span className="text-[11px] text-slate-500 dark:text-slate-400">Estudos e cultos</span>
                                        </div>
                                        <input 
                                            type="checkbox" 
                                            checked={formData.notify_agenda} 
                                            onChange={e => setFormData({ ...formData, notify_agenda: e.target.checked })}
                                            className="w-4 h-4 accent-emerald-600 rounded"
                                        />
                                    </label>

                                    <label className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 hover:border-emerald-300 dark:hover:border-emerald-500/40 flex items-center justify-between cursor-pointer select-none transition-colors">
                                        <div>
                                            <span className="text-xs font-bold text-slate-800 dark:text-slate-100 block">Eventos da Igreja</span>
                                            <span className="text-[11px] text-slate-500 dark:text-slate-400">Festas e conferências</span>
                                        </div>
                                        <input 
                                            type="checkbox" 
                                            checked={formData.notify_eventos} 
                                            onChange={e => setFormData({ ...formData, notify_eventos: e.target.checked })}
                                            className="w-4 h-4 accent-emerald-600 rounded"
                                        />
                                    </label>
                                </div>

                                {/* Botão de Teste de Notificação Local / PWA */}
                                <div className="p-5 mt-4 bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200/70 dark:border-emerald-500/30 rounded-xl">
                                    <h4 className="text-xs font-bold text-emerald-900 dark:text-emerald-300 flex items-center gap-2">
                                        <Smartphone size={15} className="text-emerald-600 dark:text-emerald-400" />
                                        Teste de Conectividade Push
                                    </h4>
                                    <p className="text-xs text-emerald-800/80 dark:text-emerald-300/80 mt-1">
                                        Verifique instantaneamente se seu dispositivo (Android, iOS ou Windows) e o navegador atual estão configurados para exibir as notificações reais da congregação.
                                    </p>
                                    <div className="mt-3.5 flex flex-wrap gap-3 items-center">
                                        <button 
                                            type="button" 
                                            onClick={handleTestNotification}
                                            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-xs font-semibold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                                        >
                                            <Bell size={13} /> Testar Notificações
                                        </button>
                                        <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                                            Status: {typeof window !== 'undefined' && 'Notification' in window ? Notification.permission.toUpperCase() : 'NÃO SUPORTADO'}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex gap-3 pt-6 border-t border-slate-200/80 dark:border-slate-800">
                                <button type="button" onClick={()=>setView('portal_home')} className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-xl transition-colors cursor-pointer">Cancelar</button>
                                <button type="submit" disabled={saving} className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50">
                                    {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                                    {saving ? 'A Processar...' : 'Salvar Alterações'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PortalPerfil;
export { PortalPerfil };
