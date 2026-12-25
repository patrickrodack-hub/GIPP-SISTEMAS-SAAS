import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import {
  Printer,
  X,
  Download,
  Loader2,
  Maximize2,
  ZoomIn,
  ZoomOut,
  FileText,
  Palette,
  SlidersHorizontal,
  Layers,
  RotateCcw,
  Check,
  Sparkles,
  ShieldCheck,
  MessageCircle,
  Mail,
  LayoutTemplate,
} from 'lucide-react';
import { ChurchContext } from '../context/ChurchContext';
import { safeText } from '../utils/appFormatters';
import { buildBodaParabensPayload } from '../data/bodasData';
import {
  PRINT_PALETTES,
  getPaletteTheme,
  resolveMarginMm,
  PrintHeader,
  PrintFooter,
} from './print/printConfig';
import { PrintCertificateView, PrintCardView, PrintCarneView } from './print/PrintCertificates';
import { PrintOfficialReportView } from './print/PrintOfficialReports';
import { PrintModuleDocumentView } from './print/PrintModuleDocuments';
import {
  SeloOficialGipp,
  SeloVisibilityContext,
  usePrintSealOverride,
} from './print/SeloOficialGipp';
import { PrintableArteStudioView } from './ArteStudioRenderer';
import {
  CERTIFICATE_LAYOUTS,
  CertificateLayoutId,
  canManageCertificateLayouts,
  resolveCertificateLayoutId,
  usePrintCertificateLayoutOverride,
} from '../utils/certificateLayouts';

// Modos que já incluem o Selo Oficial GIPP embutido nativamente no layout
const NATIVE_SEAL_MODES = new Set([
  'livro_ata_registro',
  'secretaria_livro_atas',
  'pastor_ata',
  'rel_ata_reuniao',
  'rel_carta_desligamento_recomendacao',
  'rel_carta_convite',
  'recibo',
  'dp_termo_voluntariado',
  'dp_rescisao_trct',
  'contrato_saas',
]);

const A4_PORTRAIT_PX = 794;
const A4_LANDSCAPE_PX = 1123;

const OFFICIAL_REPORT_MODES = new Set([
  'rel_fluxo',
  'rel_ebd',
  'rel_missoes',
  'rel_carnes',
  'rel_igreja',
  'rel_membros_lista',
  'rel_ficha_membro',
  'rel_carta_convite',
  'rel_ministerios',
  'rel_corpo_ministerial',
  'rel_contador',
  'rel_ata_reuniao',
  'rel_aniversariantes',
  'rel_planejamento_anual',
  'rel_carta_desligamento_recomendacao',
  'rel_dinamico',
]);

const MODE_LABELS: Record<string, string> = {
  cert_batismo: 'Certificado de Batismo nas Águas',
  cert_consagracao: 'Certificado de Consagração Ministerial',
  cert_crianca: 'Certificado de Apresentação de Criança',
  cert_casamento: 'Certificado de Casamento Religioso',
  cert_aniversario_casamento: 'Certificado de Aniversário de Casamento (Bodas)',
  cert_curso: 'Certificado de Curso / Teologia',
  cert_evento: 'Certificado de Participação em Evento',
  cert_ebd: 'Certificado da Escola Bíblica Dominical',
  carteirinha: 'Carteirinha Oficial de Membro',
  carteirinha_custom: 'Lote de Carteirinhas Personalizadas',
  credenciais_lote: 'Credenciais Eclesiásticas em Lote',
  carne_print: 'Carnê Oficial de Contribuição',
  arte_studio: 'Arte & Apresentação — Estúdio de Artes GIPP',
  rel_fluxo: 'Relatório de Fluxo de Caixa',
  rel_ebd: 'Relatório Geral da EBD',
  rel_missoes: 'Relatório Consolidado de Missões',
  rel_carnes: 'Relatório de Carnês e Contas',
  rel_igreja: 'Ficha Institucional da Igreja',
  rel_membros_lista: 'Listagem Geral de Membros',
  rel_ficha_membro: 'Ficha Cadastral de Membro',
  rel_carta_convite: 'Carta Convite Oficial',
  rel_ministerios: 'Relatório de Ministérios',
  rel_corpo_ministerial: 'Relação do Corpo Ministerial',
  rel_contador: 'Balancete Analítico p/ Contador',
  rel_ata_reuniao: 'Ata de Reunião Eclesiástica',
  rel_aniversariantes: 'Relatório de Aniversariantes',
  rel_planejamento_anual: 'Planejamento Anual Orçamentário',
  rel_carta_desligamento_recomendacao: 'Carta de Recomendação / Desligamento',
  rel_dinamico: 'Relatório Dinâmico Consolidado',
  recibo: 'Recibo Oficial (2 Vias)',
  rel_inadimplentes: 'Relatório de Inadimplentes',
  rel_auditoria_financeira: 'Auditoria Financeira Mensal',
  rel_auditoria_sistema: 'Auditoria e Logs do Sistema',
  rel_frotas: 'Relatório de Gestão de Frotas',
  rel_cifra_musica: 'Cifra Musical de Louvor',
  membro_escala_print: 'Escala de Compromissos',
  celula_relatorio: 'Relatório de Célula',
  livro_ata_registro: 'Livro de Atas — Assentamento',
  secretaria_livro_atas: 'Livro de Atas — Secretaria',
  pastor_ata: 'Ata Pastoral',
  ficha_secretaria_contato: 'Ficha de Contato — Secretaria',
  rel_secretaria_contatos: 'Lista de Contatos — Secretaria',
  rel_evento_unico: 'Comunicado de Evento',
  dp_contracheque: 'Holerite / Contracheque',
  dp_contracheque_lote: 'Contracheques em Lote',
  dp_folha_ponto: 'Relatório de Folha Individual de Ponto',
  dp_folha_ponto_lote: 'Folhas de Ponto em Lote',
  dp_funcionarios_lista: 'Relatório de Departamento Pessoal',
  dp_termo_voluntariado: 'Termo de Voluntariado (Lei 9.608/98)',
  dp_rescisao_trct: 'Demonstrativo de Rescisão (TRCT)',
  rel_ia_aconselhamento: 'Estratégia Pastoral Familiar',
  rel_ia_culto_domestico: 'Roteiro de Culto Doméstico',
  rel_familia_boda: 'Relatório de Boda e Ministração Bíblica',
  rel_familia_bodas_catalogo: 'Catálogo de Bodas e Ministrações Bíblicas',
  rel_familia_aniversarios_casamento: 'Relatório de Aniversários de Casamento e Reflexões Bíblicas',
  rel_ebd_imprimir: 'Estudo Didático EBD',
  rel_apostila: 'Apostila Teológica GIPP',
  nf_servico: 'Fatura de Serviço SaaS GIPP',
  contrato_saas: 'Contrato de Licenciamento SaaS GIPP',
};

const normalizeScaleFactor = (contentScale?: number): number => {
  if (!contentScale || !Number.isFinite(contentScale)) return 1;
  return contentScale > 10 ? contentScale / 100 : contentScale;
};

// ============================================================================
// INDICADORES VISUAIS DE QUEBRA DE PÁGINA A4 (SOMENTE NA PRÉVIA EM TELA)
// ============================================================================
export const PageBoundaryIndicators: React.FC<{
  orientation?: string;
  marginType?: string;
  containerHeight?: number;
}> = ({ orientation = 'portrait', containerHeight = 0 }) => {
  const pageHeightPx = orientation === 'landscape' ? A4_PORTRAIT_PX : A4_LANDSCAPE_PX;
  if (!containerHeight || containerHeight <= pageHeightPx + 24) return null;

  const pageCount = Math.ceil(containerHeight / pageHeightPx);
  const breaks = Array.from({ length: pageCount - 1 }, (_, idx) => idx + 1);

  return (
    <div className="pointer-events-none absolute inset-0 z-20 no-print" aria-hidden="true">
      {breaks.map((pageNum) => (
        <div
          key={pageNum}
          style={{ top: `${pageNum * pageHeightPx}px` }}
          className="absolute left-0 right-0 flex items-center"
        >
          <div className="w-full border-t-2 border-dashed border-indigo-400/70" />
          <span className="absolute right-3 -top-3 bg-indigo-600 text-white text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded shadow-xs whitespace-nowrap">
            Fim Pág. {pageNum} • Início Pág. {pageNum + 1}
          </span>
        </div>
      ))}
    </div>
  );
};

// ============================================================================
// MOTOR DE RENDERIZAÇÃO DO DOCUMENTO (PRINT SYSTEM)
// ============================================================================
export const PrintSystem: React.FC<{
  mode?: string | boolean | null;
  data?: any;
  palette?: string;
  marginType?: string;
  contentScale?: number;
  orientation?: string;
}> = ({
  mode,
  data,
  palette = 'cinza',
  marginType = 'abnt',
  contentScale = 100,
  orientation = 'portrait',
}) => {
  const [sealOverride] = usePrintSealOverride();
  if (!mode) return null;

  const modeStr = typeof mode === 'string' ? mode : '';
  const isCert = modeStr.startsWith('cert_');
  const isCardOrCarne =
    modeStr === 'carteirinha' ||
    modeStr === 'carteirinha_custom' ||
    modeStr === 'credenciais_lote' ||
    modeStr === 'carne_print';
  const hasNativeSeal = isCert || NATIVE_SEAL_MODES.has(modeStr);
  const defaultSealEnabled =
    typeof data?.incluirSelo === 'boolean' ? data.incluirSelo : hasNativeSeal;
  const effectiveSealEnabled = sealOverride !== null ? sealOverride : defaultSealEnabled;

  const theme = getPaletteTheme(palette);
  const scaleFactor = normalizeScaleFactor(contentScale);
  const margins = resolveMarginMm(marginType, isCert);

  // Certificados possuem dimensões fixas A4 Paisagem 1123x794 sem margem externa
  if (isCert) {
    return (
      <SeloVisibilityContext.Provider value={effectiveSealEnabled}>
        <div
          className="bg-white text-slate-900 print-block"
          style={{
            width: `${A4_LANDSCAPE_PX}px`,
            minHeight: `${A4_PORTRAIT_PX}px`,
            transform: scaleFactor !== 1 ? `scale(${scaleFactor})` : undefined,
            transformOrigin: 'top left',
          }}
        >
          <PrintCertificateView mode={modeStr} data={data} />
        </div>
      </SeloVisibilityContext.Provider>
    );
  }

  // Estúdio de Artes GIPP — Impressão colorida de artes e slides em A4
  if (modeStr === 'arte_studio') {
    const arteW = orientation === 'landscape' ? A4_LANDSCAPE_PX : A4_PORTRAIT_PX;
    return (
      <div
        className="bg-white text-slate-900 print-block"
        style={{
          width: `${arteW}px`,
          transform: scaleFactor !== 1 ? `scale(${scaleFactor})` : undefined,
          transformOrigin: 'top left',
        }}
      >
        <PrintableArteStudioView data={data} orientation={orientation} />
      </div>
    );
  }

  const renderInnerContent = () => {
    if (modeStr === 'carteirinha' || modeStr === 'carteirinha_custom' || modeStr === 'credenciais_lote') {
      return <PrintCardView mode={modeStr} data={data} />;
    }

    if (modeStr === 'carne_print') {
      return <PrintCarneView data={data} />;
    }

    if (OFFICIAL_REPORT_MODES.has(modeStr)) {
      return <PrintOfficialReportView mode={modeStr} data={data} palette={theme} />;
    }

    const moduleDoc = <PrintModuleDocumentView mode={mode} data={data} palette={theme} />;
    const knownModuleModes = new Set([
      'recibo',
      'rel_inadimplentes',
      'rel_auditoria_financeira',
      'rel_auditoria_sistema',
      'rel_frotas',
      'rel_cifra_musica',
      'membro_escala_print',
      'celula_relatorio',
      'livro_ata_registro',
      'secretaria_livro_atas',
      'pastor_ata',
      'ficha_secretaria_contato',
      'rel_secretaria_contatos',
      'rel_evento_unico',
      'dp_contracheque',
      'dp_contracheque_lote',
      'dp_folha_ponto',
      'dp_folha_ponto_lote',
      'dp_funcionarios_lista',
      'dp_termo_voluntariado',
      'dp_rescisao_trct',
      'rel_ia_aconselhamento',
      'rel_ia_culto_domestico',
      'rel_familia_boda',
      'rel_familia_bodas_catalogo',
      'rel_familia_aniversarios_casamento',
      'rel_ebd_imprimir',
      'rel_apostila',
      'nf_servico',
      'contrato_saas',
    ]);

    if (mode === true || data?.tipo === 'Ponto' || knownModuleModes.has(modeStr)) {
      return moduleDoc;
    }

    // Fallback estruturado com timbre oficial GIPP para qualquer modo genérico/futuro
    const title = safeText(data?.titulo || data?.nome || modeStr.replace(/_/g, ' ') || 'Documento Oficial');
    const subtitle = safeText(data?.subtitulo || data?.descricao || '');
    const body = safeText(data?.conteudo || data?.texto || '');

    return (
      <div className="bg-white text-slate-900">
        <PrintHeader igreja={data?.igreja} title={title} subtitle={subtitle} palette={theme} />
        {body ? (
          <div className="whitespace-pre-wrap text-xs leading-relaxed">{body}</div>
        ) : (
          <div className="text-xs text-slate-600">
            Documento preparado pelo Motor de Impressão GIPP.
          </div>
        )}
        <PrintFooter igreja={data?.igreja} />
      </div>
    );
  };

  const sheetWidth = orientation === 'landscape' ? A4_LANDSCAPE_PX : A4_PORTRAIT_PX;

  return (
    <div
      className="bg-white text-slate-900 print-block box-border"
      style={{
        width: `${sheetWidth}px`,
        paddingTop: isCardOrCarne ? '12px' : `${margins.top}mm`,
        paddingBottom: isCardOrCarne ? '12px' : `${margins.bottom}mm`,
        paddingLeft: isCardOrCarne ? '12px' : `${margins.left}mm`,
        paddingRight: isCardOrCarne ? '12px' : `${margins.right}mm`,
      }}
    >
      <SeloVisibilityContext.Provider value={effectiveSealEnabled}>
        <div
          style={{
            transform: scaleFactor !== 1 ? `scale(${scaleFactor})` : undefined,
            transformOrigin: 'top left',
            width: scaleFactor !== 1 ? `${(100 / scaleFactor).toFixed(2)}%` : '100%',
          }}
        >
          {renderInnerContent()}
          {effectiveSealEnabled && !hasNativeSeal && !isCardOrCarne && (
            <div className="mt-6 pt-3 border-t border-slate-200 flex justify-end avoid-break">
              <SeloOficialGipp
                igreja={data?.igreja}
                tipoDocumento={MODE_LABELS[modeStr] || safeText(data?.titulo || 'Documento Oficial GIPP')}
                titular={safeText(data?.membro?.nome || data?.colaborador?.nome || data?.titulo || '')}
                protocolo={`GIPP-${(modeStr || 'DOC').replace(/[^a-z0-9]/gi, '').slice(0, 6).toUpperCase()}-${new Date().getFullYear()}`}
                size="standard"
              />
            </div>
          )}
        </div>
      </SeloVisibilityContext.Provider>
    </div>
  );
};

// ============================================================================
// ESTÚDIO DE PRÉ-VISUALIZAÇÃO — MOTOR DE IMPRESSÃO DO GIPP
// ============================================================================
export const DocumentPreviewModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  mode?: string | boolean | null;
  data?: any;
  palette?: string;
  setPalette?: (v: any) => void;
  marginType?: string;
  setMarginType?: (v: any) => void;
  orientation?: string;
  setOrientation?: (v: any) => void;
  contentScale?: number;
  setContentScale?: (v: number) => void;
}> = ({
  isOpen,
  onClose,
  mode,
  data,
  palette = 'cinza',
  setPalette,
  marginType = 'abnt',
  setMarginType,
  orientation = 'portrait',
  setOrientation,
  contentScale = 100,
  setContentScale,
}) => {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const [previewZoom, setPreviewZoom] = useState<number>(85);
  const [showPageGuides, setShowPageGuides] = useState<boolean>(true);
  const [sheetHeight, setSheetHeight] = useState<number>(0);
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);
  const [pdfSuccess, setPdfSuccess] = useState<boolean>(false);
  const [customMargins, setCustomMargins] = useState({ top: 15, bottom: 15, left: 15, right: 15 });

  const churchCtx = useContext(ChurchContext) || {};
  const canEditCertLayouts = canManageCertificateLayouts(churchCtx?.user);

  const [sealOverride, setSealOverride] = usePrintSealOverride();
  const [certLayoutOverride, setCertLayoutOverride] = usePrintCertificateLayoutOverride();

  const modeStr = typeof mode === 'string' ? mode : '';
  const isCert = modeStr.startsWith('cert_');
  const isAcademicTranscript = modeStr === 'cert_curso' && Array.isArray(data?.extra?.notas);
  const isCertificateArtwork = isCert && !isAcademicTranscript;
  const activeCertLayoutId: CertificateLayoutId =
    (canEditCertLayouts ? certLayoutOverride : null) ||
    resolveCertificateLayoutId(
      data?.igreja,
      data?.moduleKey || data?.extra?.moduleKey || modeStr,
      data?.layoutId || data?.extra?.layoutId || null,
      modeStr
    );
  const isCardOrCarne =
    modeStr === 'carteirinha' ||
    modeStr === 'carteirinha_custom' ||
    modeStr === 'credenciais_lote' ||
    modeStr === 'carne_print' ||
    modeStr === 'arte_studio';
  const hasNativeSeal = isCert || NATIVE_SEAL_MODES.has(modeStr);
  const defaultSealEnabled =
    typeof data?.incluirSelo === 'boolean' ? data.incluirSelo : hasNativeSeal;
  const effectiveSealEnabled = sealOverride !== null ? sealOverride : defaultSealEnabled;

  // Reinicia os overrides sempre que abrir um novo documento para respeitar a preferência padrão ou escolhida na tela anterior
  useEffect(() => {
    if (isOpen) {
      setSealOverride(null);
      setCertLayoutOverride(null);
    }
  }, [isOpen, mode, data, setSealOverride, setCertLayoutOverride]);

  const docTitle =
    (mode === true || data?.tipo === 'Ponto' ? 'Folha de Registro de Ponto' : MODE_LABELS[modeStr]) ||
    safeText(data?.titulo || 'Documento Oficial GIPP');

  const bodaSharePayload = useMemo(() => {
    if (modeStr !== 'rel_familia_boda') return null;
    return buildBodaParabensPayload({
      casal: data?.casal,
      anos: Number(data?.anos ?? data?.boda?.anos ?? 0),
      boda: data?.boda,
      churchName: data?.igreja?.nome || 'Assembleia de Deus',
      formattedDate: data?.formattedDate,
      telefone: data?.telefone,
      email: data?.email,
    });
  }, [modeStr, data]);

  const sheetWidthPx = orientation === 'landscape' ? A4_LANDSCAPE_PX : A4_PORTRAIT_PX;
  const pageHeightPx = orientation === 'landscape' ? A4_PORTRAIT_PX : A4_LANDSCAPE_PX;
  const estimatedPages = useMemo(
    () => (isCert ? 1 : Math.max(1, Math.ceil((sheetHeight || pageHeightPx) / pageHeightPx))),
    [isCert, sheetHeight, pageHeightPx]
  );

  const normalizedScalePct = contentScale > 10 ? Math.round(contentScale) : Math.round((contentScale || 1) * 100);

  // Ajusta o zoom inicial de acordo com a largura da janela para o documento caber confortavelmente na tela
  useEffect(() => {
    if (!isOpen) return;
    const calcInitialZoom = () => {
      const avail = Math.max(320, window.innerWidth - 96);
      const fit = Math.floor((avail / sheetWidthPx) * 100);
      setPreviewZoom(Math.min(100, Math.max(45, fit)));
    };
    calcInitialZoom();
  }, [isOpen, sheetWidthPx]);

  // Observa altura real da folha para desenhar as guias de quebra de página
  useEffect(() => {
    if (!isOpen || !sheetRef.current) return;
    const el = sheetRef.current;
    const update = () => setSheetHeight(el.scrollHeight);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isOpen, mode, data, orientation, marginType, contentScale]);

  // Tecla ESC fecha o estúdio
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Auto-Fit Inteligente: detecta transbordamento horizontal de tabelas/blocos e calcula a escala ideal
  const handleAutoFit = () => {
    if (!sheetRef.current || !setContentScale) return;
    const el = sheetRef.current;
    const clientW = el.clientWidth;
    const scrollW = el.scrollWidth;
    if (scrollW > clientW + 2) {
      const ratio = Math.floor((clientW / scrollW) * 100);
      setContentScale(Math.max(55, Math.min(100, ratio - 1)));
    } else {
      setContentScale(100);
    }
  };

  // Exportação PDF Ultra HD (html2canvas scale 2 + jsPDF A4 multi-páginas)
  const handleDownloadPdf = async () => {
    if (!sheetRef.current || isExportingPdf) return;
    setIsExportingPdf(true);
    setPdfSuccess(false);
    try {
      const el = sheetRef.current;
      const canvas = await html2canvas(el, {
        scale: 2,
        useCORS: true,
        allowTaint: false,
        backgroundColor: '#ffffff',
        logging: false,
        windowWidth: sheetWidthPx,
      });

      const isLnd = orientation === 'landscape' || isCert;
      const pdf = new jsPDF({
        orientation: isLnd ? 'landscape' : 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const pdfW = pdf.internal.pageSize.getWidth();
      const pdfH = pdf.internal.pageSize.getHeight();
      const imgData = canvas.toDataURL('image/jpeg', 0.96);

      if (isCert) {
        pdf.addImage(imgData, 'JPEG', 0, 0, pdfW, pdfH, undefined, 'FAST');
      } else {
        const imgHeightMm = (canvas.height * pdfW) / canvas.width;
        let heightLeft = imgHeightMm;
        let position = 0;

        pdf.addImage(imgData, 'JPEG', 0, position, pdfW, imgHeightMm, undefined, 'FAST');
        heightLeft -= pdfH;

        while (heightLeft > 2) {
          position = heightLeft - imgHeightMm;
          pdf.addPage();
          pdf.addImage(imgData, 'JPEG', 0, position, pdfW, imgHeightMm, undefined, 'FAST');
          heightLeft -= pdfH;
        }
      }

      const safeFile = docTitle
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9]+/g, '_')
        .replace(/^_|_$/g, '')
        .toLowerCase();
      pdf.save(`gipp_${safeFile}_${new Date().toISOString().slice(0, 10)}.pdf`);
      setPdfSuccess(true);
      setTimeout(() => setPdfSuccess(false), 2400);
    } catch (err) {
      console.error('Erro ao exportar PDF no Motor de Impressão GIPP:', err);
      window.print();
    } finally {
      setIsExportingPdf(false);
    }
  };

  const isCustomMargin = typeof marginType === 'string' && marginType.startsWith('custom:');

  const applyCustomMargin = (next: typeof customMargins) => {
    setCustomMargins(next);
    if (setMarginType) {
      setMarginType(`custom:${next.top},${next.bottom},${next.left},${next.right}`);
    }
  };

  const modalContent = (
    <div className="fixed inset-0 z-[12000] flex flex-col bg-slate-950/80 backdrop-blur-sm no-print">
      {/* TOP BAR — MARCA MOTOR DE IMPRESSÃO GIPP + AÇÕES PRINCIPAIS */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0 shadow-xs">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Printer size={20} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/60">
                Motor de Impressão GIPP
              </span>
              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                A4 {orientation === 'landscape' ? 'Paisagem (1123px)' : 'Retrato (794px)'} • {estimatedPages}{' '}
                {estimatedPages === 1 ? 'página' : 'páginas'}
              </span>
            </div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate mt-0.5">
              {docTitle}
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {bodaSharePayload && (
            <>
              <a
                href={bodaSharePayload.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-green-600 hover:bg-green-700 px-3 py-2 text-xs font-bold text-white shadow-xs transition-colors whitespace-nowrap"
                title={
                  bodaSharePayload.cleanPhone
                    ? `Enviar parabéns com texto da boda para ${data?.telefone}`
                    : 'Enviar parabéns com texto da boda pelo WhatsApp'
                }
              >
                <MessageCircle size={14} />
                WhatsApp
              </a>
              <a
                href={bodaSharePayload.mailtoUrl}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 px-3 py-2 text-xs font-bold text-white shadow-xs transition-colors whitespace-nowrap"
                title={
                  bodaSharePayload.cleanEmail
                    ? `Enviar parabéns por e-mail para ${bodaSharePayload.cleanEmail}`
                    : 'Enviar parabéns com texto da boda por E-mail'
                }
              >
                <Mail size={14} />
                E-mail
              </a>
            </>
          )}

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={isExportingPdf}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer"
            title="Exportar documento em PDF Ultra Resolução"
          >
            {isExportingPdf ? (
              <Loader2 size={14} className="animate-spin" />
            ) : pdfSuccess ? (
              <Check size={14} />
            ) : (
              <Download size={14} />
            )}
            {isExportingPdf ? 'Gerando PDF...' : pdfSuccess ? 'PDF Salvo!' : 'Baixar PDF (Ultra HD)'}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer"
          >
            <Printer size={14} />
            Imprimir Agora
          </button>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
            aria-label="Fechar pré-visualização"
            title="Fechar (ESC)"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* BARRA DE CONTROLES DO MOTOR DE IMPRESSÃO (PALETAS, MARGENS, ORIENTAÇÃO, ESCALA, AUTO-FIT, ZOOM) */}
      <div className="bg-slate-50 dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          {/* Paleta de Cores */}
          {setPalette && !isCert && (
            <div className="flex items-center gap-1.5">
              <Palette size={14} className="text-slate-400 shrink-0" />
              <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-0.5">
                {(['cinza', 'azul', 'verde'] as const).map((pKey) => {
                  const active = palette === pKey;
                  const dotColor =
                    pKey === 'cinza' ? 'bg-slate-700' : pKey === 'azul' ? 'bg-blue-700' : 'bg-emerald-700';
                  return (
                    <button
                      key={pKey}
                      type="button"
                      onClick={() => setPalette(pKey)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                        active
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full ${active ? 'bg-white' : dotColor}`} />
                      {pKey === 'cinza' ? 'Cinza P&B' : pKey === 'azul' ? 'Azul' : 'Verde'}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {isCertificateArtwork && canEditCertLayouts && (
            <div className="flex items-center gap-1.5">
              <LayoutTemplate size={14} className="text-indigo-500 shrink-0" />
              <select
                value={activeCertLayoutId}
                onChange={(e) => setCertLayoutOverride(e.target.value as CertificateLayoutId)}
                className="rounded-lg border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-slate-800 dark:text-slate-100 cursor-pointer outline-none focus:border-indigo-500"
                title="Alternar entre os 8 modelos oficiais de layout do certificado em tempo real"
              >
                {CERTIFICATE_LAYOUTS.map((l) => (
                  <option key={l.id} value={l.id}>
                    Layout {l.numero}: {l.nome}
                  </option>
                ))}
              </select>
            </div>
          )}

          {isCert && (!isCertificateArtwork || !canEditCertLayouts) && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60 text-[11px] font-semibold">
              <Sparkles size={13} />{' '}
              {isAcademicTranscript
                ? 'Histórico Acadêmico (A4 Paisagem)'
                : 'Certificado Oficial (A4 Paisagem)'}
            </span>
          )}

          {/* Margens */}
          {setMarginType && !isCert && (
            <div className="flex items-center gap-1.5">
              <SlidersHorizontal size={14} className="text-slate-400 shrink-0" />
              <select
                value={isCustomMargin ? 'custom' : marginType}
                onChange={(e) => {
                  if (e.target.value === 'custom') {
                    applyCustomMargin(customMargins);
                  } else {
                    setMarginType(e.target.value);
                  }
                }}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
                title="Margens Físicas de Impressão"
              >
                <option value="abnt">Margem ABNT (30/20mm)</option>
                <option value="moderada">Margem Moderada (20mm)</option>
                <option value="estreita">Margem Estreita (15mm)</option>
                <option value="compacta">Margem Compacta (10mm)</option>
                <option value="minima">Margem Mínima (5mm)</option>
                <option value="zero">Sem Margem (0mm)</option>
                <option value="custom">Personalizada (mm)...</option>
              </select>

              {isCustomMargin && (
                <div className="flex items-center gap-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-[10px]">
                  {(['top', 'bottom', 'left', 'right'] as const).map((side) => (
                    <label key={side} className="flex items-center gap-0.5 text-slate-500">
                      <span className="uppercase font-bold">{side[0]}:</span>
                      <input
                        type="number"
                        min={0}
                        max={50}
                        value={customMargins[side]}
                        onChange={(e) =>
                          applyCustomMargin({ ...customMargins, [side]: Math.max(0, Math.min(50, Number(e.target.value) || 0)) })
                        }
                        className="w-9 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-1 py-0.5 text-center text-slate-900 dark:text-slate-100 tabular-nums"
                      />
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Orientação */}
          {setOrientation && !isCert && (
            <div className="flex items-center gap-1.5">
              <FileText size={14} className="text-slate-400 shrink-0" />
              <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-0.5">
                <button
                  type="button"
                  onClick={() => setOrientation('portrait')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
                    orientation === 'portrait'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  Retrato
                </button>
                <button
                  type="button"
                  onClick={() => setOrientation('landscape')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
                    orientation === 'landscape'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  Paisagem
                </button>
              </div>
            </div>
          )}

          {/* Escala do Documento + Auto-Fit Inteligente */}
          {setContentScale && (
            <div className="flex items-center gap-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1">
              <span className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                Escala: <strong className="text-slate-900 dark:text-white tabular-nums">{normalizedScalePct}%</strong>
              </span>
              <input
                type="range"
                min={55}
                max={120}
                step={5}
                value={normalizedScalePct}
                onChange={(e) => setContentScale(Number(e.target.value))}
                className="w-20 accent-indigo-600 cursor-pointer"
                title="Ajustar escala de impressão do conteúdo"
              />
              <button
                type="button"
                onClick={handleAutoFit}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold cursor-pointer transition-colors"
                title="Ajustar automaticamente à largura da página A4"
              >
                <Maximize2 size={11} /> Auto-Fit
              </button>
              {normalizedScalePct !== 100 && (
                <button
                  type="button"
                  onClick={() => setContentScale(100)}
                  className="p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                  title="Restaurar 100%"
                >
                  <RotateCcw size={12} />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Selo Oficial GIPP (Com Selo / Sem Selo) + Zoom de Pré-visualização + Guias de Página */}
        <div className="flex items-center gap-2">
          {!isCardOrCarne && (
            <div
              className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-0.5"
              title="Escolha gerar este documento com ou sem o Selo Oficial GIPP"
            >
              <button
                type="button"
                onClick={() => setSealOverride(true)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                  effectiveSealEnabled
                    ? 'bg-sky-600 text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                <ShieldCheck size={12} /> Com Selo
              </button>
              <button
                type="button"
                onClick={() => setSealOverride(false)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                  !effectiveSealEnabled
                    ? 'bg-slate-700 text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                Sem Selo
              </button>
            </div>
          )}

          {!isCert && (
            <button
              type="button"
              onClick={() => setShowPageGuides((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors ${
                showPageGuides
                  ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
              title="Mostrar/ocultar guias de quebra de página A4"
            >
              <Layers size={12} /> Guias A4
            </button>
          )}

          <div className="inline-flex items-center gap-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-1.5 py-1">
            <button
              type="button"
              onClick={() => setPreviewZoom((z) => Math.max(40, z - 10))}
              className="p-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded cursor-pointer"
              title="Reduzir zoom da prévia"
            >
              <ZoomOut size={13} />
            </button>
            <button
              type="button"
              onClick={() => setPreviewZoom(100)}
              className="px-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200 tabular-nums cursor-pointer"
              title="Zoom 100%"
            >
              {previewZoom}%
            </button>
            <button
              type="button"
              onClick={() => setPreviewZoom((z) => Math.min(150, z + 10))}
              className="p-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded cursor-pointer"
              title="Aumentar zoom da prévia"
            >
              <ZoomIn size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* ÁREA DE FOLHA A4 WYSIWYG */}
      <div className="flex-1 overflow-auto bg-slate-200/90 dark:bg-slate-950 p-6 sm:p-8 custom-scrollbar">
        <div
          className="mx-auto flex justify-center"
          style={{
            minWidth: `${Math.round(sheetWidthPx * (previewZoom / 100))}px`,
          }}
        >
          <div
            style={{
              width: `${Math.round(sheetWidthPx * (previewZoom / 100))}px`,
              height: sheetHeight ? `${Math.round(sheetHeight * (previewZoom / 100))}px` : 'auto',
              position: 'relative',
            }}
          >
            <div
              ref={sheetRef}
              className="relative bg-white shadow-[0_20px_50px_-15px_rgba(15,23,42,0.35)] ring-1 ring-slate-300 overflow-hidden origin-top-left"
              style={{
                width: `${sheetWidthPx}px`,
                transform: previewZoom !== 100 ? `scale(${previewZoom / 100})` : undefined,
              }}
            >
              {showPageGuides && !isCert && (
                <PageBoundaryIndicators
                  orientation={orientation}
                  marginType={marginType}
                  containerHeight={sheetHeight}
                />
              )}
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
    </div>
  );

  return createPortal(modalContent, document.body);
};
