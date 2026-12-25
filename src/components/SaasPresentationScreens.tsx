import React, { useRef } from 'react';
import {
  Upload,
  RotateCcw,
  Users,
  DollarSign,
  Landmark,
  MapPin,
  Navigation,
  QrCode,
  ShieldCheck,
  CheckCircle2,
  Baby,
  BookOpen,
  GraduationCap,
  Sparkles,
  FileText,
  Smartphone,
  Music,
  Truck,
  ShoppingBag,
  Globe,
  Building2,
  Award,
  Calendar,
  Mail,
  Lock,
  Database,
  TrendingUp,
  UserPlus,
  Wallet
} from 'lucide-react';

export interface LivePresentationStats {
  membros: number;
  congregacoes: number;
  departamentos: number;
  celulas: number;
  modulosTotais: number;
}

export interface OfficialScreenFrameProps {
  screenKey: string;
  windowTitle: string;
  customImage?: string;
  canEdit?: boolean;
  onUploadCustom?: (key: string, dataUrl: string) => void;
  onResetCustom?: (key: string) => void;
  children: React.ReactNode;
}

export const OfficialScreenFrame: React.FC<OfficialScreenFrameProps> = ({
  screenKey,
  windowTitle,
  customImage,
  canEdit,
  onUploadCustom,
  onResetCustom,
  children
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onUploadCustom) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        onUploadCustom(screenKey, reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="relative h-full w-full flex flex-col bg-white rounded-xl border border-slate-200/90 overflow-hidden shadow-lg shadow-slate-900/5">
      <div className="h-9 px-3.5 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between shrink-0 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
            <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
            <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
          </div>
          <span className="text-[11px] font-medium text-slate-500 truncate ml-1">
            {windowTitle}
          </span>
        </div>

        {canEdit && (
          <div className="flex items-center gap-1.5 shrink-0">
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              onChange={handleFile}
              className="hidden"
            />
            {customImage && onResetCustom && (
              <button
                type="button"
                onClick={() => onResetCustom(screenKey)}
                className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="Restaurar visualização oficial padrão"
              >
                <RotateCcw size={11} />
                Padrão
              </button>
            )}
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium text-slate-600 hover:text-indigo-700 bg-white border border-slate-200 rounded hover:border-indigo-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Substituir por captura real da tela"
            >
              <Upload size={11} />
              Trocar Print
            </button>
          </div>
        )}
      </div>

      <div className="flex-1 min-h-0 overflow-hidden bg-slate-50/70 relative">
        {customImage ? (
          <img
            src={customImage}
            alt={windowTitle}
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain bg-slate-950"
          />
        ) : (
          children
        )}
      </div>
    </div>
  );
};

/* ---------- 05. DASHBOARD EXECUTIVO & BI ---------- */
export const ScreenDashboardExecutivo: React.FC<{
  systemName: string;
  stats: LivePresentationStats;
}> = ({ systemName, stats }) => {
  const membersDisplay = stats.membros > 0 ? stats.membros : 648;
  const branchesDisplay = stats.congregacoes > 0 ? stats.congregacoes : 6;
  const deptsDisplay = stats.departamentos > 0 ? stats.departamentos : 14;
  const cellsDisplay = stats.celulas > 0 ? stats.celulas : 18;

  return (
    <div className="h-full p-4 flex flex-col gap-3 text-slate-800 bg-slate-50/80">
      <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
        <div>
          <p className="text-[11px] text-slate-500 font-medium">{systemName} · Painel Principal</p>
          <p className="text-sm font-bold text-slate-900">Visão Geral Executiva em Tempo Real</p>
        </div>
        <span className="text-[11px] font-medium text-indigo-700">Competência Atual</span>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {[
          { label: 'Membros Ativos', val: String(membersDisplay), note: '+12 no mês' },
          { label: 'Congregações', val: String(branchesDisplay), note: 'Sede + Filiais' },
          { label: 'Departamentos', val: String(deptsDisplay), note: 'Ativos' },
          { label: 'Células', val: String(cellsDisplay), note: 'Em rede' }
        ].map((k) => (
          <div key={k.label} className="bg-white border border-slate-200 rounded-lg p-2.5">
            <p className="text-[10px] text-slate-500 truncate">{k.label}</p>
            <p className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">{k.val}</p>
            <p className="text-[10px] text-emerald-700 font-medium mt-0.5">{k.note}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-12 gap-2.5 flex-1 min-h-0">
        <div className="col-span-7 bg-white border border-slate-200 rounded-lg p-3 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold text-slate-800">Evolução de Entradas vs. Saídas</p>
            <span className="text-[10px] text-slate-500">Últimos 6 meses</span>
          </div>
          <div className="flex items-end gap-2 h-28 pt-2 px-1">
            {[
              { m: 'Jul', e: 66, s: 44 },
              { m: 'Ago', e: 74, s: 48 },
              { m: 'Set', e: 71, s: 42 },
              { m: 'Out', e: 82, s: 51 },
              { m: 'Nov', e: 88, s: 53 },
              { m: 'Dez', e: 96, s: 56 }
            ].map((bar) => (
              <div key={bar.m} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                <div className="w-full flex items-end justify-center gap-1 flex-1">
                  <div className="w-2.5 bg-indigo-600 rounded-t" style={{ height: `${bar.e}%` }} />
                  <div className="w-2.5 bg-slate-300 rounded-t" style={{ height: `${bar.s}%` }} />
                </div>
                <span className="text-[9px] text-slate-500">{bar.m}</span>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-100">
            <span>Entradas · Azul Índigo</span>
            <span>Saídas · Cinza Neutro</span>
          </div>
        </div>

        <div className="col-span-5 bg-white border border-slate-200 rounded-lg p-3 flex flex-col justify-between">
          <p className="text-[11px] font-semibold text-slate-800">Alertas Pastorais do Dia</p>
          <div className="space-y-2 text-[10.5px]">
            <div className="pb-1.5 border-b border-slate-100">
              <p className="font-semibold text-slate-800">4 Aniversariantes Hoje</p>
              <p className="text-slate-500">Envio de mensagem em 1 clique</p>
            </div>
            <div className="pb-1.5 border-b border-slate-100">
              <p className="font-semibold text-slate-800">7 Visitantes Aguardando Contato</p>
              <p className="text-slate-500">Culto de Domingo · Sede</p>
            </div>
            <div>
              <p className="font-semibold text-emerald-700">Caixa & PIX 100% Conciliados</p>
              <p className="text-slate-500">Nenhuma pendência bancária</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------- 06. SECRETARIA INTEGRADA & ROL DE MEMBROS ---------- */
export const ScreenSecretariaMembros: React.FC<{ stats: LivePresentationStats }> = ({ stats }) => (
  <div className="h-full p-4 flex flex-col gap-3 bg-slate-50/80 text-slate-800">
    <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
      <div className="flex items-center gap-2">
        <Users size={15} className="text-indigo-700" />
        <p className="text-xs font-bold text-slate-900">Secretaria Integrada · Rol Geral de Membros</p>
      </div>
      <span className="text-[11px] text-slate-500 tabular-nums">
        {stats.membros > 0 ? stats.membros : 648} fichas ativas
      </span>
    </div>

    <div className="bg-white border border-slate-200 rounded-lg p-3 grid grid-cols-12 gap-3 items-center">
      <div className="col-span-3 flex flex-col items-center text-center border-r border-slate-100 pr-2">
        <div className="w-12 h-12 rounded-xl bg-slate-900 text-white flex items-center justify-center text-sm font-bold">
          RM
        </div>
        <p className="text-[11px] font-bold text-slate-900 mt-1.5 leading-tight">Ricardo Mendes</p>
        <p className="text-[10px] text-indigo-700 font-medium">Presbítero · Sede</p>
      </div>
      <div className="col-span-9 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[10.5px]">
        <div>
          <span className="text-slate-400 block text-[9.5px]">Batismo nas Águas</span>
          <span className="font-semibold text-slate-800 tabular-nums">14/05/2016 · Admissão</span>
        </div>
        <div>
          <span className="text-slate-400 block text-[9.5px]">Consagração Ministerial</span>
          <span className="font-semibold text-slate-800 tabular-nums">22/11/2021 · Convenção</span>
        </div>
        <div>
          <span className="text-slate-400 block text-[9.5px]">Núcleo Familiar</span>
          <span className="font-semibold text-slate-800">Casado · 2 filhos vinculados</span>
        </div>
        <div>
          <span className="text-slate-400 block text-[9.5px]">Situação Cadastral</span>
          <span className="font-semibold text-emerald-700">Em Comunhão · Atualizado</span>
        </div>
      </div>
    </div>

    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden flex-1">
      <div className="grid grid-cols-12 px-3 py-1.5 bg-slate-100 text-[10px] font-semibold text-slate-600 border-b border-slate-200">
        <span className="col-span-4">Membro</span>
        <span className="col-span-3">Cargo / Ministério</span>
        <span className="col-span-3">Congregação</span>
        <span className="col-span-2 text-right">Status</span>
      </div>
      <div className="divide-y divide-slate-100 text-[11px]">
        {[
          { n: 'Ana Paula Ferreira', c: 'Professora EBD', f: 'Templo Sede', s: 'Ativo' },
          { n: 'Carlos Eduardo Lima', c: 'Diácono · Louvor', f: 'Filial Zona Sul', s: 'Ativo' },
          { n: 'Fernanda Costa Silva', c: 'Líder Salinha Kids', f: 'Templo Sede', s: 'Ativo' },
          { n: 'Marcos Vinícius Rocha', c: 'Membro · Célula 04', f: 'Filial Centro', s: 'Transferido' }
        ].map((row) => (
          <div key={row.n} className="grid grid-cols-12 px-3 py-2 items-center">
            <span className="col-span-4 font-semibold text-slate-900 truncate">{row.n}</span>
            <span className="col-span-3 text-slate-600 truncate">{row.c}</span>
            <span className="col-span-3 text-slate-500 truncate">{row.f}</span>
            <span
              className={`col-span-2 text-right font-semibold ${
                row.s === 'Ativo' ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {row.s}
            </span>
          </div>
        ))}
      </div>
    </div>
  </div>
);

/* ---------- 07. CARTEIRINHAS PVC, CERTIFICADOS & LIVRO DE ATAS ---------- */
export const ScreenCarteirinhasCertificados: React.FC<{ systemName: string }> = ({ systemName }) => (
  <div className="h-full p-4 flex flex-col gap-3 bg-slate-50/80 text-slate-800">
    <div className="grid grid-cols-12 gap-3 flex-1 min-h-0">
      {/* Estúdio Carteirinha PVC */}
      <div className="col-span-7 flex flex-col gap-2.5">
        <div className="bg-slate-900 text-white rounded-xl p-4 flex flex-col justify-between flex-1 border border-slate-800">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <div>
              <p className="text-[10px] text-indigo-300 font-semibold">Credencial Oficial · PVC / Digital</p>
              <p className="text-xs font-bold">{systemName} · Igreja Sede</p>
            </div>
            <QrCode size={28} className="text-white/90" />
          </div>
          <div className="flex items-center gap-3 my-2">
            <div className="w-12 h-14 rounded-lg bg-slate-800 border border-white/15 flex items-center justify-center text-xs font-bold text-indigo-200">
              FOTO
            </div>
            <div className="space-y-0.5 min-w-0">
              <p className="text-xs font-bold text-white truncate">Pr. João Batista Oliveira</p>
              <p className="text-[10px] text-slate-300">Cargo: Pastor Auxiliar</p>
              <p className="text-[10px] text-slate-400 font-mono tabular-nums">Rol #00412 · Validade 12/2027</p>
            </div>
          </div>
          <div className="flex items-center justify-between text-[9.5px] text-slate-400 pt-2 border-t border-white/10">
            <span>Autenticação QR Antifraude</span>
            <span className="text-emerald-400 font-semibold">Válida em Tempo Real</span>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg px-3 py-2 flex items-center justify-between text-[11px]">
          <span className="font-semibold text-slate-800">Emissão em Lote (PDF A4 / PVC)</span>
          <span className="text-indigo-700 font-semibold tabular-nums">42 selecionadas</span>
        </div>
      </div>

      {/* Certificados + Livro Digital de Atas */}
      <div className="col-span-5 flex flex-col gap-2.5">
        <div className="bg-white border border-slate-200 rounded-xl p-3 flex-1 flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-amber-700">
            <Award size={14} />
            <p className="text-[11px] font-bold text-slate-900">Estúdio de Certificados</p>
          </div>
          <div className="border border-amber-200/80 bg-amber-50/40 rounded-lg p-2.5 text-center my-1">
            <p className="text-[9.5px] text-amber-800 font-semibold">Certificado de Batismo nas Águas</p>
            <p className="text-xs font-bold text-slate-900 mt-1">Lucas Andrade Martins</p>
            <p className="text-[9.5px] text-slate-500 mt-0.5">Assinatura Pastoral Digital · Cód. #BT-9821</p>
          </div>
          <p className="text-[10px] text-slate-500">Batismo · Casamento · Apresentação · Cursos</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold text-slate-900">Livro Digital de Atas</p>
            <span className="text-[10px] font-mono text-slate-500 tabular-nums">Ata nº 048/2026</span>
          </div>
          <p className="text-[10px] text-slate-600 mt-1 leading-relaxed">
            Assembleia Geral Ordinária · Aprovação de balancete e consagração de obreiros com histórico imutável.
          </p>
        </div>
      </div>
    </div>
  </div>
);

/* ---------- 08. VISITANTES & CRM DE ACOLHIMENTO ---------- */
export const ScreenVisitantesCrm: React.FC = () => (
  <div className="h-full p-4 flex flex-col gap-3 bg-slate-50/80 text-slate-800">
    <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
      <div className="flex items-center gap-2">
        <UserPlus size={15} className="text-indigo-700" />
        <p className="text-xs font-bold text-slate-900">CRM de Visitantes & Acolhimento Pós-Culto</p>
      </div>
      <span className="text-[10.5px] font-semibold text-emerald-700">Integração WhatsApp Ativa</span>
    </div>

    <div className="grid grid-cols-3 gap-2">
      {[
        { stage: '1. Captados no Culto', count: '14', desc: 'Via QR Code no Telão' },
        { stage: '2. Em Contato / Visita', count: '09', desc: 'Equipe de Consolidação' },
        { stage: '3. Integrados / Batismo', count: '06', desc: 'Trilha de Discipulado' }
      ].map((col) => (
        <div key={col.stage} className="bg-white border border-slate-200 rounded-lg p-2.5">
          <p className="text-[10px] font-semibold text-slate-600 truncate">{col.stage}</p>
          <p className="text-xl font-bold text-slate-900 tabular-nums mt-0.5">{col.count}</p>
          <p className="text-[10px] text-slate-500">{col.desc}</p>
        </div>
      ))}
    </div>

    <div className="grid grid-cols-12 gap-2.5 flex-1 min-h-0">
      <div className="col-span-8 bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
        <div className="px-3 py-1.5 bg-slate-100 border-b border-slate-200 text-[10px] font-semibold text-slate-600">
          Fila Recente de Acolhimento
        </div>
        <div className="divide-y divide-slate-100 text-[10.5px] flex-1">
          {[
            { nome: 'Juliana & Rafael Souza', orig: 'Culto Domingo Noite', resp: 'Dc. Paulo', st: 'Boas-vindas enviada' },
            { nome: 'Mateus Henrique Dias', orig: 'Convite Célula 07', resp: 'Ir. Beatriz', st: 'Visita agendada' },
            { nome: 'Patrícia Gomes Alves', orig: 'QR Code Telão', resp: 'Pb. Ricardo', st: 'Novo convertido' }
          ].map((v) => (
            <div key={v.nome} className="px-3 py-2 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold text-slate-900 truncate">{v.nome}</p>
                <p className="text-[10px] text-slate-500">{v.orig} · Resp.: {v.resp}</p>
              </div>
              <span className="text-[10px] font-semibold text-indigo-700 shrink-0">{v.st}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="col-span-4 bg-slate-900 text-white rounded-lg p-3 flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 bg-white rounded-lg flex items-center justify-center text-slate-900 mb-2">
          <QrCode size={42} />
        </div>
        <p className="text-[11px] font-bold">QR Code no Telão</p>
        <p className="text-[9.5px] text-slate-300 mt-0.5 leading-snug">
          Visitante aponta a câmera e cai direto na secretaria.
        </p>
      </div>
    </div>
  </div>
);

/* ---------- 09. SEDE, CONGREGAÇÕES & MAPA INTELIGENTE ---------- */
export const ScreenCongregacoesMapa: React.FC<{ stats: LivePresentationStats }> = ({ stats }) => (
  <div className="h-full p-4 flex flex-col gap-3 bg-slate-50/80 text-slate-800">
    <div className="flex items-center justify-between border-b border-slate-200 pb-2">
      <div className="flex items-center gap-2">
        <MapPin size={15} className="text-indigo-700" />
        <p className="text-xs font-bold text-slate-900">Sede & Congregações · Google Maps Oficial</p>
      </div>
      <span className="text-[10.5px] text-slate-500 tabular-nums">
        {stats.congregacoes > 0 ? stats.congregacoes : 6} unidades georreferenciadas
      </span>
    </div>

    <div className="grid grid-cols-12 gap-3 flex-1 min-h-0">
      <div className="col-span-7 bg-slate-900 rounded-xl relative overflow-hidden border border-slate-800 p-3 flex flex-col justify-between">
        {/* Grade cartográfica limpa */}
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, #64748b 1px, transparent 1px), linear-gradient(to bottom, #64748b 1px, transparent 1px)',
            backgroundSize: '28px 28px'
          }}
        />
        <div className="relative z-10 flex items-center justify-between text-[10px] text-slate-300">
          <span>Mapa Interativo de Filiais</span>
          <span className="text-emerald-400 font-semibold">GPS em Tempo Real</span>
        </div>

        <div className="relative z-10 my-auto grid grid-cols-2 gap-2">
          <div className="bg-white/95 text-slate-900 rounded-lg p-2 shadow-sm">
            <p className="text-[10px] font-bold flex items-center gap-1 text-indigo-700">
              <MapPin size={11} /> Templo Sede
            </p>
            <p className="text-[9.5px] text-slate-600 mt-0.5">Av. Central, 1450 · Centro</p>
            <p className="text-[9.5px] font-semibold text-emerald-700 mt-0.5">0,8 km · Culto às 19h</p>
          </div>
          <div className="bg-slate-800/95 text-white rounded-lg p-2 border border-white/10">
            <p className="text-[10px] font-bold flex items-center gap-1 text-indigo-300">
              <MapPin size={11} /> Filial Jardim Europa
            </p>
            <p className="text-[9.5px] text-slate-300 mt-0.5">Rua das Palmeiras, 320</p>
            <p className="text-[9.5px] text-slate-400 mt-0.5">2,4 km · Dirigente: Pb. Lucas</p>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-[10px]">
          <span className="px-2 py-1 rounded bg-indigo-600 text-white font-semibold inline-flex items-center gap-1">
            <Navigation size={10} /> Google Maps
          </span>
          <span className="px-2 py-1 rounded bg-white/10 text-white font-medium">Waze</span>
          <span className="px-2 py-1 rounded bg-white/10 text-white font-medium">Uber</span>
        </div>
      </div>

      <div className="col-span-5 bg-white border border-slate-200 rounded-xl p-3 flex flex-col justify-between">
        <p className="text-[11px] font-bold text-slate-900">Gestão Multi-Congregação</p>
        <div className="space-y-2 text-[10.5px]">
          {[
            { u: 'Templo Sede', m: '380 membros', caixa: 'Consolidado' },
            { u: 'Filial Zona Norte', m: '112 membros', caixa: 'Autônomo' },
            { u: 'Filial Jardim Sul', m: '94 membros', caixa: 'Autônomo' },
            { u: 'Ponto de Pregação', m: '62 membros', caixa: 'Vinculado' }
          ].map((c) => (
            <div key={c.u} className="pb-1.5 border-b border-slate-100 last:border-0 last:pb-0">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-800">{c.u}</span>
                <span className="text-[9.5px] text-indigo-700 font-medium">{c.caixa}</span>
              </div>
              <p className="text-[10px] text-slate-500 tabular-nums">{c.m}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  </div>
);

/* ---------- 10. TESOURARIA, LIVRO CAIXA & DRE ---------- */
export const ScreenTesourariaLivroCaixa: React.FC = () => (
  <div className="h-full p-4 flex flex-col gap-3 bg-slate-50/80 text-slate-800">
    <div className="flex items-center justify-between border-b border-slate-200 pb-2">
      <div className="flex items-center gap-2">
        <DollarSign size={15} className="text-emerald-700" />
        <p className="text-xs font-bold text-slate-900">Livro Caixa Consolidado & DRE Gerencial</p>
      </div>
      <span className="text-[10.5px] font-semibold text-slate-500">Fechamento Mensal Auditável</span>
    </div>

    <div className="grid grid-cols-3 gap-2">
      <div className="bg-white border border-slate-200 rounded-lg p-2.5">
        <p className="text-[10px] text-slate-500">Total Entradas (Dízimos + Ofertas)</p>
        <p className="text-base font-bold text-emerald-700 tabular-nums mt-0.5">R$ 48.920,00</p>
      </div>
      <div className="bg-white border border-slate-200 rounded-lg p-2.5">
        <p className="text-[10px] text-slate-500">Total Saídas & Custos Fixos</p>
        <p className="text-base font-bold text-slate-900 tabular-nums mt-0.5">R$ 31.480,00</p>
      </div>
      <div className="bg-slate-900 text-white rounded-lg p-2.5">
        <p className="text-[10px] text-slate-300">Superávit / Saldo em Caixa</p>
        <p className="text-base font-bold text-emerald-400 tabular-nums mt-0.5">R$ 17.440,00</p>
      </div>
    </div>

    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden flex-1">
      <div className="grid grid-cols-12 px-3 py-1.5 bg-slate-100 border-b border-slate-200 text-[10px] font-semibold text-slate-600">
        <span className="col-span-2">Data</span>
        <span className="col-span-5">Descrição / Centro de Custo</span>
        <span className="col-span-2">Comprovante</span>
        <span className="col-span-3 text-right">Valor</span>
      </div>
      <div className="divide-y divide-slate-100 text-[10.5px]">
        {[
          { d: '18/12', desc: 'Dízimos Culto Domingo · Sede', doc: 'PIX Validado', val: '+ R$ 8.450,00', pos: true },
          { d: '19/12', desc: 'Energia Elétrica & Água · Templo', doc: 'NF-e Anexa', val: '- R$ 1.840,00', pos: false },
          { d: '20/12', desc: 'Oferta Missionária Especial', doc: 'Recibo #491', val: '+ R$ 3.200,00', pos: true },
          { d: '21/12', desc: 'Manutenção Som & Projeção', doc: 'Cupom PDF', val: '- R$ 960,00', pos: false }
        ].map((row) => (
          <div key={row.desc} className="grid grid-cols-12 px-3 py-2 items-center">
            <span className="col-span-2 font-mono text-slate-500 tabular-nums">{row.d}</span>
            <span className="col-span-5 font-medium text-slate-900 truncate">{row.desc}</span>
            <span className="col-span-2 text-[10px] text-slate-500">{row.doc}</span>
            <span
              className={`col-span-3 text-right font-mono font-semibold tabular-nums ${
                row.pos ? 'text-emerald-700' : 'text-slate-700'
              }`}
            >
              {row.val}
            </span>
          </div>
        ))}
      </div>
    </div>
  </div>
);

/* ---------- 11. PIX REAL, AUDITORIA & CONCILIAÇÃO OFX ---------- */
export const ScreenPixConciliacaoReal: React.FC = () => (
  <div className="h-full p-4 flex flex-col gap-3 bg-slate-50/80 text-slate-800">
    <div className="flex items-center justify-between border-b border-slate-200 pb-2">
      <div className="flex items-center gap-2">
        <Landmark size={15} className="text-indigo-700" />
        <p className="text-xs font-bold text-slate-900">Conciliação PIX Real & Extrato OFX</p>
      </div>
      <span className="text-[10.5px] font-semibold text-emerald-700">Zero Simulação · Webhook Oficial</span>
    </div>

    <div className="grid grid-cols-2 gap-2.5">
      <div className="bg-white border border-slate-200 rounded-lg p-3">
        <p className="text-[10px] text-slate-500">Validados no Banco (Planilha Oficial)</p>
        <p className="text-lg font-bold text-emerald-700 tabular-nums mt-0.5">R$ 24.680,00</p>
        <p className="text-[10px] text-slate-500 mt-0.5">Comprovados por EndToEndId / OFX</p>
      </div>
      <div className="bg-white border border-amber-200 rounded-lg p-3">
        <p className="text-[10px] text-amber-800 font-medium">Fila de Pendências (Aguardando Banco)</p>
        <p className="text-lg font-bold text-amber-700 tabular-nums mt-0.5">R$ 1.150,00</p>
        <p className="text-[10px] text-slate-500 mt-0.5">Só entra no saldo após confirmação real</p>
      </div>
    </div>

    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden flex-1">
      <div className="grid grid-cols-12 px-3 py-1.5 bg-slate-100 border-b border-slate-200 text-[10px] font-semibold text-slate-600">
        <span className="col-span-4">Pagador / Origem</span>
        <span className="col-span-3">ID Bancário (E2E)</span>
        <span className="col-span-2 text-right">Valor</span>
        <span className="col-span-3 text-right">Auditoria</span>
      </div>
      <div className="divide-y divide-slate-100 text-[10.5px]">
        {[
          { p: 'Dízimo · Portal Membro', id: 'E1823612026...8A', v: 'R$ 450,00', st: 'Validado (Webhook)', ok: true },
          { p: 'Oferta · Extrato OFX', id: 'OFX-341-99214', v: 'R$ 1.200,00', st: 'Conciliado OFX', ok: true },
          { p: 'Lançamento Manual PIX', id: 'Aguardando OFX', v: 'R$ 350,00', st: 'Pendente Banco', ok: false },
          { p: 'Campanha Construção', id: 'E0041696826...4F', v: 'R$ 800,00', st: 'Validado (Webhook)', ok: true }
        ].map((r) => (
          <div key={r.p} className="grid grid-cols-12 px-3 py-2 items-center">
            <span className="col-span-4 font-semibold text-slate-900 truncate">{r.p}</span>
            <span className="col-span-3 font-mono text-[9.5px] text-slate-500 truncate">{r.id}</span>
            <span className="col-span-2 text-right font-mono font-semibold tabular-nums">{r.v}</span>
            <span
              className={`col-span-3 text-right text-[10px] font-semibold ${
                r.ok ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {r.st}
            </span>
          </div>
        ))}
      </div>
    </div>
  </div>
);

/* ---------- 12. CARNÊS, CAMPANHAS & PORTAL DO TESOUREIRO ---------- */
export const ScreenCarnesPortalTesoureiro: React.FC = () => (
  <div className="h-full p-4 flex flex-col gap-3 bg-slate-50/80 text-slate-800">
    <div className="grid grid-cols-12 gap-3 flex-1 min-h-0">
      <div className="col-span-6 bg-white border border-slate-200 rounded-xl p-3.5 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-1.5 text-indigo-700">
            <Wallet size={14} />
            <p className="text-[11px] font-bold text-slate-900">Portal do Tesoureiro · Lote Rápido</p>
          </div>
          <p className="text-[10px] text-slate-500 mt-0.5">Digitação pós-culto com recibo térmico 80mm</p>
        </div>

        <div className="space-y-1.5 my-2 text-[10.5px]">
          {[
            { m: 'Roberto Carlos Silva', t: 'Dízimo · Dinheiro', v: 'R$ 320,00' },
            { m: 'Eliane Santos Moura', t: 'Dízimo · PIX', v: 'R$ 540,00' },
            { m: 'Oferta Alçada Culto', t: 'Oferta · Caixa Sede', v: 'R$ 1.180,00' }
          ].map((i) => (
            <div key={i.m} className="flex items-center justify-between py-1.5 border-b border-slate-100">
              <div>
                <p className="font-semibold text-slate-900">{i.m}</p>
                <p className="text-[9.5px] text-slate-500">{i.t}</p>
              </div>
              <span className="font-mono font-bold text-emerald-700 tabular-nums">{i.v}</span>
            </div>
          ))}
        </div>

        <div className="bg-slate-900 text-white rounded-lg px-3 py-2 flex items-center justify-between text-[10.5px]">
          <span>Fechar Caixa com Dupla Senha</span>
          <span className="font-mono font-bold tabular-nums">R$ 2.040,00</span>
        </div>
      </div>

      <div className="col-span-6 bg-white border border-slate-200 rounded-xl p-3.5 flex flex-col justify-between">
        <div>
          <p className="text-[11px] font-bold text-slate-900">Carnês & Campanhas de Fé</p>
          <p className="text-[10px] text-slate-500 mt-0.5">Reforma do Templo · Meta 12 parcelas com QR PIX</p>
        </div>

        <div className="space-y-2.5 my-2">
          <div>
            <div className="flex justify-between text-[10.5px] mb-1">
              <span className="font-semibold text-slate-800">Campanha Reforma do Telhado</span>
              <span className="font-mono font-bold text-indigo-700 tabular-nums">78%</span>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-indigo-600 rounded-full w-[78%]" />
            </div>
            <p className="text-[9.5px] text-slate-500 mt-1 tabular-nums">R$ 78.000,00 arrecadados de R$ 100.000,00</p>
          </div>

          <div className="border border-slate-200 rounded-lg p-2.5 flex items-center justify-between">
            <div>
              <p className="text-[10.5px] font-bold text-slate-900">Carnê #089 · Parcela 07/12</p>
              <p className="text-[9.5px] text-slate-500">Venc. 15/01 · PIX Copia e Cola incluso</p>
            </div>
            <QrCode size={28} className="text-slate-800 shrink-0" />
          </div>
        </div>

        <p className="text-[10px] text-emerald-700 font-semibold">Baixa automática no carnê ao receber PIX</p>
      </div>
    </div>
  </div>
);

/* ---------- 13. CONTABILIDADE & DEPARTAMENTO PESSOAL ---------- */
export const ScreenContabilidadeDp: React.FC = () => (
  <div className="h-full p-4 flex flex-col gap-3 bg-slate-50/80 text-slate-800">
    <div className="flex items-center justify-between border-b border-slate-200 pb-2">
      <p className="text-xs font-bold text-slate-900">Contabilidade Eclesiástica & Departamento Pessoal</p>
      <span className="text-[10.5px] text-indigo-700 font-semibold">Exportação Contador PDF / Excel</span>
    </div>

    <div className="grid grid-cols-3 gap-2">
      <div className="bg-white border border-slate-200 rounded-lg p-2.5">
        <p className="text-[10px] text-slate-500">Prebendas Pastorais</p>
        <p className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">3 recibos emitidos</p>
      </div>
      <div className="bg-white border border-slate-200 rounded-lg p-2.5">
        <p className="text-[10px] text-slate-500">Obrigações & Guias</p>
        <p className="text-sm font-bold text-emerald-700 mt-0.5">100% Em Dia</p>
      </div>
      <div className="bg-white border border-slate-200 rounded-lg p-2.5">
        <p className="text-[10px] text-slate-500">Imunidade Tributária</p>
        <p className="text-sm font-bold text-slate-900 mt-0.5">Art. 150 CF/88</p>
      </div>
    </div>

    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden flex-1">
      <div className="grid grid-cols-12 px-3 py-1.5 bg-slate-100 border-b border-slate-200 text-[10px] font-semibold text-slate-600">
        <span className="col-span-5">Obrigação / Documento Contábil</span>
        <span className="col-span-3">Competência</span>
        <span className="col-span-4 text-right">Status Fiscal</span>
      </div>
      <div className="divide-y divide-slate-100 text-[10.5px]">
        {[
          { doc: 'Recibo de Prebenda Pastoral (INSS / IRRF)', comp: 'Dezembro/2026', st: 'Emitido & Assinado' },
          { doc: 'Folha de Pagamento · Zeladoria & Secretaria', comp: 'Dezembro/2026', st: 'Liquidado' },
          { doc: 'Balancete Analítico Mensal (Conselho Fiscal)', comp: 'Dezembro/2026', st: 'Pronto p/ Aprovação' },
          { doc: 'Balanço Patrimonial & DRE Anual', comp: 'Exercício 2026', st: 'Exportável p/ Contador' }
        ].map((item) => (
          <div key={item.doc} className="grid grid-cols-12 px-3 py-2 items-center">
            <span className="col-span-5 font-semibold text-slate-900 truncate">{item.doc}</span>
            <span className="col-span-3 text-slate-500">{item.comp}</span>
            <span className="col-span-4 text-right font-semibold text-emerald-700">{item.st}</span>
          </div>
        ))}
      </div>
    </div>
  </div>
);

/* ---------- 14. PORTAL DE MEMBROS (APP PWA) & GAMIFICAÇÃO ---------- */
export const ScreenPortalMembroPwa: React.FC<{ systemName: string }> = ({ systemName }) => (
  <div className="h-full p-4 flex items-center justify-center gap-4 bg-slate-50/80 text-slate-800">
    {/* Celular PWA do Membro */}
    <div className="w-56 h-full bg-slate-900 text-white rounded-2xl p-3 border border-slate-800 flex flex-col justify-between shrink-0">
      <div className="flex items-center justify-between border-b border-white/10 pb-2">
        <div>
          <p className="text-[9.5px] text-indigo-300 font-semibold">{systemName} · App Membro</p>
          <p className="text-xs font-bold">Olá, Gabriel Silva</p>
        </div>
        <Smartphone size={14} className="text-slate-400" />
      </div>

      <div className="bg-indigo-600/90 rounded-xl p-2.5 space-y-1 my-1">
        <p className="text-[9.5px] text-indigo-100">Carteirinha Digital Ativa</p>
        <p className="text-xs font-bold">Membro · Templo Sede</p>
        <p className="text-[9px] text-indigo-200 font-mono">QR Antifraude · Validado</p>
      </div>

      <div className="grid grid-cols-2 gap-1.5 text-[9.5px]">
        {['Dizimar via PIX', 'Pedido de Oração', 'Minha Escala', 'Boletim & Agenda', 'Mapa Filiais', 'Leitura Bíblica'].map(
          (a) => (
            <div key={a} className="bg-white/10 rounded-lg px-2 py-1.5 text-center font-medium text-slate-100">
              {a}
            </div>
          )
        )}
      </div>

      <div className="text-[9.5px] text-slate-400 text-center pt-1 border-t border-white/10">
        Instalável no iOS e Android (PWA)
      </div>
    </div>

    {/* Frequência & Gamificação */}
    <div className="flex-1 h-full flex flex-col justify-between gap-2.5">
      <div className="bg-white border border-slate-200 rounded-xl p-3">
        <p className="text-[11px] font-bold text-slate-900">Frequência Rápida nos Cultos</p>
        <p className="text-[10px] text-slate-500 mt-0.5">
          Check-in instantâneo por leitor de QR Code, carteirinha digital ou tablet na recepção.
        </p>
        <div className="mt-2.5 grid grid-cols-2 gap-2 text-[10.5px]">
          <div className="bg-slate-50 rounded-lg p-2 border border-slate-100">
            <span className="text-slate-500 block text-[9.5px]">Presença no Mês</span>
            <span className="font-bold text-slate-900 tabular-nums">92% (11/12 cultos)</span>
          </div>
          <div className="bg-slate-50 rounded-lg p-2 border border-slate-100">
            <span className="text-slate-500 block text-[9.5px]">Alerta de Ausência</span>
            <span className="font-bold text-indigo-700">Cuidado Pastoral</span>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-3 flex-1 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-bold text-slate-900">Engajamento & Gamificação</p>
          <span className="text-[10px] font-semibold text-amber-700 tabular-nums">1.420 pts</span>
        </div>
        <div className="space-y-1.5 text-[10px] mt-1">
          <div className="flex justify-between">
            <span className="text-slate-600">Plano de Leitura Bíblica Anual</span>
            <span className="font-semibold text-emerald-700 tabular-nums">84%</span>
          </div>
          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-emerald-600 w-[84%]" />
          </div>
          <p className="text-slate-500 pt-1">
            Quiz bíblico interativo, conquistas espirituais e desafios para jovens e famílias.
          </p>
        </div>
      </div>
    </div>
  </div>
);

/* ---------- 15. MINISTÉRIOS, ESCALAS & LOUVOR / MÍDIA / FAMÍLIA ---------- */
export const ScreenMinisteriosEscalas: React.FC = () => (
  <div className="h-full p-4 flex flex-col gap-3 bg-slate-50/80 text-slate-800">
    <div className="flex items-center justify-between border-b border-slate-200 pb-2">
      <div className="flex items-center gap-2">
        <Music size={15} className="text-indigo-700" />
        <p className="text-xs font-bold text-slate-900">Central de Ministérios & Escalas Automatizadas</p>
      </div>
      <span className="text-[10.5px] font-semibold text-emerald-700">Zero Conflito de Horários</span>
    </div>

    <div className="grid grid-cols-3 gap-2">
      {[
        { t: 'Ministério de Louvor', s: 'Repertório, cifras, tons e equipe de palco' },
        { t: 'Ministério de Mídia', s: 'Telão, som, câmera, live YouTube e roteiro' },
        { t: 'Ministério da Família', s: 'Encontros de casais, aconselhamento e agenda' }
      ].map((m) => (
        <div key={m.t} className="bg-white border border-slate-200 rounded-lg p-2.5">
          <p className="text-[11px] font-bold text-slate-900">{m.t}</p>
          <p className="text-[10px] text-slate-500 mt-1 leading-snug">{m.s}</p>
        </div>
      ))}
    </div>

    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden flex-1">
      <div className="grid grid-cols-12 px-3 py-1.5 bg-slate-100 border-b border-slate-200 text-[10px] font-semibold text-slate-600">
        <span className="col-span-3">Culto / Data</span>
        <span className="col-span-3">Departamento</span>
        <span className="col-span-4">Escalados</span>
        <span className="col-span-2 text-right">WhatsApp</span>
      </div>
      <div className="divide-y divide-slate-100 text-[10.5px]">
        {[
          { c: 'Dom · 19h00', d: 'Louvor & Adoração', e: 'Lucas (Teclado), Ana (Voz), Pedro', w: 'Confirmado' },
          { c: 'Dom · 19h00', d: 'Mídia & Projeção', e: 'Thiago (Mesa Som), Bruno (Live)', w: 'Confirmado' },
          { c: 'Qua · 19h30', d: 'Diaconato & Recepção', e: 'Dc. Paulo, Ir. Cláudia, Dc. André', w: 'Enviado' },
          { c: 'Sáb · 19h00', d: 'Ministério da Família', e: 'Pr. Marcos & Pra. Helena', w: 'Confirmado' }
        ].map((r) => (
          <div key={`${r.c}-${r.d}`} className="grid grid-cols-12 px-3 py-2 items-center">
            <span className="col-span-3 font-mono text-slate-600 tabular-nums">{r.c}</span>
            <span className="col-span-3 font-semibold text-slate-900 truncate">{r.d}</span>
            <span className="col-span-4 text-slate-600 truncate">{r.e}</span>
            <span className="col-span-2 text-right font-semibold text-emerald-700">{r.w}</span>
          </div>
        ))}
      </div>
    </div>
  </div>
);

/* ---------- 16. EBD & CÉLULAS / PEQUENOS GRUPOS ---------- */
export const ScreenEbdCelulas: React.FC<{ stats: LivePresentationStats }> = ({ stats }) => (
  <div className="h-full p-4 grid grid-cols-12 gap-3 bg-slate-50/80 text-slate-800">
    <div className="col-span-6 bg-white border border-slate-200 rounded-xl p-3.5 flex flex-col justify-between">
      <div>
        <div className="flex items-center gap-1.5 text-indigo-700">
          <GraduationCap size={14} />
          <p className="text-[11px] font-bold text-slate-900">Escola Bíblica Dominical (EBD)</p>
        </div>
        <p className="text-[10px] text-slate-500 mt-0.5">Chamada no celular do professor + ranking de turmas</p>
      </div>

      <div className="space-y-2 my-2 text-[10.5px]">
        {[
          { turma: 'Adultos · Classe Betel', pres: '94%', bib: '38 Bíblias · 36 Revistas' },
          { turma: 'Jovens · Geração Eleita', pres: '89%', bib: '29 Bíblias · 27 Revistas' },
          { turma: 'Casais & Família', pres: '91%', bib: '24 Bíblias · 24 Revistas' }
        ].map((t) => (
          <div key={t.turma} className="p-2 rounded-lg bg-slate-50 border border-slate-100">
            <div className="flex justify-between">
              <span className="font-semibold text-slate-900">{t.turma}</span>
              <span className="font-mono font-bold text-indigo-700 tabular-nums">{t.pres}</span>
            </div>
            <p className="text-[9.5px] text-slate-500 mt-0.5">{t.bib}</p>
          </div>
        ))}
      </div>

      <p className="text-[10px] text-emerald-700 font-semibold">Relatório trimestral em PDF automático</p>
    </div>

    <div className="col-span-6 bg-white border border-slate-200 rounded-xl p-3.5 flex flex-col justify-between">
      <div>
        <p className="text-[11px] font-bold text-slate-900">Células & Pequenos Grupos</p>
        <p className="text-[10px] text-slate-500 mt-0.5">
          {stats.celulas > 0 ? stats.celulas : 18} células ativas · Rede de supervisão nos bairros
        </p>
      </div>

      <div className="space-y-2 my-2 text-[10.5px]">
        {[
          { c: 'Célula Vida Nova · Centro', l: 'Líder: André Felipe', r: '16 presentes · 3 visitantes' },
          { c: 'Célula Esperança · Jd. Sul', l: 'Líder: Camila Rocha', r: '14 presentes · 2 decisões' },
          { c: 'Célula Koinonia · Zona Norte', l: 'Líder: Pr. Daniel', r: '19 presentes · Multiplicação' }
        ].map((c) => (
          <div key={c.c} className="p-2 rounded-lg bg-slate-50 border border-slate-100">
            <p className="font-semibold text-slate-900">{c.c}</p>
            <p className="text-[9.5px] text-slate-500">{c.l}</p>
            <p className="text-[10px] text-indigo-700 font-medium mt-0.5">{c.r}</p>
          </div>
        ))}
      </div>

      <p className="text-[10px] text-slate-500">Mapa de calor por bairro + envio via WhatsApp</p>
    </div>
  </div>
);

/* ---------- 17. SALINHA KIDS (SEGURANÇA INFANTIL) ---------- */
export const ScreenSalinhaKids: React.FC = () => (
  <div className="h-full p-4 flex flex-col gap-3 bg-slate-50/80 text-slate-800">
    <div className="flex items-center justify-between border-b border-slate-200 pb-2">
      <div className="flex items-center gap-2">
        <Baby size={15} className="text-indigo-700" />
        <p className="text-xs font-bold text-slate-900">Salinha Kids · Check-in & Check-out Seguro</p>
      </div>
      <span className="text-[10.5px] font-semibold text-emerald-700">Protocolo Duplo QR Code</span>
    </div>

    <div className="grid grid-cols-12 gap-3 flex-1 min-h-0">
      <div className="col-span-5 bg-white border border-slate-200 rounded-xl p-3 flex flex-col justify-between">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <div>
            <p className="text-[9.5px] text-slate-500">Etiqueta da Criança</p>
            <p className="text-xs font-bold text-slate-900">Sofia Mendes · 5 anos</p>
          </div>
          <QrCode size={32} className="text-slate-900" />
        </div>
        <div className="bg-rose-50 border border-rose-200 rounded-lg p-2 my-1">
          <p className="text-[9.5px] font-bold text-rose-800">Alerta Médico / Alergia</p>
          <p className="text-[10px] text-rose-700">Intolerância à lactose · Contato pai no painel</p>
        </div>
        <div className="text-[10px] text-slate-600 space-y-0.5">
          <p>Responsável: <strong className="text-slate-900">Ricardo Mendes</strong></p>
          <p className="font-mono text-indigo-700 font-bold">Código Retirada: #KIDS-409</p>
        </div>
      </div>

      <div className="col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
        <div className="px-3 py-1.5 bg-slate-100 border-b border-slate-200 text-[10px] font-semibold text-slate-600">
          Crianças em Sala Agora (Culto 19h)
        </div>
        <div className="divide-y divide-slate-100 text-[10.5px] flex-1">
          {[
            { n: 'Sofia Mendes (5a)', s: 'Maternal II', al: 'Alergia: Lactose', st: 'Em Sala' },
            { n: 'Miguel Oliveira (3a)', s: 'Berçário', al: 'Sem restrições', st: 'Em Sala' },
            { n: 'Laura Ferreira (8a)', s: 'Juniores', al: 'Alergia: Amendoim', st: 'Em Sala' },
            { n: 'Davi Costa (6a)', s: 'Primários', al: 'Sem restrições', st: 'Retirado QR OK' }
          ].map((k) => (
            <div key={k.n} className="px-3 py-2 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold text-slate-900 truncate">{k.n} · {k.s}</p>
                <p className={`text-[9.5px] ${k.al.includes('Alergia') ? 'text-rose-700 font-semibold' : 'text-slate-500'}`}>
                  {k.al}
                </p>
              </div>
              <span className="text-[10px] font-semibold text-emerald-700 shrink-0">{k.st}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  </div>
);

/* ---------- 18. EAD, FORMAÇÃO DE OBREIROS, TEOLOGIA & BÍBLIA ---------- */
export const ScreenEadTeologiaBiblia: React.FC = () => (
  <div className="h-full p-4 grid grid-cols-12 gap-3 bg-slate-50/80 text-slate-800">
    <div className="col-span-7 bg-white border border-slate-200 rounded-xl p-3.5 flex flex-col justify-between">
      <div>
        <div className="flex items-center gap-1.5 text-indigo-700">
          <BookOpen size={14} />
          <p className="text-[11px] font-bold text-slate-900">Universidade Teológica & Formação de Obreiros</p>
        </div>
        <p className="text-[10px] text-slate-500 mt-0.5">Apostilas oficiais, trilhas EAD, provas e certificação</p>
      </div>

      <div className="space-y-2 my-2 text-[10.5px]">
        {[
          { curso: 'Teologia Sistemática · Nível Básico & Médio', prog: '88%', info: 'Bibliologia, Trindade, Cristologia, Escatologia' },
          { curso: 'Formação de Obreiros & Diaconato GIPP', prog: '74%', info: 'Ética ministerial, cerimonial e serviço' },
          { curso: 'Escola de Líderes & Professores EBD', prog: '95%', info: 'Didática cristã e gestão de turmas' }
        ].map((c) => (
          <div key={c.curso} className="p-2 rounded-lg bg-slate-50 border border-slate-100">
            <div className="flex justify-between">
              <span className="font-semibold text-slate-900 truncate">{c.curso}</span>
              <span className="font-mono font-bold text-indigo-700 tabular-nums ml-2">{c.prog}</span>
            </div>
            <p className="text-[9.5px] text-slate-500 mt-0.5">{c.info}</p>
          </div>
        ))}
      </div>

      <p className="text-[10px] text-emerald-700 font-semibold">Boletim digital e diploma emitidos no sistema</p>
    </div>

    <div className="col-span-5 bg-slate-900 text-white rounded-xl p-3.5 flex flex-col justify-between border border-slate-800">
      <div>
        <p className="text-[10px] text-indigo-300 font-semibold">Bíblia Digital de Estudo</p>
        <p className="text-xs font-bold mt-0.5">5 Traduções + Modo Projeção</p>
        <p className="text-[9.5px] text-slate-400 mt-1">ARA · ARC · NVI · NVT · AA</p>
      </div>

      <div className="bg-white/5 border border-white/10 rounded-lg p-2.5 my-2">
        <p className="text-[10px] font-semibold text-indigo-300">2 Timóteo 3:16-17 (ARA)</p>
        <p className="text-[10px] text-slate-200 mt-1 leading-relaxed italic">
          "Toda a Escritura é inspirada por Deus e útil para o ensino, para a repreensão, para a correção..."
        </p>
      </div>

      <div className="flex items-center justify-between text-[9.5px] text-slate-300 border-t border-white/10 pt-2">
        <span>Busca por Palavra-Chave</span>
        <span className="text-emerald-400 font-semibold">Projetar no Telão</span>
      </div>
    </div>
  </div>
);

/* ---------- 19. MISSÕES, PATRIMÔNIO, FROTAS & LOJA VIRTUAL ---------- */
export const ScreenMissoesPatrimonioFrotasLoja: React.FC = () => (
  <div className="h-full p-4 grid grid-cols-2 grid-rows-2 gap-2.5 bg-slate-50/80 text-slate-800">
    <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col justify-between">
      <div className="flex items-center gap-1.5 text-indigo-700">
        <Globe size={14} />
        <p className="text-[11px] font-bold text-slate-900">Missões & Ação Social</p>
      </div>
      <p className="text-[10px] text-slate-600 leading-snug">
        Controle de missionários no campo, cartas de notícias, campanhas de cestas básicas e caixa missionário dedicado.
      </p>
      <p className="text-[10px] font-semibold text-emerald-700 tabular-nums">12 famílias missionárias sustentadas</p>
    </div>

    <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col justify-between">
      <div className="flex items-center gap-1.5 text-indigo-700">
        <Building2 size={14} />
        <p className="text-[11px] font-bold text-slate-900">Patrimônio & Inventário</p>
      </div>
      <p className="text-[10px] text-slate-600 leading-snug">
        Tombamento de bens móveis/imóveis com código de barras, termo de cautela e cálculo de depreciação contábil.
      </p>
      <p className="text-[10px] font-semibold text-slate-700 tabular-nums">284 itens tombados · Etiquetas PDF</p>
    </div>

    <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col justify-between">
      <div className="flex items-center gap-1.5 text-indigo-700">
        <Truck size={14} />
        <p className="text-[11px] font-bold text-slate-900">Controle de Frotas</p>
      </div>
      <p className="text-[10px] text-slate-600 leading-snug">
        Reserva de vans/ônibus da igreja, registro de KM, abastecimento, checklist visual e alertas de revisão.
      </p>
      <p className="text-[10px] font-semibold text-amber-700">Revisão preventiva monitorada</p>
    </div>

    <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col justify-between">
      <div className="flex items-center gap-1.5 text-indigo-700">
        <ShoppingBag size={14} />
        <p className="text-[11px] font-bold text-slate-900">Loja Virtual & Retaguarda</p>
      </div>
      <p className="text-[10px] text-slate-600 leading-snug">
        Venda de bíblias, revistas EBD, camisetas de congressos e ingressos de eventos com controle de estoque e pedidos.
      </p>
      <p className="text-[10px] font-semibold text-indigo-700">Integração direta com o caixa</p>
    </div>
  </div>
);

/* ---------- 20. GIPP IA & ASSISTENTE PASTORAL ---------- */
export const ScreenGippIa: React.FC = () => (
  <div className="h-full p-4 flex flex-col gap-3 bg-slate-950 text-white">
    <div className="flex items-center justify-between border-b border-white/10 pb-2">
      <div className="flex items-center gap-2">
        <Sparkles size={15} className="text-indigo-400" />
        <p className="text-xs font-bold">GIPP IA · Agente Analítico & Assistente Pastoral</p>
      </div>
      <span className="text-[10px] text-slate-400">Conectado aos 11 domínios reais</span>
    </div>

    <div className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-[10.5px] text-slate-200">
      <span className="text-indigo-300 font-semibold">Pergunta do Pastor: </span>
      "Compare a evolução de dízimos e novos membros nos últimos 4 meses por congregação e gere um resumo em PDF."
    </div>

    <div className="bg-slate-900 border border-white/10 rounded-xl p-3 flex-1 flex flex-col justify-between">
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-white/5 rounded-lg p-2">
          <p className="text-[9.5px] text-slate-400">Crescimento Dízimos</p>
          <p className="text-sm font-bold text-emerald-400 tabular-nums">+18,4%</p>
        </div>
        <div className="bg-white/5 rounded-lg p-2">
          <p className="text-[9.5px] text-slate-400">Novos Membros</p>
          <p className="text-sm font-bold text-indigo-300 tabular-nums">+34 fichas</p>
        </div>
        <div className="bg-white/5 rounded-lg p-2">
          <p className="text-[9.5px] text-slate-400">Exportação Pronta</p>
          <p className="text-sm font-bold text-white">PDF + Excel</p>
        </div>
      </div>

      <p className="text-[10.5px] text-slate-300 leading-relaxed my-1.5">
        Análise gerada automaticamente com gráficos interativos, tabela comparativa e esboço de relatório para a diretoria — respeitando estritamente o perfil de acesso do usuário.
      </p>

      <div className="flex items-center justify-between text-[9.5px] text-slate-400 pt-2 border-t border-white/10 font-mono tabular-nums">
        <span>Tokens: 842 entrada · 416 saída</span>
        <span className="text-emerald-400">Custo transparente: R$ 0,01</span>
      </div>
    </div>
  </div>
);

/* ---------- 21. GIPP OFFICE & GOOGLE WORKSPACE OFICIAL ---------- */
export const ScreenOfficeGoogleWorkspace: React.FC = () => (
  <div className="h-full p-4 grid grid-cols-12 gap-3 bg-slate-50/80 text-slate-800">
    <div className="col-span-6 bg-white border border-slate-200 rounded-xl p-3.5 flex flex-col justify-between">
      <div>
        <div className="flex items-center gap-1.5 text-indigo-700">
          <FileText size={14} />
          <p className="text-[11px] font-bold text-slate-900">Suíte Nativa GIPP Office</p>
        </div>
        <p className="text-[10px] text-slate-500 mt-0.5">Editores profissionais integrados sem pagar licença extra</p>
      </div>

      <div className="space-y-2 my-2">
        <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80">
          <p className="text-[11px] font-bold text-slate-900">GIPP DOCs (.docx / .gdoc)</p>
          <p className="text-[10px] text-slate-600 mt-0.5">
            Modelos oficiais com timbre da igreja: Cartas de Recomendação, Ofícios, Atas e Regimentos.
          </p>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80">
          <p className="text-[11px] font-bold text-slate-900">GIPP Planilhas (.xlsx / .gplan)</p>
          <p className="text-[10px] text-slate-600 mt-0.5">
            Fórmulas financeiras, múltiplas abas, fluxo de caixa, escalas e inventário exportáveis para Excel.
          </p>
        </div>
      </div>

      <p className="text-[10px] text-indigo-700 font-semibold">Abre e salva arquivos direto do computador</p>
    </div>

    <div className="col-span-6 bg-white border border-slate-200 rounded-xl p-3.5 flex flex-col justify-between">
      <div>
        <p className="text-[11px] font-bold text-slate-900">Integração Oficial Google Workspace</p>
        <p className="text-[10px] text-slate-500 mt-0.5">8 aplicativos oficiais Google conectados na nuvem</p>
      </div>

      <div className="grid grid-cols-2 gap-1.5 my-2 text-[10px]">
        {[
          'Google Meet (Salas)',
          'Google Calendar (Agenda)',
          'Gmail Eclesiástico',
          'Google Docs Nuvem',
          'Google Sheets Nuvem',
          'Google Forms (Inscrições)',
          'Google Tasks (Tarefas)',
          'Google Classroom (EAD)'
        ].map((app) => (
          <div
            key={app}
            className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200/70 font-medium text-slate-800 truncate"
          >
            {app}
          </div>
        ))}
      </div>

      <p className="text-[10px] text-emerald-700 font-semibold">Autenticação OAuth segura · 100% oficial</p>
    </div>
  </div>
);

/* ---------- 22. COMUNICAÇÃO, BOLETIM, ARTES & PORTAL DO PASTOR ---------- */
export const ScreenComunicacaoPortalPastor: React.FC = () => (
  <div className="h-full p-4 grid grid-cols-12 gap-3 bg-slate-50/80 text-slate-800">
    <div className="col-span-6 bg-slate-900 text-white rounded-xl p-3.5 flex flex-col justify-between">
      <div>
        <p className="text-[10px] text-indigo-300 font-semibold">Portal Executivo do Pastor</p>
        <p className="text-xs font-bold mt-0.5">Decisões rápidas na palma da mão</p>
      </div>
      <div className="space-y-2 my-2 text-[10.5px]">
        <div className="bg-white/5 border border-white/10 rounded-lg p-2">
          <p className="text-slate-400 text-[9.5px]">Visitas Pastorais Agendadas</p>
          <p className="font-semibold text-white">3 visitas hoje · Família Silva (15h)</p>
        </div>
        <div className="bg-white/5 border border-white/10 rounded-lg p-2">
          <p className="text-slate-400 text-[9.5px]">Pedidos de Intercessão Urgentes</p>
          <p className="font-semibold text-amber-300">5 pedidos aguardando oração</p>
        </div>
        <div className="bg-white/5 border border-white/10 rounded-lg p-2">
          <p className="text-slate-400 text-[9.5px]">Metas Espirituais & Dízimos</p>
          <p className="font-semibold text-emerald-400">Resumo executivo em tempo real</p>
        </div>
      </div>
      <p className="text-[9.5px] text-slate-400">Acesso exclusivo da liderança ministerial</p>
    </div>

    <div className="col-span-6 flex flex-col gap-2.5">
      <div className="bg-white border border-slate-200 rounded-xl p-3 flex-1 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-bold text-slate-900">Boletim Digital & GIPP Social</p>
          <Calendar size={13} className="text-indigo-700" />
        </div>
        <p className="text-[10px] text-slate-600 leading-relaxed">
          Link público semanal para compartilhar no WhatsApp (fim do gasto com papel), mural de orações e feed comunitário moderado.
        </p>
        <p className="text-[10px] font-semibold text-indigo-700">Estúdio de Artes + Projeção em Telões LED</p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-bold text-slate-900">Webmail & Mensageria Automática</p>
          <Mail size={13} className="text-indigo-700" />
        </div>
        <p className="text-[10px] text-slate-600 mt-1">
          Disparo automático para aniversariantes, comunicados por departamento e alertas gerenciais ao conselho fiscal.
        </p>
      </div>
    </div>
  </div>
);

/* ---------- 24. SEGURANÇA, AUDITORIA, BACKUP & LGPD ---------- */
export const ScreenSegurancaAuditoriaLgpd: React.FC = () => (
  <div className="h-full p-4 flex flex-col gap-3 bg-slate-50/80 text-slate-800">
    <div className="flex items-center justify-between border-b border-slate-200 pb-2">
      <div className="flex items-center gap-2">
        <ShieldCheck size={15} className="text-emerald-700" />
        <p className="text-xs font-bold text-slate-900">Governança, Auditoria de Logs & Conformidade LGPD</p>
      </div>
      <span className="text-[10.5px] font-semibold text-indigo-700">Rastreabilidade 100%</span>
    </div>

    <div className="grid grid-cols-3 gap-2">
      <div className="bg-white border border-slate-200 rounded-lg p-2.5">
        <div className="flex items-center gap-1 text-slate-900 font-bold text-[11px]">
          <Lock size={12} className="text-indigo-700" /> Perfis & Filiais
        </div>
        <p className="text-[9.5px] text-slate-500 mt-1">Permissão cirúrgica por módulo e congregação.</p>
      </div>
      <div className="bg-white border border-slate-200 rounded-lg p-2.5">
        <div className="flex items-center gap-1 text-slate-900 font-bold text-[11px]">
          <Database size={12} className="text-emerald-700" /> Backup & Lixeira
        </div>
        <p className="text-[9.5px] text-slate-500 mt-1">Cópia em 1 clique + restauração sem perda.</p>
      </div>
      <div className="bg-white border border-slate-200 rounded-lg p-2.5">
        <div className="flex items-center gap-1 text-slate-900 font-bold text-[11px]">
          <TrendingUp size={12} className="text-amber-700" /> Amparo Legal
        </div>
        <p className="text-[9.5px] text-slate-500 mt-1">Estatutos, termos LGPD e registro INPI.</p>
      </div>
    </div>

    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden flex-1">
      <div className="grid grid-cols-12 px-3 py-1.5 bg-slate-100 border-b border-slate-200 text-[10px] font-semibold text-slate-600">
        <span className="col-span-3">Data / Hora</span>
        <span className="col-span-3">Operador</span>
        <span className="col-span-4">Ação Auditada</span>
        <span className="col-span-2 text-right">Origem</span>
      </div>
      <div className="divide-y divide-slate-100 text-[10px]">
        {[
          { dt: '24/12 09:12', op: 'Tesoureiro Geral', ac: 'Conciliação OFX · 14 lançamentos', ip: 'IP Verificado' },
          { dt: '24/12 08:47', op: 'Secretaria Sede', ac: 'Emissão Cert. Batismo #BT-9821', ip: 'IP Verificado' },
          { dt: '23/12 21:15', op: 'Pastor Presidente', ac: 'Aprovação Balancete Dezembro', ip: 'Mobile PWA' },
          { dt: '23/12 18:00', op: 'Sistema Automático', ac: 'Backup Redundante em Nuvem', ip: 'Google Cloud' }
        ].map((log) => (
          <div key={`${log.dt}-${log.ac}`} className="grid grid-cols-12 px-3 py-2 items-center">
            <span className="col-span-3 font-mono text-slate-500 tabular-nums">{log.dt}</span>
            <span className="col-span-3 font-semibold text-slate-900 truncate">{log.op}</span>
            <span className="col-span-4 text-slate-600 truncate">{log.ac}</span>
            <span className="col-span-2 text-right text-emerald-700 font-semibold flex items-center justify-end gap-1">
              <CheckCircle2 size={10} /> {log.ip}
            </span>
          </div>
        ))}
      </div>
    </div>
  </div>
);
