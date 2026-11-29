import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  Mail,
  Send,
  Inbox,
  Search,
  Star,
  Paperclip,
  Reply,
  Trash2,
  X,
  ArrowLeft,
  Check,
  CheckCheck,
  EyeOff,
  Eye,
  Plus,
  Loader2,
  MailOpen,
  User,
} from 'lucide-react';
import { ChurchContext } from '../context/ChurchContext';
import { CachedImage } from './CachedImage';
import { AutocompleteRecipient } from './SharedEmailModule';

interface ModuleEmailMemberProps {
  user?: any;
}

interface MemberEmailItem {
  id: string;
  subject: string;
  body: string;
  preview: string;
  senderId: string;
  senderName: string;
  senderEmail: string;
  recipientId: string;
  recipientName: string;
  recipientEmail: string;
  timestamp: string;
  shortDate: string;
  fullDate: string;
  isRead: boolean;
  isStarred: boolean;
  isSentByMe: boolean;
  isDeleted: boolean;
  attachments: Array<{ name: string; size?: string; url?: string }>;
}

const formatSmartDate = (rawDate?: string): { short: string; full: string } => {
  if (!rawDate) return { short: 'Agora', full: 'Agora mesmo' };
  const d = new Date(rawDate);
  if (isNaN(d.getTime())) return { short: String(rawDate), full: String(rawDate) };

  const now = new Date();
  const isSameDay =
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear();

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    d.getDate() === yesterday.getDate() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getFullYear() === yesterday.getFullYear();

  const timeStr = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const dateStr = d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '');
  const full = `${d.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })} às ${timeStr}`;

  if (isSameDay) return { short: timeStr, full: `Hoje, ${timeStr}` };
  if (isYesterday) return { short: 'Ontem', full: `Ontem às ${timeStr}` };
  return { short: dateStr, full };
};

const slugifyHandle = (name: string, domain: string): string => {
  if (!name) return `comunicacao@${domain}`;
  if (name.includes('@')) return name.trim().toLowerCase();
  const clean = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '');
  return `${clean || 'igreja'}@${domain}`;
};

const QUICK_RECIPIENTS = [
  { id: 'secretaria', nome: 'Secretaria da Igreja', email: 'secretaria@igreja.gipp.org.br', label: 'Secretaria' },
  { id: 'lideranca', nome: 'Pastor / Liderança', email: 'lideranca@igreja.gipp.org.br', label: 'Pastoral' },
  { id: 'tesouraria', nome: 'Tesouraria', email: 'financeiro@igreja.gipp.org.br', label: 'Tesouraria' },
];

const ModuleEmailMember: React.FC<ModuleEmailMemberProps> = ({ user: propUser }) => {
  const ctx = useContext(ChurchContext);
  const user = propUser || ctx?.user;
  const rawEmails: any[] = Array.isArray(ctx?.db?.emails) ? ctx.db.emails : [];
  const membros: any[] = Array.isArray(ctx?.db?.membros) ? ctx.db.membros : [];
  const igrejaNome = ctx?.db?.igreja?.nome || 'Igreja';

  const churchDomain = useMemo(() => {
    const slug = igrejaNome
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '')
      .slice(0, 18);
    return `${slug || 'igreja'}.gipp.org.br`;
  }, [igrejaNome]);

  const myEmailAddress = useMemo(() => {
    if (user?.email && String(user.email).includes('@')) return String(user.email).toLowerCase();
    return slugifyHandle(user?.nome || 'membro', churchDomain);
  }, [user, churchDomain]);

  // Mapa O(1) para localizar fotos de perfil dos remetentes/destinatários sem custo de busca
  const memberPhotoMap = useMemo(() => {
    const byId = new Map<string, { id: string; foto?: string }>();
    const byName = new Map<string, { id: string; foto?: string }>();
    membros.forEach((m: any) => {
      if (!m) return;
      const foto = m.foto || m.fotoUrl || '';
      if (m.id) byId.set(String(m.id), { id: String(m.id), foto });
      if (m.nome) byName.set(String(m.nome).toLowerCase().trim(), { id: String(m.id || ''), foto });
    });
    return { byId, byName };
  }, [membros]);

  const resolveAvatar = (personId: string, personName: string) => {
    if (personId && memberPhotoMap.byId.has(personId)) {
      return memberPhotoMap.byId.get(personId);
    }
    const key = String(personName || '').toLowerCase().trim();
    if (key && memberPhotoMap.byName.has(key)) {
      return memberPhotoMap.byName.get(key);
    }
    return null;
  };

  // Estados da interface simplificada
  const [activeTab, setActiveTab] = useState<'inbox' | 'unread' | 'starred' | 'sent'>('inbox');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileReadingOpen, setMobileReadingOpen] = useState(false);

  // Resposta rápida inline no painel de leitura
  const [replyText, setReplyText] = useState('');
  const [isSendingReply, setIsSendingReply] = useState(false);
  const replyInputRef = useRef<HTMLTextAreaElement | null>(null);

  // Modal / Sheet de Nova Mensagem
  const [composeOpen, setComposeOpen] = useState(false);
  const [toInput, setToInput] = useState('');
  const [toObj, setToObj] = useState<any>(null);
  const [subjectInput, setSubjectInput] = useState('');
  const [bodyInput, setBodyInput] = useState('');
  const [composeAttachments, setComposeAttachments] = useState<Array<{ name: string; size: string }>>([]);
  const [isSendingCompose, setIsSendingCompose] = useState(false);

  // Normaliza e filtra as mensagens pertinentes ao membro logado
  const memberEmails: MemberEmailItem[] = useMemo(() => {
    const myId = String(user?.id || '');
    const myName = String(user?.nome || '').toLowerCase().trim();
    const myEmail = String(user?.email || '').toLowerCase().trim();

    return rawEmails
      .map((raw: any, index: number) => {
        const id = String(raw.id || `m_email_${index}`);
        const rawSender = raw.senderName || raw.remetente || raw.de || raw.autor || 'Secretaria da Igreja';
        const rawRecipient = raw.recipientName || raw.destinatario || raw.para || 'Todos os Membros';
        const rawBody =
          raw.body ||
          raw.mensagem ||
          raw.conteudo ||
          raw.texto ||
          raw.descricao ||
          '';

        let subject = String(raw.subject || raw.assunto || raw.titulo || '').trim();
        if (!subject) {
          const firstLine = String(rawBody).split('\n')[0]?.trim();
          subject = firstLine && firstLine.length > 2 && firstLine.length <= 72 ? firstLine : `Comunicado — ${rawSender}`;
        }

        const senderName = String(rawSender).includes('<')
          ? String(rawSender).split('<')[0].trim()
          : String(rawSender);
        const senderEmail =
          raw.senderEmail ||
          raw.remetente_email ||
          (String(rawSender).includes('<')
            ? String(rawSender).split('<')[1]?.replace('>', '').trim()
            : slugifyHandle(senderName, churchDomain));

        const recipientName = String(rawRecipient).includes('<')
          ? String(rawRecipient).split('<')[0].trim()
          : String(rawRecipient);
        const recipientEmail =
          raw.recipientEmail ||
          raw.destinatario_email ||
          (String(rawRecipient).includes('<')
            ? String(rawRecipient).split('<')[1]?.replace('>', '').trim()
            : slugifyHandle(recipientName, churchDomain));

        const senderId = String(raw.senderId || '');
        const recipientId = String(raw.recipientId || '');
        const isSentByMe =
          Boolean(myId && senderId === myId) ||
          Boolean(myName && senderName.toLowerCase().trim() === myName);

        const isDeleted = Boolean(
          raw.deleted ?? (isSentByMe ? raw.deletedBySender : raw.deletedByRecipient) ?? false
        );

        const ts = raw.timestamp || raw.data || raw.createdAt || raw.created_at || raw.sentAt || '';
        const { short, full } = formatSmartDate(ts);

        const preview = String(rawBody)
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 140);

        const attachments = Array.isArray(raw.attachments)
          ? raw.attachments
          : Array.isArray(raw.anexos)
            ? raw.anexos
            : [];

        return {
          id,
          subject,
          body: rawBody || 'Sem conteúdo adicional registrado nesta mensagem.',
          preview: preview || 'Clique para ler o comunicado completo.',
          senderId,
          senderName,
          senderEmail,
          recipientId,
          recipientName,
          recipientEmail,
          timestamp: ts,
          shortDate: short,
          fullDate: full,
          isRead: isSentByMe ? true : Boolean(raw.readByRecipient ?? raw.lido ?? raw.read ?? false),
          isStarred: Boolean(raw.starred ?? raw.favorito ?? false),
          isSentByMe,
          isDeleted,
          attachments,
        };
      })
      .filter((item) => {
        if (item.isDeleted) return false;
        if (item.isSentByMe) return true;
        // Mensagens destinadas a todos ou diretamente ao membro logado
        const recLower = item.recipientName.toLowerCase();
        const isBroadcast =
          !item.recipientId ||
          item.recipientId === 'todos' ||
          recLower === 'todos' ||
          recLower.includes('todos os membros') ||
          recLower.includes('igreja');
        if (isBroadcast) return true;
        if (myId && item.recipientId === myId) return true;
        if (myName && recLower.includes(myName)) return true;
        if (myEmail && item.recipientEmail.toLowerCase() === myEmail) return true;
        return false;
      })
      .sort((a, b) => {
        const ta = a.timestamp ? new Date(a.timestamp).getTime() : 0;
        const tb = b.timestamp ? new Date(b.timestamp).getTime() : 0;
        return tb - ta;
      });
  }, [rawEmails, user, churchDomain]);

  // Contadores simples para os filtros
  const counts = useMemo(() => {
    const received = memberEmails.filter((e) => !e.isSentByMe);
    return {
      inbox: received.length,
      unread: received.filter((e) => !e.isRead).length,
      starred: memberEmails.filter((e) => e.isStarred).length,
      sent: memberEmails.filter((e) => e.isSentByMe).length,
    };
  }, [memberEmails]);

  // Lista filtrada pela aba ativa e busca
  const filteredEmails = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return memberEmails.filter((item) => {
      if (activeTab === 'inbox' && item.isSentByMe) return false;
      if (activeTab === 'unread' && (item.isSentByMe || item.isRead)) return false;
      if (activeTab === 'starred' && !item.isStarred) return false;
      if (activeTab === 'sent' && !item.isSentByMe) return false;

      if (q) {
        const haystack = `${item.subject} ${item.body} ${item.senderName} ${item.recipientName}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [memberEmails, activeTab, searchQuery]);

  // Mantém uma mensagem selecionada no desktop quando disponível
  useEffect(() => {
    if (filteredEmails.length === 0) {
      setSelectedId(null);
      return;
    }
    if (!selectedId || !filteredEmails.some((e) => e.id === selectedId)) {
      setSelectedId(filteredEmails[0].id);
    }
  }, [filteredEmails, selectedId]);

  const selectedEmail = useMemo(
    () => filteredEmails.find((e) => e.id === selectedId) || memberEmails.find((e) => e.id === selectedId) || null,
    [filteredEmails, memberEmails, selectedId]
  );

  // Atualiza estado local e Firestore de forma sincronizada
  const updateEmailPatch = async (emailId: string, patch: Record<string, any>) => {
    try {
      if (ctx?.setDbState) {
        ctx.setDbState((prev: any) => ({
          ...prev,
          emails: (Array.isArray(prev?.emails) ? prev.emails : []).map((em: any, idx: number) =>
            String(em.id || `m_email_${idx}`) === String(emailId) ? { ...em, ...patch } : em
          ),
        }));
      }
      if (ctx?.updateDoc && ctx?.doc && ctx?.dbFirestore && ctx?.appId && !emailId.startsWith('m_email_')) {
        await ctx
          .updateDoc(ctx.doc(ctx.dbFirestore, 'artifacts', ctx.appId, 'public', 'data', 'emails', emailId), patch)
          .catch(() => {});
      }
    } catch {
      // mantém estado local atualizado
    }
  };

  const handleOpenMessage = (item: MemberEmailItem) => {
    setSelectedId(item.id);
    setMobileReadingOpen(true);
    setReplyText('');
    if (!item.isRead && !item.isSentByMe) {
      updateEmailPatch(item.id, { readByRecipient: true, lido: true, read: true });
    }
  };

  const handleToggleStar = (item: MemberEmailItem, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const next = !item.isStarred;
    updateEmailPatch(item.id, { starred: next, favorito: next });
  };

  const handleToggleRead = (item: MemberEmailItem) => {
    if (item.isSentByMe) return;
    const next = !item.isRead;
    updateEmailPatch(item.id, { readByRecipient: next, lido: next, read: next });
    ctx?.addToast?.(next ? 'Marcada como lida.' : 'Marcada como não lida.', 'info');
  };

  const handleDeleteMessage = (item: MemberEmailItem) => {
    const patch = item.isSentByMe ? { deletedBySender: true, deleted: true } : { deletedByRecipient: true };
    updateEmailPatch(item.id, patch);
    setMobileReadingOpen(false);
    ctx?.addToast?.('Mensagem removida da sua caixa.', 'info');
  };

  // Envia nova mensagem ou resposta
  const dispatchEmail = async (payload: {
    recipientId: string;
    recipientName: string;
    recipientEmail: string;
    subject: string;
    body: string;
    attachments?: Array<{ name: string; size: string }>;
  }) => {
    const nowIso = new Date().toISOString();
    const senderName = user?.nome || 'Membro da Igreja';
    const localId = `em_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    const emailDoc: Record<string, any> = {
      id: localId,
      senderId: user?.id || 'member_portal',
      senderName,
      senderEmail: myEmailAddress,
      senderType: 'membro',
      recipientId: payload.recipientId || 'secretaria',
      recipientName: payload.recipientName,
      recipientEmail: payload.recipientEmail,
      recipientType: 'usuario',
      subject: payload.subject.trim(),
      body: payload.body.trim(),
      timestamp: nowIso,
      readByRecipient: false,
      deletedBySender: false,
      deletedByRecipient: false,
      // Campos em português para compatibilidade total
      remetente: senderName,
      remetente_email: myEmailAddress,
      destinatario: payload.recipientName,
      destinatario_email: payload.recipientEmail,
      assunto: payload.subject.trim(),
      mensagem: payload.body.trim(),
      data: nowIso,
      lido: false,
      starred: false,
      attachments: payload.attachments || [],
    };

    if (ctx?.setDbState) {
      ctx.setDbState((prev: any) => ({
        ...prev,
        emails: [emailDoc, ...(Array.isArray(prev?.emails) ? prev.emails : [])],
      }));
    }

    if (ctx?.addDoc && ctx?.collection && ctx?.dbFirestore && ctx?.appId) {
      const { id: _ignore, ...firestorePayload } = emailDoc;
      await ctx.addDoc(
        ctx.collection(ctx.dbFirestore, 'artifacts', ctx.appId, 'public', 'data', 'emails'),
        firestorePayload
      );
    }
    return localId;
  };

  const handleSendQuickReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmail || !replyText.trim()) return;
    setIsSendingReply(true);
    try {
      const targetName = selectedEmail.isSentByMe ? selectedEmail.recipientName : selectedEmail.senderName;
      const targetEmail = selectedEmail.isSentByMe ? selectedEmail.recipientEmail : selectedEmail.senderEmail;
      const targetId = selectedEmail.isSentByMe ? selectedEmail.recipientId : selectedEmail.senderId;
      const replySubject = selectedEmail.subject.toLowerCase().startsWith('re:')
        ? selectedEmail.subject
        : `Re: ${selectedEmail.subject}`;

      await dispatchEmail({
        recipientId: targetId || 'secretaria',
        recipientName: targetName,
        recipientEmail: targetEmail,
        subject: replySubject,
        body: replyText.trim(),
      });
      setReplyText('');
      ctx?.addToast?.(`Resposta enviada para ${targetName}!`, 'success');
    } catch {
      ctx?.addToast?.('Não foi possível enviar a resposta agora.', 'error');
    } finally {
      setIsSendingReply(false);
    }
  };

  const handleOpenCompose = () => {
    setToInput('');
    setToObj(null);
    setSubjectInput('');
    setBodyInput('');
    setComposeAttachments([]);
    setComposeOpen(true);
  };

  const handleSendCompose = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!toInput.trim() || !subjectInput.trim() || !bodyInput.trim()) {
      ctx?.addToast?.('Preencha o destinatário, o assunto e a mensagem.', 'warning');
      return;
    }
    setIsSendingCompose(true);
    try {
      const cleanName =
        toObj?.nome || (toInput.includes('<') ? toInput.split('<')[0].trim() : toInput.trim());
      const cleanEmail =
        toObj?.email ||
        (toInput.includes('<')
          ? toInput.split('<')[1]?.replace('>', '').trim()
          : slugifyHandle(cleanName, churchDomain));

      const newId = await dispatchEmail({
        recipientId: toObj?.id || 'secretaria',
        recipientName: cleanName,
        recipientEmail: cleanEmail,
        subject: subjectInput,
        body: bodyInput,
        attachments: composeAttachments,
      });

      setComposeOpen(false);
      setActiveTab('sent');
      setSelectedId(newId);
      ctx?.addToast?.('Mensagem enviada com sucesso!', 'success');
    } catch {
      ctx?.addToast?.('Erro ao enviar mensagem.', 'error');
    } finally {
      setIsSendingCompose(false);
    }
  };

  const tabs: Array<{ id: 'inbox' | 'unread' | 'starred' | 'sent'; label: string; count: number }> = [
    { id: 'inbox', label: 'Recebidas', count: counts.inbox },
    { id: 'unread', label: 'Não lidas', count: counts.unread },
    { id: 'starred', label: 'Favoritas', count: counts.starred },
    { id: 'sent', label: 'Enviadas', count: counts.sent },
  ];

  const renderAvatar = (personId: string, personName: string, sizeClass = 'w-10 h-10') => {
    const resolved = resolveAvatar(personId, personName);
    const initial = (personName || '?').trim().charAt(0).toUpperCase();
    return (
      <div
        className={`${sizeClass} rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center font-semibold text-sm text-slate-700 dark:text-slate-200 overflow-hidden shrink-0`}
      >
        {resolved?.foto ? (
          <CachedImage
            src={resolved.foto}
            cacheKey={`user_${resolved.id || personName}_foto`}
            mediaType="avatar"
            alt={personName}
            className="w-full h-full object-cover"
            fallback={<span>{initial}</span>}
          />
        ) : (
          <span>{initial}</span>
        )}
      </div>
    );
  };

  return (
    <div className="w-full max-w-6xl mx-auto animate-entrance pb-4">
      {/* Container Principal Unificado (Elevação única, limpo e dinâmico) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden flex flex-col h-[calc(100dvh-165px)] md:h-[calc(100dvh-175px)] min-h-[540px]">
        {/* TOPO SIMPLIFICADO (Oculto no mobile quando estiver lendo uma mensagem aberta) */}
        <div
          className={`px-4 sm:px-6 py-4 border-b border-slate-200/80 dark:border-slate-800 flex flex-col gap-3.5 shrink-0 ${
            mobileReadingOpen ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* Linha 1: Título + Resumo em texto limpo + Botão Principal */}
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight truncate">
                Mensagens
              </h2>
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                <span>
                  {counts.inbox} {counts.inbox === 1 ? 'recebida' : 'recebidas'}
                </span>
                <span aria-hidden="true">·</span>
                <span className={counts.unread > 0 ? 'font-semibold text-emerald-700 dark:text-emerald-400' : ''}>
                  {counts.unread} não {counts.unread === 1 ? 'lida' : 'lidas'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleOpenCompose}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
            >
              <Plus size={16} />
              <span>Nova Mensagem</span>
            </button>
          </div>

          {/* Linha 2: Abas de Filtro Segmentadas + Busca Instantânea */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl overflow-x-auto no-scrollbar">
              {tabs.map((t) => {
                const isActive = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(t.id);
                      setMobileReadingOpen(false);
                    }}
                    className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                      isActive
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <span>{t.label}</span>
                    {t.count > 0 && (
                      <span
                        className={`text-[11px] tabular-nums ${
                          isActive
                            ? t.id === 'unread'
                              ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                              : 'text-slate-500 dark:text-slate-400'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {t.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="relative sm:w-64 lg:w-72 shrink-0">
              <Search
                size={15}
                className="text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar assunto ou remetente..."
                className="w-full min-h-[40px] pl-9 pr-8 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 focus:bg-white dark:focus:bg-slate-900 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Limpar busca"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* ÁREA DINÂMICA MASTER-DETAIL (Lista à esquerda / Leitura à direita no Desktop; Transição fluida no Mobile) */}
        <div className="flex-1 flex min-h-0 overflow-hidden">
          {/* LISTA DE MENSAGENS */}
          <div
            className={`w-full lg:w-[390px] xl:w-[420px] lg:border-r border-slate-200/80 dark:border-slate-800 flex flex-col min-h-0 shrink-0 ${
              mobileReadingOpen ? 'hidden lg:flex' : 'flex'
            }`}
          >
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80 custom-scrollbar">
              {filteredEmails.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center p-8 text-center">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-3">
                    <Inbox size={22} />
                  </div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Nenhuma mensagem por aqui
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-[240px]">
                    {searchQuery
                      ? 'Tente buscar por outro termo ou limpe o filtro.'
                      : activeTab === 'unread'
                        ? 'Você está em dia com todas as mensagens.'
                        : 'Quando houver novos comunicados ou mensagens, eles aparecerão aqui.'}
                  </p>
                </div>
              ) : (
                filteredEmails.map((item) => {
                  const isSelected = selectedEmail?.id === item.id;
                  const personName = item.isSentByMe ? `Para: ${item.recipientName}` : item.senderName;
                  const avatarId = item.isSentByMe ? item.recipientId : item.senderId;
                  const avatarName = item.isSentByMe ? item.recipientName : item.senderName;

                  return (
                    <div
                      key={item.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleOpenMessage(item)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleOpenMessage(item);
                        }
                      }}
                      className={`w-full text-left px-4 py-3.5 flex items-start gap-3 transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500 ${
                        isSelected
                          ? 'bg-emerald-50/75 dark:bg-emerald-950/35'
                          : !item.isRead
                            ? 'bg-slate-50/90 dark:bg-slate-800/35 hover:bg-slate-100/80 dark:hover:bg-slate-800/60'
                            : 'bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      {renderAvatar(avatarId, avatarName, 'w-10 h-10 mt-0.5')}

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-sm truncate ${
                              !item.isRead
                                ? 'font-bold text-slate-950 dark:text-white'
                                : 'font-semibold text-slate-800 dark:text-slate-200'
                            }`}
                          >
                            {personName}
                          </span>
                          <span
                            className={`text-[11px] tabular-nums shrink-0 ${
                              !item.isRead
                                ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                                : 'text-slate-400 dark:text-slate-500'
                            }`}
                          >
                            {item.shortDate}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 mt-0.5">
                          <p
                            className={`text-xs sm:text-[13px] truncate flex-1 ${
                              !item.isRead
                                ? 'font-semibold text-slate-900 dark:text-slate-100'
                                : 'font-medium text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {item.subject}
                          </p>
                          {item.attachments.length > 0 && (
                            <Paperclip size={12} className="text-slate-400 shrink-0" />
                          )}
                        </div>

                        <div className="flex items-end justify-between gap-2 mt-1">
                          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 leading-relaxed flex-1">
                            {item.preview}
                          </p>

                          <button
                            type="button"
                            onClick={(e) => handleToggleStar(item, e)}
                            aria-label={item.isStarred ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
                            className="p-1 -m-1 text-slate-400 hover:text-amber-500 transition-colors cursor-pointer shrink-0"
                          >
                            <Star
                              size={15}
                              className={item.isStarred ? 'text-amber-500 fill-amber-400' : ''}
                            />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* PAINEL DE LEITURA DINÂMICO */}
          <div
            className={`flex-1 flex flex-col min-w-0 min-h-0 bg-white dark:bg-slate-900 ${
              mobileReadingOpen ? 'flex' : 'hidden lg:flex'
            }`}
          >
            {selectedEmail ? (
              <>
                {/* Barra de Ações da Mensagem */}
                <div className="px-4 sm:px-6 py-3 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0 bg-slate-50/40 dark:bg-slate-900">
                  <button
                    type="button"
                    onClick={() => setMobileReadingOpen(false)}
                    className="lg:hidden min-h-[40px] px-2 -ml-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
                  >
                    <ArrowLeft size={16} />
                    <span>Voltar</span>
                  </button>

                  <div className="hidden lg:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 min-w-0">
                    <span>{selectedEmail.isSentByMe ? 'Mensagem enviada' : 'Caixa de entrada'}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums truncate">{selectedEmail.fullDate}</span>
                  </div>

                  <div className="flex items-center gap-1 ml-auto">
                    <button
                      type="button"
                      onClick={() => handleToggleStar(selectedEmail)}
                      title={selectedEmail.isStarred ? 'Remover favorita' : 'Favoritar'}
                      className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                    >
                      <Star
                        size={17}
                        className={selectedEmail.isStarred ? 'text-amber-500 fill-amber-400' : ''}
                      />
                    </button>

                    {!selectedEmail.isSentByMe && (
                      <button
                        type="button"
                        onClick={() => handleToggleRead(selectedEmail)}
                        title={selectedEmail.isRead ? 'Marcar como não lida' : 'Marcar como lida'}
                        className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                      >
                        {selectedEmail.isRead ? <EyeOff size={17} /> : <Eye size={17} />}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => replyInputRef.current?.focus()}
                      title="Responder"
                      className="min-h-[40px] px-3 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                    >
                      <Reply size={16} />
                      <span className="hidden sm:inline">Responder</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteMessage(selectedEmail)}
                      title="Excluir mensagem"
                      className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 transition-colors cursor-pointer"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>

                {/* Conteúdo Rolável da Mensagem */}
                <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-6 custom-scrollbar">
                  <div className="max-w-2xl">
                    <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-snug text-balance">
                      {selectedEmail.subject}
                    </h3>

                    {/* Cabeçalho do Remetente */}
                    <div className="flex items-center gap-3.5 mt-5 pb-5 border-b border-slate-100 dark:border-slate-800">
                      {renderAvatar(selectedEmail.senderId, selectedEmail.senderName, 'w-11 h-11')}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                          <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {selectedEmail.senderName}
                          </span>
                          <span className="text-xs text-slate-400 dark:text-slate-500 tabular-nums lg:hidden">
                            {selectedEmail.fullDate}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          <span className="truncate">Para {selectedEmail.recipientName}</span>
                          {selectedEmail.isSentByMe && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                                <CheckCheck size={13} /> Enviada
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Corpo do Texto com Leitura Confortável */}
                    <div className="py-6 text-[15px] leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-wrap break-words">
                      {selectedEmail.body}
                    </div>

                    {/* Anexos (se houver) */}
                    {selectedEmail.attachments.length > 0 && (
                      <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2.5">
                          Anexos ({selectedEmail.attachments.length})
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {selectedEmail.attachments.map((att, idx) => (
                            <div
                              key={idx}
                              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs font-medium text-slate-700 dark:text-slate-200"
                            >
                              <Paperclip size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                              <span className="truncate max-w-[200px]">{att.name}</span>
                              {att.size && (
                                <span className="text-slate-400 tabular-nums">{att.size}</span>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Resposta Rápida Fixa na Base do Painel de Leitura (Acesso imediato no polegar/desktop) */}
                <form
                  onSubmit={handleSendQuickReply}
                  className="p-3.5 sm:px-6 sm:py-4 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/90 shrink-0"
                >
                  <div className="max-w-2xl flex items-end gap-2.5">
                    <textarea
                      ref={replyInputRef}
                      rows={1}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          if (replyText.trim()) handleSendQuickReply(e);
                        }
                      }}
                      placeholder={`Responder para ${
                        selectedEmail.isSentByMe ? selectedEmail.recipientName : selectedEmail.senderName
                      }...`}
                      className="flex-1 min-h-[44px] max-h-28 resize-none rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all"
                    />
                    <button
                      type="submit"
                      disabled={isSendingReply || !replyText.trim()}
                      className="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 disabled:hover:bg-emerald-600 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer shrink-0"
                    >
                      {isSendingReply ? <Loader2 size={16} className="animate-spin" /> : <Send size={15} />}
                      <span className="hidden sm:inline">Enviar</span>
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
                <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-3">
                  <MailOpen size={24} />
                </div>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Selecione uma mensagem para ler
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs">
                  Escolha qualquer comunicado ou conversa na lista ao lado para visualizar o conteúdo completo e responder rapidamente.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MODAL / BOTTOM SHEET SIMPLIFICADO DE NOVA MENSAGEM */}
      {composeOpen && (
        <div
          className="fixed inset-0 z-[110] bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
          onClick={() => setComposeOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90dvh]"
          >
            {/* Alça visual no mobile */}
            <div className="sm:hidden w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mt-3 mb-1" />

            <div className="px-5 py-3.5 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Mail size={18} className="text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Nova Mensagem</h3>
              </div>
              <button
                type="button"
                onClick={() => setComposeOpen(false)}
                aria-label="Fechar"
                className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSendCompose} className="p-5 space-y-4 overflow-y-auto">
              {/* Atalhos rápidos de destinatário para facilitar o membro */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Para
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {QUICK_RECIPIENTS.map((rec) => {
                    const active = toObj?.id === rec.id;
                    return (
                      <button
                        key={rec.id}
                        type="button"
                        onClick={() => {
                          setToObj(rec);
                          setToInput(rec.nome);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                          active
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        {active ? <Check size={12} /> : <User size={12} />}
                        <span>{rec.label}</span>
                      </button>
                    );
                  })}
                </div>
                <AutocompleteRecipient
                  value={toInput}
                  onChange={(val) => {
                    setToInput(val);
                    if (!val) setToObj(null);
                  }}
                  onSelectRecipient={(rec) => setToObj(rec)}
                  placeholder="Ou digite o nome de um membro ou líder..."
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Assunto
                </label>
                <input
                  type="text"
                  value={subjectInput}
                  onChange={(e) => setSubjectInput(e.target.value)}
                  placeholder="Sobre o que deseja falar?"
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Mensagem
                </label>
                <textarea
                  rows={5}
                  value={bodyInput}
                  onChange={(e) => setBodyInput(e.target.value)}
                  placeholder="Escreva sua mensagem..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-3.5 text-sm leading-relaxed text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 resize-none"
                />
              </div>

              {composeAttachments.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {composeAttachments.map((att, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-200"
                    >
                      <Paperclip size={12} className="text-emerald-600" />
                      <span className="truncate max-w-[160px]">{att.name}</span>
                      <button
                        type="button"
                        onClick={() => setComposeAttachments((p) => p.filter((_, i) => i !== idx))}
                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <label className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 inline-flex items-center gap-1.5 cursor-pointer">
                  <Paperclip size={14} />
                  <span>Anexar</span>
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const kb = Math.max(1, Math.round(file.size / 1024));
                        setComposeAttachments((prev) => [...prev, { name: file.name, size: `${kb} KB` }]);
                      }
                    }}
                  />
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setComposeOpen(false)}
                    className="min-h-[42px] px-4 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isSendingCompose}
                    className="min-h-[42px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    {isSendingCompose ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                    <span>Enviar</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ModuleEmailMember;
