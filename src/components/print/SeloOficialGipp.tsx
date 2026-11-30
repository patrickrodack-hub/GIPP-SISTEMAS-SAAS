import React, { createContext, useContext, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Copy, Check, ZoomIn, ShieldCheck } from 'lucide-react';
import { safeText } from '../../utils/appFormatters';
import { formatDataExtensoBR, QrCodeImg } from './printConfig';

export interface SeloOficialGippProps {
  igreja?: any;
  tipoDocumento?: string;
  tituloAto?: string;
  textoAutenticacao?: string;
  codigoSelo?: string;
  protocolo?: string;
  titular?: string;
  responsavel?: string;
  cargoResponsavel?: string;
  matricula?: string;
  dataEmissao?: string;
  livro?: string;
  folha?: string;
  termo?: string;
  size?: 'compact' | 'standard' | 'large';
  className?: string;
  forceVisible?: boolean;
  clickable?: boolean;
}

// Contexto que controla globalmente se o Selo Oficial GIPP deve ser renderizado dentro do Motor de Impressão
export const SeloVisibilityContext = createContext<boolean>(true);

// Estado global leve para alternar Com Selo / Sem Selo no Estúdio de Impressão (sincroniza prévia + window.print)
type SealOverrideListener = (override: boolean | null) => void;
let printSealOverride: boolean | null = null;
const sealOverrideListeners = new Set<SealOverrideListener>();

export const setPrintSealOverride = (override: boolean | null) => {
  printSealOverride = override;
  sealOverrideListeners.forEach((fn) => fn(override));
};

export const usePrintSealOverride = (): [boolean | null, (v: boolean | null) => void] => {
  const [override, setOverride] = useState<boolean | null>(printSealOverride);
  useEffect(() => {
    const listener: SealOverrideListener = (v) => setOverride(v);
    sealOverrideListeners.add(listener);
    return () => {
      sealOverrideListeners.delete(listener);
    };
  }, []);
  return [override, setPrintSealOverride];
};

// Gera um código alfanumérico determinístico no padrão cartorário (ex: GIPP26AA4819K)
export const generateSeloOficialCode = (seedInput?: string, prefix = 'GIPP'): string => {
  const year2 = String(new Date().getFullYear()).slice(-2);
  const cleanSeed = String(seedInput || `${prefix}-${year2}-OFICIAL`).trim();

  let hash = 2166136261;
  for (let i = 0; i < cleanSeed.length; i++) {
    hash ^= cleanSeed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const unsigned = hash >>> 0;
  const digits = String(unsigned % 1000000).padStart(6, '0');
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const l1 = letters[unsigned % letters.length];
  const l2 = letters[(unsigned >>> 5) % letters.length];
  const l3 = letters[(unsigned >>> 10) % letters.length];
  const tail = String((unsigned >>> 12) % 10000).padStart(4, '0');

  return `${prefix.slice(0, 4).toUpperCase()}${year2}${l1}${l2}${digits.slice(0, 4)}${l3}${tail.slice(0, 2)}`;
};

const resolveDefaultAttestation = (tipoDocumento: string): string => {
  const t = tipoDocumento.toLowerCase();
  if (t.includes('certific') || t.includes('diploma') || t.includes('histórico')) {
    return 'Certifico e dou fé que o presente certificado é autêntico e corresponde fielmente ao registro oficial lavrado na Secretaria da Igreja.';
  }
  if (t.includes('ata') || t.includes('assentamento') || t.includes('livro')) {
    return 'Certifico e dou fé que o presente termo de Livro de Atas é reprodução fiel e autêntica do registro original lavrado em sessão.';
  }
  if (t.includes('carta')) {
    return 'Certifico e dou fé que a presente Carta Eclesiástica é documento oficial autêntico emitido pela Secretaria da Igreja.';
  }
  if (t.includes('contrato') || t.includes('termo') || t.includes('trct')) {
    return 'Certifico e dou fé que o presente instrumento é autêntico e homologado eletronicamente no registro oficial do Sistema GIPP.';
  }
  if (t.includes('recibo')) {
    return 'Certifico e dou fé que o presente recibo corresponde fielmente ao lançamento financeiro registrado na Tesouraria da Igreja.';
  }
  return 'Certifico e dou fé que o presente documento é registro autêntico e reprodução fiel do original emitido eletronicamente pelo Sistema GIPP.';
};

export const SeloOficialGipp: React.FC<SeloOficialGippProps> = ({
  igreja,
  tipoDocumento = 'Documento Oficial',
  tituloAto = 'SELO OFICIAL GIPP',
  textoAutenticacao,
  codigoSelo,
  protocolo,
  titular,
  responsavel,
  cargoResponsavel,
  matricula,
  dataEmissao,
  livro,
  folha,
  termo,
  size = 'standard',
  className = '',
  forceVisible = false,
  clickable = true,
}) => {
  const contextVisible = useContext(SeloVisibilityContext);
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    if (!isZoomOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsZoomOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isZoomOpen]);

  if (!forceVisible && !contextVisible) return null;

  const nomeIgreja = safeText(igreja?.nome || 'Igreja Evangélica • Sistema GIPP');
  const cidade = safeText(igreja?.cidade || 'Sede Geral');
  const uf = safeText(igreja?.uf || igreja?.estado || 'BR').toUpperCase();
  const cnpj = safeText(igreja?.cnpj || '');
  const logo = igreja?.logo || igreja?.logo_url || '';

  const enderecoLinha = safeText(
    [
      igreja?.endereco,
      igreja?.bairro,
      cidade && uf ? `${cidade} - ${uf}` : cidade || uf,
      igreja?.cep ? `CEP: ${igreja.cep}` : cnpj ? `CNPJ: ${cnpj}` : '',
    ]
      .filter(Boolean)
      .join(', ')
  );

  const contatoLinha = safeText(
    [
      igreja?.telefone ? `Tel: ${igreja.telefone}` : '',
      igreja?.site || igreja?.email || 'www.gipp.org.br',
    ]
      .filter(Boolean)
      .join(' • ')
  );

  const seed = `${nomeIgreja}|${tipoDocumento}|${titular || ''}|${protocolo || ''}|${codigoSelo || ''}|${livro || ''}|${folha || ''}`;
  const seloCode = safeText(codigoSelo || generateSeloOficialCode(seed, 'GIPP'));
  const serialTopRight = seloCode.replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 14);
  const dataExtenso = formatDataExtensoBR(dataEmissao);

  const responsavelNome = safeText(
    responsavel ||
      igreja?.secretario ||
      igreja?.pastor_presidente ||
      igreja?.pastor ||
      'Secretaria Eclesiástica GIPP'
  );
  const respCargo = safeText(cargoResponsavel || 'Autenticação Digital GIPP');
  const matNum = safeText(matricula || `GIPP-${serialTopRight.slice(-5)}`);

  const registroResumo =
    livro || folha || termo
      ? [livro ? `Liv.${livro}` : '', folha ? `Fl.${folha}` : '', termo ? `T.${termo}` : ''].filter(Boolean).join('/')
      : safeText(protocolo || serialTopRight.slice(0, 10));

  const attestation = safeText(textoAutenticacao || resolveDefaultAttestation(tipoDocumento));
  const consultaUrl = `https://gipp.org.br/validar-selo/${encodeURIComponent(seloCode)}`;
  const qrPayload = `SELO-OFICIAL-GIPP|${seloCode}|${tipoDocumento}|${nomeIgreja}|${titular || 'OFICIAL'}|${dataExtenso}`;

  // Escalas proporcionais fiéis à proporção cartorária (~2.2 : 1) reduzidas em ~70% da área total (escala linear 0.54 -> 29% da área original)
  const SEAL_SCALE = 0.54;
  const dims =
    size === 'compact'
      ? {
          width: 306,
          height: 142,
          foilW: 15,
          qrSize: 54,
          padX: 'px-2',
          padY: 'py-1.5',
          headerTitle: 'text-[8.5px]',
          headerSub: 'text-[6.5px]',
          serialText: 'text-[7.5px]',
          actTitle: 'text-[9px] tracking-[0.26em]',
          bodyText: 'text-[7.6px] leading-[1.24]',
          dateText: 'text-[7.6px]',
          signText: 'text-[6.8px]',
          footerText: 'text-[6.6px] leading-[1.22]',
          watermarkTop: 'text-[9px]',
          watermarkBottom: 'text-[16px]',
          logoBox: 'w-6 h-6',
        }
      : size === 'large'
        ? {
            width: 420,
            height: 190,
            foilW: 20,
            qrSize: 78,
            padX: 'px-3',
            padY: 'py-2',
            headerTitle: 'text-[11px]',
            headerSub: 'text-[8px]',
            serialText: 'text-[9.5px]',
            actTitle: 'text-[12px] tracking-[0.3em]',
            bodyText: 'text-[9.8px] leading-[1.3]',
            dateText: 'text-[9.8px]',
            signText: 'text-[8.5px]',
            footerText: 'text-[8.2px] leading-[1.28]',
            watermarkTop: 'text-[12px]',
            watermarkBottom: 'text-[22px]',
            logoBox: 'w-8 h-8',
          }
        : {
            width: 356,
            height: 162,
            foilW: 17,
            qrSize: 64,
            padX: 'px-2.5',
            padY: 'py-1.5',
            headerTitle: 'text-[9.5px]',
            headerSub: 'text-[7px]',
            serialText: 'text-[8.5px]',
            actTitle: 'text-[10.5px] tracking-[0.28em]',
            bodyText: 'text-[8.4px] leading-[1.26]',
            dateText: 'text-[8.4px]',
            signText: 'text-[7.5px]',
            footerText: 'text-[7.2px] leading-[1.24]',
            watermarkTop: 'text-[10.5px]',
            watermarkBottom: 'text-[19px]',
            logoBox: 'w-7 h-7',
          };

  const largeDims = {
    width: 420,
    height: 190,
    foilW: 20,
    qrSize: 78,
    padX: 'px-3',
    padY: 'py-2',
    headerTitle: 'text-[11px]',
    headerSub: 'text-[8px]',
    serialText: 'text-[9.5px]',
    actTitle: 'text-[12px] tracking-[0.3em]',
    bodyText: 'text-[9.8px] leading-[1.3]',
    dateText: 'text-[9.8px]',
    signText: 'text-[8.5px]',
    footerText: 'text-[8.2px] leading-[1.28]',
    watermarkTop: 'text-[12px]',
    watermarkBottom: 'text-[22px]',
    logoBox: 'w-8 h-8',
  };

  const renderSealContent = (d: typeof dims, scale: number) => (
    <div
      className="inline-flex relative overflow-hidden rounded-[7px] border border-[#72b5e2] text-[#0c2340] font-sans select-none shadow-xs print:shadow-none"
      style={{
        width: `${d.width}px`,
        height: `${d.height}px`,
        transform: scale !== 1 ? `scale(${scale})` : undefined,
        transformOrigin: 'top left',
        background:
          'linear-gradient(180deg, #d7effd 0%, #c6e8fb 38%, #dcf2fd 68%, #aedcf7 68%, #9bd2f3 100%)',
        printColorAdjust: 'exact',
        WebkitPrintColorAdjust: 'exact',
      }}
    >
      {/* Textura sutil de papel-moeda / guilhoche horizontal */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(255,255,255,0.26) 0px, rgba(255,255,255,0.26) 1px, transparent 1px, transparent 3px)',
        }}
      />

      {/* Marca d'água central em azul-celeste translúcido */}
      <div
        className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden"
        style={{ left: `${d.foilW}px`, right: `${d.qrSize + 8}px`, top: '16px', bottom: '28px' }}
        aria-hidden="true"
      >
        <div className="flex items-center gap-2 opacity-[0.22] select-none">
          <svg width="34" height="38" viewBox="0 0 34 38" fill="none" className="shrink-0">
            <path
              d="M17 2L31 7.5V18.5C31 27 25 33 17 36C9 33 3 27 3 18.5V7.5L17 2Z"
              stroke="#1d85cc"
              strokeWidth="2.2"
              fill="#5eb6eb"
              fillOpacity="0.22"
            />
            <path d="M17 9V27M10 15.5H24" stroke="#1d85cc" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
          <div className="text-center leading-none">
            <p className={`${d.watermarkTop} font-black uppercase tracking-[0.14em] text-[#1a82c9]`}>
              SISTEMA OFICIAL
            </p>
            <p className={`${d.watermarkBottom} font-black uppercase tracking-tight text-[#1a82c9] mt-0.5`}>
              GIPP • {uf.slice(0, 2)}
            </p>
          </div>
        </div>
      </div>

      {/* 1. FAIXA HOLOGRÁFICA METÁLICA ESQUERDA */}
      <div
        className="relative shrink-0 overflow-hidden border-r border-[#6fa9d4]/80 flex flex-col items-center justify-between py-1"
        style={{
          width: `${d.foilW}px`,
          background:
            'linear-gradient(165deg, #cbd5e1 0%, #f8fafc 14%, #7dd3fc 26%, #c4b5fd 38%, #f1f5f9 50%, #fde68a 62%, #93c5fd 74%, #e2e8f0 86%, #64748b 100%)',
          printColorAdjust: 'exact',
          WebkitPrintColorAdjust: 'exact',
        }}
      >
        <div
          className="absolute inset-0 pointer-events-none opacity-65"
          style={{
            backgroundImage:
              'repeating-linear-gradient(135deg, rgba(255,255,255,0.75) 0px, rgba(255,255,255,0.75) 2px, rgba(30,58,138,0.22) 2px, rgba(30,58,138,0.22) 5px, rgba(236,72,153,0.18) 5px, rgba(236,72,153,0.18) 7px, rgba(14,165,233,0.28) 7px, rgba(14,165,233,0.28) 10px)',
          }}
        />
        <span
          className="relative z-10 text-[5.5px] font-black uppercase tracking-widest text-slate-900/80 whitespace-nowrap"
          style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
        >
          ★ GIPP • ORIGINAL • OK • AUTÊNTICO ★
        </span>
      </div>

      {/* 2. CORPO PRINCIPAL DO SELO OFICIAL GIPP */}
      <div className="relative z-10 flex-1 flex flex-col justify-between min-w-0">
        {/* TOPO */}
        <div className={`${d.padX} pt-1.5 pb-1 flex items-start justify-between gap-1.5 border-b border-[#83c0e8]/60`}>
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            {logo ? (
              <img
                src={logo}
                alt="Logo"
                crossOrigin="anonymous"
                className={`${d.logoBox} object-contain rounded-sm bg-white/85 p-0.5 border border-[#7ab8e2] shrink-0`}
              />
            ) : (
              <div
                className={`${d.logoBox} rounded-sm bg-[#0f2e59] text-white flex flex-col items-center justify-center shrink-0 border border-[#0a1f3d]`}
              >
                <span className="text-[7px] font-black leading-none tracking-tighter">GIPP</span>
                <span className="text-[4.5px] font-bold uppercase tracking-wider text-sky-200 leading-none mt-0.5">
                  SELO
                </span>
              </div>
            )}

            <div className="min-w-0 flex-1 leading-tight">
              <p className={`${d.headerTitle} font-black text-[#0a2346] truncate uppercase`}>
                {nomeIgreja}
              </p>
              <p className={`${d.headerSub} font-medium text-[#163861] truncate`}>
                {enderecoLinha || 'Secretaria Eclesiástica Oficial • Sistema GIPP'}
              </p>
              <p className={`${d.headerSub} font-medium text-[#1b4475] truncate`}>
                {contatoLinha}
              </p>
            </div>
          </div>

          <div className="text-right shrink-0 pl-1">
            <span className={`${d.serialText} font-mono font-black text-[#0a2346] tracking-tight block leading-none`}>
              {serialTopRight}
            </span>
            <span className="text-[5.5px] font-extrabold uppercase tracking-wider text-[#1c5b8c] block mt-0.5">
              CONTROLE GIPP
            </span>
          </div>
        </div>

        {/* MEIO */}
        <div className={`${d.padX} py-1 flex items-center justify-between gap-2 flex-1`}>
          <div className="flex-1 min-w-0 flex flex-col justify-center">
            <p className={`${d.actTitle} font-extrabold uppercase text-[#0a2142] text-center mb-0.5 whitespace-nowrap`}>
              {tituloAto}
            </p>
            <p className={`${d.bodyText} font-medium text-[#0e223d] text-left`}>
              {attestation}
            </p>
            <p className={`${d.dateText} font-semibold text-[#0a2142] mt-1`}>
              {cidade}-{uf}, {dataExtenso}.
            </p>
          </div>

          <div className="shrink-0 flex flex-col items-center">
            <div className="p-0.5 bg-white/95 rounded-[3px] border border-[#72b5e2] shadow-2xs">
              <QrCodeImg value={qrPayload} size={d.qrSize} />
            </div>
            <span className="text-[5.5px] font-mono font-bold uppercase text-[#144772] tracking-wider mt-0.5 leading-none">
              SELO GIPP
            </span>
          </div>
        </div>

        {/* RODAPÉ */}
        <div className={`${d.padX} pb-1.5 pt-0.5`}>
          <div className="border-t border-[#16365c]/75 pt-0.5 mb-0.5 flex items-center justify-between gap-2">
            <p className={`${d.signText} font-bold text-[#0c2340] truncate`}>
              {responsavelNome} • {respCargo}
            </p>
            <span className={`${d.signText} font-mono font-bold text-[#0c2340] shrink-0`}>
              Mat. {matNum}
            </span>
          </div>

          <div className={`${d.footerText} text-[#0a2140] font-semibold space-y-[1px]`}>
            <p className="truncate">
              <span className="font-bold">Reg.:</span> {registroResumo} -{' '}
              <span className="font-bold">Ato:</span> {safeText(tipoDocumento)} -{' '}
              <span className="font-bold">Status:</span> AUTENTICADO
            </p>
            <p className="truncate">
              <span className="font-bold">Selo:</span>{' '}
              <span className="font-mono font-black text-[#081d3a]">{seloCode}</span> - Consulte em
            </p>
            <p className="font-mono text-[#0d3261] truncate font-bold">{consultaUrl}</p>
          </div>
        </div>
      </div>
    </div>
  );

  const scaledWidth = Math.round(dims.width * SEAL_SCALE);
  const scaledHeight = Math.round(dims.height * SEAL_SCALE);

  const handleCopyCode = () => {
    try {
      navigator.clipboard?.writeText(seloCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // fallback silencioso
    }
  };

  return (
    <>
      <div
        role={clickable ? 'button' : undefined}
        tabIndex={clickable ? 0 : undefined}
        onClick={
          clickable
            ? (e) => {
                e.stopPropagation();
                setIsZoomOpen(true);
              }
            : undefined
        }
        onKeyDown={
          clickable
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsZoomOpen(true);
                }
              }
            : undefined
        }
        title={clickable ? 'Clique para ampliar e visualizar as informações do Selo Oficial GIPP' : undefined}
        className={`inline-block relative align-middle avoid-break shrink-0 group/selo ${
          clickable
            ? 'cursor-zoom-in transition-transform duration-150 hover:scale-[1.03] focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded-[5px] print:cursor-auto print:hover:scale-100'
            : ''
        } ${className}`}
        style={{
          width: `${scaledWidth}px`,
          height: `${scaledHeight}px`,
        }}
        aria-label={`Selo Oficial GIPP ${seloCode}`}
      >
        {renderSealContent(dims, SEAL_SCALE)}
        {clickable && (
          <span
            className="print:hidden pointer-events-none absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-sky-600 text-white shadow-md flex items-center justify-center opacity-0 group-hover/selo:opacity-100 transition-opacity"
            aria-hidden="true"
          >
            <ZoomIn size={11} />
          </span>
        )}
      </div>

      {isZoomOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="print:hidden fixed inset-0 z-[9999] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
            onClick={() => setIsZoomOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label="Visualização Ampliada do Selo Oficial GIPP"
          >
            <div
              className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Cabeçalho do Modal */}
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/90 dark:bg-slate-800/60">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 flex items-center justify-center shrink-0">
                    <ShieldCheck size={17} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-tight truncate">
                      Selo Oficial GIPP · Visualização Ampliada
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">
                      Código: {seloCode}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsZoomOpen(false)}
                  className="p-2 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                  aria-label="Fechar visualização do selo"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Corpo: Imagem Ampliada do Selo + Dados Estruturados */}
              <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
                <div className="flex justify-center items-center py-4 px-3 rounded-xl bg-slate-100/90 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 overflow-x-auto">
                  <div
                    className="shrink-0 shadow-lg rounded-[9px]"
                    style={{
                      width: `${Math.round(largeDims.width * 1.25)}px`,
                      height: `${Math.round(largeDims.height * 1.25)}px`,
                    }}
                  >
                    {renderSealContent(largeDims, 1.25)}
                  </div>
                </div>

                {/* Informações Oficiais Legíveis */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Informações da Autenticação
                    </h4>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="px-2.5 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/50 hover:bg-sky-100 dark:hover:bg-sky-900/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      {copiedCode ? <Check size={12} /> : <Copy size={12} />}
                      {copiedCode ? 'Código Copiado' : 'Copiar Código'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Código de Autenticidade
                      </span>
                      <span className="font-mono font-bold text-slate-900 dark:text-white mt-0.5 block">
                        {seloCode}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Tipo de Ato / Documento
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-white mt-0.5 block">
                        {safeText(tipoDocumento)}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Igreja / Secretaria Emissora
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-white mt-0.5 block">
                        {nomeIgreja}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Titular / Referência
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-white mt-0.5 block">
                        {safeText(titular || 'Documento Oficial')}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Responsável & Matrícula
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-white mt-0.5 block">
                        {responsavelNome} · {respCargo} (Mat. {matNum})
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Registro & Data de Emissão
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-white mt-0.5 block">
                        {registroResumo} · {cidade}-{uf}, {dataExtenso}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 text-xs space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Texto da Autenticação & Consulta Pública
                    </span>
                    <p className="text-slate-700 dark:text-slate-200 leading-relaxed">{attestation}</p>
                    <p className="font-mono text-[11px] text-sky-700 dark:text-sky-400 break-all pt-1">
                      {consultaUrl}
                    </p>
                  </div>
                </div>
              </div>

              {/* Rodapé */}
              <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex justify-end">
                <button
                  type="button"
                  onClick={() => setIsZoomOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold hover:opacity-90 transition-opacity cursor-pointer"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
