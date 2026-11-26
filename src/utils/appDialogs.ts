// Global in-app dialog & notification bridge replacing native window.alert / window.confirm.
// Connected to GIPP's Toast system and ConfirmModal in App.tsx.

export type AppToastType = 'success' | 'error' | 'info' | 'warning';

export interface AppConfirmOptions {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'success' | 'primary' | 'info';
  hideCancel?: boolean;
}

interface DialogHandlers {
  notify: (message: string, type?: AppToastType) => void;
  openConfirm: (options: AppConfirmOptions & { onConfirm: () => void; onCancel: () => void }) => void;
}

let activeHandlers: DialogHandlers | null = null;

export function registerAppDialogs(handlers: DialogHandlers): () => void {
  activeHandlers = handlers;
  return () => {
    if (activeHandlers === handlers) {
      activeHandlers = null;
    }
  };
}

export function appAlert(
  message: string,
  type: AppToastType = 'info',
  modalTitle?: string
): void {
  const text = String(message ?? '').trim();
  if (!text) return;

  if (activeHandlers) {
    // Use modal when an explicit title is requested or the message is multiline/long
    if (modalTitle || text.includes('\n') || text.length > 180) {
      activeHandlers.openConfirm({
        title: modalTitle || (type === 'error' ? 'Atenção' : 'Informação'),
        message: text,
        confirmText: 'Fechar',
        hideCancel: true,
        variant: type === 'error' ? 'danger' : type === 'success' ? 'success' : 'info',
        onConfirm: () => {},
        onCancel: () => {},
      });
      return;
    }
    activeHandlers.notify(text, type);
    return;
  }

  console.warn('[GIPP Notice]', text);
}

export function appConfirm(input: string | AppConfirmOptions): Promise<boolean> {
  const opts: AppConfirmOptions =
    typeof input === 'string'
      ? { title: 'Confirmação', message: input, variant: 'danger' }
      : { title: 'Confirmação', variant: 'danger', ...input };

  if (!activeHandlers) {
    console.warn('[GIPP Confirm] Dialog handler not yet mounted for:', opts.message);
    return Promise.resolve(false);
  }

  return new Promise<boolean>((resolve) => {
    let settled = false;
    const finish = (val: boolean) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };

    activeHandlers!.openConfirm({
      ...opts,
      onConfirm: () => finish(true),
      onCancel: () => finish(false),
    });
  });
}
