import React from 'react';
import { X, Save } from 'lucide-react';

interface GenericModalProps {
  isOpen: boolean;
  onClose: () => void;
  type?: string;
  data?: Record<string, any>;
  setData?: (next: any) => void;
  onSave?: (e?: any) => void;
  title?: string;
  children?: React.ReactNode;
}

export const GenericModal: React.FC<GenericModalProps> = ({
  isOpen,
  onClose,
  type = '',
  data = {},
  setData,
  onSave,
  title,
  children,
}) => {
  if (!isOpen) return null;

  const editableEntries = Object.entries(data || {}).filter(
    ([key, val]) =>
      key !== 'id' &&
      (typeof val === 'string' || typeof val === 'number' || val === null || val === undefined)
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave?.(e);
  };

  return (
    <div className="fixed inset-0 z-[9998] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-base font-bold text-slate-900 dark:text-white capitalize">
            {title || (type ? `Cadastro — ${type.replace(/_/g, ' ')}` : 'Formulário')}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
          {children ? (
            children
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {editableEntries.map(([key, val]) => (
                <div key={key} className="flex flex-col gap-1">
                  <label className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {key.replace(/_/g, ' ')}
                  </label>
                  <input
                    type="text"
                    value={val ?? ''}
                    onChange={(e) =>
                      setData?.({
                        ...data,
                        [key]: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              ))}
            </div>
          )}

          {onSave && (
            <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                Salvar
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default GenericModal;
