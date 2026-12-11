import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  History,
  Info,
  Layers,
  Loader2,
  Lock,
  MessageSquare,
  PanelLeft,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Table2,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChurchContext } from '../context/ChurchContext';
import {
  GippIaAgentPayload,
  GippIaAuditEntry,
  GippIaChart,
  GippIaConversation,
  GippIaInsight,
  GippIaMessage,
  GippIaTable,
  appendLocalIaAudit,
  computeProactiveInsights,
  deleteConversationRemote,
  evaluateUserModulePermissions,
  exportGippIaToExcel,
  exportGippIaToPdf,
  formatBRL,
  formatTokenCostBrl,
  formatTokenCostUsd,
  getContextualStarterPrompts,
  loadLocalIaAudit,
  loadSupplementalGippDb,
  loadUserConversations,
  mergeFullGippDb,
  persistConversation,
  queryGippIaAgent,
} from '../services/gippIaAgentService';

const CHART_PALETTE = ['#4f46e5', '#10b981', '#f59e0b', '#0ea5e9', '#ef4444', '#8b5cf6', '#14b8a6', '#f97316'];

const AGENT_LOADING_STAGES = [
  'Verificando permissões do perfil autenticado...',
  'Consultando dados reais nos módulos autorizados...',
  'Consolidando indicadores, tabelas e séries gráficas...',
  'Estruturando síntese executiva e recomendações...',
];

// ============================================================================
// RENDERIZADOR MARKDOWN SEGURO (SEM dangerouslySetInnerHTML)
// ============================================================================

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      tokens.push(text.slice(lastIdx, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      tokens.push(
        <strong key={`b_${keyIdx++}`} className="font-semibold text-slate-900 dark:text-white">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      tokens.push(
        <code
          key={`c_${keyIdx++}`}
          className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 font-mono text-[12px]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      tokens.push(
        <em key={`i_${keyIdx++}`} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    }
    lastIdx = regex.lastIndex;
  }

  if (lastIdx < text.length) {
    tokens.push(text.slice(lastIdx));
  }
  return tokens;
}

const SafeMarkdownContent: React.FC<{ content: string }> = ({ content }) => {
  const lines = String(content || '').replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let listItems: Array<{ ordered: boolean; text: string }> = [];
  let keyCounter = 0;

  const flushList = () => {
    if (listItems.length === 0) return;
    const isOrdered = listItems[0].ordered;
    const ListTag = isOrdered ? 'ol' : 'ul';
    blocks.push(
      <ListTag
        key={`list_${keyCounter++}`}
        className={`my-2 space-y-1.5 pl-5 text-[14px] leading-relaxed text-slate-700 dark:text-slate-300 ${
          isOrdered ? 'list-decimal' : 'list-disc'
        }`}
      >
        {listItems.map((item, idx) => (
          <li key={idx}>{renderInlineMarkdown(item.text)}</li>
        ))}
      </ListTag>
    );
    listItems = [];
  };

  lines.forEach((rawLine) => {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushList();
      return;
    }

    if (/^---+$/.test(trimmed)) {
      flushList();
      blocks.push(<hr key={`hr_${keyCounter++}`} className="my-3 border-slate-200 dark:border-slate-800" />);
      return;
    }

    const h3 = trimmed.match(/^###\s+(.+)/);
    if (h3) {
      flushList();
      blocks.push(
        <h4 key={`h3_${keyCounter++}`} className="text-[14px] font-semibold text-slate-900 dark:text-white mt-3.5 mb-1">
          {renderInlineMarkdown(h3[1])}
        </h4>
      );
      return;
    }

    const h2 = trimmed.match(/^##\s+(.+)/);
    if (h2) {
      flushList();
      blocks.push(
        <h3 key={`h2_${keyCounter++}`} className="text-[15px] font-bold text-slate-900 dark:text-white mt-4 mb-1.5">
          {renderInlineMarkdown(h2[1])}
        </h3>
      );
      return;
    }

    const h1 = trimmed.match(/^#\s+(.+)/);
    if (h1) {
      flushList();
      blocks.push(
        <h2 key={`h1_${keyCounter++}`} className="text-base font-bold text-slate-900 dark:text-white mt-3 mb-1.5">
          {renderInlineMarkdown(h1[1])}
        </h2>
      );
      return;
    }

    const ulMatch = trimmed.match(/^[-*•]\s+(.+)/);
    if (ulMatch) {
      if (listItems.length > 0 && listItems[0].ordered) flushList();
      listItems.push({ ordered: false, text: ulMatch[1] });
      return;
    }

    const olMatch = trimmed.match(/^\d+\.\s+(.+)/);
    if (olMatch) {
      if (listItems.length > 0 && !listItems[0].ordered) flushList();
      listItems.push({ ordered: true, text: olMatch[1] });
      return;
    }

    flushList();
    blocks.push(
      <p key={`p_${keyCounter++}`} className="text-[14px] leading-relaxed text-slate-700 dark:text-slate-300 my-1.5">
        {renderInlineMarkdown(trimmed)}
      </p>
    );
  });

  flushList();
  return <div className="space-y-0.5">{blocks}</div>;
};

// ============================================================================
// GRÁFICO INTERATIVO DINÂMICO (BARRAS, LINHAS, ÁREA, PIZZA)
// ============================================================================

const DynamicChartCard: React.FC<{ chart: GippIaChart; compactMobile?: boolean }> = ({
  chart,
  compactMobile = false,
}) => {
  const [chartType, setChartType] = useState<'bar' | 'line' | 'area' | 'pie'>(chart.type || 'bar');

  const formatValue = (val: any) => {
    const num = Number(val);
    if (!Number.isFinite(num)) return String(val ?? '');
    if (chart.valueFormat === 'currency') return formatBRL(num);
    if (chart.valueFormat === 'percent') return `${num.toFixed(1)}%`;
    return num.toLocaleString('pt-BR');
  };

  const formatAxisTick = (val: any) => {
    const num = Number(val);
    if (!Number.isFinite(num)) return String(val ?? '');
    if (chart.valueFormat === 'currency') {
      if (Math.abs(num) >= 1000) return `R$${(num / 1000).toFixed(0)}k`;
      return `R$${num}`;
    }
    if (chart.valueFormat === 'percent') return `${num}%`;
    return num.toLocaleString('pt-BR');
  };

  const primarySeries = chart.series[0] || { key: 'value', label: 'Valor', color: CHART_PALETTE[0] };
  const secondarySeries = chart.series[1];
  const hasSecondary = Boolean(secondarySeries && chart.data.some((d) => d.value2 !== undefined));

  return (
    <div className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 ${compactMobile ? 'p-3 sm:p-4' : 'p-4'}`}>
      <div className="flex flex-wrap items-start justify-between gap-2.5 mb-3">
        <div className="min-w-0">
          <h4 className={`${compactMobile ? 'text-[13px] sm:text-sm' : 'text-sm'} font-semibold text-slate-900 dark:text-white leading-snug`}>
            {chart.title}
          </h4>
          {chart.subtitle && (
            <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5">{chart.subtitle}</p>
          )}
        </div>
        <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 shrink-0">
          {(
            [
              { id: 'bar', label: 'Barras' },
              { id: 'line', label: 'Linha' },
              { id: 'area', label: 'Área' },
              { id: 'pie', label: 'Pizza' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setChartType(opt.id)}
              className={`px-2 py-1 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                chartType === opt.id
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className={`${compactMobile ? 'h-52 sm:h-64' : 'h-64'} w-full`}>
        <ResponsiveContainer width="100%" height="100%">
          {chartType === 'bar' ? (
            <BarChart data={chart.data} margin={{ top: 8, right: compactMobile ? 6 : 12, left: compactMobile ? 0 : 4, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
              <XAxis dataKey="name" tick={{ fontSize: compactMobile ? 10 : 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
              <YAxis tickFormatter={formatAxisTick} tick={{ fontSize: compactMobile ? 10 : 11, fill: '#64748b' }} tickLine={false} axisLine={false} width={compactMobile ? 46 : 58} />
              <Tooltip
                formatter={(val: any, name: any) => [formatValue(val), name]}
                contentStyle={{
                  backgroundColor: '#0f172a',
                  border: '1px solid #334155',
                  borderRadius: '10px',
                  fontSize: '12px',
                  color: '#f8fafc',
                }}
              />
              {hasSecondary && <Legend wrapperStyle={{ fontSize: '12px' }} />}
              <Bar
                dataKey="value"
                name={primarySeries.label}
                fill={primarySeries.color || CHART_PALETTE[0]}
                radius={[5, 5, 0, 0]}
                maxBarSize={42}
              />
              {hasSecondary && secondarySeries && (
                <Bar
                  dataKey="value2"
                  name={secondarySeries.label}
                  fill={secondarySeries.color || CHART_PALETTE[4]}
                  radius={[5, 5, 0, 0]}
                  maxBarSize={42}
                />
              )}
            </BarChart>
          ) : chartType === 'line' ? (
            <LineChart data={chart.data} margin={{ top: 8, right: compactMobile ? 6 : 12, left: compactMobile ? 0 : 4, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
              <XAxis dataKey="name" tick={{ fontSize: compactMobile ? 10 : 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
              <YAxis tickFormatter={formatAxisTick} tick={{ fontSize: compactMobile ? 10 : 11, fill: '#64748b' }} tickLine={false} axisLine={false} width={compactMobile ? 46 : 58} />
              <Tooltip
                formatter={(val: any, name: any) => [formatValue(val), name]}
                contentStyle={{
                  backgroundColor: '#0f172a',
                  border: '1px solid #334155',
                  borderRadius: '10px',
                  fontSize: '12px',
                  color: '#f8fafc',
                }}
              />
              {hasSecondary && <Legend wrapperStyle={{ fontSize: '12px' }} />}
              <Line
                type="monotone"
                dataKey="value"
                name={primarySeries.label}
                stroke={primarySeries.color || CHART_PALETTE[0]}
                strokeWidth={2.5}
                dot={{ r: 3.5 }}
                activeDot={{ r: 5 }}
              />
              {hasSecondary && secondarySeries && (
                <Line
                  type="monotone"
                  dataKey="value2"
                  name={secondarySeries.label}
                  stroke={secondarySeries.color || CHART_PALETTE[4]}
                  strokeWidth={2.5}
                  dot={{ r: 3.5 }}
                  activeDot={{ r: 5 }}
                />
              )}
            </LineChart>
          ) : chartType === 'area' ? (
            <AreaChart data={chart.data} margin={{ top: 8, right: compactMobile ? 6 : 12, left: compactMobile ? 0 : 4, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
              <XAxis dataKey="name" tick={{ fontSize: compactMobile ? 10 : 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
              <YAxis tickFormatter={formatAxisTick} tick={{ fontSize: compactMobile ? 10 : 11, fill: '#64748b' }} tickLine={false} axisLine={false} width={compactMobile ? 46 : 58} />
              <Tooltip
                formatter={(val: any, name: any) => [formatValue(val), name]}
                contentStyle={{
                  backgroundColor: '#0f172a',
                  border: '1px solid #334155',
                  borderRadius: '10px',
                  fontSize: '12px',
                  color: '#f8fafc',
                }}
              />
              {hasSecondary && <Legend wrapperStyle={{ fontSize: '12px' }} />}
              <Area
                type="monotone"
                dataKey="value"
                name={primarySeries.label}
                stroke={primarySeries.color || CHART_PALETTE[0]}
                fill={primarySeries.color || CHART_PALETTE[0]}
                fillOpacity={0.16}
                strokeWidth={2}
              />
              {hasSecondary && secondarySeries && (
                <Area
                  type="monotone"
                  dataKey="value2"
                  name={secondarySeries.label}
                  stroke={secondarySeries.color || CHART_PALETTE[4]}
                  fill={secondarySeries.color || CHART_PALETTE[4]}
                  fillOpacity={0.12}
                  strokeWidth={2}
                />
              )}
            </AreaChart>
          ) : (
            <PieChart>
              <Pie
                data={chart.data}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={52}
                outerRadius={86}
                paddingAngle={2}
              >
                {chart.data.map((_, idx) => (
                  <Cell key={`cell_${idx}`} fill={CHART_PALETTE[idx % CHART_PALETTE.length]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(val: any, name: any) => [formatValue(val), name]}
                contentStyle={{
                  backgroundColor: '#0f172a',
                  border: '1px solid #334155',
                  borderRadius: '10px',
                  fontSize: '12px',
                  color: '#f8fafc',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
            </PieChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
};

// ============================================================================
// TABELA ANALÍTICA COM FILTRO EM TEMPO REAL
// ============================================================================

const DynamicTableCard: React.FC<{ table: GippIaTable; compactMobile?: boolean }> = ({
  table,
  compactMobile = false,
}) => {
  const [filterText, setFilterText] = useState('');

  const filteredRows = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return table.rows;
    return table.rows.filter((row) => row.some((cell) => String(cell || '').toLowerCase().includes(q)));
  }, [table.rows, filterText]);

  const isNumericCell = (val: string) => /^[\sR$+\-]*\d[\d.,%]*$/.test(String(val || '').trim());

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 overflow-hidden">
      <div className={`flex flex-wrap items-center justify-between gap-2.5 ${compactMobile ? 'px-3 py-2.5 sm:px-4 sm:py-3' : 'px-4 py-3'} border-b border-slate-200 dark:border-slate-800`}>
        <div className="flex items-center gap-2 min-w-0">
          <Table2 size={15} className="text-slate-500 dark:text-slate-400 shrink-0" />
          <h4 className={`${compactMobile ? 'text-[13px] sm:text-sm' : 'text-sm'} font-semibold text-slate-900 dark:text-white truncate`}>{table.title}</h4>
          <span className="text-[11px] sm:text-xs text-slate-400 dark:text-slate-500 tabular-nums shrink-0">
            · {filteredRows.length} {filteredRows.length === 1 ? 'registro' : 'registros'}
          </span>
        </div>
        {table.rows.length > 4 && (
          <div className="relative w-full sm:w-52">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Filtrar tabela..."
              className={`w-full pl-8 pr-2.5 ${compactMobile ? 'py-2 text-sm sm:text-xs' : 'py-1.5 text-xs'} rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30`}
            />
          </div>
        )}
      </div>

      <div className="overflow-x-auto touch-pan-x max-h-80">
        <table className="w-full text-left border-collapse">
          <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800/95 border-b border-slate-200 dark:border-slate-700">
            <tr>
              {table.columns.map((col, idx) => (
                <th
                  key={idx}
                  className="px-3.5 py-2.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap"
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {filteredRows.length === 0 ? (
              <tr>
                <td colSpan={table.columns.length} className="px-4 py-6 text-center text-xs text-slate-500">
                  Nenhum registro encontrado para "{filterText}".
                </td>
              </tr>
            ) : (
              filteredRows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className={`px-3.5 py-2.5 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap ${
                        isNumericCell(cell) ? 'font-mono tabular-nums text-right text-slate-900 dark:text-slate-100' : ''
                      }`}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ============================================================================
// BLOCO DE RACIOCÍNIO DO AGENTE (RETRÁTIL)
// ============================================================================

const AgentReasoningAccordion: React.FC<{ steps: string[]; modulesConsulted: string[] }> = ({
  steps,
  modulesConsulted,
}) => {
  const [expanded, setExpanded] = useState(false);
  if (!steps.length && !modulesConsulted.length) return null;

  return (
    <div className="mb-3">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
      >
        {expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
        <Layers size={13} />
        <span className="font-medium">
          Plano do agente ({steps.length} {steps.length === 1 ? 'etapa' : 'etapas'})
        </span>
        {modulesConsulted.length > 0 && (
          <span className="text-slate-400 dark:text-slate-500">
            · {modulesConsulted.slice(0, 3).join(', ')}
            {modulesConsulted.length > 3 ? ` +${modulesConsulted.length - 3}` : ''}
          </span>
        )}
      </button>

      {expanded && (
        <div className="mt-2 pl-5 py-2 border-l border-slate-200 dark:border-slate-700 space-y-1.5">
          {steps.map((step, i) => (
            <div key={i} className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-400">
              <CheckCircle2 size={13} className="text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
              <span>{step}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// COMPONENTE PRINCIPAL: MODULE GIPP IA
// ============================================================================

export interface ModuleGippIAProps {
  portalMode?: boolean;
  portalUser?: any;
  onBackToPortal?: () => void;
}

const PORTAL_ROUTE_FALLBACK_MAP: Record<string, string> = {
  fin_dre: 'portal_financas',
  fin_carnes: 'portal_financas',
  fin_entrada: 'portal_financas',
  fin_saida: 'portal_financas',
  secretaria_integrada: 'portal_agenda',
  secretaria_ebd: 'portal_ebd',
  secretaria_livro_atas: 'portal_agenda',
  boletim: 'portal_informativo',
  email_interno: 'portal_email',
  ministerio_louvor: 'portal_repertorio',
  ministerio_familia: 'portal_mural',
  ministerio_midia: 'portal_mural',
  salinha_kids: 'portal_salinha_kids',
  formacao_obreiros: 'portal_candidato',
  loja_virtual: 'portal_loja',
  missoes_painel: 'portal_mural',
  portal_home: 'portal_home',
  portal_financas: 'portal_financas',
  portal_tarefas: 'portal_tarefas',
  portal_agenda: 'portal_agenda',
  portal_ebd: 'portal_ebd',
  portal_estudos_ebd: 'portal_estudos_ebd',
  portal_loja: 'portal_loja',
  portal_mural: 'portal_mural',
  portal_informativo: 'portal_informativo',
  portal_email: 'portal_email',
  portal_repertorio: 'portal_repertorio',
  portal_salinha_kids: 'portal_salinha_kids',
  portal_candidato: 'portal_candidato',
};

const ModuleGippIA: React.FC<ModuleGippIAProps> = ({
  portalMode = false,
  portalUser,
  onBackToPortal,
}) => {
  const ctx = useContext(ChurchContext);
  const db = ctx?.db || {};
  const user = portalUser || ctx?.user || {};
  const appId = ctx?.appId || 'default';
  const authUser = ctx?.authUser;
  const dbFirestore = ctx?.dbFirestore;
  const hasPermission = ctx?.hasPermission || (() => false);
  const logAction = ctx?.logAction;
  const addToast = ctx?.addToast || (() => {});
  const setView = ctx?.setView;

  const userId = String(user?.id || authUser?.uid || 'anon');
  const userName = String(user?.nome || user?.usuario || 'Usuário');
  const firstName = userName.split(' ')[0] || 'Usuário';
  const churchName = String(db?.igreja?.nome || 'GIPP');

  // No Portal do Membro, a barra lateral começa fechada no celular (abre como bottom sheet/gaveta)
  const [sidebarVisible, setSidebarVisible] = useState(!portalMode);
  const [sidebarTab, setSidebarTab] = useState<'conversas' | 'insights'>('conversas');
  const [searchHistory, setSearchHistory] = useState('');
  const [showGovernanceDrawer, setShowGovernanceDrawer] = useState(false);

  const resolveNavigationTarget = (targetView?: string): string | null => {
    if (!targetView) return null;
    if (!portalMode) return targetView;
    if (targetView.startsWith('portal_')) return targetView;
    return PORTAL_ROUTE_FALLBACK_MAP[targetView] || null;
  };

  const [conversations, setConversations] = useState<GippIaConversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [auditEntries, setAuditEntries] = useState<GippIaAuditEntry[]>(() =>
    loadLocalIaAudit(appId, userId)
  );

  const [inputText, setInputText] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [loadingStageIdx, setLoadingStageIdx] = useState(0);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [supplementalDb, setSupplementalDb] = useState<Record<string, any[]>>({});

  // Carrega coleções complementares do Firestore (Louvor, Mídia, Formação, Atas, Pedidos de Oração, DDA, etc.)
  useEffect(() => {
    let active = true;
    if (!dbFirestore || !appId) return;
    loadSupplementalGippDb({ db, appId, dbFirestore })
      .then((extra) => {
        if (active && extra) setSupplementalDb(extra);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [appId, dbFirestore]);

  const fullDb = useMemo(
    () => mergeFullGippDb(db, supplementalDb),
    [db, supplementalDb]
  );

  // Avalia permissões reais do usuário logado em 100% dos módulos
  const modulePermissions = useMemo(
    () => evaluateUserModulePermissions(fullDb, user, hasPermission),
    [fullDb, user, hasPermission]
  );

  const permittedCount = useMemo(
    () => modulePermissions.filter((m) => m.allowed).length,
    [modulePermissions]
  );

  // Insights proativos calculados em tempo real APENAS dos módulos permitidos
  const proactiveInsights = useMemo(
    () => computeProactiveInsights(fullDb, user, hasPermission),
    [fullDb, user, hasPermission]
  );

  // Prompts iniciais adaptados às permissões
  const starterPrompts = useMemo(
    () => getContextualStarterPrompts(modulePermissions),
    [modulePermissions]
  );

  // Carrega histórico persistido (Firestore privativo + cache local)
  useEffect(() => {
    let mounted = true;
    loadUserConversations({
      appId,
      userId,
      authUid: authUser?.uid,
      dbFirestore,
    }).then((list) => {
      if (!mounted) return;
      setConversations(list);
    });
    setAuditEntries(loadLocalIaAudit(appId, userId));
    return () => {
      mounted = false;
    };
  }, [appId, userId, authUser?.uid, dbFirestore]);

  // Avança etapas visuais de raciocínio enquanto aguarda o agente
  useEffect(() => {
    if (!isThinking) {
      setLoadingStageIdx(0);
      return;
    }
    const timer = setInterval(() => {
      setLoadingStageIdx((prev) => (prev < AGENT_LOADING_STAGES.length - 1 ? prev + 1 : prev));
    }, 1400);
    return () => clearInterval(timer);
  }, [isThinking]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConvId) || null,
    [conversations, activeConvId]
  );

  const conversationUsage = useMemo(() => {
    if (!activeConversation) {
      return { promptTokens: 0, outputTokens: 0, totalTokens: 0, costUsd: 0, costBrl: 0, responsesWithUsage: 0 };
    }
    return activeConversation.messages.reduce(
      (acc, m) => {
        const u = m.structured?.usage;
        if (m.role === 'assistant' && u) {
          acc.promptTokens += u.promptTokens;
          acc.outputTokens += u.outputTokens;
          acc.totalTokens += u.totalTokens;
          acc.costUsd += u.costUsd;
          acc.costBrl += u.costBrl;
          acc.responsesWithUsage += 1;
        }
        return acc;
      },
      { promptTokens: 0, outputTokens: 0, totalTokens: 0, costUsd: 0, costBrl: 0, responsesWithUsage: 0 }
    );
  }, [activeConversation]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeConversation?.messages?.length, isThinking]);

  const filteredConversations = useMemo(() => {
    const q = searchHistory.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.content.toLowerCase().includes(q))
    );
  }, [conversations, searchHistory]);

  const handleStartNewConversation = () => {
    setActiveConvId(null);
    setInputText('');
    setTimeout(() => textareaRef.current?.focus(), 60);
  };

  const handleDeleteConversation = async (convId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const remaining = conversations.filter((c) => c.id !== convId);
    setConversations(remaining);
    if (activeConvId === convId) {
      setActiveConvId(null);
    }
    await deleteConversationRemote({
      appId,
      userId,
      authUid: authUser?.uid,
      dbFirestore,
      conversationId: convId,
      remaining,
    });
    addToast('Conversa removida do histórico.', 'info');
  };

  const handleCopyMessage = async (msgId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMsgId(msgId);
      addToast('Resposta copiada para a área de transferência.', 'success');
      setTimeout(() => setCopiedMsgId(null), 1800);
    } catch {
      addToast('Não foi possível copiar o texto.', 'error');
    }
  };

  const handleSendMessage = async (overrideText?: string) => {
    const text = String(overrideText ?? inputText).trim();
    if (!text || isThinking) return;

    const nowIso = new Date().toISOString();
    const userMsg: GippIaMessage = {
      id: `msg_u_${Date.now().toString(36)}`,
      role: 'user',
      content: text,
      timestamp: nowIso,
    };

    let targetConv: GippIaConversation;
    let nextConversations: GippIaConversation[];

    if (activeConversation) {
      targetConv = {
        ...activeConversation,
        updatedAt: nowIso,
        messages: [...activeConversation.messages, userMsg],
      };
      nextConversations = [
        targetConv,
        ...conversations.filter((c) => c.id !== targetConv.id),
      ];
    } else {
      targetConv = {
        id: `conv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        title: text.length > 52 ? `${text.slice(0, 52)}...` : text,
        createdAt: nowIso,
        updatedAt: nowIso,
        userId,
        userName,
        messages: [userMsg],
      };
      nextConversations = [targetConv, ...conversations];
      setActiveConvId(targetConv.id);
    }

    setConversations(nextConversations);
    setInputText('');
    setIsThinking(true);

    try {
      const historyForModel = targetConv.messages
        .filter((m) => !m.error && m.content.trim().length > 0)
        .map((m) => ({
          role: m.role,
          content: m.content,
        }));

      const structured = await queryGippIaAgent({
        messages: historyForModel,
        db: fullDb,
        user,
        hasPermission,
        appId,
        dbFirestore,
      });

      const assistantMsg: GippIaMessage = {
        id: `msg_a_${Date.now().toString(36)}`,
        role: 'assistant',
        content: structured.answerMarkdown,
        timestamp: new Date().toISOString(),
        structured,
      };

      const completedConv: GippIaConversation = {
        ...targetConv,
        updatedAt: assistantMsg.timestamp,
        messages: [...targetConv.messages, assistantMsg],
      };

      const updatedList = [
        completedConv,
        ...nextConversations.filter((c) => c.id !== completedConv.id),
      ];
      setConversations(updatedList);

      await persistConversation({
        appId,
        userId,
        authUid: authUser?.uid,
        dbFirestore,
        conversation: completedConv,
        allConversations: updatedList,
      });

      // Registro de auditoria da consulta (local + trilha imutável no Firestore)
      const auditRecord: GippIaAuditEntry = {
        id: `ia_aud_${Date.now().toString(36)}`,
        timestamp: assistantMsg.timestamp,
        userId,
        userName,
        question: text.slice(0, 200),
        modulesConsulted: structured.modulesConsulted,
        hasDashboard: structured.charts.length > 0 || structured.kpis.length > 0,
        hasTable: Boolean(structured.table),
        promptTokens: structured.usage?.promptTokens,
        outputTokens: structured.usage?.outputTokens,
        totalTokens: structured.usage?.totalTokens,
        costUsd: structured.usage?.costUsd,
        costBrl: structured.usage?.costBrl,
        model: structured.usage?.model,
      };
      setAuditEntries(appendLocalIaAudit(appId, userId, auditRecord));

      if (typeof logAction === 'function') {
        const usageSuffix = structured.usage
          ? ` | Tokens: ${structured.usage.totalTokens} | Valor: ${formatTokenCostBrl(structured.usage.costBrl)}`
          : '';
        logAction(
          'GIPP_IA_CONSULTA',
          `Consulta GIPP IA: "${text.slice(0, 140)}" | Módulos: ${structured.modulesConsulted.join(', ') || 'Geral'}${usageSuffix}`,
          'gipp_ia',
          completedConv.id
        );
      }
    } catch (err: any) {
      const errorMsg: GippIaMessage = {
        id: `msg_e_${Date.now().toString(36)}`,
        role: 'assistant',
        content: '',
        timestamp: new Date().toISOString(),
        error: err?.message || 'Não foi possível concluir a análise agora. Tente novamente.',
      };

      const failedConv: GippIaConversation = {
        ...targetConv,
        updatedAt: errorMsg.timestamp,
        messages: [...targetConv.messages, errorMsg],
      };
      const updatedList = [
        failedConv,
        ...nextConversations.filter((c) => c.id !== failedConv.id),
      ];
      setConversations(updatedList);
      addToast(errorMsg.error || 'Erro ao consultar GIPP IA.', 'error');
    } finally {
      setIsThinking(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const getPreviousUserQuestion = (messages: GippIaMessage[], msgIndex: number): string => {
    for (let i = msgIndex - 1; i >= 0; i--) {
      if (messages[i]?.role === 'user') return messages[i].content;
    }
    return activeConversation?.title || 'Consulta GIPP IA';
  };

  const renderSeverityMeta = (severity: GippIaInsight['severity']) => {
    if (severity === 'critical') {
      return {
        label: 'Atenção crítica',
        color: 'text-rose-700 dark:text-rose-400',
        icon: AlertTriangle,
      };
    }
    if (severity === 'warning') {
      return {
        label: 'Alerta',
        color: 'text-amber-700 dark:text-amber-400',
        icon: AlertTriangle,
      };
    }
    if (severity === 'positive') {
      return {
        label: 'Positivo',
        color: 'text-emerald-700 dark:text-emerald-400',
        icon: TrendingUp,
      };
    }
    return {
      label: 'Recomendação',
      color: 'text-indigo-700 dark:text-indigo-400',
      icon: Info,
    };
  };

  const renderSidebarInnerContent = (closeOnSelect: boolean) => (
    <>
      <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 space-y-2.5">
        <button
          type="button"
          onClick={() => {
            handleStartNewConversation();
            if (closeOnSelect) setSidebarVisible(false);
          }}
          className="w-full min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer"
        >
          <Plus size={15} />
          Nova conversa
        </button>

        <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setSidebarTab('conversas')}
            className={`min-h-[36px] py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer ${
              sidebarTab === 'conversas'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Histórico ({conversations.length})
          </button>
          <button
            type="button"
            onClick={() => setSidebarTab('insights')}
            className={`min-h-[36px] py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer ${
              sidebarTab === 'insights'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Insights ({proactiveInsights.length})
          </button>
        </div>
      </div>

      {/* Lista de Conversas ou Insights */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {sidebarTab === 'conversas' ? (
          <>
            {conversations.length > 0 && (
              <div className="relative mb-2">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchHistory}
                  onChange={(e) => setSearchHistory(e.target.value)}
                  placeholder="Buscar conversa..."
                  className={`w-full pl-8 pr-3 ${portalMode ? 'py-2 text-sm sm:text-xs' : 'py-1.5 text-xs'} rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30`}
                />
              </div>
            )}

            {filteredConversations.length === 0 ? (
              <div className="py-10 px-3 text-center">
                <MessageSquare size={22} className="mx-auto text-slate-300 dark:text-slate-700 mb-2" />
                <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  {conversations.length === 0
                    ? 'Nenhuma conversa salva ainda'
                    : 'Nenhum resultado encontrado'}
                </p>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                  Suas análises, relatórios e dashboards ficam registrados aqui.
                </p>
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const isActive = conv.id === activeConvId;
                return (
                  <div
                    key={conv.id}
                    onClick={() => {
                      setActiveConvId(conv.id);
                      if (closeOnSelect) setSidebarVisible(false);
                    }}
                    className={`group flex items-center justify-between gap-2 px-3 py-2.5 min-h-[48px] rounded-xl cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white'
                        : 'hover:bg-slate-100/80 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300 border border-transparent'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium truncate">{conv.title}</p>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 tabular-nums">
                        {new Date(conv.updatedAt).toLocaleDateString('pt-BR', {
                          day: '2-digit',
                          month: '2-digit',
                        })}{' '}
                        · {conv.messages.length} msgs
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteConversation(conv.id, e)}
                      title="Excluir conversa"
                      className={`${portalMode ? 'opacity-100 min-w-[36px] min-h-[36px] flex items-center justify-center' : 'opacity-0 group-hover:opacity-100 p-1'} rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-all cursor-pointer shrink-0`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                );
              })
            )}
          </>
        ) : proactiveInsights.length === 0 ? (
          <div className="py-10 px-3 text-center">
            <BarChart3 size={22} className="mx-auto text-slate-300 dark:text-slate-700 mb-2" />
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Sem alertas críticos no momento
            </p>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
              À medida que novos dados forem registrados nos módulos autorizados, os insights aparecerão aqui.
            </p>
          </div>
        ) : (
          proactiveInsights.map((ins, idx) => {
            const meta = renderSeverityMeta(ins.severity);
            const IconComp = meta.icon;
            return (
              <button
                key={ins.id || idx}
                type="button"
                onClick={() => {
                  if (closeOnSelect) setSidebarVisible(false);
                  handleSendMessage(ins.suggestedPrompt || `Analise em detalhes: ${ins.title}`);
                }}
                className="w-full text-left p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors cursor-pointer space-y-1"
              >
                <div className={`flex items-center gap-1.5 text-[11px] font-semibold ${meta.color}`}>
                  <IconComp size={12} />
                  <span>{meta.label}</span>
                </div>
                <p className="text-xs font-semibold text-slate-900 dark:text-white leading-snug">
                  {ins.title}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  {ins.detail}
                </p>
              </button>
            );
          })
        )}
      </div>

      {/* Rodapé da barra lateral: Governança & Permissões */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => {
            if (closeOnSelect) setSidebarVisible(false);
            setShowGovernanceDrawer(true);
          }}
          className="w-full min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-slate-200/60 dark:hover:bg-slate-800 text-xs text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2 font-medium truncate">
            <ShieldCheck size={15} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span className="truncate">Permissões e Auditoria</span>
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
            {permittedCount}/{modulePermissions.length}
          </span>
        </button>
      </div>
    </>
  );

  return (
    <div
      className={
        portalMode
          ? 'relative flex h-full md:h-[calc(100vh-132px)] min-h-0 md:min-h-[560px] w-full rounded-none md:rounded-2xl border-0 md:border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 overflow-hidden'
          : 'relative flex h-[calc(100vh-116px)] min-h-[600px] w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 overflow-hidden'
      }
    >
      {/* ================================================================ */}
      {/* BARRA LATERAL DESKTOP: HISTÓRICO DE CONVERSAS & INSIGHTS          */}
      {/* ================================================================ */}
      <aside
        className={`${
          portalMode
            ? sidebarVisible
              ? 'hidden md:flex md:w-[272px] md:border-r'
              : 'hidden'
            : sidebarVisible
              ? 'w-[272px] border-r flex max-md:absolute max-md:inset-y-0 max-md:left-0 max-md:z-30 max-md:bg-white max-md:dark:bg-slate-950'
              : 'w-0 overflow-hidden border-r-0 flex'
        } shrink-0 border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 transition-all duration-200 flex-col`}
      >
        {renderSidebarInnerContent(false)}
      </aside>

      {/* ================================================================ */}
      {/* BOTTOM SHEET MOBILE (PORTAL DO MEMBRO): HISTÓRICO & INSIGHTS      */}
      {/* ================================================================ */}
      {portalMode && sidebarVisible && (
        <div
          className="md:hidden fixed inset-0 z-[95] bg-slate-950/55 backdrop-blur-xs flex flex-col justify-end"
          onClick={() => setSidebarVisible(false)}
        >
          <div
            className="w-full max-h-[84dvh] rounded-t-3xl bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden shadow-2xl pb-[env(safe-area-inset-bottom,0px)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pt-2.5 pb-1 flex flex-col items-center shrink-0">
              <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
              <div className="w-full px-4 pt-2 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Conversas &amp; Insights
                </h3>
                <button
                  type="button"
                  onClick={() => setSidebarVisible(false)}
                  aria-label="Fechar painel"
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>
            {renderSidebarInnerContent(true)}
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* ÁREA PRINCIPAL DO ASSISTENTE & DASHBOARDS DINÂMICOS               */}
      {/* ================================================================ */}
      <div className="flex-1 flex flex-col min-w-0 bg-white dark:bg-slate-950">
        {/* Top Bar limpa (adaptada para 52px mobile no Portal do Membro) */}
        <header
          className={`${
            portalMode ? 'h-[52px] px-2 sm:px-5' : 'h-14 px-4 sm:px-6'
          } border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 sm:gap-4 shrink-0`}
        >
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
            {portalMode && onBackToPortal && (
              <button
                type="button"
                onClick={onBackToPortal}
                aria-label="Voltar ao Início do Portal"
                className="md:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-all cursor-pointer shrink-0"
              >
                <ArrowLeft size={19} />
              </button>
            )}
            <button
              type="button"
              onClick={() => setSidebarVisible((prev) => !prev)}
              aria-label={sidebarVisible ? 'Recolher histórico e insights' : 'Abrir histórico e insights'}
              className={`${
                portalMode
                  ? 'hidden md:flex min-w-[38px] min-h-[38px] items-center justify-center'
                  : 'p-2'
              } rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0`}
              title={sidebarVisible ? 'Recolher painel lateral' : 'Expandir painel lateral'}
            >
              <PanelLeft size={17} />
            </button>

            <div className="flex items-center gap-2 min-w-0">
              {portalMode && (
                <div className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200/70 dark:border-indigo-800/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <Bot size={15} />
                </div>
              )}
              <div className="min-w-0 flex items-center gap-2">
                <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
                  GIPP IA
                </span>
                {activeConversation && (
                  <>
                    <span className="hidden sm:inline text-slate-300 dark:text-slate-700">/</span>
                    <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400 truncate max-w-[200px] sm:max-w-[420px]">
                      {activeConversation.title}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {portalMode && (
              <button
                type="button"
                onClick={() => setSidebarVisible(true)}
                aria-label="Histórico e Insights"
                className="md:hidden relative min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-all cursor-pointer"
                title="Conversas e Insights"
              >
                <History size={19} />
                {proactiveInsights.length > 0 && (
                  <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-indigo-600 dark:bg-indigo-400" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowGovernanceDrawer(true)}
              aria-label="Permissões e Auditoria"
              className={
                portalMode
                  ? 'min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 md:px-3 md:py-1.5 flex items-center justify-center gap-1.5 rounded-xl md:rounded-lg md:border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 whitespace-nowrap shrink-0 transition-colors cursor-pointer'
                  : 'hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 whitespace-nowrap shrink-0 transition-colors cursor-pointer'
              }
              title={`Escopo ativo (${permittedCount} módulos)`}
            >
              <ShieldCheck size={portalMode ? 19 : 14} className="text-indigo-600 dark:text-indigo-400 md:w-3.5 md:h-3.5" />
              <span className="hidden md:inline">Escopo ({permittedCount} módulos)</span>
            </button>

            {activeConversation && (
              <button
                type="button"
                onClick={handleStartNewConversation}
                aria-label="Nova conversa"
                className={
                  portalMode
                    ? 'min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 sm:px-3 sm:py-1.5 inline-flex items-center justify-center gap-1.5 rounded-xl sm:rounded-lg bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-500 text-white text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer'
                    : 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-500 text-white text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer'
                }
              >
                <Plus size={portalMode ? 18 : 14} className="sm:w-3.5 sm:h-3.5" />
                <span className={portalMode ? 'hidden sm:inline' : ''}>Nova</span>
              </button>
            )}
          </div>
        </header>

        {/* Área de Mensagens ou Tela Inicial */}
        <div
          className={`flex-1 overflow-y-auto overflow-x-hidden ${
            portalMode ? 'px-3 sm:px-6 lg:px-10 py-4 sm:py-6' : 'px-4 sm:px-6 lg:px-10 py-6'
          }`}
        >
          {!activeConversation ? (
            <div className={`max-w-4xl mx-auto ${portalMode ? 'py-1 sm:py-6 space-y-5 sm:space-y-8' : 'py-4 sm:py-8 space-y-8'}`}>
              {/* Boas-vindas executivas */}
              <div className="space-y-1.5 sm:space-y-2">
                <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                  Assistente Analítico e Operacional · {churchName}
                </p>
                <h1 className={`${portalMode ? 'text-xl sm:text-3xl' : 'text-2xl sm:text-3xl'} font-bold tracking-tight text-slate-900 dark:text-white text-balance`}>
                  Olá, {firstName}. O que você deseja analisar hoje?
                </h1>
                <p className={`${portalMode ? 'text-[13px] sm:text-sm' : 'text-sm'} text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed`}>
                  Pergunte em linguagem natural sobre Ministérios (EBD e Estudos EBD, Missões, Família, Louvor, Kids e Mídia), Escalas, Agendas, Boletim, E-mail, Financeiro, Membros e todos os demais módulos do sistema — com dashboards, gráficos e exportação em PDF ou Excel respeitando integralmente suas permissões.
                </p>
              </div>

              {/* Insights Proativos em Destaque (quando existirem) */}
              {proactiveInsights.length > 0 && (
                <section className="space-y-2.5 sm:space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Recomendações e alertas detectados
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        setSidebarVisible(true);
                        setSidebarTab('insights');
                      }}
                      className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer shrink-0"
                    >
                      Ver todos ({proactiveInsights.length})
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 sm:gap-3">
                    {proactiveInsights.slice(0, 3).map((ins, idx) => {
                      const meta = renderSeverityMeta(ins.severity);
                      const IconComp = meta.icon;
                      return (
                        <button
                          key={ins.id || idx}
                          type="button"
                          onClick={() =>
                            handleSendMessage(ins.suggestedPrompt || `Faça uma análise detalhada sobre: ${ins.title}`)
                          }
                          className="group text-left p-3.5 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 hover:bg-white dark:hover:bg-slate-900 hover:border-indigo-300 dark:hover:border-indigo-700 active:scale-[0.99] transition-all cursor-pointer flex flex-col justify-between gap-2"
                        >
                          <div className="space-y-1">
                            <div className={`flex items-center gap-1.5 text-[11px] font-semibold ${meta.color}`}>
                              <IconComp size={13} />
                              <span>{meta.label}</span>
                            </div>
                            <p className="text-xs font-semibold text-slate-900 dark:text-white leading-snug">
                              {ins.title}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2">
                              {ins.detail}
                            </p>
                          </div>
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-400 group-hover:translate-x-0.5 transition-transform">
                            Analisar agora <ArrowRight size={12} />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Grade de Sugestões Contextuais */}
              <section className="space-y-2.5 sm:space-y-3">
                <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Consultas e dashboards sugeridos
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                  {starterPrompts.map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSendMessage(item.prompt)}
                      className="group text-left p-3.5 sm:p-4 min-h-[60px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50/70 dark:hover:bg-slate-900 active:scale-[0.99] transition-all cursor-pointer flex items-start justify-between gap-3"
                    >
                      <div className="space-y-0.5 sm:space-y-1 min-w-0">
                        <p className="text-[13px] sm:text-sm font-semibold text-slate-900 dark:text-white">
                          {item.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          {item.subtitle}
                        </p>
                      </div>
                      <ArrowUpRight
                        size={16}
                        className="text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 shrink-0 mt-0.5 transition-colors"
                      />
                    </button>
                  ))}
                </div>
              </section>
            </div>
          ) : (
            <div className={`max-w-4xl mx-auto ${portalMode ? 'space-y-5 pb-2' : 'space-y-6 pb-4'}`}>
              {activeConversation.messages.map((msg, mIdx) => {
                if (msg.role === 'user') {
                  return (
                    <div key={msg.id} className="flex justify-end">
                      <div
                        className={`${
                          portalMode ? 'max-w-[88%] sm:max-w-[75%] px-3.5 py-2.5' : 'max-w-[85%] sm:max-w-[75%] px-4 py-3'
                        } rounded-2xl rounded-tr-sm bg-slate-900 dark:bg-indigo-600 text-white`}
                      >
                        <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{msg.content}</p>
                        <p className="text-[10px] text-slate-300 dark:text-indigo-200 mt-1 text-right tabular-nums">
                          {new Date(msg.timestamp).toLocaleTimeString('pt-BR', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                    </div>
                  );
                }

                const payload: GippIaAgentPayload | undefined = msg.structured;
                const questionForExport = getPreviousUserQuestion(activeConversation.messages, mIdx);
                const hasExportableContent = Boolean(
                  payload && (payload.kpis.length > 0 || payload.charts.length > 0 || payload.table || payload.answerMarkdown)
                );

                return (
                  <div
                    key={msg.id}
                    className={portalMode ? 'flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-3.5' : 'flex items-start gap-3.5'}
                  >
                    {/* Cabeçalho compacto no celular (evita desperdiçar largura lateral em telas de 375px) */}
                    {portalMode && (
                      <div className="flex sm:hidden items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-md bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200/70 dark:border-indigo-800/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                            <Bot size={13} />
                          </div>
                          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            GIPP IA
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                          {new Date(msg.timestamp).toLocaleTimeString('pt-BR', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    )}

                    <div
                      className={`${
                        portalMode ? 'hidden sm:flex' : 'flex'
                      } w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200/70 dark:border-indigo-800/70 text-indigo-600 dark:text-indigo-400 items-center justify-center shrink-0 mt-0.5`}
                    >
                      <Bot size={16} />
                    </div>

                    <div className="flex-1 min-w-0 space-y-3.5 sm:space-y-4">
                      {msg.error ? (
                        <div className="p-3.5 sm:p-4 rounded-xl border border-rose-200 dark:border-rose-900/70 bg-rose-50/70 dark:bg-rose-950/30 text-sm text-rose-800 dark:text-rose-300 flex items-start gap-2.5">
                          <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                          <div className="space-y-2 flex-1 min-w-0">
                            <p className="font-semibold">Não foi possível concluir a consulta</p>
                            <p className="text-xs leading-relaxed break-words">{msg.error}</p>
                            {(msg.error.includes('403') || msg.error.toLowerCase().includes('permissão negada')) && (
                              <p className="text-xs text-rose-700/90 dark:text-rose-300/90 leading-relaxed">
                                Verifique ou selecione uma chave ativa em <strong>Settings &gt; Secrets</strong> (no AI Studio) ou em <strong>Environment Variables</strong> (na Vercel) com a <strong>Generative Language API</strong> habilitada.
                              </p>
                            )}
                            <button
                              type="button"
                              disabled={isThinking}
                              onClick={() => handleSendMessage(questionForExport)}
                              className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100/60 dark:hover:bg-rose-950/60 transition-colors cursor-pointer disabled:opacity-50"
                            >
                              Tentar novamente
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          {/* Etapas do Agente */}
                          {payload && (
                            <AgentReasoningAccordion
                              steps={payload.planSteps}
                              modulesConsulted={payload.modulesConsulted}
                            />
                          )}

                          {/* KPIs Dinâmicos */}
                          {payload && payload.kpis.length > 0 && (
                            <div className={`grid grid-cols-2 lg:grid-cols-4 ${portalMode ? 'gap-2 sm:gap-3' : 'gap-3'}`}>
                              {payload.kpis.map((kpi, kIdx) => (
                                <div
                                  key={kIdx}
                                  className={`${portalMode ? 'p-3 sm:p-3.5' : 'p-3.5'} rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/70 min-w-0`}
                                >
                                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                                    {kpi.label}
                                  </p>
                                  <p className={`${portalMode ? 'text-base sm:text-lg' : 'text-lg'} font-bold text-slate-900 dark:text-white mt-1 tabular-nums truncate`}>
                                    {kpi.value}
                                  </p>
                                  {(kpi.delta || kpi.subtitle) && (
                                    <div className="flex items-center gap-1 mt-1 text-[11px]">
                                      {kpi.trend === 'up' && (
                                        <TrendingUp size={12} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                                      )}
                                      {kpi.trend === 'down' && (
                                        <TrendingDown size={12} className="text-rose-600 dark:text-rose-400 shrink-0" />
                                      )}
                                      <span
                                        className={`truncate ${
                                          kpi.trend === 'up'
                                            ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                                            : kpi.trend === 'down'
                                              ? 'text-rose-700 dark:text-rose-400 font-medium'
                                              : 'text-slate-500 dark:text-slate-400'
                                        }`}
                                      >
                                        {kpi.delta || kpi.subtitle}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Resposta Textual em Markdown Seguro */}
                          <div className="max-w-none break-words">
                            <SafeMarkdownContent content={msg.content} />
                          </div>

                          {/* Gráficos Dinâmicos */}
                          {payload && payload.charts.length > 0 && (
                            <div
                              className={`grid grid-cols-1 ${
                                payload.charts.length >= 2 ? 'xl:grid-cols-2' : ''
                              } gap-3 sm:gap-4`}
                            >
                              {payload.charts.map((chart, cIdx) => (
                                <DynamicChartCard key={cIdx} chart={chart} compactMobile={portalMode} />
                              ))}
                            </div>
                          )}

                          {/* Tabela Analítica */}
                          {payload?.table && <DynamicTableCard table={payload.table} compactMobile={portalMode} />}

                          {/* Insights da Resposta */}
                          {payload && payload.insights.length > 0 && (
                            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 divide-y divide-slate-200/70 dark:divide-slate-800">
                              {payload.insights.map((ins, iIdx) => {
                                const meta = renderSeverityMeta(ins.severity);
                                const IconComp = meta.icon;
                                const safeTarget = resolveNavigationTarget(ins.moduleTarget);
                                return (
                                  <div key={iIdx} className="p-3 sm:p-3.5 flex items-start justify-between gap-3">
                                    <div className="space-y-0.5 min-w-0">
                                      <div className={`flex items-center gap-1.5 text-[11px] font-semibold ${meta.color}`}>
                                        <IconComp size={12} />
                                        <span>{meta.label}</span>
                                      </div>
                                      <p className="text-xs font-semibold text-slate-900 dark:text-white">
                                        {ins.title}
                                      </p>
                                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                                        {ins.detail}
                                      </p>
                                    </div>
                                    {safeTarget && typeof setView === 'function' && (
                                      <button
                                        type="button"
                                        onClick={() => setView(safeTarget)}
                                        className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer py-1"
                                      >
                                        Abrir
                                      </button>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* Barra de Exportação & Ações */}
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {hasExportableContent && payload && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      exportGippIaToPdf({
                                        title: payload.table?.title || questionForExport,
                                        churchName,
                                        userName,
                                        question: questionForExport,
                                        payload,
                                      });
                                      addToast('Relatório PDF exportado com sucesso.', 'success');
                                    }}
                                    className={`inline-flex items-center gap-1.5 ${
                                      portalMode ? 'min-h-[38px] px-3' : 'px-2.5 py-1.5'
                                    } rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 whitespace-nowrap transition-colors cursor-pointer`}
                                  >
                                    <FileText size={13} className="text-rose-600 dark:text-rose-400" />
                                    {portalMode ? 'PDF' : 'Exportar PDF'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      exportGippIaToExcel({
                                        title: payload.table?.title || questionForExport,
                                        churchName,
                                        userName,
                                        question: questionForExport,
                                        payload,
                                      });
                                      addToast('Planilha Excel (.xlsx) exportada com sucesso.', 'success');
                                    }}
                                    className={`inline-flex items-center gap-1.5 ${
                                      portalMode ? 'min-h-[38px] px-3' : 'px-2.5 py-1.5'
                                    } rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 whitespace-nowrap transition-colors cursor-pointer`}
                                  >
                                    <FileSpreadsheet size={13} className="text-emerald-600 dark:text-emerald-400" />
                                    {portalMode ? 'Excel' : 'Exportar Excel'}
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => handleCopyMessage(msg.id, msg.content)}
                                className={`inline-flex items-center gap-1.5 ${
                                  portalMode ? 'min-h-[38px] px-3' : 'px-2.5 py-1.5'
                                } rounded-lg text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap transition-colors cursor-pointer`}
                              >
                                {copiedMsgId === msg.id ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                                {copiedMsgId === msg.id ? 'Copiado' : 'Copiar'}
                              </button>
                            </div>

                            <span className={`${portalMode ? 'hidden sm:inline' : 'inline'} text-[11px] text-slate-400 dark:text-slate-500 tabular-nums`}>
                              {new Date(msg.timestamp).toLocaleTimeString('pt-BR', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>

                          {/* Rodapé de Consumo de Tokens e Valor da Resposta */}
                          {payload?.usage && (
                            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 pt-2 border-t border-dashed border-slate-200/80 dark:border-slate-800/80 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                <span className="font-sans font-semibold text-slate-700 dark:text-slate-300">
                                  Consumo:
                                </span>
                                <span>
                                  {payload.usage.totalTokens.toLocaleString('pt-BR')} tokens
                                </span>
                                <span className="text-slate-300 dark:text-slate-700">·</span>
                                <span>
                                  Entrada {payload.usage.promptTokens.toLocaleString('pt-BR')}
                                </span>
                                <span className="text-slate-300 dark:text-slate-700">·</span>
                                <span>
                                  Saída {payload.usage.outputTokens.toLocaleString('pt-BR')}
                                </span>
                                {!payload.usage.isExact && (
                                  <span className="font-sans text-[10px] text-slate-400 dark:text-slate-500">
                                    (estimado)
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                <span className="font-sans font-semibold text-emerald-700 dark:text-emerald-400">
                                  Valor: {formatTokenCostBrl(payload.usage.costBrl)}
                                </span>
                                <span className="text-slate-400 dark:text-slate-500">
                                  ({formatTokenCostUsd(payload.usage.costUsd)})
                                </span>
                                <span className="text-slate-300 dark:text-slate-700">·</span>
                                <span className="text-slate-400 dark:text-slate-500">
                                  {payload.usage.model}
                                </span>
                              </div>
                            </div>
                          )}

                          {/* Perguntas Complementares (Contexto Contínuo) */}
                          {payload &&
                            payload.followUpSuggestions.length > 0 &&
                            mIdx === activeConversation.messages.length - 1 && (
                              <div className="pt-1 space-y-2">
                                <p className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                                  Continuar análise
                                </p>
                                <div className={portalMode ? 'flex flex-col sm:flex-row sm:flex-wrap gap-2' : 'flex flex-wrap gap-2'}>
                                  {payload.followUpSuggestions.map((sugg, sIdx) => (
                                    <button
                                      key={sIdx}
                                      type="button"
                                      disabled={isThinking}
                                      onClick={() => handleSendMessage(sugg)}
                                      className={`${
                                        portalMode ? 'w-full sm:w-auto min-h-[42px] px-3.5 py-2' : 'px-3 py-1.5'
                                      } text-left rounded-xl sm:rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 hover:border-indigo-300 dark:hover:border-indigo-700 hover:text-indigo-700 dark:hover:text-indigo-300 text-xs text-slate-700 dark:text-slate-300 transition-colors cursor-pointer disabled:opacity-50`}
                                    >
                                      {sugg}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Estado de carregamento do Agente */}
              {isThinking && (
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200/70 dark:border-indigo-800/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                    <Loader2 size={16} className="animate-spin" />
                  </div>
                  <div className="flex-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60 p-3.5 sm:p-4 space-y-2">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">
                      {AGENT_LOADING_STAGES[loadingStageIdx]}
                    </p>
                    <div className="space-y-1.5">
                      <div className="h-2.5 w-3/4 rounded bg-slate-200/80 dark:bg-slate-800 animate-pulse" />
                      <div className="h-2.5 w-1/2 rounded bg-slate-200/60 dark:bg-slate-800/70 animate-pulse" />
                    </div>
                  </div>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>
          )}
        </div>

        {/* ================================================================ */}
        {/* COMPOSITOR DE MENSAGENS (ADAPTADO PARA ZONA DO POLEGAR NO CELULAR) */}
        {/* ================================================================ */}
        <div
          className={`${
            portalMode
              ? 'px-3 sm:px-6 lg:px-10 py-2.5 sm:py-3.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]'
              : 'px-4 sm:px-6 lg:px-10 py-3.5'
          } border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shrink-0`}
        >
          <div className="max-w-4xl mx-auto">
            <div
              className={`flex items-end gap-2 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 ${
                portalMode ? 'pl-3.5 pr-1.5 py-1.5 sm:px-3.5 sm:py-2.5' : 'px-3.5 py-2.5'
              } transition-all`}
            >
              <textarea
                ref={textareaRef}
                rows={1}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={isThinking}
                placeholder={
                  portalMode
                    ? 'Pergunte sobre escalas, agenda, boletim, Estudos EBD, e-mails ou peça um dashboard...'
                    : 'Pergunte sobre Ministérios, Escalas, Agendas, Boletim, Estudos EBD, E-mail, Financeiro ou peça um dashboard...'
                }
                className={`flex-1 bg-transparent resize-none ${
                  portalMode ? 'text-base sm:text-sm py-2 sm:py-1' : 'text-sm py-1'
                } text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none max-h-32 sm:max-h-36 leading-relaxed`}
              />
              <button
                type="button"
                onClick={() => handleSendMessage()}
                disabled={!inputText.trim() || isThinking}
                aria-label="Enviar mensagem"
                className={`inline-flex items-center justify-center gap-1.5 ${
                  portalMode ? 'min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 sm:px-4 sm:py-2' : 'px-4 py-2'
                } rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer`}
              >
                {isThinking ? <Loader2 size={16} className="animate-spin sm:w-3.5 sm:h-3.5" /> : <Send size={16} className="sm:w-3.5 sm:h-3.5" />}
                <span className="hidden sm:inline">Enviar</span>
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 mt-1.5 sm:mt-2 px-1 text-[11px] text-slate-400 dark:text-slate-500">
              <span className="truncate">
                {portalMode
                  ? `Escopo: ${permittedCount}/${modulePermissions.length} módulos`
                  : `Escopo ativo: ${permittedCount} de ${modulePermissions.length} módulos · Contexto conversacional habilitado`}
              </span>
              {conversationUsage.totalTokens > 0 ? (
                <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {portalMode ? '' : 'Conversa: '}
                  {conversationUsage.totalTokens.toLocaleString('pt-BR')} tok ·{' '}
                  <strong className="font-semibold text-emerald-700 dark:text-emerald-400">
                    {formatTokenCostBrl(conversationUsage.costBrl)}
                  </strong>{' '}
                  <span className={portalMode ? 'hidden sm:inline' : ''}>
                    ({formatTokenCostUsd(conversationUsage.costUsd)})
                  </span>
                </span>
              ) : (
                <span className={portalMode ? 'hidden sm:inline' : ''}>
                  Enter para enviar · Shift+Enter para nova linha
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ================================================================ */}
      {/* DRAWER / BOTTOM SHEET: PERMISSÕES DE ACESSO & AUDITORIA           */}
      {/* ================================================================ */}
      {showGovernanceDrawer && (
        <div
          className={`fixed inset-0 z-[100] flex ${
            portalMode ? 'items-end md:items-stretch md:justify-end' : 'justify-end'
          } bg-slate-950/50 backdrop-blur-[1px]`}
          onClick={() => setShowGovernanceDrawer(false)}
        >
          <div
            className={
              portalMode
                ? 'w-full md:max-w-md max-h-[88dvh] md:max-h-full md:h-full rounded-t-3xl md:rounded-none bg-white dark:bg-slate-950 border-t md:border-t-0 md:border-l border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden pb-[env(safe-area-inset-bottom,0px)]'
                : 'w-full max-w-md h-full bg-white dark:bg-slate-950 border-l border-slate-200 dark:border-slate-800 flex flex-col'
            }
            onClick={(e) => e.stopPropagation()}
          >
            {portalMode && (
              <div className="md:hidden pt-2.5 flex justify-center shrink-0">
                <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
              </div>
            )}
            <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  Permissões e Auditoria · GIPP IA
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                  Perfil: {userName} ({user?.funcao_administrativa && user.funcao_administrativa !== 'NENHUMA' ? user.funcao_administrativa : user?.nivel || user?.cargo || 'Membro'})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGovernanceDrawer(false)}
                aria-label="Fechar permissões e auditoria"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-6">
              {/* Controle de Permissões */}
              <section className="space-y-2.5">
                <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Módulos integrados ao seu perfil ({permittedCount}/{modulePermissions.length} liberados)
                </h4>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                  {modulePermissions.map((mod) => {
                    const safeTarget = resolveNavigationTarget(mod.targetView);
                    return (
                      <div
                        key={mod.id}
                        className="px-3.5 py-2.5 flex items-center justify-between gap-3 bg-white dark:bg-slate-900/40"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                            {mod.label}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                            {mod.allowed
                              ? `Autorizado · ${mod.recordCount.toLocaleString('pt-BR')} registros`
                              : 'Restrito pelo controle de permissões'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {mod.allowed ? (
                            <>
                              <CheckCircle2 size={14} className="text-emerald-600 dark:text-emerald-400" />
                              {safeTarget && typeof setView === 'function' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setShowGovernanceDrawer(false);
                                    setView(safeTarget);
                                  }}
                                  className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer py-1"
                                >
                                  Abrir
                                </button>
                              )}
                            </>
                          ) : (
                            <Lock size={14} className="text-slate-400" />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Trilha de Auditoria das Consultas */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <History size={13} />
                    Log de auditoria de consultas ({auditEntries.length})
                  </h4>
                  {auditEntries.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const wb = XLSX.utils.book_new();
                        const aoa = [
                          [
                            'Data/Hora',
                            'Usuário',
                            'Pergunta',
                            'Módulos Consultados',
                            'Dashboard',
                            'Tabela',
                            'Tokens Entrada',
                            'Tokens Saída',
                            'Total Tokens',
                            'Valor (R$)',
                            'Valor (US$)',
                            'Modelo',
                          ],
                          ...auditEntries.map((e) => [
                            new Date(e.timestamp).toLocaleString('pt-BR'),
                            e.userName,
                            e.question,
                            e.modulesConsulted.join(', '),
                            e.hasDashboard ? 'Sim' : 'Não',
                            e.hasTable ? 'Sim' : 'Não',
                            e.promptTokens ?? 0,
                            e.outputTokens ?? 0,
                            e.totalTokens ?? 0,
                            e.costBrl !== undefined ? formatTokenCostBrl(e.costBrl) : '-',
                            e.costUsd !== undefined ? formatTokenCostUsd(e.costUsd) : '-',
                            e.model || '-',
                          ]),
                        ];
                        XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), 'Auditoria GIPP IA');
                        XLSX.writeFile(wb, `auditoria_gipp_ia_${new Date().toISOString().slice(0, 10)}.xlsx`);
                        addToast('Auditoria de consultas exportada.', 'success');
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      <Download size={12} /> Exportar
                    </button>
                  )}
                </div>

                {auditEntries.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center rounded-xl border border-slate-200 dark:border-slate-800">
                    Nenhuma consulta registrada nesta sessão ainda.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {auditEntries.slice(0, 20).map((entry) => (
                      <div
                        key={entry.id}
                        className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 space-y-1"
                      >
                        <p className="text-xs font-medium text-slate-900 dark:text-white line-clamp-2">
                          {entry.question}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {new Date(entry.timestamp).toLocaleString('pt-BR')} · {entry.userName}
                        </p>
                        {entry.modulesConsulted.length > 0 && (
                          <p className="text-[11px] text-slate-400 dark:text-slate-500">
                            Fontes: {entry.modulesConsulted.join(', ')}
                          </p>
                        )}
                        {typeof entry.totalTokens === 'number' && entry.totalTokens > 0 && (
                          <p className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 pt-0.5">
                            {entry.totalTokens.toLocaleString('pt-BR')} tokens ·{' '}
                            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                              {formatTokenCostBrl(entry.costBrl || 0)}
                            </span>{' '}
                            ({formatTokenCostUsd(entry.costUsd || 0)})
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ModuleGippIA;
