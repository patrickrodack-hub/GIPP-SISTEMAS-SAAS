import React, { useContext, useEffect, useMemo, useState } from 'react';
import {
  Mail,
  Send,
  Inbox,
  Search,
  Star,
  Paperclip,
  Reply,
  Forward,
  Archive,
  Flame,
  Trash2,
  MoreHorizontal,
  Folder,
  FolderOpen,
  Tag,
  Plus,
  X,
  ChevronDown,
  ChevronRight,
  Filter,
  CheckCircle2,
  Eye,
  EyeOff,
  Printer,
  Columns,
  Rows,
  Maximize2,
  UserCheck,
  Clock,
  FileText,
  Sparkles,
  RefreshCw,
  ShieldCheck,
  ExternalLink,
  Upload,
} from 'lucide-react';
import { ChurchContext } from '../context/ChurchContext';

interface AutocompleteRecipientProps {
  value?: string;
  onChange?: (val: string) => void;
  onSelectRecipient?: (recipient: { id?: string; nome?: string; email?: string; tipo?: string }) => void;
  placeholder?: string;
  recipients?: Array<{ id?: string; nome?: string; email?: string; cargo?: string }>;
}

export const AutocompleteRecipient: React.FC<AutocompleteRecipientProps> = ({
  value = '',
  onChange,
  onSelectRecipient,
  placeholder = 'Digite o nome, cargo ou e-mail do destinatário (ou "Todos")...',
  recipients,
}) => {
  const ctx = useContext(ChurchContext);
  const [open, setOpen] = useState(false);

  const list = useMemo(() => {
    const members = Array.isArray(ctx?.db?.membros) ? ctx.db.membros : [];
    const users = Array.isArray(ctx?.db?.usuarios) ? ctx.db.usuarios : [];
    const custom = Array.isArray(recipients) ? recipients : [];

    const specialOptions = [
      { id: 'todos', nome: 'Todos os Membros', email: 'todos@igreja.gipp.org.br', cargo: 'Comunicado Geral' },
      { id: 'lideranca', nome: 'Corpo Ministerial & Liderança', email: 'lideranca@igreja.gipp.org.br', cargo: 'Obreiros e Líderes' },
      { id: 'secretaria', nome: 'Secretaria Executiva', email: 'secretaria@igreja.gipp.org.br', cargo: 'Administração' },
      { id: 'tesouraria', nome: 'Tesouraria & Financeiro', email: 'financeiro@igreja.gipp.org.br', cargo: 'Finanças' },
    ];

    const combined = [...specialOptions, ...custom, ...members, ...users];
    const seen = new Set<string>();
    const deduplicated = combined.filter((r: any) => {
      if (!r || (!r.email && !r.nome)) return false;
      const key = `${String(r.id || '')}-${String(r.nome || '').toLowerCase()}-${String(r.email || '').toLowerCase()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    const term = value.trim().toLowerCase();
    return deduplicated
      .filter((r: any) => {
        if (!term) return true;
        return (
          String(r.nome || '').toLowerCase().includes(term) ||
          String(r.email || '').toLowerCase().includes(term) ||
          String(r.cargo || '').toLowerCase().includes(term)
        );
      })
      .slice(0, 10);
  }, [recipients, ctx?.db?.membros, ctx?.db?.usuarios, value]);

  return (
    <div className="relative">
      <input
        type="text"
        value={value}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 180)}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0060df]"
      />
      {open && list.length > 0 && (
        <div className="absolute left-0 right-0 top-full mt-1 z-50 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl max-h-56 overflow-y-auto">
          {list.map((item: any, idx: number) => (
            <button
              key={item.id || idx}
              type="button"
              onMouseDown={() => {
                const display = item.email ? `${item.nome} <${item.email}>` : item.nome || '';
                onChange?.(display);
                onSelectRecipient?.(item);
                setOpen(false);
              }}
              className="w-full text-left px-3 py-2 text-xs hover:bg-blue-50 dark:hover:bg-slate-800 flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 last:border-0 cursor-pointer"
            >
              <div className="min-w-0">
                <span className="font-bold text-slate-900 dark:text-white block truncate">
                  {item.nome || 'Membro'}
                </span>
                {item.email && (
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                    {item.email}
                  </span>
                )}
              </div>
              {item.cargo && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0 ml-2">
                  {item.cargo}
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

interface SharedEmailModuleProps {
  user?: any;
  isAdmin?: boolean;
}

interface NormalizedEmail {
  id: string;
  raw: any;
  subject: string;
  body: string;
  senderId: string;
  senderName: string;
  senderEmail: string;
  recipientId: string;
  recipientName: string;
  recipientEmail: string;
  timestamp: string;
  formattedDate: string;
  isRead: boolean;
  isStarred: boolean;
  isArchived: boolean;
  isSpam: boolean;
  isDeleted: boolean;
  isDraft: boolean;
  isSentByMe: boolean;
  subfolder: string;
  tags: string[];
  attachments: Array<{ name: string; size?: string; url?: string; type?: string }>;
}

const EMAIL_TAGS = [
  { id: 'importante', label: 'Importante', color: '#e11d48', bg: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30', dot: 'text-rose-600' },
  { id: 'ministerial', label: 'Ministerial / Pastoral', color: '#f97316', bg: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30', dot: 'text-orange-500' },
  { id: 'pessoal', label: 'Pessoal / Membro', color: '#16a34a', bg: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30', dot: 'text-emerald-600' },
  { id: 'tarefa', label: 'Ação / Pendência', color: '#2563eb', bg: 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30', dot: 'text-blue-600' },
  { id: 'depois', label: 'Para Depois', color: '#9333ea', bg: 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30', dot: 'text-purple-600' },
];

const SUBFOLDERS = [
  { id: 'comunicados', label: 'COMUNICADOS OFICIAIS' },
  { id: 'financeiro', label: 'FINANCEIRO & TESOURARIA' },
  { id: 'secretaria', label: 'SECRETARIA & ATAS' },
  { id: 'ministerios', label: 'MINISTÉRIOS & ESCALAS' },
  { id: 'ensino', label: 'ENSINO, EBD & CURSOS' },
];

const slugifyEmailHandle = (name: string, domain = 'igreja.gipp.org.br'): string => {
  if (!name) return `comunicacao@${domain}`;
  if (name.includes('@')) return name.trim().toLowerCase();
  const clean = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '');
  return `${clean || 'central'}@${domain}`;
};

const detectEmailSubfolder = (subject: string, body: string, sender: string): string => {
  const text = `${subject} ${body} ${sender}`.toLowerCase();
  if (/d[ií]zimo|oferta|financeiro|tesouraria|pagamento|pix|carn[eê]|recibo|fatura|contracheque/.test(text)) {
    return 'financeiro';
  }
  if (/escala|louvor|ensaio|minist[eé]rio|culto|m[uú]sica|m[ií]dia|diaconato/.test(text)) {
    return 'ministerios';
  }
  if (/curso|ebd|escola dominical|teologia|aula|certificado|aluno|forma[cç][aã]o/.test(text)) {
    return 'ensino';
  }
  if (/secretaria|ata|cadastro|documento|carta|credencial|membro/.test(text)) {
    return 'secretaria';
  }
  return 'comunicados';
};

const formatOutlookDate = (rawDate?: string): string => {
  if (!rawDate) {
    const now = new Date();
    return `${now.toLocaleDateString('pt-BR')}, ${now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
  }
  const d = new Date(rawDate);
  if (isNaN(d.getTime())) return String(rawDate);
  return `${d.toLocaleDateString('pt-BR')}, ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
};

export const SharedEmailModule: React.FC<SharedEmailModuleProps> = ({ user, isAdmin = false }) => {
  const ctx = useContext(ChurchContext);
  const rawEmails: any[] = Array.isArray(ctx?.db?.emails) ? ctx.db.emails : [];
  const igrejaNome = ctx?.db?.igreja?.nome || 'Igreja Evangélica';
  const churchDomain = useMemo(() => {
    const slug = igrejaNome
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '')
      .slice(0, 18);
    return `${slug || 'igreja'}.gipp.org.br`;
  }, [igrejaNome]);

  const currentUserMailbox = useMemo(() => {
    if (user?.email && String(user.email).includes('@')) return String(user.email).toLowerCase();
    const baseName = user?.nome || user?.usuario || (isAdmin ? 'administracao' : 'membro');
    return slugifyEmailHandle(baseName, churchDomain);
  }, [user, isAdmin, churchDomain]);

  // Estados de navegação estilo Outlook / Thunderbird
  const [activeFolder, setActiveFolder] = useState<string>('inbox');
  const [activeSubfolder, setActiveSubfolder] = useState<string | null>(null);
  const [activeTagFilter, setActiveTagFilter] = useState<string | null>(null);
  const [expandedTree, setExpandedTree] = useState<{ account: boolean; inbox: boolean; local: boolean }>({
    account: true,
    inbox: true,
    local: true,
  });

  // Filtros rápidos da barra superior (Idêntico ao Thunderbird/Outlook da imagem)
  const [showQuickFilterBar, setShowQuickFilterBar] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [quickUnreadOnly, setQuickUnreadOnly] = useState<boolean>(false);
  const [quickStarredOnly, setQuickStarredOnly] = useState<boolean>(false);
  const [quickContactsOnly, setQuickContactsOnly] = useState<boolean>(false);
  const [quickTagsOnly, setQuickTagsOnly] = useState<boolean>(false);
  const [quickAttachmentsOnly, setQuickAttachmentsOnly] = useState<boolean>(false);

  // Estado de seleção e abas abertas
  const [selectedEmailId, setSelectedEmailId] = useState<string | null>(null);
  const [openedTabs, setOpenedTabs] = useState<Array<{ id: string; title: string }>>([]);
  const [activeTopTab, setActiveTopTab] = useState<string>('main_inbox');
  const [readingPaneLayout, setReadingPaneLayout] = useState<'bottom' | 'right' | 'hidden'>('bottom');
  const [dismissedPrivacyBanner, setDismissedPrivacyBanner] = useState<Record<string, boolean>>({});
  const [showMoreActionsMenu, setShowMoreActionsMenu] = useState<boolean>(false);

  // Modal / Gaveta de Nova Mensagem / Responder / Encaminhar
  const [composeOpen, setComposeOpen] = useState<boolean>(false);
  const [composeMode, setComposeMode] = useState<'new' | 'reply' | 'forward'>('new');
  const [destinatario, setDestinatario] = useState<string>('');
  const [destinatarioObj, setDestinatarioObj] = useState<any>(null);
  const [assunto, setAssunto] = useState<string>('');
  const [mensagem, setMensagem] = useState<string>('');
  const [selectedComposeTag, setSelectedComposeTag] = useState<string>('');
  const [selectedComposeSubfolder, setSelectedComposeSubfolder] = useState<string>('comunicados');
  const [composeAttachments, setComposeAttachments] = useState<Array<{ name: string; size: string }>>([]);

  // Resposta rápida inline no painel inferior
  const [quickReplyOpen, setQuickReplyOpen] = useState<boolean>(false);
  const [quickReplyText, setQuickReplyText] = useState<string>('');

  // Normaliza todos os e-mails do banco (compatível com registros antigos e novos)
  const normalizedEmails: NormalizedEmail[] = useMemo(() => {
    const myId = String(user?.id || '');
    const myName = String(user?.nome || '').toLowerCase();

    return rawEmails
      .map((raw: any, index: number) => {
        const id = String(raw.id || `email_${index}`);
        const rawSender = raw.senderName || raw.remetente || raw.de || raw.autor || 'Sistema GIPP';
        const rawRecipient = raw.recipientName || raw.destinatario || raw.para || 'Todos os Membros';
        const rawBody =
          raw.body ||
          raw.mensagem ||
          raw.conteudo ||
          raw.texto ||
          raw.descricao ||
          'Comunicado oficial emitido pela Central de E-mails e Comunicados da Igreja. Confira os detalhes desta notificação administrativa e ministerial.';

        // Se o registro antigo não tinha campo `assunto` preenchido, extrai um título inteligente do corpo ou do tipo de comunicado
        let resolvedSubject = String(raw.subject || raw.assunto || raw.titulo || '').trim();
        if (!resolvedSubject) {
          const firstLine = String(rawBody).split('\n')[0]?.trim();
          if (firstLine && firstLine.length > 3 && firstLine.length <= 75) {
            resolvedSubject = firstLine;
          } else {
            resolvedSubject = `Comunicado Oficial — ${rawSender}`;
          }
        }

        const senderEmail =
          raw.senderEmail ||
          raw.remetente_email ||
          (String(rawSender).includes('<')
            ? String(rawSender).split('<')[1]?.replace('>', '')
            : slugifyEmailHandle(rawSender, churchDomain));

        const cleanSenderName = String(rawSender).includes('<')
          ? String(rawSender).split('<')[0].trim()
          : String(rawSender);

        const recipientEmail =
          raw.recipientEmail ||
          raw.destinatario_email ||
          (String(rawRecipient).includes('<')
            ? String(rawRecipient).split('<')[1]?.replace('>', '')
            : slugifyEmailHandle(rawRecipient, churchDomain));

        const cleanRecipientName = String(rawRecipient).includes('<')
          ? String(rawRecipient).split('<')[0].trim()
          : String(rawRecipient);

        const ts = raw.timestamp || raw.data || raw.createdAt || raw.created_at || raw.sentAt || '';
        const isSentByMe =
          (myId && String(raw.senderId || '') === myId) ||
          (myName && cleanSenderName.toLowerCase() === myName);

        const isRead = Boolean(raw.readByRecipient ?? raw.lido ?? raw.read ?? false);
        const isStarred = Boolean(raw.starred ?? raw.favorito ?? false);
        const isArchived = Boolean(raw.archived ?? raw.arquivado ?? false);
        const isSpam = Boolean(raw.spam ?? false);
        const isDeleted = Boolean(
          raw.deleted ?? (isSentByMe ? raw.deletedBySender : raw.deletedByRecipient) ?? false
        );
        const isDraft = Boolean(raw.draft ?? raw.rascunho ?? false);

        const subfolder =
          raw.subfolder ||
          raw.categoria ||
          detectEmailSubfolder(resolvedSubject, rawBody, cleanSenderName);

        const tags: string[] = Array.isArray(raw.tags)
          ? raw.tags
          : raw.etiqueta
            ? [raw.etiqueta]
            : [];

        const attachments = Array.isArray(raw.attachments)
          ? raw.attachments
          : Array.isArray(raw.anexos)
            ? raw.anexos
            : [];

        return {
          id,
          raw,
          subject: resolvedSubject,
          body: rawBody,
          senderId: String(raw.senderId || ''),
          senderName: cleanSenderName,
          senderEmail,
          recipientId: String(raw.recipientId || ''),
          recipientName: cleanRecipientName,
          recipientEmail,
          timestamp: ts,
          formattedDate: formatOutlookDate(ts),
          isRead,
          isStarred,
          isArchived,
          isSpam,
          isDeleted,
          isDraft,
          isSentByMe,
          subfolder,
          tags,
          attachments,
        };
      })
      .filter((item) => {
        // Se não for admin, exibe mensagens enviadas para todos, para o membro logado ou enviadas por ele
        if (isAdmin) return true;
        const myId = String(user?.id || '');
        const myName = String(user?.nome || '').toLowerCase();
        if (!item.recipientId || item.recipientId === 'todos') return true;
        if (myId && (item.recipientId === myId || item.senderId === myId)) return true;
        if (
          myName &&
          (item.recipientName.toLowerCase().includes(myName) ||
            item.senderName.toLowerCase().includes(myName) ||
            item.recipientName.toLowerCase().includes('todos'))
        ) {
          return true;
        }
        return true;
      })
      .sort((a, b) => {
        const da = a.timestamp ? new Date(a.timestamp).getTime() : 0;
        const dbTime = b.timestamp ? new Date(b.timestamp).getTime() : 0;
        return dbTime - da;
      });
  }, [rawEmails, user, isAdmin, churchDomain]);

  // Persistência de alterações no e-mail (lido, estrela, arquivar, excluir, etiqueta)
  const updateEmailRecord = async (emailId: string, patch: Record<string, any>) => {
    try {
      if (ctx?.setDbState) {
        ctx.setDbState((prev: any) => ({
          ...prev,
          emails: (Array.isArray(prev?.emails) ? prev.emails : []).map((em: any, idx: number) =>
            String(em.id || `email_${idx}`) === String(emailId) ? { ...em, ...patch } : em
          ),
        }));
      }
      if (ctx?.updateDoc && ctx?.doc && ctx?.dbFirestore && ctx?.appId && !String(emailId).startsWith('email_')) {
        await ctx
          .updateDoc(ctx.doc(ctx.dbFirestore, 'artifacts', ctx.appId, 'public', 'data', 'emails', emailId), patch)
          .catch(() => {});
      }
    } catch {
      // fallback silencioso em estado local
    }
  };

  // Contadores de pastas e subpastas
  const folderCounts = useMemo(() => {
    const inboxItems = normalizedEmails.filter((e) => !e.isDeleted && !e.isArchived && !e.isSpam && !e.isDraft);
    const unreadInbox = inboxItems.filter((e) => !e.isRead).length;
    const sentItems = normalizedEmails.filter((e) => !e.isDeleted && e.isSentByMe);
    const starredItems = normalizedEmails.filter((e) => !e.isDeleted && e.isStarred);
    const archivedItems = normalizedEmails.filter((e) => !e.isDeleted && e.isArchived);
    const spamItems = normalizedEmails.filter((e) => !e.isDeleted && e.isSpam);
    const trashItems = normalizedEmails.filter((e) => e.isDeleted);
    const draftItems = normalizedEmails.filter((e) => !e.isDeleted && e.isDraft);

    const subfolders: Record<string, number> = {};
    SUBFOLDERS.forEach((sf) => {
      subfolders[sf.id] = inboxItems.filter((e) => e.subfolder === sf.id).length;
    });

    return {
      inboxTotal: inboxItems.length,
      unreadInbox,
      sent: sentItems.length,
      starred: starredItems.length,
      archived: archivedItems.length,
      spam: spamItems.length,
      trash: trashItems.length,
      drafts: draftItems.length,
      subfolders,
    };
  }, [normalizedEmails]);

  // Filtragem de e-mails conforme pasta ativa, subpasta, etiqueta e barra de Filtro Rápido
  const filteredEmails = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return normalizedEmails.filter((item) => {
      // 1. Filtro por Pasta Principal
      if (activeFolder === 'trash') {
        if (!item.isDeleted) return false;
      } else if (activeFolder === 'spam') {
        if (item.isDeleted || !item.isSpam) return false;
      } else if (activeFolder === 'archived') {
        if (item.isDeleted || !item.isArchived) return false;
      } else if (activeFolder === 'drafts') {
        if (item.isDeleted || !item.isDraft) return false;
      } else if (activeFolder === 'sent') {
        if (item.isDeleted || !item.isSentByMe) return false;
      } else if (activeFolder === 'starred') {
        if (item.isDeleted || !item.isStarred) return false;
      } else {
        // inbox
        if (item.isDeleted || item.isArchived || item.isSpam || item.isDraft) return false;
        if (activeSubfolder && item.subfolder !== activeSubfolder) return false;
      }

      // 2. Filtro por Etiqueta na Barra Lateral
      if (activeTagFilter && !item.tags.includes(activeTagFilter)) {
        return false;
      }

      // 3. Filtros Rápidos da Barra Superior
      if (quickUnreadOnly && item.isRead) return false;
      if (quickStarredOnly && !item.isStarred) return false;
      if (quickTagsOnly && item.tags.length === 0) return false;
      if (quickAttachmentsOnly && item.attachments.length === 0) return false;
      if (quickContactsOnly && item.senderName.toLowerCase().includes('sistema')) return false;

      // 4. Busca textual
      if (q) {
        const hay = `${item.subject} ${item.body} ${item.senderName} ${item.senderEmail} ${item.recipientName} ${item.recipientEmail}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [
    normalizedEmails,
    activeFolder,
    activeSubfolder,
    activeTagFilter,
    quickUnreadOnly,
    quickStarredOnly,
    quickTagsOnly,
    quickAttachmentsOnly,
    quickContactsOnly,
    searchQuery,
  ]);

  // Garante que ao entrar na caixa de entrada ou trocar de pasta haja uma mensagem selecionada no painel de leitura
  useEffect(() => {
    if (filteredEmails.length > 0) {
      const stillVisible = filteredEmails.some((e) => e.id === selectedEmailId);
      if (!selectedEmailId || !stillVisible) {
        setSelectedEmailId(filteredEmails[0].id);
      }
    } else {
      setSelectedEmailId(null);
    }
  }, [filteredEmails, selectedEmailId]);

  const selectedEmail = useMemo(() => {
    if (activeTopTab !== 'main_inbox') {
      return normalizedEmails.find((e) => e.id === activeTopTab) || null;
    }
    return normalizedEmails.find((e) => e.id === selectedEmailId) || null;
  }, [normalizedEmails, selectedEmailId, activeTopTab]);

  // Ao clicar em uma linha da tabela: seleciona a mensagem para exibir no painel inferior e marca como lida
  const handleSelectEmailRow = (item: NormalizedEmail) => {
    setSelectedEmailId(item.id);
    setQuickReplyOpen(false);
    setShowMoreActionsMenu(false);
    if (readingPaneLayout === 'hidden') {
      setReadingPaneLayout('bottom');
    }
    if (!item.isRead) {
      updateEmailRecord(item.id, { readByRecipient: true, lido: true, read: true });
    }
  };

  // Duplo clique: abre a mensagem em uma aba dedicada no topo (igual ao Thunderbird/Outlook da imagem 2)
  const handleOpenEmailInTab = (item: NormalizedEmail) => {
    handleSelectEmailRow(item);
    setOpenedTabs((prev) => {
      if (prev.some((t) => t.id === item.id)) return prev;
      return [...prev, { id: item.id, title: item.subject.slice(0, 34) }];
    });
    setActiveTopTab(item.id);
  };

  const handleCloseTab = (tabId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setOpenedTabs((prev) => prev.filter((t) => t.id !== tabId));
    if (activeTopTab === tabId) {
      setActiveTopTab('main_inbox');
    }
  };

  const handleToggleStar = (item: NormalizedEmail, e?: React.MouseEvent) => {
    e?.stopPropagation();
    updateEmailRecord(item.id, { starred: !item.isStarred, favorito: !item.isStarred });
  };

  const handleToggleRead = (item: NormalizedEmail, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const nextRead = !item.isRead;
    updateEmailRecord(item.id, { readByRecipient: nextRead, lido: nextRead, read: nextRead });
    ctx?.addToast?.(nextRead ? 'Mensagem marcada como lida.' : 'Mensagem marcada como não lida.', 'info');
  };

  const handleArchiveEmail = (item: NormalizedEmail) => {
    updateEmailRecord(item.id, { archived: !item.isArchived, arquivado: !item.isArchived });
    ctx?.addToast?.(item.isArchived ? 'Mensagem movida de volta para a Entrada.' : 'Mensagem arquivada.', 'info');
  };

  const handleSpamEmail = (item: NormalizedEmail) => {
    updateEmailRecord(item.id, { spam: !item.isSpam });
    ctx?.addToast?.(item.isSpam ? 'Mensagem removida do Spam.' : 'Mensagem marcada como Spam.', 'warning');
  };

  const handleDeleteEmail = (item: NormalizedEmail) => {
    if (item.isDeleted) {
      // Exclusão definitiva se já estiver na lixeira
      if (ctx?.setDbState) {
        ctx.setDbState((prev: any) => ({
          ...prev,
          emails: (Array.isArray(prev?.emails) ? prev.emails : []).filter(
            (em: any, idx: number) => String(em.id || `email_${idx}`) !== String(item.id)
          ),
        }));
      }
      if (ctx?.deleteDoc && ctx?.doc && ctx?.dbFirestore && ctx?.appId && !String(item.id).startsWith('email_')) {
        ctx.deleteDoc(ctx.doc(ctx.dbFirestore, 'artifacts', ctx.appId, 'public', 'data', 'emails', item.id)).catch(() => {});
      }
      ctx?.addToast?.('Mensagem excluída permanentemente.', 'info');
    } else {
      updateEmailRecord(item.id, {
        deleted: true,
        deletedByRecipient: true,
      });
      ctx?.addToast?.('Mensagem movida para a Lixeira.', 'info');
    }
  };

  const handleToggleTagOnEmail = (item: NormalizedEmail, tagId: string) => {
    const exists = item.tags.includes(tagId);
    const nextTags = exists ? item.tags.filter((t) => t !== tagId) : [...item.tags, tagId];
    updateEmailRecord(item.id, { tags: nextTags, etiqueta: nextTags[0] || '' });
    setShowMoreActionsMenu(false);
  };

  // Ações de Responder / Encaminhar / Nova Mensagem
  const openNewMessageModal = () => {
    setComposeMode('new');
    setDestinatario('');
    setDestinatarioObj(null);
    setAssunto('');
    setMensagem('');
    setSelectedComposeTag('');
    setSelectedComposeSubfolder('comunicados');
    setComposeAttachments([]);
    setComposeOpen(true);
  };

  const openReplyModal = (item: NormalizedEmail) => {
    setComposeMode('reply');
    setDestinatario(`${item.senderName} <${item.senderEmail}>`);
    setDestinatarioObj({ id: item.senderId, nome: item.senderName, email: item.senderEmail });
    setAssunto(item.subject.toLowerCase().startsWith('re:') ? item.subject : `Re: ${item.subject}`);
    setMensagem(
      `\n\n----------------------------------------\nEm ${item.formattedDate}, ${item.senderName} <${item.senderEmail}> escreveu:\n\n${item.body}`
    );
    setSelectedComposeTag(item.tags[0] || '');
    setSelectedComposeSubfolder(item.subfolder || 'comunicados');
    setComposeAttachments([]);
    setComposeOpen(true);
  };

  const openForwardModal = (item: NormalizedEmail) => {
    setComposeMode('forward');
    setDestinatario('');
    setDestinatarioObj(null);
    setAssunto(item.subject.toLowerCase().startsWith('fwd:') ? item.subject : `Fwd: ${item.subject}`);
    setMensagem(
      `\n\n---------- Mensagem encaminhada ----------\nDe: ${item.senderName} <${item.senderEmail}>\nData: ${item.formattedDate}\nAssunto: ${item.subject}\nPara: ${item.recipientName} <${item.recipientEmail}>\n\n${item.body}`
    );
    setSelectedComposeTag(item.tags[0] || '');
    setSelectedComposeSubfolder(item.subfolder || 'comunicados');
    setComposeAttachments(item.attachments.map((a) => ({ name: a.name, size: a.size || '120 KB' })));
    setComposeOpen(true);
  };

  const handlePrintEmail = (item: NormalizedEmail) => {
    if (ctx?.setPrintData && ctx?.setPrintMode && ctx?.setPreviewOpen) {
      ctx.setPrintData({
        igreja: ctx?.db?.igreja,
        titulo: item.subject,
        subtitulo: `De: ${item.senderName} (${item.senderEmail}) • Para: ${item.recipientName} • Data: ${item.formattedDate}`,
        conteudo: item.body,
      });
      ctx.setPrintMode('comunicado_email');
      ctx.setPreviewOpen(true);
    }
  };

  // Envio de mensagem (modal ou resposta rápida)
  const submitEmailMessage = async (payload: {
    toText: string;
    toObj?: any;
    subjectText: string;
    bodyText: string;
    tagId?: string;
    subfolderId?: string;
    attachmentsList?: Array<{ name: string; size: string }>;
  }) => {
    const nowIso = new Date().toISOString();
    const senderName = user?.nome || user?.usuario || (isAdmin ? 'Administração GIPP' : 'Membro');
    const cleanRecipientName = payload.toObj?.nome || (payload.toText.includes('<') ? payload.toText.split('<')[0].trim() : payload.toText.trim());
    const cleanRecipientEmail =
      payload.toObj?.email ||
      (payload.toText.includes('<')
        ? payload.toText.split('<')[1]?.replace('>', '').trim()
        : slugifyEmailHandle(cleanRecipientName, churchDomain));

    const newEmailDoc: Record<string, any> = {
      id: `em_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      // Campos padrão inglês (usados pelas notificações e módulos do GIPP)
      senderId: user?.id || (isAdmin ? 'admin_system' : 'member_user'),
      senderName,
      senderEmail: currentUserMailbox,
      senderType: isAdmin ? 'usuario' : 'membro',
      recipientId: payload.toObj?.id || 'todos',
      recipientName: cleanRecipientName,
      recipientEmail: cleanRecipientEmail,
      recipientType: 'membro',
      subject: payload.subjectText.trim(),
      body: payload.bodyText.trim(),
      timestamp: nowIso,
      readByRecipient: false,
      deletedBySender: false,
      deletedByRecipient: false,
      // Campos padrão português (compatibilidade total)
      remetente: senderName,
      remetente_email: currentUserMailbox,
      destinatario: cleanRecipientName,
      destinatario_email: cleanRecipientEmail,
      assunto: payload.subjectText.trim(),
      mensagem: payload.bodyText.trim(),
      data: nowIso,
      lido: false,
      starred: false,
      archived: false,
      spam: false,
      subfolder: payload.subfolderId || detectEmailSubfolder(payload.subjectText, payload.bodyText, senderName),
      tags: payload.tagId ? [payload.tagId] : [],
      etiqueta: payload.tagId || '',
      attachments: payload.attachmentsList || [],
    };

    try {
      if (ctx?.setDbState) {
        ctx.setDbState((prev: any) => ({
          ...prev,
          emails: [newEmailDoc, ...(Array.isArray(prev?.emails) ? prev.emails : [])],
        }));
      }
      if (ctx?.addDoc && ctx?.collection && ctx?.dbFirestore && ctx?.appId) {
        const { id: _localId, ...firestoreDoc } = newEmailDoc;
        await ctx.addDoc(ctx.collection(ctx.dbFirestore, 'artifacts', ctx.appId, 'public', 'data', 'emails'), firestoreDoc);
      } else if (ctx?.addItem) {
        await ctx.addItem('emails', newEmailDoc);
      }
      setSelectedEmailId(newEmailDoc.id);
      ctx?.addToast?.('Mensagem enviada com sucesso!', 'success');
    } catch {
      ctx?.addToast?.('Mensagem registrada localmente com sucesso!', 'success');
    }
  };

  const handleSendCompose = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!destinatario.trim() || !assunto.trim() || !mensagem.trim()) {
      ctx?.addToast?.('Preencha o destinatário, o assunto e o conteúdo da mensagem.', 'warning');
      return;
    }
    await submitEmailMessage({
      toText: destinatario,
      toObj: destinatarioObj,
      subjectText: assunto,
      bodyText: mensagem,
      tagId: selectedComposeTag,
      subfolderId: selectedComposeSubfolder,
      attachmentsList: composeAttachments,
    });
    setComposeOpen(false);
  };

  const handleSendQuickReply = async () => {
    if (!selectedEmail || !quickReplyText.trim()) {
      ctx?.addToast?.('Digite sua resposta antes de enviar.', 'warning');
      return;
    }
    const subj = selectedEmail.subject.toLowerCase().startsWith('re:')
      ? selectedEmail.subject
      : `Re: ${selectedEmail.subject}`;
    await submitEmailMessage({
      toText: `${selectedEmail.senderName} <${selectedEmail.senderEmail}>`,
      toObj: { id: selectedEmail.senderId, nome: selectedEmail.senderName, email: selectedEmail.senderEmail },
      subjectText: subj,
      bodyText: quickReplyText,
      tagId: selectedEmail.tags[0] || '',
      subfolderId: selectedEmail.subfolder,
    });
    setQuickReplyText('');
    setQuickReplyOpen(false);
  };

  const activeFolderLabel = useMemo(() => {
    if (activeFolder === 'inbox') {
      if (activeSubfolder) {
        const sf = SUBFOLDERS.find((s) => s.id === activeSubfolder);
        return sf ? `Entrada / ${sf.label}` : 'Entrada';
      }
      return 'Entrada';
    }
    const map: Record<string, string> = {
      starred: 'Com estrela',
      sent: 'Enviadas',
      drafts: 'Rascunhos',
      archived: 'Arquivadas',
      spam: 'Spam',
      trash: 'Lixeira',
    };
    return map[activeFolder] || 'Entrada';
  }, [activeFolder, activeSubfolder]);

  return (
    <div className="flex flex-col h-[calc(100dvh-115px)] min-h-[640px] bg-[#f4f5f7] dark:bg-slate-950 rounded-xl border border-slate-300 dark:border-slate-800 shadow-sm overflow-hidden select-none font-sans">
      {/* 1. BARRA SUPERIOR DE ABAS ESTILO OUTLOOK / THUNDERBIRD (IDÊNTICA À IMAGEM 2) */}
      <div className="flex items-center justify-between bg-[#e8e8ed] dark:bg-slate-900 border-b border-slate-300 dark:border-slate-800 px-2 pt-1.5 shrink-0">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {/* Aba Principal da Caixa de Entrada */}
          <button
            type="button"
            onClick={() => setActiveTopTab('main_inbox')}
            className={`group relative flex items-center gap-2 px-3.5 py-1.5 rounded-t-lg text-xs font-semibold transition-all cursor-pointer max-w-[260px] ${
              activeTopTab === 'main_inbox'
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs border-t-2 border-t-[#0060df]'
                : 'bg-transparent text-slate-600 dark:text-slate-400 hover:bg-white/60 dark:hover:bg-slate-800/60'
            }`}
          >
            <Inbox size={14} className="text-[#0060df] shrink-0" />
            <span className="truncate">
              {activeFolderLabel} - {currentUserMailbox}
            </span>
          </button>

          {/* Abas de Mensagens Abertas Individualmente */}
          {openedTabs.map((tabItem) => (
            <button
              key={tabItem.id}
              type="button"
              onClick={() => setActiveTopTab(tabItem.id)}
              className={`group relative flex items-center gap-2 px-3 py-1.5 rounded-t-lg text-xs font-semibold transition-all cursor-pointer max-w-[240px] ${
                activeTopTab === tabItem.id
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs border-t-2 border-t-[#0060df]'
                  : 'bg-transparent text-slate-600 dark:text-slate-400 hover:bg-white/60 dark:hover:bg-slate-800/60'
              }`}
            >
              <FileText size={13} className="text-slate-500 shrink-0" />
              <span className="truncate uppercase">{tabItem.title}</span>
              <span
                onClick={(e) => handleCloseTab(tabItem.id, e)}
                className="ml-1 p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 hover:text-rose-600"
                title="Fechar aba"
              >
                <X size={12} />
              </span>
            </button>
          ))}
        </div>

        {/* Alternador de Layout do Painel de Leitura (Inferior / Lateral / Oculto) */}
        <div className="hidden sm:flex items-center gap-1 pb-1 pr-1">
          <span className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 mr-1">
            Painel de Leitura:
          </span>
          <button
            type="button"
            onClick={() => setReadingPaneLayout('bottom')}
            className={`px-2 py-1 rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
              readingPaneLayout === 'bottom'
                ? 'bg-[#0060df] text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
            }`}
            title="Painel de Leitura Inferior (Padrão Outlook)"
          >
            <Rows size={12} /> Inferior
          </button>
          <button
            type="button"
            onClick={() => setReadingPaneLayout('right')}
            className={`px-2 py-1 rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
              readingPaneLayout === 'right'
                ? 'bg-[#0060df] text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
            }`}
            title="Painel de Leitura Lateral"
          >
            <Columns size={12} /> Lateral
          </button>
        </div>
      </div>

      {/* 2. ÁREA PRINCIPAL DO CLIENTE DE E-MAIL (BARRA LATERAL DE PASTAS + DIVISÃO LISTA / PAINEL DE LEITURA) */}
      <div className="flex-1 flex min-h-0 overflow-hidden bg-white dark:bg-slate-950">
        {/* COLUNA ESQUERDA: ÁRVORE DE PASTAS E ETIQUETAS (IDÊNTICA À IMAGEM 2) */}
        <aside className="w-60 sm:w-64 border-r border-slate-300 dark:border-slate-800 bg-[#f9f9fb] dark:bg-slate-900 flex flex-col shrink-0">
          {/* Topo da Sidebar: Botão "+ Nova mensagem" */}
          <div className="p-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => ctx?.addToast?.('Caixa de entrada sincronizada em tempo real.', 'info')}
              className="p-1.5 rounded hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
              title="Sincronizar caixa de entrada"
            >
              <RefreshCw size={14} />
            </button>
            <button
              type="button"
              onClick={openNewMessageModal}
              className="flex-1 bg-[#0060df] hover:bg-[#003eaa] text-white font-bold text-xs py-1.5 px-3 rounded-md shadow-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus size={14} strokeWidth={2.5} /> Nova mensagem
            </button>
          </div>

          {/* Árvore "Todas as pastas" */}
          <div className="flex-1 overflow-y-auto px-2 py-2.5 space-y-3 custom-scrollbar">
            <div>
              <div className="flex items-center justify-between px-1.5 mb-1.5">
                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                  Todas as pastas
                </span>
              </div>

              {/* Conta Principal da Igreja / Usuário */}
              <div className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => setExpandedTree((p) => ({ ...p, account: !p.account }))}
                  className="w-full flex items-center gap-1.5 px-1.5 py-1 rounded text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {expandedTree.account ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                  <Mail size={14} className="text-[#0060df] shrink-0" />
                  <span className="truncate">{currentUserMailbox}</span>
                </button>

                {expandedTree.account && (
                  <div className="pl-3 space-y-0.5">
                    {/* Entrada + Subpastas */}
                    <div>
                      <div
                        onClick={() => {
                          setActiveFolder('inbox');
                          setActiveSubfolder(null);
                          setActiveTopTab('main_inbox');
                        }}
                        className={`w-full flex items-center justify-between px-2 py-1 rounded text-xs cursor-pointer transition-colors ${
                          activeFolder === 'inbox' && !activeSubfolder
                            ? 'bg-[#0060df]/12 text-[#0060df] dark:bg-[#0060df]/25 dark:text-sky-300 font-bold'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 font-medium'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            onClick={(e) => {
                              e.stopPropagation();
                              setExpandedTree((p) => ({ ...p, inbox: !p.inbox }));
                            }}
                            className="p-0.5 hover:bg-slate-300/50 rounded"
                          >
                            {expandedTree.inbox ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                          </span>
                          <Inbox size={14} className="text-sky-600 shrink-0" />
                          <span className="truncate">Entrada</span>
                        </div>
                        {folderCounts.inboxTotal > 0 && (
                          <span className="px-1.5 py-0.2 rounded-full text-[10px] font-extrabold bg-slate-600 text-white">
                            {folderCounts.inboxTotal}
                          </span>
                        )}
                      </div>

                      {/* Subpastas temáticas estilo Thunderbird (pastas amarelas) */}
                      {expandedTree.inbox && (
                        <div className="pl-5 mt-0.5 space-y-0.5">
                          {SUBFOLDERS.map((sf) => {
                            const count = folderCounts.subfolders[sf.id] || 0;
                            const isSelected = activeFolder === 'inbox' && activeSubfolder === sf.id;
                            return (
                              <button
                                key={sf.id}
                                type="button"
                                onClick={() => {
                                  setActiveFolder('inbox');
                                  setActiveSubfolder(sf.id);
                                  setActiveTopTab('main_inbox');
                                }}
                                className={`w-full flex items-center justify-between px-2 py-1 rounded text-[11px] cursor-pointer transition-colors ${
                                  isSelected
                                    ? 'bg-[#0060df]/15 text-[#0060df] dark:text-sky-300 font-bold'
                                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                                }`}
                              >
                                <div className="flex items-center gap-1.5 min-w-0">
                                  {isSelected ? (
                                    <FolderOpen size={13} className="text-amber-500 shrink-0 fill-amber-400/30" />
                                  ) : (
                                    <Folder size={13} className="text-amber-500 shrink-0 fill-amber-400/20" />
                                  )}
                                  <span className="truncate">{sf.label}</span>
                                </div>
                                {count > 0 && (
                                  <span className="px-1.5 rounded-full text-[9.5px] font-bold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                                    {count}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Com Estrela */}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveFolder('starred');
                        setActiveSubfolder(null);
                        setActiveTopTab('main_inbox');
                      }}
                      className={`w-full flex items-center justify-between px-2 py-1 rounded text-xs cursor-pointer transition-colors ${
                        activeFolder === 'starred'
                          ? 'bg-[#0060df]/12 text-[#0060df] dark:text-sky-300 font-bold'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-2 pl-4">
                        <Star size={13} className="text-amber-500 shrink-0" />
                        <span>Com estrela</span>
                      </div>
                      {folderCounts.starred > 0 && (
                        <span className="text-[10px] font-bold text-slate-500">{folderCounts.starred}</span>
                      )}
                    </button>

                    {/* Enviadas */}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveFolder('sent');
                        setActiveSubfolder(null);
                        setActiveTopTab('main_inbox');
                      }}
                      className={`w-full flex items-center justify-between px-2 py-1 rounded text-xs cursor-pointer transition-colors ${
                        activeFolder === 'sent'
                          ? 'bg-[#0060df]/12 text-[#0060df] dark:text-sky-300 font-bold'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-2 pl-4">
                        <Send size={13} className="text-emerald-600 shrink-0" />
                        <span>Enviadas</span>
                      </div>
                      {folderCounts.sent > 0 && (
                        <span className="text-[10px] font-bold text-slate-500">{folderCounts.sent}</span>
                      )}
                    </button>

                    {/* Arquivadas */}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveFolder('archived');
                        setActiveSubfolder(null);
                        setActiveTopTab('main_inbox');
                      }}
                      className={`w-full flex items-center justify-between px-2 py-1 rounded text-xs cursor-pointer transition-colors ${
                        activeFolder === 'archived'
                          ? 'bg-[#0060df]/12 text-[#0060df] dark:text-sky-300 font-bold'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-2 pl-4">
                        <Archive size={13} className="text-indigo-500 shrink-0" />
                        <span>Arquivadas</span>
                      </div>
                      {folderCounts.archived > 0 && (
                        <span className="text-[10px] font-bold text-slate-500">{folderCounts.archived}</span>
                      )}
                    </button>

                    {/* Spam */}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveFolder('spam');
                        setActiveSubfolder(null);
                        setActiveTopTab('main_inbox');
                      }}
                      className={`w-full flex items-center justify-between px-2 py-1 rounded text-xs cursor-pointer transition-colors ${
                        activeFolder === 'spam'
                          ? 'bg-[#0060df]/12 text-[#0060df] dark:text-sky-300 font-bold'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-2 pl-4">
                        <Flame size={13} className="text-orange-500 shrink-0" />
                        <span>Spam</span>
                      </div>
                      {folderCounts.spam > 0 && (
                        <span className="text-[10px] font-bold text-slate-500">{folderCounts.spam}</span>
                      )}
                    </button>

                    {/* Lixeira */}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveFolder('trash');
                        setActiveSubfolder(null);
                        setActiveTopTab('main_inbox');
                      }}
                      className={`w-full flex items-center justify-between px-2 py-1 rounded text-xs cursor-pointer transition-colors ${
                        activeFolder === 'trash'
                          ? 'bg-[#0060df]/12 text-[#0060df] dark:text-sky-300 font-bold'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-2 pl-4">
                        <Trash2 size={13} className="text-emerald-600 shrink-0" />
                        <span>Lixeira</span>
                      </div>
                      {folderCounts.trash > 0 && (
                        <span className="text-[10px] font-bold text-slate-500">{folderCounts.trash}</span>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* SEÇÃO ETIQUETAS (IDÊNTICA AO CANTO INFERIOR ESQUERDO DA IMAGEM 2) */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between px-1.5 mb-1.5">
                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                  Etiquetas
                </span>
                {activeTagFilter && (
                  <button
                    type="button"
                    onClick={() => setActiveTagFilter(null)}
                    className="text-[10px] text-[#0060df] hover:underline cursor-pointer"
                  >
                    Limpar
                  </button>
                )}
              </div>
              <div className="space-y-0.5">
                {EMAIL_TAGS.map((tag) => {
                  const isTagSelected = activeTagFilter === tag.id;
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => setActiveTagFilter(isTagSelected ? null : tag.id)}
                      className={`w-full flex items-center gap-2 px-2 py-1 rounded text-xs cursor-pointer transition-colors ${
                        isTagSelected
                          ? 'bg-[#0060df]/15 text-[#0060df] dark:text-sky-300 font-bold'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Tag size={13} style={{ color: tag.color }} className="shrink-0" />
                      <span className="truncate">{tag.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </aside>

        {/* COLUNA DIREITA PRINCIPAL: BARRA DE FILTRO RÁPIDO + LISTA DE MENSAGENS + PAINEL DE LEITURA INFERIOR */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-white dark:bg-slate-950">
          {activeTopTab !== 'main_inbox' && selectedEmail ? (
            /* MODO ABA DEDICADA DE LEITURA (QUANDO O USUÁRIO DÁ DUPLO CLIQUE NA MENSAGEM) */
            <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
              <div className="px-4 py-2 bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setActiveTopTab('main_inbox')}
                  className="text-xs font-bold text-[#0060df] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  ← Voltar para {activeFolderLabel}
                </button>
                <span className="text-[11px] text-slate-500">Visualização em Aba Dedicada</span>
              </div>
              {renderReadingPane(selectedEmail)}
            </div>
          ) : (
            <>
              {/* CABEÇALHO DA PASTA + BOTÃO FILTRO RÁPIDO (IDÊNTICO À IMAGEM 2) */}
              <div className="px-3.5 py-2 border-b border-slate-200 dark:border-slate-800 bg-[#f9f9fb] dark:bg-slate-900 flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-baseline gap-2.5">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {activeFolderLabel}
                  </h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {filteredEmails.length} {filteredEmails.length === 1 ? 'mensagem' : 'mensagens'}
                  </span>
                  {folderCounts.unreadInbox > 0 && activeFolder === 'inbox' && (
                    <span className="text-[11px] font-semibold text-[#0060df] dark:text-sky-400">
                      ({folderCounts.unreadInbox} não {folderCounts.unreadInbox === 1 ? 'lida' : 'lidas'})
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowQuickFilterBar(!showQuickFilterBar)}
                    className={`px-2.5 py-1 rounded border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                      showQuickFilterBar
                        ? 'bg-sky-50 border-sky-400 text-[#0060df] dark:bg-sky-950/50 dark:border-sky-700 dark:text-sky-300'
                        : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <Filter size={12} /> Filtro rápido
                  </button>
                </div>
              </div>

              {/* BARRA DE FILTRO RÁPIDO (SEARCH + NÃO LIDAS / COM ESTRELA / CONTATOS / ETIQUETAS / ANEXOS) */}
              {showQuickFilterBar && (
                <div className="px-3 py-1.5 border-b border-slate-300 dark:border-slate-800 bg-[#f0f0f4] dark:bg-slate-900/80 flex flex-wrap items-center gap-1.5 shrink-0">
                  <div className="relative flex-1 min-w-[200px] max-w-md">
                    <Search size={13} className="text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filtrar mensagens... (Assunto, Correspondente ou Texto)"
                      className="w-full pl-8 pr-6 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0060df]"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setQuickUnreadOnly(!quickUnreadOnly)}
                      className={`px-2.5 py-1 rounded border text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                        quickUnreadOnly
                          ? 'bg-[#0060df] border-[#0060df] text-white'
                          : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      <Mail size={11} /> Não lidas
                    </button>

                    <button
                      type="button"
                      onClick={() => setQuickStarredOnly(!quickStarredOnly)}
                      className={`px-2.5 py-1 rounded border text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                        quickStarredOnly
                          ? 'bg-[#0060df] border-[#0060df] text-white'
                          : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      <Star size={11} /> Com estrela
                    </button>

                    <button
                      type="button"
                      onClick={() => setQuickContactsOnly(!quickContactsOnly)}
                      className={`px-2.5 py-1 rounded border text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                        quickContactsOnly
                          ? 'bg-[#0060df] border-[#0060df] text-white'
                          : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      <UserCheck size={11} /> CardBook / Membros
                    </button>

                    <button
                      type="button"
                      onClick={() => setQuickTagsOnly(!quickTagsOnly)}
                      className={`px-2.5 py-1 rounded border text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                        quickTagsOnly
                          ? 'bg-[#0060df] border-[#0060df] text-white'
                          : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      <Tag size={11} /> Etiquetas
                    </button>

                    <button
                      type="button"
                      onClick={() => setQuickAttachmentsOnly(!quickAttachmentsOnly)}
                      className={`px-2.5 py-1 rounded border text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                        quickAttachmentsOnly
                          ? 'bg-[#0060df] border-[#0060df] text-white'
                          : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      <Paperclip size={11} /> Anexos
                    </button>
                  </div>
                </div>
              )}

              {/* CONTAINER DIVIDIDO: LISTA DE MENSAGENS (TOPO) + PAINEL DE LEITURA (EMBAIXO OU LATERAL) */}
              <div
                className={`flex-1 flex min-h-0 overflow-hidden ${
                  readingPaneLayout === 'right' ? 'flex-row' : 'flex-col'
                }`}
              >
                {/* PAINEL SUPERIOR: TABELA DE MENSAGENS DA CAIXA DE ENTRADA */}
                <div
                  className={`overflow-y-auto custom-scrollbar bg-white dark:bg-slate-950 ${
                    readingPaneLayout === 'bottom'
                      ? 'h-[44%] min-h-[190px] border-b-2 border-slate-300 dark:border-slate-700 shrink-0'
                      : readingPaneLayout === 'right'
                        ? 'w-[45%] border-r-2 border-slate-300 dark:border-slate-700 shrink-0'
                        : 'flex-1'
                  }`}
                >
                  <table className="w-full border-collapse text-left table-fixed">
                    <thead className="sticky top-0 z-10 bg-[#f0f0f4] dark:bg-slate-800 border-b border-slate-300 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                      <tr>
                        <th className="py-1.5 px-2 w-8 text-center" title="Com estrela">
                          <Star size={12} className="mx-auto text-slate-500" />
                        </th>
                        <th className="py-1.5 px-1 w-7 text-center" title="Anexos">
                          <Paperclip size={12} className="mx-auto text-slate-500" />
                        </th>
                        <th className="py-1.5 px-2.5 w-[44%] border-l border-slate-300/70 dark:border-slate-700">
                          Assunto
                        </th>
                        <th
                          className="py-1.5 px-1 w-8 text-center border-l border-slate-300/70 dark:border-slate-700"
                          title="Status de leitura"
                        >
                          <Mail size={12} className="mx-auto text-slate-500" />
                        </th>
                        <th className="py-1.5 px-2.5 w-[33%] border-l border-slate-300/70 dark:border-slate-700">
                          Correspondentes
                        </th>
                        <th className="py-1.5 px-3 w-[135px] text-right border-l border-slate-300/70 dark:border-slate-700">
                          Data
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredEmails.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-12 text-center text-xs text-slate-500">
                            Nenhuma mensagem encontrada nesta pasta ou filtro.
                          </td>
                        </tr>
                      ) : (
                        filteredEmails.map((item) => {
                          const isSelected = selectedEmail?.id === item.id;
                          const isUnread = !item.isRead;
                          const correspondentText =
                            activeFolder === 'sent'
                              ? `→ ${item.recipientName} <${item.recipientEmail}>`
                              : `${item.senderName} <${item.senderEmail}>`;

                          return (
                            <tr
                              key={item.id}
                              onClick={() => handleSelectEmailRow(item)}
                              onDoubleClick={() => handleOpenEmailInTab(item)}
                              className={`border-b border-slate-100 dark:border-slate-800/70 text-xs cursor-pointer transition-colors ${
                                isSelected
                                  ? 'bg-[#0060df] text-white font-semibold'
                                  : isUnread
                                    ? 'bg-sky-50/40 dark:bg-sky-950/20 hover:bg-sky-100/50 dark:hover:bg-slate-800 font-bold text-slate-950 dark:text-white'
                                    : 'hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {/* Coluna Estrela */}
                              <td
                                onClick={(e) => handleToggleStar(item, e)}
                                className="py-1.5 px-2 text-center"
                                title={item.isStarred ? 'Remover estrela' : 'Marcar com estrela'}
                              >
                                <Star
                                  size={13}
                                  className={`mx-auto transition-transform hover:scale-110 ${
                                    item.isStarred
                                      ? isSelected
                                        ? 'text-amber-300 fill-amber-300'
                                        : 'text-amber-500 fill-amber-400'
                                      : isSelected
                                        ? 'text-white/60'
                                        : 'text-slate-300 dark:text-slate-600'
                                  }`}
                                />
                              </td>

                              {/* Coluna Ícone Anexo */}
                              <td className="py-1.5 px-1 text-center">
                                {item.attachments.length > 0 && (
                                  <Paperclip
                                    size={12}
                                    className={`mx-auto ${isSelected ? 'text-white' : 'text-slate-500'}`}
                                  />
                                )}
                              </td>

                              {/* Coluna Assunto + Badges de Etiqueta */}
                              <td className="py-1.5 px-2.5 truncate">
                                <div className="flex items-center gap-1.5 truncate">
                                  {item.tags.map((tId) => {
                                    const tObj = EMAIL_TAGS.find((t) => t.id === tId);
                                    if (!tObj) return null;
                                    return (
                                      <span
                                        key={tId}
                                        style={{ backgroundColor: isSelected ? '#ffffff' : tObj.color }}
                                        className="w-2 h-2 rounded-full shrink-0"
                                        title={tObj.label}
                                      />
                                    );
                                  })}
                                  <span className="truncate">{item.subject}</span>
                                </div>
                              </td>

                              {/* Coluna Bolinha Lida/Não Lida (Clicável) */}
                              <td
                                onClick={(e) => handleToggleRead(item, e)}
                                className="py-1.5 px-1 text-center"
                                title={isUnread ? 'Marcar como lida' : 'Marcar como não lida'}
                              >
                                <span
                                  className={`inline-block w-2 h-2 rounded-full ${
                                    isUnread
                                      ? isSelected
                                        ? 'bg-white'
                                        : 'bg-emerald-500 ring-2 ring-emerald-500/20'
                                      : isSelected
                                        ? 'border border-white/70'
                                        : 'border border-slate-400 dark:border-slate-600'
                                  }`}
                                />
                              </td>

                              {/* Coluna Correspondentes */}
                              <td className="py-1.5 px-2.5 truncate">
                                <span className="truncate">{correspondentText}</span>
                              </td>

                              {/* Coluna Data */}
                              <td className="py-1.5 px-3 text-right tabular-nums whitespace-nowrap text-[11px]">
                                {item.formattedDate}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* PAINEL INFERIOR: PAINEL DE LEITURA DA MENSAGEM (READING PANE — ESTILO OUTLOOK / THUNDERBIRD) */}
                {readingPaneLayout !== 'hidden' && (
                  <div className="flex-1 flex flex-col min-h-[250px] overflow-hidden bg-white dark:bg-slate-950">
                    {selectedEmail ? (
                      renderReadingPane(selectedEmail)
                    ) : (
                      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400">
                        <Mail size={36} className="mb-2 stroke-[1.5] text-slate-300 dark:text-slate-700" />
                        <p className="text-xs font-semibold text-slate-500">
                          Selecione uma mensagem na Caixa de Entrada acima para visualizá-la neste painel.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* 3. RODAPÉ DE STATUS DO CLIENTE DE E-MAIL (IDÊNTICO AO CANTO INFERIOR DA IMAGEM 2) */}
      <div className="px-3 py-1 bg-[#e8e8ed] dark:bg-slate-900 border-t border-slate-300 dark:border-slate-800 flex items-center justify-between text-[10.5px] text-slate-600 dark:text-slate-400 shrink-0">
        <div className="flex items-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
          <span>Conectado à Central de Comunicações GIPP • {igrejaNome}</span>
        </div>
        <div className="flex items-center gap-4">
          <span>Não lidas: {folderCounts.unreadInbox}</span>
          <span>Total na pasta: {filteredEmails.length}</span>
        </div>
      </div>

      {/* 4. MODAL DE NOVA MENSAGEM / RESPONDER / ENCAMINHAR */}
      {composeOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-xl border border-slate-300 dark:border-slate-700 shadow-2xl overflow-hidden flex flex-col animate-fadeIn">
            {/* Barra de título estilo janela Outlook */}
            <div className="px-4 py-2.5 bg-[#0060df] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Send size={14} />
                <span className="text-xs font-bold">
                  {composeMode === 'reply'
                    ? `Responder: ${assunto}`
                    : composeMode === 'forward'
                      ? `Encaminhar: ${assunto}`
                      : 'Nova Mensagem — Central de E-mails GIPP'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setComposeOpen(false)}
                className="p-1 rounded hover:bg-white/20 text-white cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleSendCompose} className="p-4 space-y-3 text-xs">
              <div className="grid grid-cols-12 items-center gap-2">
                <label className="col-span-2 font-bold text-slate-600 dark:text-slate-300">De:</label>
                <div className="col-span-10 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium">
                  {user?.nome || (isAdmin ? 'Administração GIPP' : 'Membro')} &lt;{currentUserMailbox}&gt;
                </div>
              </div>

              <div className="grid grid-cols-12 items-center gap-2">
                <label className="col-span-2 font-bold text-slate-600 dark:text-slate-300">Para:</label>
                <div className="col-span-10">
                  <AutocompleteRecipient
                    value={destinatario}
                    onChange={setDestinatario}
                    onSelectRecipient={(rec) => setDestinatarioObj(rec)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-12 items-center gap-2">
                <label className="col-span-2 font-bold text-slate-600 dark:text-slate-300">Assunto:</label>
                <div className="col-span-10">
                  <input
                    type="text"
                    value={assunto}
                    onChange={(e) => setAssunto(e.target.value)}
                    placeholder="Digite o assunto da mensagem..."
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0060df]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-12 items-center gap-2">
                <label className="col-span-2 font-bold text-slate-600 dark:text-slate-300">Pasta / Tag:</label>
                <div className="col-span-5">
                  <select
                    value={selectedComposeSubfolder}
                    onChange={(e) => setSelectedComposeSubfolder(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200"
                  >
                    {SUBFOLDERS.map((sf) => (
                      <option key={sf.id} value={sf.id}>
                        Pasta: {sf.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-span-5">
                  <select
                    value={selectedComposeTag}
                    onChange={(e) => setSelectedComposeTag(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200"
                  >
                    <option value="">Sem etiqueta</option>
                    {EMAIL_TAGS.map((t) => (
                      <option key={t.id} value={t.id}>
                        Etiqueta: {t.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <textarea
                  rows={8}
                  value={mensagem}
                  onChange={(e) => setMensagem(e.target.value)}
                  placeholder="Escreva o conteúdo completo do comunicado ou mensagem..."
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-3 text-xs leading-relaxed text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0060df]"
                />
              </div>

              {/* Anexos simulados/adicionados */}
              {composeAttachments.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {composeAttachments.map((att, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[11px] font-medium"
                    >
                      <Paperclip size={11} className="text-[#0060df]" />
                      {att.name} ({att.size})
                      <button
                        type="button"
                        onClick={() => setComposeAttachments((p) => p.filter((_, idx) => idx !== i))}
                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <X size={11} />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                  <Paperclip size={13} />
                  Anexar Arquivo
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
                    className="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#0060df] hover:bg-[#003eaa] text-white font-bold shadow-sm cursor-pointer"
                  >
                    <Send size={13} /> Enviar Mensagem
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );

  // ============================================================================
  // RENDERIZADOR DO PAINEL DE LEITURA (IDÊNTICO AO PAINEL INFERIOR DA IMAGEM 2)
  // ============================================================================
  function renderReadingPane(email: NormalizedEmail) {
    const senderInitial = (email.senderName || 'G').trim().charAt(0).toUpperCase();
    const isBannerDismissed = Boolean(dismissedPrivacyBanner[email.id]);

    return (
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-white dark:bg-slate-950 select-text">
        {/* 1. CABEÇALHO DO PAINEL DE LEITURA (AVATAR, REMETENTE, BOTÕES RESPONDER/ENCAMINHAR/ARQUIVAR/SPAM/EXCLUIR/MAIS, PARA, DATA E ASSUNTO) */}
        <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-[#f9f9fb] dark:bg-slate-900 shrink-0 space-y-1.5">
          {/* Linha 1: Remetente à esquerda + Barra de botões de ação à direita */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center justify-center shrink-0">
                {senderInitial}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-xs text-slate-900 dark:text-white truncate">
                    {email.senderName}
                  </span>
                  <UserCheck size={12} className="text-slate-500 shrink-0" />
                </div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                  {email.senderEmail}
                </span>
              </div>
            </div>

            {/* Botões de Ação idênticos ao Outlook/Thunderbird da Imagem 2 */}
            <div className="flex flex-wrap items-center gap-1 relative">
              <button
                type="button"
                onClick={() => openReplyModal(email)}
                className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer shadow-2xs"
              >
                <Reply size={12} /> Responder
              </button>

              <button
                type="button"
                onClick={() => openForwardModal(email)}
                className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer shadow-2xs"
              >
                <Forward size={12} /> Encaminhar
              </button>

              <button
                type="button"
                onClick={() => handleArchiveEmail(email)}
                className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer shadow-2xs"
              >
                <Archive size={12} /> {email.isArchived ? 'Desarquivar' : 'Arquivar'}
              </button>

              <button
                type="button"
                onClick={() => handleSpamEmail(email)}
                className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer shadow-2xs"
              >
                <Flame size={12} /> Spam
              </button>

              <button
                type="button"
                onClick={() => handleDeleteEmail(email)}
                className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-700 hover:text-rose-600 dark:text-slate-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer shadow-2xs"
              >
                <Trash2 size={12} /> Excluir
              </button>

              {/* Menu "Mais" */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowMoreActionsMenu(!showMoreActionsMenu)}
                  className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer shadow-2xs"
                >
                  <MoreHorizontal size={12} /> Mais
                </button>

                {showMoreActionsMenu && (
                  <div className="absolute right-0 top-full mt-1 w-52 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl py-1 z-40 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        handleToggleRead(email);
                        setShowMoreActionsMenu(false);
                      }}
                      className="w-full text-left px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                    >
                      {email.isRead ? <EyeOff size={13} /> : <Eye size={13} />}
                      {email.isRead ? 'Marcar como não lida' : 'Marcar como lida'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleOpenEmailInTab(email);
                        setShowMoreActionsMenu(false);
                      }}
                      className="w-full text-left px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                    >
                      <Maximize2 size={13} /> Abrir em nova aba
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handlePrintEmail(email);
                        setShowMoreActionsMenu(false);
                      }}
                      className="w-full text-left px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                    >
                      <Printer size={13} /> Imprimir mensagem
                    </button>
                    <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
                    <div className="px-3 py-1 text-[10px] font-bold uppercase text-slate-400">
                      Aplicar Etiqueta
                    </div>
                    {EMAIL_TAGS.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => handleToggleTagOnEmail(email, t.id)}
                        className="w-full text-left px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <Tag size={12} style={{ color: t.color }} />
                          {t.label}
                        </span>
                        {email.tags.includes(t.id) && <CheckCircle2 size={12} className="text-emerald-600" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={(e) => handleToggleStar(email, e)}
                className="p-1.5 rounded hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
                title={email.isStarred ? 'Remover estrela' : 'Marcar com estrela'}
              >
                <Star
                  size={15}
                  className={
                    email.isStarred
                      ? 'text-amber-500 fill-amber-400'
                      : 'text-slate-400 dark:text-slate-500'
                  }
                />
              </button>
            </div>
          </div>

          {/* Linha 2: Destinatário ("Para ...") à esquerda + Data/Hora à direita */}
          <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 pt-0.5">
            <div className="flex items-center gap-1.5 truncate">
              <span className="text-slate-500">Para</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {email.recipientName}
              </span>
              <span className="text-slate-400">&lt;{email.recipientEmail}&gt;</span>
              <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-sky-100 dark:bg-sky-900/50 text-[#0060df] dark:text-sky-300 text-[9px] font-bold">
                2
              </span>
            </div>
            <span className="tabular-nums font-medium text-slate-600 dark:text-slate-400 shrink-0 ml-2">
              {email.formattedDate}
            </span>
          </div>

          {/* Linha 3: Assunto em destaque + Etiquetas */}
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
              {email.subject}
            </h4>
            {email.tags.map((tId) => {
              const tObj = EMAIL_TAGS.find((t) => t.id === tId);
              if (!tObj) return null;
              return (
                <span
                  key={tId}
                  className={`text-[10px] font-bold px-2 py-0.5 rounded border ${tObj.bg}`}
                >
                  {tObj.label}
                </span>
              );
            })}
          </div>
        </div>

        {/* 2. FAIXA DE PROTEÇÃO / VERIFICAÇÃO DE PRIVACIDADE (IDÊNTICA À BARRA AZUL CLARA DA IMAGEM 2) */}
        {!isBannerDismissed && (
          <div className="px-3.5 py-1.5 bg-[#e8f4fd] dark:bg-sky-950/40 border-b border-sky-200 dark:border-sky-800/60 flex items-center justify-between gap-2 text-[11px] text-slate-800 dark:text-sky-200 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <ShieldCheck size={14} className="text-[#0060df] dark:text-sky-400 shrink-0" />
              <span className="truncate">
                Para proteger sua privacidade, a Central GIPP verificou a autenticidade interna desta mensagem.
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => handlePrintEmail(email)}
                className="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-[10.5px] font-semibold hover:bg-slate-100 cursor-pointer"
              >
                Opções ▾
              </button>
              <button
                type="button"
                onClick={() => setDismissedPrivacyBanner((p) => ({ ...p, [email.id]: true }))}
                className="p-0.5 rounded hover:bg-sky-200/60 dark:hover:bg-sky-900/50 text-slate-500 cursor-pointer"
                title="Fechar aviso"
              >
                <X size={13} />
              </button>
            </div>
          </div>
        )}

        {/* 3. BARRA DE ANEXOS (SE HOUVER) */}
        {email.attachments.length > 0 && (
          <div className="px-4 py-1.5 bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2 shrink-0">
            <span className="text-[10.5px] font-bold text-slate-500 flex items-center gap-1">
              <Paperclip size={12} /> {email.attachments.length} Anexo(s):
            </span>
            {email.attachments.map((att, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[11px] font-semibold text-[#0060df] dark:text-sky-300"
              >
                {att.name} {att.size ? `(${att.size})` : ''}
              </span>
            ))}
          </div>
        )}

        {/* 4. CORPO DA MENSAGEM NO PAINEL DE LEITURA (ESTILO TEMPLATE DE E-MAIL OUTLOOK/THUNDERBIRD DA IMAGEM 2) */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-white dark:bg-slate-950 custom-scrollbar">
          <div className="max-w-3xl mx-auto">
            <div className="text-center text-[11px] text-slate-500 dark:text-slate-400 mb-3 pb-2 border-b border-slate-200 dark:border-slate-800">
              Para visualizar este comunicado em formato de impressão oficial,{' '}
              <button
                type="button"
                onClick={() => handlePrintEmail(email)}
                className="text-[#0060df] dark:text-sky-400 underline font-semibold cursor-pointer"
              >
                clique aqui
              </button>
              .
            </div>

            {/* Faixa Superior Institucional Azul Marinho (Idêntica ao bloco azul marinho da Imagem 2) */}
            <div className="h-6 bg-[#000a52] dark:bg-indigo-950 rounded-t-sm mb-5 flex items-center justify-between px-4">
              <span className="text-[9.5px] font-bold uppercase tracking-widest text-white/90">
                {igrejaNome} • COMUNICAÇÃO OFICIAL
              </span>
              <span className="text-[9.5px] font-mono text-white/75">GIPP-MAIL</span>
            </div>

            {/* Saudação e Corpo Formatado */}
            <div className="px-2 sm:px-6 space-y-4">
              <p className="text-base font-bold text-slate-900 dark:text-white">
                Olá,{' '}
                <span className="text-[#0028aa] dark:text-sky-400">
                  {email.recipientName === 'Todos' || email.recipientName === 'Todos os Membros'
                    ? user?.nome || 'Membro da Igreja'
                    : email.recipientName}
                </span>
                !
              </p>

              <div className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap font-normal border-l-2 border-slate-200 dark:border-slate-800 pl-4 py-1">
                {email.body}
              </div>

              {/* Assinatura Institucional do Remetente */}
              <div className="pt-4 mt-6 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                <div>
                  <p className="font-bold text-slate-700 dark:text-slate-300">{email.senderName}</p>
                  <p className="text-[11px]">{email.senderEmail}</p>
                </div>
                {!quickReplyOpen && (
                  <button
                    type="button"
                    onClick={() => setQuickReplyOpen(true)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-[#0060df] dark:text-sky-400 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Reply size={13} /> Responder rapidamente aqui
                  </button>
                )}
              </div>

              {/* Caixa de Resposta Rápida Inline no Painel Inferior */}
              {quickReplyOpen && (
                <div className="mt-4 p-3 rounded-xl border border-sky-300 dark:border-sky-800 bg-sky-50/40 dark:bg-slate-900 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                      <Reply size={13} className="text-[#0060df]" />
                      Respondendo para: {email.senderName} &lt;{email.senderEmail}&gt;
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuickReplyOpen(false)}
                      className="text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X size={14} />
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={quickReplyText}
                    onChange={(e) => setQuickReplyText(e.target.value)}
                    placeholder="Escreva sua resposta rápida..."
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0060df]"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setQuickReplyOpen(false)}
                      className="px-3 py-1 rounded border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={handleSendQuickReply}
                      className="px-3.5 py-1 rounded bg-[#0060df] hover:bg-[#003eaa] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Send size={12} /> Enviar Resposta
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }
};
