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
  FolderPlus,
  FolderInput,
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
  Minimize2,
  UserCheck,
  FileText,
  RefreshCw,
  ShieldCheck,
  Pencil,
  Calendar,
  ArrowUp,
  ArrowDown,
  GripVertical,
  RotateCcw,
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

interface EmailFolderItem {
  id: string;
  label: string;
  color: string;
  isCustom?: boolean;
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
  parsedTime: number;
  isoDateOnly: string;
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
  { id: 'importante', label: 'Importante', color: '#e11d48', bg: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30' },
  { id: 'ministerial', label: 'Ministerial / Pastoral', color: '#f97316', bg: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30' },
  { id: 'pessoal', label: 'Pessoal / Membro', color: '#16a34a', bg: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30' },
  { id: 'tarefa', label: 'Ação / Pendência', color: '#2563eb', bg: 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30' },
  { id: 'depois', label: 'Para Depois', color: '#9333ea', bg: 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30' },
];

const DEFAULT_SUBFOLDERS: EmailFolderItem[] = [
  { id: 'comunicados', label: 'COMUNICADOS OFICIAIS', color: '#f59e0b' },
  { id: 'financeiro', label: 'FINANCEIRO & TESOURARIA', color: '#10b981' },
  { id: 'secretaria', label: 'SECRETARIA & ATAS', color: '#2563eb' },
  { id: 'ministerios', label: 'MINISTÉRIOS & ESCALAS', color: '#8b5cf6' },
  { id: 'ensino', label: 'ENSINO, EBD & CURSOS', color: '#f97316' },
];

const FOLDER_COLOR_PALETTE = [
  { label: 'Âmbar', value: '#f59e0b' },
  { label: 'Azul', value: '#2563eb' },
  { label: 'Esmeralda', value: '#10b981' },
  { label: 'Roxo', value: '#8b5cf6' },
  { label: 'Laranja', value: '#f97316' },
  { label: 'Rosa', value: '#e11d48' },
  { label: 'Ciano', value: '#06b6d4' },
  { label: 'Grafite', value: '#64748b' },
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

const parseEmailTimestamp = (rawDate?: string): Date => {
  if (!rawDate) return new Date();
  const direct = new Date(rawDate);
  if (!isNaN(direct.getTime())) return direct;
  // Suporte ao formato brasileiro DD/MM/YYYY ou DD/MM/YYYY, HH:mm
  const brMatch = String(rawDate).match(/^(\d{2})\/(\d{2})\/(\d{4})(?:[,\s]+(\d{2}):(\d{2}))?/);
  if (brMatch) {
    const [, dd, mm, yyyy, hh = '00', min = '00'] = brMatch;
    const parsed = new Date(Number(yyyy), Number(mm) - 1, Number(dd), Number(hh), Number(min));
    if (!isNaN(parsed.getTime())) return parsed;
  }
  return new Date(0);
};

const toLocalIsoDate = (d: Date): string => {
  if (isNaN(d.getTime()) || d.getTime() === 0) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const formatOutlookDate = (rawDate?: string): string => {
  if (!rawDate) {
    const now = new Date();
    return `${now.toLocaleDateString('pt-BR')}, ${now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
  }
  const d = parseEmailTimestamp(rawDate);
  if (isNaN(d.getTime()) || d.getTime() === 0) return String(rawDate);
  return `${d.toLocaleDateString('pt-BR')}, ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
};

export const SharedEmailModule: React.FC<SharedEmailModuleProps> = ({ user, isAdmin = false }) => {
  const ctx = useContext(ChurchContext);
  const rawEmails: any[] = Array.isArray(ctx?.db?.emails) ? ctx.db.emails : [];
  const igrejaNome = ctx?.db?.igreja?.nome || 'Igreja Evangélica';
  const foldersStorageKey = `gipp_email_folders_${ctx?.appId || 'default'}`;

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

  // Pastas dinâmicas (Adicionar, Editar, Excluir) persistidas no navegador
  const [folders, setFolders] = useState<EmailFolderItem[]>(() => {
    try {
      const saved = localStorage.getItem(foldersStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignora erro de leitura do localStorage
    }
    return DEFAULT_SUBFOLDERS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(foldersStorageKey, JSON.stringify(folders));
    } catch {
      // ignora erro de escrita do localStorage
    }
  }, [folders, foldersStorageKey]);

  // Modal de Criar / Editar Pasta
  const [folderModalOpen, setFolderModalOpen] = useState<boolean>(false);
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [folderNameInput, setFolderNameInput] = useState<string>('');
  const [folderColorInput, setFolderColorInput] = useState<string>('#f59e0b');

  // Modo Tela Cheia
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Estados de navegação estilo Outlook / Thunderbird
  const [activeFolder, setActiveFolder] = useState<string>('inbox');
  const [activeSubfolder, setActiveSubfolder] = useState<string | null>(null);
  const [activeTagFilter, setActiveTagFilter] = useState<string | null>(null);
  const [expandedTree, setExpandedTree] = useState<{ account: boolean; inbox: boolean }>({
    account: true,
    inbox: true,
  });

  // Estados de Drag & Drop (Arrastar mensagem para pasta ou etiqueta)
  const [draggingEmailId, setDraggingEmailId] = useState<string | null>(null);
  const [dragOverTarget, setDragOverTarget] = useState<string | null>(null);

  // Filtros rápidos e Ordenação (Assunto, Correspondentes, Data, Favorito)
  const [showQuickFilterBar, setShowQuickFilterBar] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchField, setSearchField] = useState<'all' | 'subject' | 'correspondent' | 'date'>('all');
  const [dateFilterPreset, setDateFilterPreset] = useState<'all' | 'today' | '7d' | '30d' | 'custom'>('all');
  const [customDateFilter, setCustomDateFilter] = useState<string>('');
  const [quickUnreadOnly, setQuickUnreadOnly] = useState<boolean>(false);
  const [quickStarredOnly, setQuickStarredOnly] = useState<boolean>(false);
  const [quickContactsOnly, setQuickContactsOnly] = useState<boolean>(false);
  const [quickTagsOnly, setQuickTagsOnly] = useState<boolean>(false);
  const [quickAttachmentsOnly, setQuickAttachmentsOnly] = useState<boolean>(false);
  const [sortField, setSortField] = useState<'date' | 'subject' | 'correspondent' | 'starred'>('date');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // Estado de seleção e abas abertas
  const [selectedEmailId, setSelectedEmailId] = useState<string | null>(null);
  const [openedTabs, setOpenedTabs] = useState<Array<{ id: string; title: string }>>([]);
  const [activeTopTab, setActiveTopTab] = useState<string>('main_inbox');
  const [readingPaneLayout, setReadingPaneLayout] = useState<'bottom' | 'right' | 'hidden'>('bottom');
  const [dismissedPrivacyBanner, setDismissedPrivacyBanner] = useState<Record<string, boolean>>({});
  const [showMoreActionsMenu, setShowMoreActionsMenu] = useState<boolean>(false);

  // Modal de Nova Mensagem / Responder / Encaminhar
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

  // Atalho ESC para sair da tela cheia ou fechar modais
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (folderModalOpen) {
          setFolderModalOpen(false);
        } else if (composeOpen) {
          setComposeOpen(false);
        } else if (isFullscreen) {
          setIsFullscreen(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen, composeOpen, folderModalOpen]);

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
        const parsedDateObj = parseEmailTimestamp(ts);
        const parsedTime = isNaN(parsedDateObj.getTime()) ? 0 : parsedDateObj.getTime();
        const isoDateOnly = toLocalIsoDate(parsedDateObj);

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
          parsedTime,
          isoDateOnly,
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
      });
  }, [rawEmails, user, isAdmin, churchDomain]);

  // Persistência de alterações no e-mail (lido, estrela, arquivar, pasta, excluir, etiqueta)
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

  // Gerenciamento de Pastas (Criar, Editar, Excluir)
  const openCreateFolderModal = () => {
    setEditingFolderId(null);
    setFolderNameInput('');
    setFolderColorInput('#f59e0b');
    setFolderModalOpen(true);
  };

  const openEditFolderModal = (folder: EmailFolderItem, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingFolderId(folder.id);
    setFolderNameInput(folder.label);
    setFolderColorInput(folder.color || '#f59e0b');
    setFolderModalOpen(true);
  };

  const handleSaveFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = folderNameInput.trim().toUpperCase();
    if (!cleanName) {
      ctx?.addToast?.('Informe o nome da pasta.', 'warning');
      return;
    }

    if (editingFolderId) {
      setFolders((prev) =>
        prev.map((f) => (f.id === editingFolderId ? { ...f, label: cleanName, color: folderColorInput } : f))
      );
      ctx?.addToast?.(`Pasta atualizada para "${cleanName}".`, 'success');
    } else {
      const slug = cleanName
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');
      const newId = `${slug || 'pasta'}_${Date.now().toString(36).slice(-4)}`;
      setFolders((prev) => [...prev, { id: newId, label: cleanName, color: folderColorInput, isCustom: true }]);
      setExpandedTree((prev) => ({ ...prev, account: true, inbox: true }));
      ctx?.addToast?.(`Pasta "${cleanName}" criada com sucesso!`, 'success');
    }
    setFolderModalOpen(false);
  };

  const handleDeleteFolder = (folder: EmailFolderItem, e: React.MouseEvent) => {
    e.stopPropagation();
    if (folders.length <= 1) {
      ctx?.addToast?.('Mantenha pelo menos uma pasta ativa na Caixa de Entrada.', 'warning');
      return;
    }
    const remaining = folders.filter((f) => f.id !== folder.id);
    const fallbackFolderId = remaining[0]?.id || 'comunicados';

    // Reatribui e-mails dessa pasta para a pasta padrão restante
    normalizedEmails
      .filter((em) => em.subfolder === folder.id)
      .forEach((em) => {
        updateEmailRecord(em.id, { subfolder: fallbackFolderId, categoria: fallbackFolderId });
      });

    setFolders(remaining);
    if (activeSubfolder === folder.id) {
      setActiveSubfolder(null);
    }
    ctx?.addToast?.(`Pasta "${folder.label}" removida. Mensagens preservadas na Entrada.`, 'info');
  };

  // Drag & Drop: Arrastar mensagem para qualquer pasta ou etiqueta
  const handleRowDragStart = (e: React.DragEvent, email: NormalizedEmail) => {
    setDraggingEmailId(email.id);
    e.dataTransfer.setData('text/plain', email.id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleRowDragEnd = () => {
    setDraggingEmailId(null);
    setDragOverTarget(null);
  };

  const handleDragOverTarget = (e: React.DragEvent, targetKey: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverTarget !== targetKey) {
      setDragOverTarget(targetKey);
    }
  };

  const handleDropOnTarget = (
    e: React.DragEvent,
    targetType: 'inbox' | 'subfolder' | 'starred' | 'archived' | 'spam' | 'trash' | 'tag',
    targetId?: string
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const emailId = e.dataTransfer.getData('text/plain') || draggingEmailId;
    setDraggingEmailId(null);
    setDragOverTarget(null);

    if (!emailId) return;
    const item = normalizedEmails.find((em) => em.id === emailId);
    if (!item) return;

    if (targetType === 'inbox') {
      updateEmailRecord(item.id, {
        deleted: false,
        deletedByRecipient: false,
        archived: false,
        arquivado: false,
        spam: false,
      });
      ctx?.addToast?.(`"${item.subject}" movida para a Caixa de Entrada.`, 'success');
    } else if (targetType === 'subfolder' && targetId) {
      const folderObj = folders.find((f) => f.id === targetId);
      updateEmailRecord(item.id, {
        subfolder: targetId,
        categoria: targetId,
        deleted: false,
        deletedByRecipient: false,
        archived: false,
        arquivado: false,
        spam: false,
      });
      ctx?.addToast?.(`Mensagem movida para a pasta "${folderObj?.label || targetId}".`, 'success');
    } else if (targetType === 'starred') {
      updateEmailRecord(item.id, { starred: true, favorito: true });
      ctx?.addToast?.('Mensagem marcada como Favorita (Com estrela).', 'success');
    } else if (targetType === 'archived') {
      updateEmailRecord(item.id, { archived: true, arquivado: true, deleted: false, spam: false });
      ctx?.addToast?.('Mensagem movida para Arquivadas.', 'info');
    } else if (targetType === 'spam') {
      updateEmailRecord(item.id, { spam: true, deleted: false });
      ctx?.addToast?.('Mensagem movida para Spam.', 'warning');
    } else if (targetType === 'trash') {
      updateEmailRecord(item.id, { deleted: true, deletedByRecipient: true });
      ctx?.addToast?.('Mensagem movida para a Lixeira.', 'info');
    } else if (targetType === 'tag' && targetId) {
      const tagObj = EMAIL_TAGS.find((t) => t.id === targetId);
      const nextTags = item.tags.includes(targetId) ? item.tags : [...item.tags, targetId];
      updateEmailRecord(item.id, { tags: nextTags, etiqueta: nextTags[0] || '' });
      ctx?.addToast?.(`Etiqueta "${tagObj?.label || targetId}" aplicada à mensagem.`, 'success');
    }
  };

  const handleMoveEmailToSubfolder = (item: NormalizedEmail, folderId: string) => {
    const folderObj = folders.find((f) => f.id === folderId);
    updateEmailRecord(item.id, {
      subfolder: folderId,
      categoria: folderId,
      deleted: false,
      deletedByRecipient: false,
      archived: false,
      arquivado: false,
      spam: false,
    });
    setShowMoreActionsMenu(false);
    ctx?.addToast?.(`Mensagem movida para "${folderObj?.label || folderId}".`, 'success');
  };

  // Alternar ordenação ao clicar no cabeçalho da coluna
  const handleToggleSort = (field: 'date' | 'subject' | 'correspondent' | 'starred') => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection(field === 'date' || field === 'starred' ? 'desc' : 'asc');
    }
  };

  const hasActiveFilters = Boolean(
    searchQuery.trim() ||
      dateFilterPreset !== 'all' ||
      quickUnreadOnly ||
      quickStarredOnly ||
      quickContactsOnly ||
      quickTagsOnly ||
      quickAttachmentsOnly ||
      activeTagFilter
  );

  const handleClearAllFilters = () => {
    setSearchQuery('');
    setSearchField('all');
    setDateFilterPreset('all');
    setCustomDateFilter('');
    setQuickUnreadOnly(false);
    setQuickStarredOnly(false);
    setQuickContactsOnly(false);
    setQuickTagsOnly(false);
    setQuickAttachmentsOnly(false);
    setActiveTagFilter(null);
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
    folders.forEach((sf) => {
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
  }, [normalizedEmails, folders]);

  // Filtragem e Ordenação (Assunto, Correspondentes, Data, Favorito)
  const filteredEmails = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const today = new Date();
    const todayIso = toLocalIsoDate(today);
    const nowMs = today.getTime();

    const filtered = normalizedEmails.filter((item) => {
      // 1. Pasta Principal e Subpasta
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
        if (item.isDeleted || item.isArchived || item.isSpam || item.isDraft) return false;
        if (activeSubfolder && item.subfolder !== activeSubfolder) return false;
      }

      // 2. Etiqueta na Barra Lateral
      if (activeTagFilter && !item.tags.includes(activeTagFilter)) {
        return false;
      }

      // 3. Botões de Filtro Rápido
      if (quickUnreadOnly && item.isRead) return false;
      if (quickStarredOnly && !item.isStarred) return false;
      if (quickTagsOnly && item.tags.length === 0) return false;
      if (quickAttachmentsOnly && item.attachments.length === 0) return false;
      if (quickContactsOnly && item.senderName.toLowerCase().includes('sistema')) return false;

      // 4. Filtro de Data (Hoje, 7 dias, 30 dias, Data específica)
      if (dateFilterPreset === 'today') {
        if (item.isoDateOnly !== todayIso) return false;
      } else if (dateFilterPreset === '7d') {
        if (!item.parsedTime || nowMs - item.parsedTime > 7 * 24 * 60 * 60 * 1000) return false;
      } else if (dateFilterPreset === '30d') {
        if (!item.parsedTime || nowMs - item.parsedTime > 30 * 24 * 60 * 60 * 1000) return false;
      } else if (dateFilterPreset === 'custom' && customDateFilter) {
        if (item.isoDateOnly !== customDateFilter) return false;
      }

      // 5. Busca textual direcionada (Todos, Assunto, Correspondentes, Data)
      if (q) {
        if (searchField === 'subject') {
          if (!item.subject.toLowerCase().includes(q)) return false;
        } else if (searchField === 'correspondent') {
          const corr = `${item.senderName} ${item.senderEmail} ${item.recipientName} ${item.recipientEmail}`.toLowerCase();
          if (!corr.includes(q)) return false;
        } else if (searchField === 'date') {
          const dateText = `${item.formattedDate} ${item.isoDateOnly}`.toLowerCase();
          if (!dateText.includes(q)) return false;
        } else {
          const hay = `${item.subject} ${item.body} ${item.senderName} ${item.senderEmail} ${item.recipientName} ${item.recipientEmail} ${item.formattedDate}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
      }

      return true;
    });

    // 6. Ordenação dinâmica por coluna
    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'subject') {
        cmp = a.subject.localeCompare(b.subject, 'pt-BR', { sensitivity: 'base' });
      } else if (sortField === 'correspondent') {
        const ca = activeFolder === 'sent' ? a.recipientName : a.senderName;
        const cb = activeFolder === 'sent' ? b.recipientName : b.senderName;
        cmp = ca.localeCompare(cb, 'pt-BR', { sensitivity: 'base' });
      } else if (sortField === 'starred') {
        cmp = Number(a.isStarred) - Number(b.isStarred);
        if (cmp === 0) cmp = a.parsedTime - b.parsedTime;
      } else {
        cmp = a.parsedTime - b.parsedTime;
      }
      return sortDirection === 'asc' ? cmp : -cmp;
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
    dateFilterPreset,
    customDateFilter,
    searchQuery,
    searchField,
    sortField,
    sortDirection,
  ]);

  // Garante seleção automática quando troca de pasta/filtro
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

  // Selecionar mensagem na lista (destaca toda a linha + exibe no painel de leitura + marca como lida)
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

  // Duplo clique abre a mensagem em aba dedicada no topo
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

  // Ações de Composição (Nova Mensagem, Responder, Encaminhar)
  const openNewMessageModal = () => {
    setComposeMode('new');
    setDestinatario('');
    setDestinatarioObj(null);
    setAssunto('');
    setMensagem('');
    setSelectedComposeTag('');
    setSelectedComposeSubfolder(activeSubfolder || folders[0]?.id || 'comunicados');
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
    setSelectedComposeSubfolder(item.subfolder || folders[0]?.id || 'comunicados');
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
    setSelectedComposeSubfolder(item.subfolder || folders[0]?.id || 'comunicados');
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
    const cleanRecipientName =
      payload.toObj?.nome || (payload.toText.includes('<') ? payload.toText.split('<')[0].trim() : payload.toText.trim());
    const cleanRecipientEmail =
      payload.toObj?.email ||
      (payload.toText.includes('<')
        ? payload.toText.split('<')[1]?.replace('>', '').trim()
        : slugifyEmailHandle(cleanRecipientName, churchDomain));

    const newEmailDoc: Record<string, any> = {
      id: `em_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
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
        const sf = folders.find((s) => s.id === activeSubfolder);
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
  }, [activeFolder, activeSubfolder, folders]);

  const searchPlaceholder = useMemo(() => {
    if (searchField === 'subject') return 'Filtrar por Assunto...';
    if (searchField === 'correspondent') return 'Filtrar por Correspondente (nome ou e-mail)...';
    if (searchField === 'date') return 'Filtrar por Data (ex: 15/06/2026)...';
    return 'Filtrar mensagens... (Assunto, Correspondente, Data ou Texto)';
  }, [searchField]);

  const renderSortIcon = (field: 'date' | 'subject' | 'correspondent' | 'starred') => {
    if (sortField !== field) return null;
    return sortDirection === 'asc' ? (
      <ArrowUp size={11} className="text-[#0060df] dark:text-sky-400 shrink-0" />
    ) : (
      <ArrowDown size={11} className="text-[#0060df] dark:text-sky-400 shrink-0" />
    );
  };

  return (
    <div
      className={`flex flex-col bg-[#f4f5f7] dark:bg-slate-950 overflow-hidden select-none font-sans transition-all ${
        isFullscreen
          ? 'fixed inset-0 z-[9990] w-screen h-[100dvh] rounded-none border-0 shadow-2xl'
          : 'h-[calc(100dvh-115px)] min-h-[640px] rounded-xl border border-slate-300 dark:border-slate-800 shadow-sm'
      }`}
    >
      {/* 1. BARRA SUPERIOR DE ABAS + CONTROLES DE PAINEL + TELA CHEIA */}
      <div className="flex items-center justify-between bg-[#e8e8ed] dark:bg-slate-900 border-b border-slate-300 dark:border-slate-800 px-2 pt-1.5 gap-2 shrink-0">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar min-w-0">
          {/* Aba Principal da Caixa de Entrada */}
          <button
            type="button"
            onClick={() => setActiveTopTab('main_inbox')}
            className={`group relative flex items-center gap-2 px-3.5 py-1.5 rounded-t-lg text-xs font-semibold transition-all cursor-pointer max-w-[260px] shrink-0 ${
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
              className={`group relative flex items-center gap-2 px-3 py-1.5 rounded-t-lg text-xs font-semibold transition-all cursor-pointer max-w-[240px] shrink-0 ${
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

        {/* Alternador de Layout do Painel de Leitura + Botão Tela Cheia */}
        <div className="flex items-center gap-1.5 pb-1 pr-1 shrink-0">
          <div className="hidden md:flex items-center gap-1">
            <span className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 mr-0.5">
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

          <div className="hidden md:block h-4 w-px bg-slate-300 dark:bg-slate-700 mx-0.5" />

          {/* Botão Tela Cheia */}
          <button
            type="button"
            onClick={() => setIsFullscreen((prev) => !prev)}
            className={`px-2.5 py-1 rounded text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors border ${
              isFullscreen
                ? 'bg-slate-800 text-white border-slate-700 hover:bg-slate-700 dark:bg-sky-600 dark:border-sky-500'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
            title={isFullscreen ? 'Sair do modo Tela Cheia (ESC)' : 'Abrir módulo de e-mail em Tela Cheia'}
          >
            {isFullscreen ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
            <span>{isFullscreen ? 'Sair da Tela Cheia' : 'Tela Cheia'}</span>
          </button>
        </div>
      </div>

      {/* 2. ÁREA PRINCIPAL DO CLIENTE DE E-MAIL */}
      <div className="flex-1 flex min-h-0 overflow-hidden bg-white dark:bg-slate-950">
        {/* COLUNA ESQUERDA: ÁRVORE DE PASTAS (COM CRIAR/EDITAR/DRAG-DROP) E ETIQUETAS */}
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

          {/* Aviso visual durante arraste de mensagem */}
          {draggingEmailId && (
            <div className="mx-2 mt-2 px-2.5 py-1.5 rounded-md bg-blue-50 dark:bg-blue-950/60 border border-blue-300 dark:border-blue-700 text-[11px] font-semibold text-[#0060df] dark:text-sky-300 flex items-center gap-1.5 animate-pulse">
              <FolderInput size={13} className="shrink-0" />
              <span>Solte na pasta ou etiqueta desejada</span>
            </div>
          )}

          {/* Árvore "Todas as pastas" */}
          <div className="flex-1 overflow-y-auto px-2 py-2.5 space-y-3 custom-scrollbar">
            <div>
              <div className="flex items-center justify-between px-1.5 mb-1.5">
                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                  Todas as pastas
                </span>
                <button
                  type="button"
                  onClick={openCreateFolderModal}
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10.5px] font-bold text-[#0060df] dark:text-sky-400 hover:bg-[#0060df]/10 cursor-pointer transition-colors"
                  title="Adicionar nova pasta personalizada"
                >
                  <FolderPlus size={12} /> Nova pasta
                </button>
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
                    {/* Entrada + Subpastas (com Drop Zone) */}
                    <div>
                      <div
                        onClick={() => {
                          setActiveFolder('inbox');
                          setActiveSubfolder(null);
                          setActiveTopTab('main_inbox');
                        }}
                        onDragOver={(e) => handleDragOverTarget(e, 'folder:inbox')}
                        onDragLeave={() => setDragOverTarget(null)}
                        onDrop={(e) => handleDropOnTarget(e, 'inbox')}
                        className={`w-full flex items-center justify-between px-2 py-1 rounded text-xs cursor-pointer transition-all ${
                          dragOverTarget === 'folder:inbox'
                            ? 'ring-2 ring-[#0060df] bg-[#0060df]/20 text-[#0060df] dark:text-sky-200 font-bold'
                            : activeFolder === 'inbox' && !activeSubfolder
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

                      {/* Subpastas temáticas editáveis e com suporte a Drag & Drop */}
                      {expandedTree.inbox && (
                        <div className="pl-4 mt-0.5 space-y-0.5">
                          {folders.map((sf) => {
                            const count = folderCounts.subfolders[sf.id] || 0;
                            const isSelected = activeFolder === 'inbox' && activeSubfolder === sf.id;
                            const isDropHover = dragOverTarget === `subfolder:${sf.id}`;

                            return (
                              <div
                                key={sf.id}
                                onClick={() => {
                                  setActiveFolder('inbox');
                                  setActiveSubfolder(sf.id);
                                  setActiveTopTab('main_inbox');
                                }}
                                onDragOver={(e) => handleDragOverTarget(e, `subfolder:${sf.id}`)}
                                onDragLeave={() => setDragOverTarget(null)}
                                onDrop={(e) => handleDropOnTarget(e, 'subfolder', sf.id)}
                                className={`group w-full flex items-center justify-between px-2 py-1 rounded text-[11px] cursor-pointer transition-all ${
                                  isDropHover
                                    ? 'ring-2 ring-[#0060df] bg-[#0060df]/20 text-[#0060df] dark:text-sky-200 font-bold scale-[1.01]'
                                    : isSelected
                                      ? 'bg-[#0060df]/15 text-[#0060df] dark:text-sky-300 font-bold'
                                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                                }`}
                              >
                                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                                  {isSelected || isDropHover ? (
                                    <FolderOpen
                                      size={13}
                                      style={{ color: sf.color || '#f59e0b' }}
                                      className="shrink-0"
                                    />
                                  ) : (
                                    <Folder
                                      size={13}
                                      style={{ color: sf.color || '#f59e0b' }}
                                      className="shrink-0"
                                    />
                                  )}
                                  <span className="truncate">{sf.label}</span>
                                </div>

                                <div className="flex items-center gap-0.5 shrink-0 ml-1">
                                  <button
                                    type="button"
                                    onClick={(e) => openEditFolderModal(sf, e)}
                                    className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-slate-300/70 dark:hover:bg-slate-700 text-slate-500 hover:text-[#0060df] cursor-pointer transition-opacity"
                                    title="Editar pasta"
                                  >
                                    <Pencil size={10} />
                                  </button>
                                  {folders.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={(e) => handleDeleteFolder(sf, e)}
                                      className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-rose-100 dark:hover:bg-rose-950 text-slate-500 hover:text-rose-600 cursor-pointer transition-opacity"
                                      title="Excluir pasta"
                                    >
                                      <Trash2 size={10} />
                                    </button>
                                  )}
                                  {count > 0 && (
                                    <span className="px-1.5 rounded-full text-[9.5px] font-bold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 ml-0.5">
                                      {count}
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Com Estrela (Drop Zone) */}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveFolder('starred');
                        setActiveSubfolder(null);
                        setActiveTopTab('main_inbox');
                      }}
                      onDragOver={(e) => handleDragOverTarget(e, 'folder:starred')}
                      onDragLeave={() => setDragOverTarget(null)}
                      onDrop={(e) => handleDropOnTarget(e, 'starred')}
                      className={`w-full flex items-center justify-between px-2 py-1 rounded text-xs cursor-pointer transition-all ${
                        dragOverTarget === 'folder:starred'
                          ? 'ring-2 ring-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold'
                          : activeFolder === 'starred'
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

                    {/* Arquivadas (Drop Zone) */}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveFolder('archived');
                        setActiveSubfolder(null);
                        setActiveTopTab('main_inbox');
                      }}
                      onDragOver={(e) => handleDragOverTarget(e, 'folder:archived')}
                      onDragLeave={() => setDragOverTarget(null)}
                      onDrop={(e) => handleDropOnTarget(e, 'archived')}
                      className={`w-full flex items-center justify-between px-2 py-1 rounded text-xs cursor-pointer transition-all ${
                        dragOverTarget === 'folder:archived'
                          ? 'ring-2 ring-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-bold'
                          : activeFolder === 'archived'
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

                    {/* Spam (Drop Zone) */}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveFolder('spam');
                        setActiveSubfolder(null);
                        setActiveTopTab('main_inbox');
                      }}
                      onDragOver={(e) => handleDragOverTarget(e, 'folder:spam')}
                      onDragLeave={() => setDragOverTarget(null)}
                      onDrop={(e) => handleDropOnTarget(e, 'spam')}
                      className={`w-full flex items-center justify-between px-2 py-1 rounded text-xs cursor-pointer transition-all ${
                        dragOverTarget === 'folder:spam'
                          ? 'ring-2 ring-orange-500 bg-orange-500/15 text-orange-700 dark:text-orange-300 font-bold'
                          : activeFolder === 'spam'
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

                    {/* Lixeira (Drop Zone) */}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveFolder('trash');
                        setActiveSubfolder(null);
                        setActiveTopTab('main_inbox');
                      }}
                      onDragOver={(e) => handleDragOverTarget(e, 'folder:trash')}
                      onDragLeave={() => setDragOverTarget(null)}
                      onDrop={(e) => handleDropOnTarget(e, 'trash')}
                      className={`w-full flex items-center justify-between px-2 py-1 rounded text-xs cursor-pointer transition-all ${
                        dragOverTarget === 'folder:trash'
                          ? 'ring-2 ring-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300 font-bold'
                          : activeFolder === 'trash'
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

            {/* SEÇÃO ETIQUETAS (COM SUPORTE A DROP PARA ETIQUETAR MENSAGENS) */}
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
                  const isTagDropHover = dragOverTarget === `tag:${tag.id}`;
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => setActiveTagFilter(isTagSelected ? null : tag.id)}
                      onDragOver={(e) => handleDragOverTarget(e, `tag:${tag.id}`)}
                      onDragLeave={() => setDragOverTarget(null)}
                      onDrop={(e) => handleDropOnTarget(e, 'tag', tag.id)}
                      className={`w-full flex items-center gap-2 px-2 py-1 rounded text-xs cursor-pointer transition-all ${
                        isTagDropHover
                          ? 'ring-2 ring-[#0060df] bg-[#0060df]/20 text-[#0060df] dark:text-sky-200 font-bold'
                          : isTagSelected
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

        {/* COLUNA DIREITA PRINCIPAL: FILTROS + LISTA DE MENSAGENS + PAINEL DE LEITURA */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-white dark:bg-slate-950">
          {activeTopTab !== 'main_inbox' && selectedEmail ? (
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
              {/* CABEÇALHO DA PASTA + BOTÃO FILTRO RÁPIDO */}
              <div className="px-3.5 py-2 border-b border-slate-200 dark:border-slate-800 bg-[#f9f9fb] dark:bg-slate-900 flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-baseline gap-2.5 min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {activeFolderLabel}
                  </h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0">
                    {filteredEmails.length} {filteredEmails.length === 1 ? 'mensagem' : 'mensagens'}
                  </span>
                  {folderCounts.unreadInbox > 0 && activeFolder === 'inbox' && (
                    <span className="text-[11px] font-semibold text-[#0060df] dark:text-sky-400 shrink-0">
                      ({folderCounts.unreadInbox} não {folderCounts.unreadInbox === 1 ? 'lida' : 'lidas'})
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={handleClearAllFilters}
                      className="px-2 py-1 rounded border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300 text-[11px] font-semibold flex items-center gap-1 cursor-pointer hover:bg-rose-100"
                    >
                      <RotateCcw size={11} /> Limpar filtros
                    </button>
                  )}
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

              {/* BARRA DE FILTRO RÁPIDO (CAMPO ESPECÍFICO + DATA + FAVORITO + NÃO LIDAS + ETIQUETAS + ANEXOS) */}
              {showQuickFilterBar && (
                <div className="px-3 py-1.5 border-b border-slate-300 dark:border-slate-800 bg-[#f0f0f4] dark:bg-slate-900/80 flex flex-wrap items-center gap-1.5 shrink-0">
                  {/* Seletor de Campo + Input de Busca */}
                  <div className="flex items-center flex-1 min-w-[240px] max-w-lg rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden focus-within:border-[#0060df] focus-within:ring-1 focus-within:ring-[#0060df]">
                    <select
                      value={searchField}
                      onChange={(e) => setSearchField(e.target.value as any)}
                      className="bg-slate-100 dark:bg-slate-900 border-r border-slate-300 dark:border-slate-700 px-2 py-1 text-[11px] font-bold text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer"
                      title="Escolher campo de filtro"
                    >
                      <option value="all">Todos</option>
                      <option value="subject">Assunto</option>
                      <option value="correspondent">Correspondentes</option>
                      <option value="date">Data</option>
                    </select>
                    <div className="relative flex-1 flex items-center">
                      <Search size={13} className="text-slate-400 ml-2 shrink-0" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={searchPlaceholder}
                        className="w-full px-2 py-1 bg-transparent text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          className="pr-2 text-slate-400 hover:text-slate-600 cursor-pointer"
                          title="Limpar busca"
                        >
                          <X size={12} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Filtro de Data */}
                  <div className="flex items-center gap-1">
                    <div className="flex items-center rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-0.5">
                      <Calendar size={11} className="text-slate-500 mr-1 shrink-0" />
                      <select
                        value={dateFilterPreset}
                        onChange={(e) => setDateFilterPreset(e.target.value as any)}
                        className="bg-transparent text-[11px] font-semibold text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer"
                        title="Filtrar por data"
                      >
                        <option value="all">Todas as datas</option>
                        <option value="today">Hoje</option>
                        <option value="7d">Últimos 7 dias</option>
                        <option value="30d">Últimos 30 dias</option>
                        <option value="custom">Data específica</option>
                      </select>
                    </div>
                    {dateFilterPreset === 'custom' && (
                      <input
                        type="date"
                        value={customDateFilter}
                        onChange={(e) => setCustomDateFilter(e.target.value)}
                        className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-0.5 text-[11px] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#0060df]"
                      />
                    )}
                  </div>

                  {/* Botões de Filtro Rápido */}
                  <div className="flex flex-wrap items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setQuickStarredOnly(!quickStarredOnly)}
                      className={`px-2.5 py-1 rounded border text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                        quickStarredOnly
                          ? 'bg-amber-500 border-amber-600 text-white'
                          : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      <Star size={11} className={quickStarredOnly ? 'fill-white' : ''} /> Favoritos
                    </button>

                    <button
                      type="button"
                      onClick={() => setQuickUnreadOnly(!quickUnreadOnly)}
                      className={`px-2.5 py-1 rounded border text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                        quickUnreadOnly
                          ? 'bg-[#0060df] border-[#0060df] text-white'
                          : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      <Mail size={11} /> Não lidas
                    </button>

                    <button
                      type="button"
                      onClick={() => setQuickContactsOnly(!quickContactsOnly)}
                      className={`px-2.5 py-1 rounded border text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                        quickContactsOnly
                          ? 'bg-[#0060df] border-[#0060df] text-white'
                          : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      <UserCheck size={11} /> Membros
                    </button>

                    <button
                      type="button"
                      onClick={() => setQuickTagsOnly(!quickTagsOnly)}
                      className={`px-2.5 py-1 rounded border text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                        quickTagsOnly
                          ? 'bg-[#0060df] border-[#0060df] text-white'
                          : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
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
                          : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      <Paperclip size={11} /> Anexos
                    </button>
                  </div>
                </div>
              )}

              {/* CONTAINER DIVIDIDO: LISTA DE MENSAGENS (CSS GRID IMUNE A REGRAS DE TABELA GLOBAL) + PAINEL DE LEITURA */}
              <div
                className={`flex-1 flex min-h-0 overflow-hidden ${
                  readingPaneLayout === 'right' ? 'flex-row' : 'flex-col'
                }`}
              >
                {/* PAINEL SUPERIOR: LISTA DE MENSAGENS COM DESTAQUE DE LINHA INTEIRA E DRAG-AND-DROP */}
                <div
                  role="table"
                  aria-label="Lista de mensagens"
                  className={`overflow-y-auto custom-scrollbar bg-white dark:bg-slate-950 ${
                    readingPaneLayout === 'bottom'
                      ? 'h-[44%] min-h-[190px] border-b-2 border-slate-300 dark:border-slate-700 shrink-0'
                      : readingPaneLayout === 'right'
                        ? 'w-[45%] border-r-2 border-slate-300 dark:border-slate-700 shrink-0'
                        : 'flex-1'
                  }`}
                >
                  {/* Cabeçalho Ordenável das Colunas */}
                  <div
                    role="row"
                    className="sticky top-0 z-10 grid grid-cols-[22px_32px_26px_minmax(0,1fr)_30px_minmax(0,0.75fr)_138px] items-center bg-[#f0f0f4] dark:bg-slate-800 border-b border-slate-300 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                  >
                    <div role="columnheader" className="py-1.5 text-center" title="Arrastar mensagem para pasta" />

                    <button
                      type="button"
                      role="columnheader"
                      onClick={() => handleToggleSort('starred')}
                      className="py-1.5 px-1 flex items-center justify-center gap-0.5 hover:bg-slate-200/70 dark:hover:bg-slate-700 cursor-pointer"
                      title="Ordenar por Favorito"
                    >
                      <Star size={12} className="text-slate-500 dark:text-slate-300" />
                      {renderSortIcon('starred')}
                    </button>

                    <div role="columnheader" className="py-1.5 flex items-center justify-center" title="Anexos">
                      <Paperclip size={12} className="text-slate-500 dark:text-slate-300" />
                    </div>

                    <button
                      type="button"
                      role="columnheader"
                      onClick={() => handleToggleSort('subject')}
                      className="py-1.5 px-2.5 text-left border-l border-slate-300/70 dark:border-slate-700 flex items-center justify-between gap-1 hover:bg-slate-200/70 dark:hover:bg-slate-700 cursor-pointer truncate"
                      title="Ordenar por Assunto"
                    >
                      <span className="truncate">Assunto</span>
                      {renderSortIcon('subject')}
                    </button>

                    <div
                      role="columnheader"
                      className="py-1.5 flex items-center justify-center border-l border-slate-300/70 dark:border-slate-700"
                      title="Status de leitura"
                    >
                      <Mail size={12} className="text-slate-500 dark:text-slate-300" />
                    </div>

                    <button
                      type="button"
                      role="columnheader"
                      onClick={() => handleToggleSort('correspondent')}
                      className="py-1.5 px-2.5 text-left border-l border-slate-300/70 dark:border-slate-700 flex items-center justify-between gap-1 hover:bg-slate-200/70 dark:hover:bg-slate-700 cursor-pointer truncate"
                      title="Ordenar por Correspondentes"
                    >
                      <span className="truncate">Correspondentes</span>
                      {renderSortIcon('correspondent')}
                    </button>

                    <button
                      type="button"
                      role="columnheader"
                      onClick={() => handleToggleSort('date')}
                      className="py-1.5 px-3 text-right border-l border-slate-300/70 dark:border-slate-700 flex items-center justify-end gap-1 hover:bg-slate-200/70 dark:hover:bg-slate-700 cursor-pointer"
                      title="Ordenar por Data"
                    >
                      {renderSortIcon('date')}
                      <span>Data</span>
                    </button>
                  </div>

                  {/* Linhas da Lista de E-mails */}
                  <div role="rowgroup" className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {filteredEmails.length === 0 ? (
                      <div className="py-12 px-4 text-center text-xs text-slate-500">
                        Nenhuma mensagem encontrada nesta pasta ou filtro.
                      </div>
                    ) : (
                      filteredEmails.map((item) => {
                        const isSelected = selectedEmail?.id === item.id;
                        const isUnread = !item.isRead;
                        const isBeingDragged = draggingEmailId === item.id;
                        const correspondentText =
                          activeFolder === 'sent'
                            ? `→ ${item.recipientName} <${item.recipientEmail}>`
                            : `${item.senderName} <${item.senderEmail}>`;

                        return (
                          <div
                            key={item.id}
                            role="row"
                            aria-selected={isSelected}
                            draggable
                            onDragStart={(e) => handleRowDragStart(e, item)}
                            onDragEnd={handleRowDragEnd}
                            onClick={() => handleSelectEmailRow(item)}
                            onDoubleClick={() => handleOpenEmailInTab(item)}
                            className={`group grid grid-cols-[22px_32px_26px_minmax(0,1fr)_30px_minmax(0,0.75fr)_138px] items-center text-xs cursor-pointer transition-colors ${
                              isBeingDragged ? 'opacity-50 ring-2 ring-inset ring-dashed ring-[#0060df]' : ''
                            } ${
                              isSelected
                                ? 'bg-[#0060df] text-white font-semibold shadow-2xs'
                                : isUnread
                                  ? 'bg-sky-50/70 dark:bg-sky-950/30 hover:bg-sky-100/80 dark:hover:bg-slate-800 font-bold text-slate-950 dark:text-white'
                                  : 'bg-white dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {/* Alça de Arraste */}
                            <div
                              role="cell"
                              className="py-2 flex items-center justify-center cursor-grab active:cursor-grabbing"
                              title="Arraste para mover esta mensagem para uma pasta"
                            >
                              <GripVertical
                                size={12}
                                className={
                                  isSelected
                                    ? 'text-white/75'
                                    : 'text-slate-300 dark:text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity'
                                }
                              />
                            </div>

                            {/* Coluna Estrela / Favorito */}
                            <div
                              role="cell"
                              onClick={(e) => handleToggleStar(item, e)}
                              className="py-2 flex items-center justify-center"
                              title={item.isStarred ? 'Remover dos favoritos' : 'Marcar como favorito'}
                            >
                              <Star
                                size={13}
                                className={`transition-transform hover:scale-110 ${
                                  item.isStarred
                                    ? isSelected
                                      ? 'text-amber-300 fill-amber-300'
                                      : 'text-amber-500 fill-amber-400'
                                    : isSelected
                                      ? 'text-white/70 hover:text-white'
                                      : 'text-slate-300 dark:text-slate-600 hover:text-amber-400'
                                }`}
                              />
                            </div>

                            {/* Coluna Ícone Anexo */}
                            <div role="cell" className="py-2 flex items-center justify-center">
                              {item.attachments.length > 0 && (
                                <Paperclip
                                  size={12}
                                  className={isSelected ? 'text-white' : 'text-slate-500'}
                                />
                              )}
                            </div>

                            {/* Coluna Assunto + Pontinhos de Etiqueta */}
                            <div role="cell" className="py-2 px-2.5 min-w-0">
                              <div className="flex items-center gap-1.5 min-w-0">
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
                            </div>

                            {/* Coluna Status Lida/Não Lida */}
                            <div
                              role="cell"
                              onClick={(e) => handleToggleRead(item, e)}
                              className="py-2 flex items-center justify-center"
                              title={isUnread ? 'Marcar como lida' : 'Marcar como não lida'}
                            >
                              <span
                                className={`inline-block w-2 h-2 rounded-full ${
                                  isUnread
                                    ? isSelected
                                      ? 'bg-white'
                                      : 'bg-emerald-500 ring-2 ring-emerald-500/20'
                                    : isSelected
                                      ? 'border border-white/80'
                                      : 'border border-slate-400 dark:border-slate-600'
                                }`}
                              />
                            </div>

                            {/* Coluna Correspondentes */}
                            <div role="cell" className="py-2 px-2.5 min-w-0 truncate">
                              {correspondentText}
                            </div>

                            {/* Coluna Data */}
                            <div
                              role="cell"
                              className={`py-2 px-3 text-right tabular-nums whitespace-nowrap text-[11px] ${
                                isSelected ? 'text-white/95 font-semibold' : ''
                              }`}
                            >
                              {item.formattedDate}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* PAINEL INFERIOR / LATERAL: PAINEL DE LEITURA DA MENSAGEM */}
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

      {/* 3. RODAPÉ DE STATUS DO CLIENTE DE E-MAIL */}
      <div className="px-3 py-1 bg-[#e8e8ed] dark:bg-slate-900 border-t border-slate-300 dark:border-slate-800 flex items-center justify-between text-[10.5px] text-slate-600 dark:text-slate-400 shrink-0">
        <div className="flex items-center gap-2 truncate">
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
          <span className="truncate">
            Central de Comunicações GIPP • {igrejaNome} • Dica: arraste uma mensagem para movê-la de pasta
          </span>
        </div>
        <div className="flex items-center gap-4 shrink-0">
          <span>Não lidas: {folderCounts.unreadInbox}</span>
          <span>Total na pasta: {filteredEmails.length}</span>
        </div>
      </div>

      {/* 4. MODAL DE CRIAR / EDITAR PASTA */}
      {folderModalOpen && (
        <div className="fixed inset-0 z-[9995] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-xl border border-slate-300 dark:border-slate-700 shadow-2xl overflow-hidden animate-fadeIn">
            <div className="px-4 py-2.5 bg-[#0060df] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FolderPlus size={15} />
                <span className="text-xs font-bold">
                  {editingFolderId ? 'Editar Pasta de E-mails' : 'Criar Nova Pasta de E-mails'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setFolderModalOpen(false)}
                className="p-1 rounded hover:bg-white/20 text-white cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleSaveFolder} className="p-4 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Nome da Pasta
                </label>
                <input
                  type="text"
                  autoFocus
                  value={folderNameInput}
                  onChange={(e) => setFolderNameInput(e.target.value)}
                  placeholder="Ex: JOVENS & ADOLESCENTES, MISSÕES, EVENTOS..."
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100 uppercase focus:outline-none focus:ring-2 focus:ring-[#0060df]"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-200 mb-2">
                  Cor do Ícone da Pasta
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {FOLDER_COLOR_PALETTE.map((c) => {
                    const active = folderColorInput === c.value;
                    return (
                      <button
                        key={c.value}
                        type="button"
                        onClick={() => setFolderColorInput(c.value)}
                        title={c.label}
                        className={`w-7 h-7 rounded-full flex items-center justify-center cursor-pointer transition-transform ${
                          active ? 'ring-2 ring-offset-2 ring-[#0060df] scale-110 dark:ring-offset-slate-900' : 'hover:scale-105'
                        }`}
                        style={{ backgroundColor: c.value }}
                      >
                        {active && <CheckCircle2 size={14} className="text-white" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Pré-visualização */}
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex items-center gap-2">
                <Folder size={15} style={{ color: folderColorInput }} />
                <span className="font-bold text-slate-800 dark:text-slate-100 truncate">
                  {folderNameInput.trim().toUpperCase() || 'NOME DA NOVA PASTA'}
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setFolderModalOpen(false)}
                  className="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-[#0060df] hover:bg-[#003eaa] text-white font-bold shadow-sm cursor-pointer"
                >
                  {editingFolderId ? 'Salvar Alterações' : 'Criar Pasta'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. MODAL DE NOVA MENSAGEM / RESPONDER / ENCAMINHAR */}
      {composeOpen && (
        <div className="fixed inset-0 z-[9995] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-xl border border-slate-300 dark:border-slate-700 shadow-2xl overflow-hidden flex flex-col animate-fadeIn">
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
                    {folders.map((sf) => (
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
  // RENDERIZADOR DO PAINEL DE LEITURA (READING PANE — ESTILO OUTLOOK / THUNDERBIRD)
  // ============================================================================
  function renderReadingPane(email: NormalizedEmail) {
    const senderInitial = (email.senderName || 'G').trim().charAt(0).toUpperCase();
    const isBannerDismissed = Boolean(dismissedPrivacyBanner[email.id]);
    const currentFolderObj = folders.find((f) => f.id === email.subfolder);

    return (
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-white dark:bg-slate-950 select-text">
        {/* 1. CABEÇALHO DO PAINEL DE LEITURA */}
        <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-[#f9f9fb] dark:bg-slate-900 shrink-0 space-y-1.5">
          {/* Linha 1: Remetente + Botões de Ação */}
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

              {/* Menu "Mais" (inclui Mover para Pasta + Etiquetas + Imprimir) */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowMoreActionsMenu(!showMoreActionsMenu)}
                  className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer shadow-2xs"
                >
                  <MoreHorizontal size={12} /> Mais
                </button>

                {showMoreActionsMenu && (
                  <div className="absolute right-0 top-full mt-1 w-60 max-h-80 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl py-1 z-40 text-xs">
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
                      Mover para Pasta
                    </div>
                    {folders.map((sf) => (
                      <button
                        key={sf.id}
                        type="button"
                        onClick={() => handleMoveEmailToSubfolder(email, sf.id)}
                        className="w-full text-left px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <Folder size={12} style={{ color: sf.color }} className="shrink-0" />
                          <span className="truncate text-[11px]">{sf.label}</span>
                        </span>
                        {email.subfolder === sf.id && <CheckCircle2 size={12} className="text-emerald-600 shrink-0" />}
                      </button>
                    ))}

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

          {/* Linha 2: Destinatário + Pasta Atual + Data/Hora */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400 pt-0.5">
            <div className="flex items-center gap-1.5 truncate">
              <span className="text-slate-500">Para</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {email.recipientName}
              </span>
              <span className="text-slate-400">&lt;{email.recipientEmail}&gt;</span>
              {currentFolderObj && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded bg-slate-200/70 dark:bg-slate-800 text-[10px] font-bold text-slate-600 dark:text-slate-300">
                  <Folder size={10} style={{ color: currentFolderObj.color }} />
                  {currentFolderObj.label}
                </span>
              )}
            </div>
            <span className="tabular-nums font-medium text-slate-600 dark:text-slate-400 shrink-0">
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

        {/* 2. FAIXA DE VERIFICAÇÃO DE PRIVACIDADE */}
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

        {/* 3. BARRA DE ANEXOS */}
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

        {/* 4. CORPO DA MENSAGEM NO PAINEL DE LEITURA */}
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

            <div className="h-6 bg-[#000a52] dark:bg-indigo-950 rounded-t-sm mb-5 flex items-center justify-between px-4">
              <span className="text-[9.5px] font-bold uppercase tracking-widest text-white/90">
                {igrejaNome} • COMUNICAÇÃO OFICIAL
              </span>
              <span className="text-[9.5px] font-mono text-white/75">GIPP-MAIL</span>
            </div>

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
