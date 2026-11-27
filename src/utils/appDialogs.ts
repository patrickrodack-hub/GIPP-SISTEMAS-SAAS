export interface AppConfirmOptions {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  hideCancel?: boolean;
  variant?: 'danger' | 'warning' | 'success' | 'info' | 'primary';
  onConfirm?: () => void;
  onCancel?: () => void;
}

interface RegisteredDialogHandlers {
  notify: (message: string, type?: string) => void;
  openConfirm: (options: AppConfirmOptions) => void;
}

let handlers: RegisteredDialogHandlers | null = null;

export function registerAppDialogs(nextHandlers: RegisteredDialogHandlers): () => void {
  handlers = nextHandlers;
  return () => {
    if (handlers === nextHandlers) {
      handlers = null;
    }
  };
}

export function appAlert(message: string, type: string = 'info', _title?: string): void {
  if (handlers?.notify) {
    handlers.notify(message, type);
    return;
  }
  console.info(`[AppAlert:${type}]`, message);
}

export function appConfirm(optionsOrMessage: string | AppConfirmOptions): Promise<boolean> {
  const opts: AppConfirmOptions =
    typeof optionsOrMessage === 'string'
      ? { title: 'Confirmação', message: optionsOrMessage, variant: 'danger' }
      : optionsOrMessage;

  if (!handlers?.openConfirm) {
    return Promise.resolve(false);
  }

  return new Promise<boolean>((resolve) => {
    let settled = false;
    const finish = (value: boolean) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };

    handlers!.openConfirm({
      ...opts,
      onConfirm: () => {
        opts.onConfirm?.();
        finish(true);
      },
      onCancel: () => {
        opts.onCancel?.();
        finish(false);
      },
    });
  });
}
