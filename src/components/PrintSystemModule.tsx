import React from 'react';
import { Printer, X } from 'lucide-react';
import { safeText } from '../utils/appFormatters';

export const PageBoundaryIndicators: React.FC<{ orientation?: string; marginType?: string }> = () => {
  return null;
};

export const PrintSystem: React.FC<{
  mode?: string | null;
  data?: any;
  palette?: string;
  marginType?: string;
  contentScale?: number;
  orientation?: string;
}> = ({ mode, data, contentScale = 1 }) => {
  if (!mode) return null;

  const title = safeText(data?.titulo || data?.nome || mode.replace(/_/g, ' '));
  const subtitle = safeText(data?.subtitulo || data?.descricao || '');
  const body = safeText(data?.conteudo || data?.texto || '');

  return (
    <div
      className="bg-white text-slate-900 p-8"
      style={{ transform: contentScale !== 1 ? `scale(${contentScale})` : undefined, transformOrigin: 'top left' }}
    >
      <div className="border-b border-slate-300 pb-4 mb-6">
        <h1 className="text-xl font-bold uppercase tracking-wide">{title}</h1>
        {subtitle && <p className="text-sm text-slate-600 mt-1">{subtitle}</p>}
      </div>
      {body && <div className="whitespace-pre-wrap text-sm leading-relaxed">{body}</div>}
    </div>
  );
};

export const DocumentPreviewModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  mode?: string | null;
  data?: any;
  palette?: string;
  setPalette?: (v: string) => void;
  marginType?: string;
  setMarginType?: (v: string) => void;
  orientation?: string;
  setOrientation?: (v: string) => void;
  contentScale?: number;
  setContentScale?: (v: number) => void;
}> = ({
  isOpen,
  onClose,
  mode,
  data,
  palette,
  marginType,
  orientation,
  setOrientation,
  contentScale = 1,
  setContentScale,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4">
      <div className="w-full max-w-5xl max-h-[92vh] flex flex-col rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 shadow-2xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Printer className="w-5 h-5 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Pré-visualização de Impressão
            </h3>
          </div>
          <div className="flex items-center gap-2">
            {setOrientation && (
              <select
                value={orientation || 'portrait'}
                onChange={(e) => setOrientation(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200"
              >
                <option value="portrait">Retrato</option>
                <option value="landscape">Paisagem</option>
              </select>
            )}
            {setContentScale && (
              <input
                type="range"
                min={0.7}
                max={1.2}
                step={0.05}
                value={contentScale}
                onChange={(e) => setContentScale(Number(e.target.value))}
                className="w-24"
                title="Escala"
              />
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Imprimir
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Fechar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-auto p-6">
          <div className="mx-auto max-w-3xl bg-white shadow-lg rounded-xl overflow-hidden">
            <PrintSystem
              mode={mode}
              data={data}
              palette={palette}
              marginType={marginType}
              contentScale={contentScale}
              orientation={orientation}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
