import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { safeText } from '../../utils/appFormatters';

export type PrintPaletteKey = 'cinza' | 'azul' | 'verde';

export interface PrintPaletteTheme {
  id: PrintPaletteKey;
  label: string;
  primary: string;
  primaryDark: string;
  primaryLight: string;
  border: string;
  headerBg: string;
  headerText: string;
  tableHeadBg: string;
  tableHeadText: string;
  accentBg: string;
  accentText: string;
  badgeBg: string;
  badgeText: string;
}

export const PRINT_PALETTES: Record<PrintPaletteKey, PrintPaletteTheme> = {
  cinza: {
    id: 'cinza',
    label: 'Cinza Clássico (P&B)',
    primary: '#1e293b',
    primaryDark: '#0f172a',
    primaryLight: '#f8fafc',
    border: '#cbd5e1',
    headerBg: '#f8fafc',
    headerText: '#0f172a',
    tableHeadBg: '#f1f5f9',
    tableHeadText: '#0f172a',
    accentBg: '#f1f5f9',
    accentText: '#1e293b',
    badgeBg: '#e2e8f0',
    badgeText: '#0f172a',
  },
  azul: {
    id: 'azul',
    label: 'Azul Institucional',
    primary: '#1d4ed8',
    primaryDark: '#1e3a8a',
    primaryLight: '#eff6ff',
    border: '#bfdbfe',
    headerBg: '#1e3a8a',
    headerText: '#ffffff',
    tableHeadBg: '#dbeafe',
    tableHeadText: '#1e3a8a',
    accentBg: '#eff6ff',
    accentText: '#1d4ed8',
    badgeBg: '#dbeafe',
    badgeText: '#1e40af',
  },
  verde: {
    id: 'verde',
    label: 'Verde Esmeralda',
    primary: '#047857',
    primaryDark: '#064e3b',
    primaryLight: '#ecfdf5',
    border: '#a7f3d0',
    headerBg: '#064e3b',
    headerText: '#ffffff',
    tableHeadBg: '#d1fae5',
    tableHeadText: '#065f46',
    accentBg: '#ecfdf5',
    accentText: '#047857',
    badgeBg: '#d1fae5',
    badgeText: '#065f46',
  },
};

export const getPaletteTheme = (palette?: string): PrintPaletteTheme => {
  if (palette === 'azul') return PRINT_PALETTES.azul;
  if (palette === 'verde') return PRINT_PALETTES.verde;
  return PRINT_PALETTES.cinza;
};

export interface MarginValuesMm {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export const resolveMarginMm = (marginType?: string, isCert?: boolean): MarginValuesMm => {
  if (isCert) return { top: 0, bottom: 0, left: 0, right: 0 };
  if (marginType && marginType.startsWith('custom:')) {
    const parts = marginType.replace('custom:', '').split(',').map((n) => Number(n));
    return {
      top: Number.isFinite(parts[0]) ? parts[0] : 15,
      bottom: Number.isFinite(parts[1]) ? parts[1] : 15,
      left: Number.isFinite(parts[2]) ? parts[2] : 15,
      right: Number.isFinite(parts[3]) ? parts[3] : 15,
    };
  }
  switch (marginType) {
    case 'zero':
      return { top: 0, bottom: 0, left: 0, right: 0 };
    case 'minima':
      return { top: 5, bottom: 5, left: 5, right: 5 };
    case 'compacta':
      return { top: 10, bottom: 10, left: 10, right: 10 };
    case 'estreita':
      return { top: 15, bottom: 15, left: 15, right: 15 };
    case 'moderada':
      return { top: 20, bottom: 20, left: 20, right: 20 };
    case 'abnt':
    default:
      return { top: 30, bottom: 20, left: 30, right: 20 };
  }
};

export const formatBRL = (value: any): string => {
  const num = Number(value);
  const safe = Number.isFinite(num) ? num : 0;
  return safe.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
};

export const formatDateBR = (dateStr?: any): string => {
  if (!dateStr) return '—';
  const s = String(dateStr).trim();
  if (!s) return '—';
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(s)) return s;
  const isoMatch = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  }
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return s;
  return d.toLocaleDateString('pt-BR');
};

export const formatDataExtensoBR = (dateStr?: any): string => {
  try {
    if (!dateStr) {
      return new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
    }
    const s = String(dateStr).trim();
    const isoMatch = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) {
      const d = new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
      return d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
    }
    const d = new Date(s);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
    }
  } catch {
    // fallback below
  }
  return new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
};

export const valorPorExtenso = (valor: number): string => {
  const v = Math.abs(Number(valor) || 0);
  if (v === 0) return 'zero reais';
  const unidades = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove'];
  const especiais = ['dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
  const dezenas = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
  const centenas = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];

  const extensoGrupo = (n: number): string => {
    if (n === 0) return '';
    if (n === 100) return 'cem';
    const c = Math.floor(n / 100);
    const d = Math.floor((n % 100) / 10);
    const u = n % 10;
    const parts: string[] = [];
    if (c > 0) parts.push(centenas[c]);
    if (d === 1) {
      parts.push(especiais[u]);
    } else {
      if (d > 1) parts.push(dezenas[d]);
      if (u > 0) parts.push(unidades[u]);
    }
    return parts.join(' e ');
  };

  const inteiro = Math.floor(v);
  const centavos = Math.round((v - inteiro) * 100);
  const partes: string[] = [];

  if (inteiro > 0) {
    const milhoes = Math.floor(inteiro / 1_000_000);
    const milhares = Math.floor((inteiro % 1_000_000) / 1000);
    const resto = inteiro % 1000;
    const intParts: string[] = [];
    if (milhoes > 0) intParts.push(`${extensoGrupo(milhoes)} ${milhoes === 1 ? 'milhão' : 'milhões'}`);
    if (milhares > 0) intParts.push(milhares === 1 ? 'mil' : `${extensoGrupo(milhares)} mil`);
    if (resto > 0) intParts.push(extensoGrupo(resto));
    partes.push(`${intParts.join(' e ')} ${inteiro === 1 ? 'real' : 'reais'}`);
  }

  if (centavos > 0) {
    partes.push(`${extensoGrupo(centavos)} ${centavos === 1 ? 'centavo' : 'centavos'}`);
  }

  return partes.join(' e ');
};

export const QrCodeImg: React.FC<{ value: string; size?: number; className?: string }> = ({
  value,
  size = 76,
  className = '',
}) => {
  const [src, setSrc] = useState<string>('');

  useEffect(() => {
    let active = true;
    const text = value || 'GIPP-VERIFICACAO';
    QRCode.toDataURL(text, {
      width: size * 2,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setSrc(url);
      })
      .catch(() => {
        if (active) setSrc('');
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  if (!src) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`border border-slate-300 bg-slate-50 flex items-center justify-center text-[8px] font-mono text-slate-500 ${className}`}
      >
        QR
      </div>
    );
  }

  return (
    <img
      src={src}
      alt="QR Code de Autenticidade GIPP"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`block bg-white ${className}`}
    />
  );
};

export const PrintHeader: React.FC<{
  igreja?: any;
  title: string;
  subtitle?: string;
  code?: string;
  palette?: PrintPaletteTheme;
  compact?: boolean;
}> = ({ igreja, title, subtitle, code, palette = PRINT_PALETTES.cinza, compact = false }) => {
  const nomeIgreja = safeText(igreja?.nome || 'IGREJA EVANGÉLICA • SISTEMA GIPP');
  const cnpj = safeText(igreja?.cnpj || '');
  const endereco = safeText(
    [igreja?.endereco, igreja?.bairro, igreja?.cidade, igreja?.uf || igreja?.estado].filter(Boolean).join(' • ')
  );
  const contato = safeText([igreja?.telefone, igreja?.email, igreja?.site].filter(Boolean).join(' | '));
  const logo = igreja?.logo || igreja?.logo_url || '';
  const isColored = palette.id !== 'cinza';

  return (
    <div
      className={`${compact ? 'mb-4 pb-3' : 'mb-6 pb-4'} border-b-2 avoid-break`}
      style={{ borderColor: palette.primary }}
    >
      <div
        className={`flex items-center justify-between gap-4 ${isColored ? 'p-4 rounded-lg' : ''}`}
        style={isColored ? { backgroundColor: palette.headerBg, color: palette.headerText } : undefined}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          {logo ? (
            <img
              src={logo}
              alt="Logo da Igreja"
              crossOrigin="anonymous"
              className="w-14 h-14 object-contain rounded-lg bg-white p-1 border border-slate-200 shrink-0"
            />
          ) : (
            <div
              className="w-12 h-12 rounded-lg flex items-center justify-center font-black text-base tracking-tight shrink-0 border"
              style={{
                backgroundColor: isColored ? 'rgba(255,255,255,0.14)' : palette.accentBg,
                color: isColored ? '#ffffff' : palette.primaryDark,
                borderColor: isColored ? 'rgba(255,255,255,0.28)' : palette.border,
              }}
            >
              GIPP
            </div>
          )}
          <div className="min-w-0">
            <p
              className="text-[13px] font-extrabold uppercase tracking-wide leading-tight"
              style={{ color: isColored ? '#ffffff' : '#0f172a' }}
            >
              {nomeIgreja}
            </p>
            {cnpj && (
              <p
                className="text-[10px] font-semibold mt-0.5"
                style={{ color: isColored ? 'rgba(255,255,255,0.85)' : '#475569' }}
              >
                CNPJ: {cnpj}
              </p>
            )}
            {endereco && (
              <p
                className="text-[10px] leading-snug mt-0.5"
                style={{ color: isColored ? 'rgba(255,255,255,0.8)' : '#64748b' }}
              >
                {endereco}
              </p>
            )}
            {contato && (
              <p
                className="text-[9.5px] leading-snug"
                style={{ color: isColored ? 'rgba(255,255,255,0.75)' : '#64748b' }}
              >
                {contato}
              </p>
            )}
          </div>
        </div>

        <div className="text-right shrink-0">
          <span
            className="inline-block text-[9px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded"
            style={{
              backgroundColor: isColored ? 'rgba(255,255,255,0.16)' : palette.badgeBg,
              color: isColored ? '#ffffff' : palette.badgeText,
            }}
          >
            Motor de Impressão GIPP
          </span>
          <p
            className="text-[10px] font-semibold mt-1 tabular-nums"
            style={{ color: isColored ? 'rgba(255,255,255,0.88)' : '#475569' }}
          >
            Emissão: {new Date().toLocaleDateString('pt-BR')} {new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
          </p>
          {code && (
            <p
              className="text-[9.5px] font-mono font-bold mt-0.5"
              style={{ color: isColored ? 'rgba(255,255,255,0.82)' : '#64748b' }}
            >
              Ref: {code}
            </p>
          )}
        </div>
      </div>

      <div className={`${isColored ? 'mt-3.5' : 'mt-3'} flex items-baseline justify-between gap-4`}>
        <div>
          <h1
            className="text-base font-black uppercase tracking-tight leading-snug"
            style={{ color: palette.primaryDark }}
          >
            {title}
          </h1>
          {subtitle && <p className="text-[11px] text-slate-600 mt-0.5 font-medium">{subtitle}</p>}
        </div>
      </div>
    </div>
  );
};

export const PrintFooter: React.FC<{
  igreja?: any;
  docHash?: string;
  showSignatures?: boolean;
  leftRole?: string;
  rightRole?: string;
  leftName?: string;
  rightName?: string;
}> = ({
  igreja,
  docHash,
  showSignatures = false,
  leftRole = 'Pastor Presidente',
  rightRole = 'Tesoureiro / Secretário(a)',
  leftName,
  rightName,
}) => {
  const pastorName = leftName || safeText(igreja?.pastor_presidente || igreja?.pastor || '');
  const cidade = safeText(igreja?.cidade || '');
  const uf = safeText(igreja?.uf || igreja?.estado || '');

  return (
    <div className="mt-8 pt-4 avoid-break">
      {showSignatures && (
        <div className="grid grid-cols-2 gap-12 mt-8 mb-6 pt-4">
          <div className="text-center">
            <div className="border-t border-slate-800 pt-1.5 mx-4">
              <p className="text-[11px] font-bold text-slate-900 uppercase">{pastorName || leftRole}</p>
              <p className="text-[9.5px] text-slate-600 uppercase tracking-wider">{leftRole}</p>
            </div>
          </div>
          <div className="text-center">
            <div className="border-t border-slate-800 pt-1.5 mx-4">
              <p className="text-[11px] font-bold text-slate-900 uppercase">{rightName || rightRole}</p>
              <p className="text-[9.5px] text-slate-600 uppercase tracking-wider">{rightRole}</p>
            </div>
          </div>
        </div>
      )}

      <div className="border-t border-slate-300 pt-2.5 flex items-center justify-between text-[9px] text-slate-500">
        <div>
          <span className="font-bold text-slate-700">GIPP • Motor de Impressão Oficial</span>
          {cidade && <span> — {cidade}{uf ? `/${uf}` : ''}</span>}
        </div>
        <div className="flex items-center gap-3 tabular-nums">
          {docHash && <span className="font-mono font-bold text-slate-700">Autenticidade: {docHash}</span>}
          <span>Emitido em {new Date().toLocaleString('pt-BR')}</span>
        </div>
      </div>
    </div>
  );
};
