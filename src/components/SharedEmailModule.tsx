import React, { useContext, useMemo, useState } from 'react';
import { Mail, Send, Inbox, Search } from 'lucide-react';
import { ChurchContext } from '../context/ChurchContext';

interface AutocompleteRecipientProps {
  value?: string;
  onChange?: (val: string) => void;
  placeholder?: string;
  recipients?: Array<{ nome?: string; email?: string }>;
}

export const AutocompleteRecipient: React.FC<AutocompleteRecipientProps> = ({
  value = '',
  onChange,
  placeholder = 'Digite o nome ou e-mail do destinatário...',
  recipients,
}) => {
  const ctx = useContext(ChurchContext);
  const [open, setOpen] = useState(false);

  const list = useMemo(() => {
    const source = recipients || ctx?.db?.membros || [];
    const term = value.trim().toLowerCase();
    return source
      .filter((r: any) => r && (r.email || r.nome))
      .filter((r: any) => {
        if (!term) return true;
        return (
          String(r.nome || '').toLowerCase().includes(term) ||
          String(r.email || '').toLowerCase().includes(term)
        );
      })
      .slice(0, 8);
  }, [recipients, ctx?.db?.membros, value]);

  return (
    <div className="relative">
      <input
        type="text"
        value={value}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
      />
      {open && list.length > 0 && (
        <div className="absolute left-0 right-0 top-full mt-1 z-30 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg max-h-48 overflow-y-auto">
          {list.map((item: any, idx: number) => (
            <button
              key={item.id || idx}
              type="button"
              onMouseDown={() => {
                onChange?.(item.email || item.nome || '');
                setOpen(false);
              }}
              className="w-full text-left px-3 py-2 text-xs hover:bg-slate-100 dark:hover:bg-slate-800 flex flex-col cursor-pointer"
            >
              <span className="font-semibold text-slate-900 dark:text-white">{item.nome || 'Membro'}</span>
              {item.email && <span className="text-slate-500">{item.email}</span>}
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

export const SharedEmailModule: React.FC<SharedEmailModuleProps> = ({ user, isAdmin = false }) => {
  const ctx = useContext(ChurchContext);
  const emails: any[] = Array.isArray(ctx?.db?.emails) ? ctx.db.emails : [];
  const [tab, setTab] = useState<'inbox' | 'compose'>('inbox');
  const [search, setSearch] = useState('');
  const [destinatario, setDestinatario] = useState('');
  const [assunto, setAssunto] = useState('');
  const [mensagem, setMensagem] = useState('');

  const filteredEmails = useMemo(() => {
    const q = search.trim().toLowerCase();
    return emails.filter((e: any) => {
      if (!q) return true;
      return (
        String(e.assunto || '').toLowerCase().includes(q) ||
        String(e.mensagem || '').toLowerCase().includes(q) ||
        String(e.remetente || '').toLowerCase().includes(q)
      );
    });
  }, [emails, search]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!destinatario.trim() || !assunto.trim() || !mensagem.trim()) {
      ctx?.addToast?.('Preencha destinatário, assunto e mensagem.', 'warning');
      return;
    }
    try {
      await ctx?.addItem?.('emails', {
        remetente: user?.nome || user?.email || (isAdmin ? 'Administração' : 'Membro'),
        destinatario: destinatario.trim(),
        assunto: assunto.trim(),
        mensagem: mensagem.trim(),
        data: new Date().toISOString(),
        lido: false,
      });
      setDestinatario('');
      setAssunto('');
      setMensagem('');
      setTab('inbox');
      ctx?.addToast?.('Mensagem enviada com sucesso!', 'success');
    } catch {
      ctx?.addToast?.('Erro ao enviar mensagem.', 'error');
    }
  };

  return (
    <div className="space-y-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2.5 rounded-xl bg-indigo-600/10 text-indigo-600">
            <Mail className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {isAdmin ? 'Central de E-mails e Comunicados' : 'Minhas Mensagens'}
            </h2>
            <p className="text-xs text-slate-500">Comunicação interna integrada da igreja</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('inbox')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
              tab === 'inbox'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
            }`}
          >
            <Inbox className="w-4 h-4" />
            Caixa de Entrada ({emails.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('compose')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
              tab === 'compose'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
            }`}
          >
            <Send className="w-4 h-4" />
            Nova Mensagem
          </button>
        </div>
      </div>

      {tab === 'inbox' ? (
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Pesquisar mensagens..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            />
          </div>
          {filteredEmails.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500">
              Nenhuma mensagem registrada.
            </div>
          ) : (
            <div className="space-y-2">
              {filteredEmails.map((item: any, idx: number) => (
                <div
                  key={item.id || idx}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                      {item.assunto || 'Sem assunto'}
                    </h4>
                    <span className="text-[11px] text-slate-500">
                      {item.data ? new Date(item.data).toLocaleDateString('pt-BR') : ''}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    De: {item.remetente || 'Sistema'} • Para: {item.destinatario || 'Todos'}
                  </p>
                  <p className="text-sm text-slate-700 dark:text-slate-300 mt-2 whitespace-pre-wrap">
                    {item.mensagem || ''}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <form
          onSubmit={handleSend}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Destinatário</label>
            <AutocompleteRecipient value={destinatario} onChange={setDestinatario} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Assunto</label>
            <input
              type="text"
              value={assunto}
              onChange={(e) => setAssunto(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              placeholder="Assunto do comunicado"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Mensagem</label>
            <textarea
              rows={5}
              value={mensagem}
              onChange={(e) => setMensagem(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              placeholder="Escreva sua mensagem..."
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-700 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              Enviar Mensagem
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
