import React, { useState, useContext, useMemo } from "react";
import { Heart, MessageCircle, Send, Trash2, Clock, User, Sparkles, RefreshCw, MessageSquare, AlertCircle, Loader2, Send as SendIcon } from "lucide-react";
import { ChurchContext } from "../context/ChurchContext";
import { Button, formatDateLocal } from "../utils/sharedHelpers";
import { CachedImage } from "./CachedImage";

const PortalMural = ({ user, db }) => {
    const { addToast, dbFirestore, appId, collection, addDoc, setDoc, doc, deleteDoc, setConfirmDialog } = useContext(ChurchContext);
    const [novoPost, setNovoPost] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    // Mapa memoizado O(1) para localizar instantaneamente a foto e ID de qualquer membro da igreja
    const membrosLookup = useMemo(() => {
        const byId = new Map<string, any>();
        const byName = new Map<string, any>();
        (db?.membros || []).forEach((m: any) => {
            if (!m) return;
            if (m.id) byId.set(m.id, m);
            if (m.nome) byName.set(String(m.nome).toLowerCase().trim(), m);
        });
        return { byId, byName };
    }, [db?.membros]);

    const currentMember = (user?.id && membrosLookup.byId.get(user.id)) || user;
    const currentMemberPhoto = currentMember?.foto || currentMember?.fotoUrl || user?.foto || user?.fotoUrl || null;

    const posts = useMemo(() => {
        return [...(db.mural || [])].sort((a, b) => new Date(b.data || 0).getTime() - new Date(a.data || 0).getTime());
    }, [db.mural]);

    const handlePost = async () => {
        if (!novoPost.trim()) return addToast("Escreva algo antes de publicar.", "warning");
        setIsSaving(true);
        try {
            const post = {
                tipo: 'oracao',
                texto: novoPost,
                autor_id: user?.id || 'membro_anonimo',
                autor_nome: user?.nome || 'Membro do Portal',
                autor_foto: currentMemberPhoto || null,
                data: new Date().toISOString(),
                oradores: [] 
            };
            await addDoc(collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'mural'), post);
            addToast("Publicado com sucesso!", "success");
            setNovoPost('');
        } catch (e) {
            addToast("Erro ao publicar.", "error");
        }
        setIsSaving(false);
    };

    const handleTogglePray = async (post) => {
        try {
            const oradores = post.oradores || [];
            const userId = user?.id || '';
            if (!userId) return;
            const isPraying = oradores.includes(userId);
            const novosOradores = isPraying ? oradores.filter(id => id !== userId) : [...oradores, userId];
            
            await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'mural', post.id), { oradores: novosOradores }, { merge: true });
        } catch(e) {
            addToast("Erro ao interagir.", "error");
        }
    };

    const handleDeletePost = async (id) => {
        setConfirmDialog({
            isOpen: true,
            title: "Apagar Publicação",
            message: "Deseja apagar esta publicação?",
            confirmText: "Apagar",
            cancelText: "Cancelar",
            variant: "danger",
            onConfirm: async () => {
                try {
                    await deleteDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'mural', id));
                    addToast("Publicação apagada.", "success");
                } catch(e) {
                    addToast("Erro ao apagar.", "error");
                }
            }
        });
    };

    return (
        <div className="space-y-6 animate-entrance pb-10 max-w-full">
            <div className="flex items-center gap-3.5 bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                <div className="p-2.5 bg-rose-50 dark:bg-rose-500/15 rounded-xl text-rose-600 dark:text-rose-400"><Heart size={24}/></div>
                <div>
                    <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">Mural de Oração</h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium mt-0.5">Compartilhe seus pedidos com a igreja</p>
                </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl shadow-xs border border-slate-200/80 dark:border-slate-800">
                <div className="flex gap-4">
                    <div className="w-10 h-10 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center font-bold text-slate-600 dark:text-slate-300 shrink-0 overflow-hidden border border-slate-200 dark:border-slate-700">
                        <CachedImage
                            src={currentMemberPhoto}
                            cacheKey={`user_${user?.id || 'current'}_foto`}
                            mediaType="avatar"
                            priority
                            className="w-full h-full object-cover"
                            alt={user?.nome || 'Membro'}
                            fallback={<span>{user?.nome ? user.nome.charAt(0) : '?'}</span>}
                        />
                    </div>
                    <div className="flex-1 min-w-0">
                        <textarea 
                            value={novoPost}
                            onChange={e => setNovoPost((e.target.value || "").toUpperCase())}
                            placeholder="Partilhe um pedido de oração com a igreja..."
                            className="w-full bg-slate-50/70 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-4 text-sm font-medium focus:bg-white dark:focus:bg-slate-800 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 outline-none resize-none min-h-[100px] mb-3 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 transition-all"
                        ></textarea>
                        <div className="flex flex-col sm:flex-row justify-end items-start sm:items-center gap-3">
                            <Button onClick={handlePost} disabled={isSaving || !novoPost.trim()} variant="danger" className="py-2.5 px-5 text-xs w-full sm:w-auto cursor-pointer flex items-center justify-center gap-2">
                                {isSaving ? <Loader2 size={15} className="animate-spin"/> : <SendIcon size={15}/>} Publicar Pedido
                            </Button>
                        </div>
                    </div>
                </div>
            </div>

            {posts.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {posts.map(post => {
                        const oradores = post.oradores || [];
                        const isPraying = user?.id ? oradores.includes(user.id) : false;
                        const matchedAuthor =
                            (post.autor_id && membrosLookup.byId.get(post.autor_id)) ||
                            (post.autor_nome && membrosLookup.byName.get(String(post.autor_nome).toLowerCase().trim()));
                        const authorId = post.autor_id || matchedAuthor?.id;
                        const authorPhoto = matchedAuthor?.foto || matchedAuthor?.fotoUrl || post.autor_foto || null;
                        
                        // Formatação ultra defensiva de data
                        let dataFormatada = 'Data Indefinida';
                        try {
                            if (post.data) {
                                const parsedDate = new Date(post.data);
                                if (!isNaN(parsedDate.getTime())) {
                                    dataFormatada = parsedDate.toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
                                }
                            }
                        } catch (err) {
                            console.warn("Erro ao formatar data de postagem:", err);
                        }

                        return (
                            <div key={post.id} className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl shadow-xs border border-slate-200/80 dark:border-slate-800 transition-colors hover:border-slate-300 dark:hover:border-slate-700 flex flex-col justify-between overflow-hidden">
                                <div>
                                    <div className="flex justify-between items-start mb-4 gap-2">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-11 h-11 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center font-bold text-slate-600 dark:text-slate-300 shrink-0 overflow-hidden border border-slate-200 dark:border-slate-700">
                                                <CachedImage
                                                    src={authorPhoto}
                                                    cacheKey={authorId ? `user_${authorId}_foto` : undefined}
                                                    mediaType="avatar"
                                                    className="w-full h-full object-cover"
                                                    alt={post.autor_nome || 'Membro'}
                                                    fallback={<span>{post.autor_nome ? post.autor_nome.charAt(0) : '?'}</span>}
                                                />
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-sm font-bold text-slate-900 dark:text-white leading-tight mb-0.5 truncate">{post.autor_nome || 'Membro do Portal'}</p>
                                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                                                    <span className="whitespace-nowrap tabular-nums">{dataFormatada}</span>
                                                    <span aria-hidden="true">·</span>
                                                    <span className="font-semibold text-rose-600 dark:text-rose-400 whitespace-nowrap">
                                                        Pedido de Oração
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                        {post.autor_id === user?.id && (
                                            <button onClick={() => handleDeletePost(post.id)} className="p-2 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 rounded-xl transition-colors shrink-0 cursor-pointer" title="Apagar publicação">
                                                <Trash2 size={16}/>
                                            </button>
                                        )}
                                    </div>
                                    
                                    <p className="text-sm sm:text-[15px] text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed mb-5 font-medium break-words">
                                        {post.texto}
                                    </p>
                                </div>
                                
                                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between mt-auto gap-4">
                                    <div className="flex items-center gap-3 max-w-full overflow-hidden">
                                        <button 
                                            onClick={() => handleTogglePray(post)}
                                            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors border cursor-pointer select-none shrink-0 ${isPraying ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-500/30 hover:bg-rose-100 dark:hover:bg-rose-500/20' : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'}`}
                                        >
                                            <Heart size={14} className={isPraying ? 'fill-rose-500 text-rose-500' : 'text-slate-400'}/>
                                            {isPraying ? 'Estou orando' : 'Orar por isto'}
                                        </button>
                                        {oradores.length > 0 && (
                                            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                                                {oradores.length} {oradores.length === 1 ? 'oração' : 'orações'}
                                            </span>
                                        )}
                                    </div>
                                    {!isPraying && (
                                        <span className="text-xs text-slate-400 dark:text-slate-500 hidden lg:block">Clique para apoiar</span>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700">
                    <Heart size={42} className="mx-auto text-slate-300 dark:text-slate-600 mb-3"/>
                    <h4 className="text-lg font-bold text-slate-700 dark:text-slate-200 mb-1">Mural Vazio</h4>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Seja o primeiro a partilhar um pedido de oração com os irmãos.</p>
                </div>
            )}
        </div>
    );
};

export default PortalMural;
export { PortalMural };
