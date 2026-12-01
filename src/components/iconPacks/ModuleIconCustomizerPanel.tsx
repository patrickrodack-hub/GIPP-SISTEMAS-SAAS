import React, { useMemo, useState } from 'react';
import { Search, RotateCcw, X, Check, Sparkles } from 'lucide-react';
import {
  MODERN_ICON_CATALOG,
  MODERN_ICON_BY_KEY,
  MODULE_ICON_METADATA,
  ModuleIconMetadata,
  getPhosphorWeightForPack
} from './ModernIconPackRegistry';

interface ModuleIconCustomizerPanelProps {
  selectedIconPack: string;
  customModuleIcons: Record<string, string>;
  onUpdateModuleIcon: (moduleId: string, iconKey: string | null) => Promise<void> | void;
  onResetAllIcons: () => Promise<void> | void;
}

const MODULE_GROUPS = [
  'Todos',
  'Principal',
  'Administrativo',
  'Ministérios',
  'Financeiro',
  'Secretaria',
  'Ensino & Pastoral',
  'Escritório & Mídia',
  'Sistema'
] as const;

const ICON_CATEGORIES = [
  'Todos',
  'Igreja & Fé',
  'Gestão & Pessoas',
  'Finanças & Loja',
  'Comunicação & Mídia',
  'Ensino & Secretaria',
  'Sistema & Ferramentas'
] as const;

const COLOR_BADGE_MAP: Record<string, string> = {
  amber: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/25',
  blue: 'bg-blue-500/12 text-blue-600 dark:text-blue-400 border-blue-500/25',
  fuchsia: 'bg-fuchsia-500/12 text-fuchsia-600 dark:text-fuchsia-400 border-fuchsia-500/25',
  teal: 'bg-teal-500/12 text-teal-600 dark:text-teal-400 border-teal-500/25',
  indigo: 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-400 border-indigo-500/25',
  rose: 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/25',
  emerald: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
  purple: 'bg-purple-500/12 text-purple-600 dark:text-purple-400 border-purple-500/25',
  slate: 'bg-slate-500/12 text-slate-600 dark:text-slate-300 border-slate-500/25',
  cyan: 'bg-cyan-500/12 text-cyan-600 dark:text-cyan-400 border-cyan-500/25',
  pink: 'bg-pink-500/12 text-pink-600 dark:text-pink-400 border-pink-500/25',
  violet: 'bg-violet-500/12 text-violet-600 dark:text-violet-400 border-violet-500/25',
  orange: 'bg-orange-500/12 text-orange-600 dark:text-orange-400 border-orange-500/25'
};

const SOLID_BADGE_MAP: Record<string, string> = {
  amber: 'bg-amber-500 text-white border-amber-400/40',
  blue: 'bg-blue-500 text-white border-blue-400/40',
  fuchsia: 'bg-fuchsia-500 text-white border-fuchsia-400/40',
  teal: 'bg-teal-500 text-white border-teal-400/40',
  indigo: 'bg-indigo-500 text-white border-indigo-400/40',
  rose: 'bg-rose-500 text-white border-rose-400/40',
  emerald: 'bg-emerald-500 text-white border-emerald-400/40',
  purple: 'bg-purple-500 text-white border-purple-400/40',
  slate: 'bg-slate-600 text-white border-slate-500/40',
  cyan: 'bg-cyan-500 text-white border-cyan-400/40',
  pink: 'bg-pink-500 text-white border-pink-400/40',
  violet: 'bg-violet-500 text-white border-violet-400/40',
  orange: 'bg-orange-500 text-white border-orange-400/40'
};

export const ModuleIconCustomizerPanel: React.FC<ModuleIconCustomizerPanelProps> = ({
  selectedIconPack,
  customModuleIcons,
  onUpdateModuleIcon,
  onResetAllIcons
}) => {
  const [moduleQuery, setModuleQuery] = useState('');
  const [activeGroup, setActiveGroup] = useState<(typeof MODULE_GROUPS)[number]>('Todos');
  const [editingModule, setEditingModule] = useState<ModuleIconMetadata | null>(null);
  const [iconQuery, setIconQuery] = useState('');
  const [activeIconCat, setActiveIconCat] = useState<(typeof ICON_CATEGORIES)[number]>('Todos');

  const weight = getPhosphorWeightForPack(selectedIconPack);
  const customizedCount = Object.keys(customModuleIcons || {}).length;

  const filteredModules = useMemo(() => {
    const q = moduleQuery.trim().toLowerCase();
    return MODULE_ICON_METADATA.filter((m) => {
      if (activeGroup !== 'Todos' && m.group !== activeGroup) return false;
      if (!q) return true;
      return (
        m.label.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        m.group.toLowerCase().includes(q)
      );
    });
  }, [moduleQuery, activeGroup]);

  const filteredCatalog = useMemo(() => {
    const q = iconQuery.trim().toLowerCase();
    return MODERN_ICON_CATALOG.filter((entry) => {
      if (activeIconCat !== 'Todos' && entry.category !== activeIconCat) return false;
      if (!q) return true;
      return (
        entry.label.toLowerCase().includes(q) ||
        entry.key.toLowerCase().includes(q) ||
        entry.category.toLowerCase().includes(q)
      );
    });
  }, [iconQuery, activeIconCat]);

  const renderPreviewBadge = (iconKey: string, color: string, size = 20) => {
    const Comp = MODERN_ICON_BY_KEY[iconKey] || MODERN_ICON_CATALOG[0].component;
    const isSolid = selectedIconPack === 'phosphor_fill' || selectedIconPack === 'ios' || selectedIconPack === '3d';
    const isMinimal = selectedIconPack === 'phosphor_minimal' || selectedIconPack === 'windows11';
    const isRound = selectedIconPack === 'android';

    const badgeClasses = isSolid
      ? SOLID_BADGE_MAP[color] || SOLID_BADGE_MAP.indigo
      : isMinimal
        ? 'bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
        : COLOR_BADGE_MAP[color] || COLOR_BADGE_MAP.indigo;

    return (
      <div
        className={`w-10 h-10 ${isRound ? 'rounded-full' : 'rounded-xl'} border flex items-center justify-center shrink-0 transition-all ${badgeClasses}`}
      >
        <Comp size={size} weight={weight} />
      </div>
    );
  };

  return (
    <div className="w-full min-w-0 bg-white dark:bg-slate-900 p-5 md:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col space-y-5">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 shrink-0">
            <Sparkles size={20} />
          </div>
          <div className="min-w-0">
            <h3 className="text-base md:text-lg font-bold text-slate-900 dark:text-white leading-snug">
              Personalizar Ícone por Módulo (Catálogo Moderno)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
              Cada módulo já conta com um ícone moderno alinhado à sua descrição. Clique em qualquer módulo para escolher entre {MODERN_ICON_CATALOG.length} ícones profissionais.
            </p>
          </div>
        </div>

        {customizedCount > 0 && (
          <button
            type="button"
            onClick={onResetAllIcons}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
          >
            <RotateCcw size={13} /> Restaurar padrões ({customizedCount})
          </button>
        )}
      </div>

      {/* Busca e Filtros de Grupo */}
      <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between min-w-0">
        <div className="relative flex-1 min-w-0 lg:max-w-md">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={moduleQuery}
            onChange={(e) => setModuleQuery(e.target.value)}
            placeholder="Buscar módulo pelo nome ou descrição..."
            className="w-full pl-9 pr-3.5 py-2.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none text-slate-800 dark:text-slate-100"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 min-w-0">
          {MODULE_GROUPS.map((group) => {
            const isActive = activeGroup === group;
            return (
              <button
                key={group}
                type="button"
                onClick={() => setActiveGroup(group)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {group}
              </button>
            );
          })}
        </div>
      </div>

      {/* Grade de Módulos com Descrição e Ícone Atual */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[430px] overflow-y-auto pr-1 custom-scrollbar">
        {filteredModules.map((mod) => {
          const overrideKey = customModuleIcons?.[mod.id];
          const activeKey = overrideKey || mod.defaultIconKey;
          const isCustomized = Boolean(overrideKey);
          return (
            <div
              key={mod.id}
              onClick={() => {
                setEditingModule(mod);
                setIconQuery('');
                setActiveIconCat('Todos');
              }}
              className={`group p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
                isCustomized
                  ? 'border-indigo-400/70 bg-indigo-50/40 dark:bg-indigo-950/25'
                  : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/40 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-white dark:hover:bg-slate-900'
              }`}
            >
              {renderPreviewBadge(activeKey, mod.color, 20)}

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                    {mod.label}
                  </span>
                  {isCustomized ? (
                    <span className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 shrink-0">
                      Personalizado
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 shrink-0 group-hover:text-indigo-500">
                      Alterar
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5 line-clamp-2">
                  {mod.description}
                </p>
                <span className="inline-block text-[10px] text-slate-400 dark:text-slate-500 font-medium mt-1">
                  {mod.group}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal Seletor de Ícone Profissional */}
      {editingModule && (
        <div
          className="fixed inset-0 z-[9999] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingModule(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl w-full max-w-3xl max-h-[86vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Topo do Modal */}
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {renderPreviewBadge(
                  customModuleIcons?.[editingModule.id] || editingModule.defaultIconKey,
                  editingModule.color,
                  22
                )}
                <div className="min-w-0">
                  <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                    Escolher Ícone: {editingModule.label}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {editingModule.description}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingModule(null)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Fechar seletor de ícones"
              >
                <X size={18} />
              </button>
            </div>

            {/* Busca & Categorias do Catálogo */}
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 space-y-3 bg-slate-50/60 dark:bg-slate-950/40">
              <div className="relative">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={iconQuery}
                  onChange={(e) => setIconQuery(e.target.value)}
                  placeholder="Filtrar ícones modernos (ex: igreja, música, finanças, carro, bíblia)..."
                  className="w-full pl-9 pr-3.5 py-2.5 text-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:border-indigo-500 outline-none text-slate-800 dark:text-slate-100"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {ICON_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveIconCat(cat)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                      activeIconCat === cat
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-indigo-400'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Grade de 88 Ícones Profissionais */}
            <div className="p-4 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 flex-1">
              {filteredCatalog.map((entry) => {
                const IconComp = entry.component;
                const currentActiveKey = customModuleIcons?.[editingModule.id] || editingModule.defaultIconKey;
                const isSelected = currentActiveKey === entry.key;
                const isDefault = editingModule.defaultIconKey === entry.key;

                return (
                  <button
                    key={entry.key}
                    type="button"
                    onClick={async () => {
                      await onUpdateModuleIcon(
                        editingModule.id,
                        entry.key === editingModule.defaultIconKey ? null : entry.key
                      );
                      setEditingModule(null);
                    }}
                    className={`relative p-3 rounded-xl border text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-50/80 dark:bg-indigo-950/50 ring-2 ring-indigo-500/20'
                        : 'border-slate-200/80 dark:border-slate-800 hover:border-indigo-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <IconComp size={20} weight={weight} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="block text-[11px] font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {entry.label}
                      </span>
                      <span className="block text-[10px] text-slate-400 truncate">
                        {isDefault ? 'Padrão do módulo' : entry.category}
                      </span>
                    </div>
                    {isSelected && (
                      <Check size={14} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Rodapé do Modal */}
            <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/60 dark:bg-slate-950/40">
              {customModuleIcons?.[editingModule.id] ? (
                <button
                  type="button"
                  onClick={async () => {
                    await onUpdateModuleIcon(editingModule.id, null);
                    setEditingModule(null);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw size={13} /> Restaurar ícone padrão deste módulo
                </button>
              ) : (
                <span className="text-xs text-slate-400">
                  Usando ícone moderno padrão para este módulo
                </span>
              )}
              <button
                type="button"
                onClick={() => setEditingModule(null)}
                className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
