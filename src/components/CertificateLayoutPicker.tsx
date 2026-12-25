import React, { useState } from 'react';
import { Check, Eye, LayoutTemplate, Save, Sparkles } from 'lucide-react';
import {
  CERTIFICATE_LAYOUTS,
  CERTIFICATE_MODULE_BINDINGS,
  CertificateLayoutId,
  CertificateLayoutMeta,
  CertificateLayoutsConfig,
  getCertificateLayoutMeta,
  saveChurchCertificateConfig,
} from '../utils/certificateLayouts';

/* ============================================================================
   MINIATURA FIEL DE CADA UM DOS 8 LAYOUTS DE CERTIFICADO (16:11 / A4 PAISAGEM)
============================================================================ */
export const CertificateLayoutMiniPreview: React.FC<{
  layoutId: CertificateLayoutId;
  size?: 'xs' | 'sm' | 'md';
  churchName?: string;
}> = ({ layoutId, size = 'md', churchName }) => {
  const heightCls =
    size === 'xs'
      ? 'w-14 h-10 rounded'
      : size === 'sm'
        ? 'w-24 h-16 rounded-lg'
        : 'w-full aspect-[1123/794] rounded-xl';

  const shortOrg = (churchName || 'IGREJA SEDE').slice(0, 22);

  const renderInner = () => {
    switch (layoutId) {
      case 'classico_ouro':
        return (
          <div
            className="w-full h-full p-1.5 flex items-center justify-center"
            style={{ background: 'radial-gradient(circle, #ffffff 55%, #eff6ff 100%)' }}
          >
            <div
              className="w-full h-full p-1 flex flex-col justify-between relative"
              style={{ border: '2.5px double #1e3a8a' }}
            >
              <div
                className="w-full h-full flex flex-col items-center justify-between px-2 py-1.5"
                style={{ border: '1px solid #b45309' }}
              >
                <div className="flex flex-col items-center gap-0.5">
                  <div className="w-2.5 h-2.5 rounded-full border border-amber-700 bg-blue-950/10" />
                  {size === 'md' && (
                    <span className="text-[7px] font-bold tracking-[0.14em] text-blue-950 uppercase truncate max-w-full">
                      {shortOrg}
                    </span>
                  )}
                  <div className="h-[2px] w-10 bg-amber-700/80 mt-0.5" />
                </div>
                <div className="flex flex-col items-center gap-1 w-full">
                  <div className="h-1.5 w-3/5 rounded-xs bg-blue-950/85" />
                  <div className="h-1 w-2/5 rounded-xs bg-amber-700/60" />
                  <div className="h-0.5 w-4/5 bg-slate-300 mt-0.5" />
                </div>
                <div className="w-full flex items-end justify-between gap-2 px-1">
                  <div className="h-[1px] w-1/3 bg-slate-500" />
                  <div className="h-[1px] w-1/3 bg-slate-500" />
                  <div className="w-3 h-3 rounded-xs border border-amber-600 bg-amber-50 shrink-0" />
                </div>
              </div>
            </div>
          </div>
        );

      case 'pergaminho_solene':
        return (
          <div
            className="w-full h-full p-1.5 flex items-center justify-center"
            style={{ backgroundColor: '#fbf7ee' }}
          >
            <div
              className="w-full h-full p-1 flex flex-col justify-between"
              style={{ border: '2px solid #78350f' }}
            >
              <div
                className="w-full h-full flex flex-col items-center justify-between px-2 py-1.5"
                style={{ border: '1px dashed #b45309' }}
              >
                <div className="flex flex-col items-center gap-0.5">
                  <div className="w-6 h-1 bg-amber-900/70" />
                  {size === 'md' && (
                    <span className="text-[7px] font-serif font-bold tracking-[0.16em] text-amber-950 uppercase">
                      Pergaminho Solene
                    </span>
                  )}
                </div>
                <div className="flex flex-col items-center gap-1 w-full">
                  <div className="h-1.5 w-3/5 bg-amber-950/85 rounded-xs" />
                  <div className="h-0.5 w-3/4 bg-amber-900/35" />
                  <div className="h-0.5 w-2/3 bg-amber-900/25" />
                </div>
                <div className="w-full flex items-end justify-between px-1">
                  <div className="h-[1px] w-1/3 bg-amber-900/60" />
                  <div className="w-3.5 h-3.5 rounded-full border border-amber-800 bg-amber-200/70" />
                  <div className="h-[1px] w-1/3 bg-amber-900/60" />
                </div>
              </div>
            </div>
          </div>
        );

      case 'catedral_azul':
        return (
          <div className="w-full h-full bg-white flex flex-col overflow-hidden border border-slate-200">
            <div
              className="h-[30%] w-full px-2 flex flex-col items-center justify-center border-b-2"
              style={{ backgroundColor: '#0f2952', borderColor: '#ca8a04' }}
            >
              {size === 'md' && (
                <span className="text-[7px] font-bold tracking-[0.15em] text-amber-300 uppercase truncate max-w-full">
                  {shortOrg}
                </span>
              )}
              <div className="h-1 w-1/2 bg-white/90 rounded-xs mt-0.5" />
            </div>
            <div className="flex-1 p-2 flex flex-col items-center justify-between">
              <div className="flex flex-col items-center gap-1 w-full mt-1">
                <div className="h-1.5 w-3/5 bg-slate-900 rounded-xs" />
                <div className="h-0.5 w-4/5 bg-slate-300" />
                <div className="h-0.5 w-2/3 bg-slate-200" />
              </div>
              <div className="w-full flex items-end justify-between px-1">
                <div className="h-[1px] w-1/3 bg-slate-500" />
                <div className="h-[1px] w-1/3 bg-slate-500" />
                <div className="w-3 h-3 rounded-xs border border-blue-900 bg-blue-50" />
              </div>
            </div>
          </div>
        );

      case 'editorial_moderno':
        return (
          <div className="w-full h-full bg-white flex overflow-hidden border border-slate-200">
            <div
              className="w-[14%] h-full flex flex-col items-center justify-between py-2 border-r-2"
              style={{ backgroundColor: '#1e293b', borderColor: '#ca8a04' }}
            >
              <div className="w-2 h-2 rounded-full bg-amber-400" />
              <div className="w-[1px] flex-1 my-1 bg-white/20" />
              <div className="w-2 h-2 rounded-xs bg-white/25" />
            </div>
            <div className="flex-1 p-2.5 flex flex-col justify-between">
              <div>
                <div className="h-1 w-1/3 bg-indigo-700 rounded-xs" />
                {size === 'md' && (
                  <p className="text-[7px] font-bold text-slate-900 uppercase tracking-wider mt-1">
                    Certificado Oficial
                  </p>
                )}
              </div>
              <div className="space-y-1">
                <div className="h-2 w-3/4 bg-slate-900 rounded-xs" />
                <div className="h-0.5 w-full bg-slate-300" />
                <div className="h-0.5 w-5/6 bg-slate-200" />
              </div>
              <div className="flex items-end justify-between">
                <div className="h-[1px] w-1/3 bg-slate-500" />
                <div className="h-[1px] w-1/3 bg-slate-500" />
              </div>
            </div>
          </div>
        );

      case 'diploma_academico':
        return (
          <div
            className="w-full h-full p-1.5 flex items-center justify-center"
            style={{ backgroundColor: '#fcfcfd' }}
          >
            <div
              className="w-full h-full p-1 flex flex-col justify-between"
              style={{ border: '3px solid #312e81' }}
            >
              <div
                className="w-full h-full flex flex-col items-center justify-between px-2 py-1.5"
                style={{ border: '1px solid #b45309' }}
              >
                <div className="w-4/5 py-0.5 bg-indigo-950 text-center rounded-xs">
                  {size === 'md' ? (
                    <span className="text-[6.5px] font-bold tracking-[0.18em] text-amber-200 uppercase">
                      Diploma Oficial
                    </span>
                  ) : (
                    <div className="h-1 w-1/2 mx-auto bg-amber-300" />
                  )}
                </div>
                <div className="flex flex-col items-center gap-1 w-full">
                  <div className="h-1.5 w-3/5 bg-indigo-950 rounded-xs" />
                  <div className="h-0.5 w-4/5 bg-slate-300" />
                  <div className="h-0.5 w-3/5 bg-slate-200" />
                </div>
                <div className="w-full flex items-end justify-between px-1">
                  <div className="h-[1px] w-1/3 bg-indigo-900/60" />
                  <div className="w-3 h-3 rounded-full bg-amber-600/80" />
                  <div className="h-[1px] w-1/3 bg-indigo-900/60" />
                </div>
              </div>
            </div>
          </div>
        );

      case 'minimalista_nobre':
        return (
          <div className="w-full h-full bg-white p-2 flex items-center justify-center border border-slate-200">
            <div className="w-full h-full border border-slate-900/80 p-2 flex flex-col items-center justify-between relative">
              <div className="w-1.5 h-1.5 rotate-45 bg-amber-700 absolute -top-1 left-1/2 -translate-x-1/2" />
              <div className="flex flex-col items-center gap-0.5 mt-0.5">
                {size === 'md' && (
                  <span className="text-[6.5px] font-semibold tracking-[0.22em] text-slate-500 uppercase">
                    {shortOrg}
                  </span>
                )}
                <div className="h-[1px] w-8 bg-slate-900 mt-0.5" />
              </div>
              <div className="flex flex-col items-center gap-1 w-full">
                <div className="h-1.5 w-1/2 bg-slate-900 rounded-xs" />
                <div className="h-0.5 w-3/4 bg-slate-300" />
              </div>
              <div className="w-full flex items-end justify-between px-2">
                <div className="h-[1px] w-1/3 bg-slate-400" />
                <div className="h-[1px] w-1/3 bg-slate-400" />
              </div>
            </div>
          </div>
        );

      case 'gala_noturno':
        return (
          <div
            className="w-full h-full p-1.5 flex items-center justify-center"
            style={{ backgroundColor: '#0c162c' }}
          >
            <div
              className="w-full h-full p-1 flex flex-col justify-between"
              style={{ border: '2px solid #eab308' }}
            >
              <div
                className="w-full h-full flex flex-col items-center justify-between px-2 py-1.5"
                style={{ border: '1px solid rgba(234,179,8,0.45)' }}
              >
                <div className="flex flex-col items-center gap-0.5">
                  {size === 'md' && (
                    <span className="text-[6.5px] font-bold tracking-[0.18em] text-amber-300 uppercase">
                      Gala Real
                    </span>
                  )}
                  <div className="h-[1px] w-10 bg-amber-400/80" />
                </div>
                <div className="flex flex-col items-center gap-1 w-full">
                  <div className="h-1.5 w-3/5 bg-white rounded-xs" />
                  <div className="h-0.5 w-4/5 bg-slate-400/70" />
                  <div className="h-0.5 w-2/3 bg-amber-300/40" />
                </div>
                <div className="w-full flex items-end justify-between px-1">
                  <div className="h-[1px] w-1/3 bg-amber-300/60" />
                  <div className="h-[1px] w-1/3 bg-amber-300/60" />
                  <div className="w-3 h-3 rounded-xs border border-amber-400 bg-amber-400/20" />
                </div>
              </div>
            </div>
          </div>
        );

      case 'botanico_graca':
        return (
          <div
            className="w-full h-full p-1.5 flex items-center justify-center"
            style={{ backgroundColor: '#fdfcf8' }}
          >
            <div
              className="w-full h-full p-1 flex flex-col justify-between relative"
              style={{ border: '1.5px solid #065f46' }}
            >
              <div
                className="w-full h-full flex flex-col items-center justify-between px-2 py-1.5 relative"
                style={{ border: '1px solid #d97706' }}
              >
                <div className="w-2 h-2 rounded-full bg-emerald-700/25 absolute top-1 left-1" />
                <div className="w-2 h-2 rounded-full bg-emerald-700/25 absolute top-1 right-1" />
                <div className="w-2 h-2 rounded-full bg-emerald-700/25 absolute bottom-1 left-1" />
                <div className="w-2 h-2 rounded-full bg-emerald-700/25 absolute bottom-1 right-1" />
                <div className="flex flex-col items-center gap-0.5">
                  {size === 'md' && (
                    <span className="text-[6.5px] font-semibold tracking-[0.16em] text-emerald-900 uppercase">
                      Graça & Paz
                    </span>
                  )}
                  <div className="h-[1px] w-8 bg-emerald-700/60" />
                </div>
                <div className="flex flex-col items-center gap-1 w-full">
                  <div className="h-1.5 w-3/5 bg-emerald-950/85 rounded-xs" />
                  <div className="h-0.5 w-4/5 bg-slate-300" />
                </div>
                <div className="w-full flex items-end justify-between px-1">
                  <div className="h-[1px] w-1/3 bg-emerald-800/60" />
                  <div className="h-[1px] w-1/3 bg-emerald-800/60" />
                </div>
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <div className={`${heightCls} overflow-hidden shadow-2xs shrink-0 select-none`}>
      {renderInner()}
    </div>
  );
};

/* ============================================================================
   SELETOR COMPACTO REUTILIZÁVEL PARA TODOS OS MÓDULOS DE GERAÇÃO DE CERTIFICADOS
============================================================================ */
export const CertificateLayoutSelectorBar: React.FC<{
  value: CertificateLayoutId;
  onChange: (next: CertificateLayoutId) => void;
  moduleLabel?: string;
  onSaveAsModuleDefault?: (layoutId: CertificateLayoutId) => void;
  isSavingDefault?: boolean;
  compact?: boolean;
  churchName?: string;
}> = ({
  value,
  onChange,
  moduleLabel,
  onSaveAsModuleDefault,
  isSavingDefault,
  compact = false,
  churchName,
}) => {
  const activeMeta = getCertificateLayoutMeta(value);

  return (
    <div
      className={`rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/90 dark:bg-slate-800/60 ${
        compact ? 'p-3' : 'p-4'
      } space-y-3`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <CertificateLayoutMiniPreview layoutId={value} size="xs" churchName={churchName} />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
              <LayoutTemplate size={14} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span className="truncate">
                Layout do Certificado{moduleLabel ? ` · ${moduleLabel}` : ''}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {activeMeta.numero} · {activeMeta.nome} — {activeMeta.estilo}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <select
            value={value}
            onChange={(e) => onChange(e.target.value as CertificateLayoutId)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 outline-none focus:border-indigo-500 cursor-pointer max-w-[230px]"
            aria-label="Selecionar modelo de layout do certificado"
          >
            {CERTIFICATE_LAYOUTS.map((l) => (
              <option key={l.id} value={l.id}>
                {l.numero}. {l.nome}
              </option>
            ))}
          </select>

          {onSaveAsModuleDefault && (
            <button
              type="button"
              onClick={() => onSaveAsModuleDefault(value)}
              disabled={isSavingDefault}
              className="px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50"
              title="Salvar este modelo como padrão oficial deste módulo para a igreja"
            >
              <Save size={12} />
              {isSavingDefault ? 'Salvando...' : 'Fixar Padrão'}
            </button>
          )}
        </div>
      </div>

      {!compact && (
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 pt-1">
          {CERTIFICATE_LAYOUTS.map((l) => {
            const active = l.id === value;
            return (
              <button
                key={l.id}
                type="button"
                onClick={() => onChange(l.id)}
                title={`${l.numero}. ${l.nome} — ${l.estilo}`}
                className={`group rounded-lg p-1.5 border text-left transition-all cursor-pointer flex flex-col gap-1 ${
                  active
                    ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40 ring-1 ring-indigo-500/40'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-slate-400'
                }`}
              >
                <CertificateLayoutMiniPreview layoutId={l.id} size="md" churchName={churchName} />
                <span
                  className={`text-[10px] font-semibold truncate block leading-tight ${
                    active
                      ? 'text-indigo-700 dark:text-indigo-300'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {l.numero}. {l.nome.split(' ')[0]}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ============================================================================
   ESTÚDIO DE MODELOS & LAYOUTS (ABA DEDICADA EM MODULECERTIFICADOS)
============================================================================ */
export const CertificateLayoutsGallery: React.FC<{
  config: CertificateLayoutsConfig;
  churchName?: string;
  dbFirestore?: any;
  appId?: string;
  setDbState?: (updater: any) => void;
  onPreviewLayout: (layoutId: CertificateLayoutId) => void;
  addToast?: (msg: string, type?: string) => void;
}> = ({
  config,
  churchName,
  dbFirestore,
  appId,
  setDbState,
  onPreviewLayout,
  addToast,
}) => {
  const [draftConfig, setDraftConfig] = useState<CertificateLayoutsConfig>(config);
  const [isSaving, setIsSaving] = useState(false);

  React.useEffect(() => {
    setDraftConfig(config);
  }, [config]);

  const persistConfig = async (next: CertificateLayoutsConfig, successMsg: string) => {
    setDraftConfig(next);
    setIsSaving(true);
    const ok = await saveChurchCertificateConfig(next, { dbFirestore, appId, setDbState });
    setIsSaving(false);
    if (ok) {
      addToast?.(successMsg, 'success');
    } else {
      addToast?.('Preferência salva localmente. Verifique sua conexão para sincronizar na nuvem.', 'warning');
    }
  };

  const handleSetGlobalDefault = (layoutId: CertificateLayoutId) => {
    const meta = getCertificateLayoutMeta(layoutId);
    persistConfig(
      { ...draftConfig, defaultLayout: layoutId },
      `Layout "${meta.nome}" definido como padrão global da igreja!`
    );
  };

  const handleSetModuleLayout = (moduleKey: string, val: string) => {
    const nextMap = { ...(draftConfig.moduleLayouts || {}) };
    if (!val || val === '__default__') {
      delete nextMap[moduleKey];
    } else {
      nextMap[moduleKey] = val as CertificateLayoutId;
    }
    const binding = CERTIFICATE_MODULE_BINDINGS.find((b) => b.key === moduleKey);
    persistConfig(
      { ...draftConfig, moduleLayouts: nextMap },
      `Modelo atualizado para ${binding?.label || 'o módulo selecionado'}!`
    );
  };

  const handleApplyLayoutToAllModules = (layoutId: CertificateLayoutId) => {
    const meta = getCertificateLayoutMeta(layoutId);
    persistConfig(
      { defaultLayout: layoutId, moduleLayouts: {} },
      `Todos os módulos foram padronizados com o layout "${meta.nome}"!`
    );
  };

  const secretariaBindings = CERTIFICATE_MODULE_BINDINGS.filter(
    (b) => b.grupo === 'Secretaria (Tipos de Certificado)'
  );
  const modulosBindings = CERTIFICATE_MODULE_BINDINGS.filter(
    (b) => b.grupo === 'Módulos de Geração Integrados'
  );

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar space-y-8 pr-1">
      {/* Seção 1: Galeria dos 8 Layouts Oficiais */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-slate-200/80 dark:border-slate-800">
          <div>
            <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              Galeria Oficial · 8 Layouts A4 Paisagem
            </p>
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">
              Escolha o Modelo Padrão de Certificados da Igreja
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Defina o layout principal da igreja abaixo ou personalize qual modelo será usado em cada tipo e módulo de geração.
            </p>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0">
            Padrão atual:{' '}
            <strong className="text-slate-900 dark:text-white">
              {getCertificateLayoutMeta(draftConfig.defaultLayout).numero}.{' '}
              {getCertificateLayoutMeta(draftConfig.defaultLayout).nome}
            </strong>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {CERTIFICATE_LAYOUTS.map((layout: CertificateLayoutMeta) => {
            const isGlobalDefault = draftConfig.defaultLayout === layout.id;
            return (
              <div
                key={layout.id}
                className={`rounded-2xl border p-4 flex flex-col justify-between gap-3.5 transition-all ${
                  isGlobalDefault
                    ? 'border-indigo-600 bg-indigo-50/40 dark:bg-indigo-950/25 ring-1 ring-indigo-500/30'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="space-y-3">
                  <div className="relative">
                    <CertificateLayoutMiniPreview
                      layoutId={layout.id}
                      size="md"
                      churchName={churchName}
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="font-mono font-semibold tabular-nums">
                        Modelo {layout.numero} · {layout.estilo}
                      </span>
                      {isGlobalDefault && (
                        <span className="font-bold text-indigo-700 dark:text-indigo-300 inline-flex items-center gap-1">
                          <Check size={12} /> Padrão
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-1">
                      {layout.nome}
                    </h4>
                    <p className="text-[11.5px] text-slate-600 dark:text-slate-400 leading-relaxed mt-1">
                      {layout.descricao}
                    </p>
                    <p className="text-[10.5px] text-slate-500 dark:text-slate-400 mt-2">
                      Indicado: <span className="font-medium text-slate-700 dark:text-slate-300">{layout.recomendadoPara}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => onPreviewLayout(layout.id)}
                    className="px-3 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                    title="Abrir visualização real A4 deste layout"
                  >
                    <Eye size={13} /> Testar A4
                  </button>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleSetGlobalDefault(layout.id)}
                    className={`flex-1 px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 ${
                      isGlobalDefault
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 text-white'
                    }`}
                  >
                    {isGlobalDefault ? 'Padrão Ativo' : 'Usar Padrão'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Seção 2: Mapeamento por Módulo e Tipo de Geração */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/80 dark:border-slate-800">
          <div>
            <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              Configuração Granular por Módulo
            </p>
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">
              Definir Layout Específico para Cada Módulo de Geração
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Cada tipo de certificado e módulo do sistema (EAD, Teologia, Obreiros, Família, EBD) pode usar um layout exclusivo ou herdar o Padrão Global.
            </p>
          </div>
          <button
            type="button"
            disabled={isSaving}
            onClick={() => handleApplyLayoutToAllModules(draftConfig.defaultLayout)}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <Sparkles size={13} />
            Aplicar Padrão Global a Todos
          </button>
        </div>

        {[
          { title: 'Módulos de Geração Integrados', items: modulosBindings },
          { title: 'Secretaria (Tipos de Certificado)', items: secretariaBindings },
        ].map((group) => (
          <div key={group.title} className="space-y-2.5">
            <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {group.title}
            </h4>
            <div className="divide-y divide-slate-200/70 dark:divide-slate-800 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
              {group.items.map((binding) => {
                const customId = draftConfig.moduleLayouts?.[binding.key];
                const effectiveId = customId || draftConfig.defaultLayout;
                return (
                  <div
                    key={binding.key}
                    className="p-3.5 bg-white dark:bg-slate-900/80 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <CertificateLayoutMiniPreview
                        layoutId={effectiveId}
                        size="xs"
                        churchName={churchName}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                          {binding.label}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {binding.desc}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={customId || '__default__'}
                        disabled={isSaving}
                        onChange={(e) => handleSetModuleLayout(binding.key, e.target.value)}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 outline-none focus:border-indigo-500 cursor-pointer min-w-[235px]"
                        aria-label={`Selecionar layout para ${binding.label}`}
                      >
                        <option value="__default__">
                          Usar Padrão Global ({getCertificateLayoutMeta(draftConfig.defaultLayout).numero}.{' '}
                          {getCertificateLayoutMeta(draftConfig.defaultLayout).nome})
                        </option>
                        {CERTIFICATE_LAYOUTS.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.numero}. {l.nome} ({l.estilo})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
