import React from 'react';
import {
  User,
  Crown,
  BookOpen,
  ShieldCheck,
  Church,
  Cross,
  Sparkles,
  Award,
  Flame,
  Copy,
  Trash2,
  Lock,
  Unlock,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import {
  CANVAS_H_HORIZONTAL,
  CANVAS_H_VERTICAL,
  CANVAS_W_HORIZONTAL,
  CANVAS_W_VERTICAL,
  CR80_HEIGHT_MM,
  CR80_RADIUS_MM,
  CR80_WIDTH_MM,
  CardElement,
  CardFaceConfig,
  CardFaceKey,
  CardOrientation,
  CarteirinhaTemplateV2,
  resolveCardTokens,
} from '../utils/carteirinhaTemplates';
import { QrCodeImg } from './print/printConfig';
import { SeloOficialGipp } from './print/SeloOficialGipp';
import { safeText } from '../utils/appFormatters';

export type ResizeHandle = 'nw' | 'ne' | 'sw' | 'se' | 'e' | 'w';

interface SnapGuide {
  axis: 'x' | 'y';
  pos: number; // percentage 0-100
}

interface CarteirinhaFaceCanvasProps {
  faceKey: CardFaceKey;
  face: CardFaceConfig;
  orientation: CardOrientation;
  showGippSealOnBack?: boolean;
  membro?: any;
  igreja?: any;
  // Interactive studio props (omit for static/print rendering)
  interactive?: boolean;
  selectedId?: string | null;
  showGrid?: boolean;
  showSafeZone?: boolean;
  snapGuides?: SnapGuide[];
  onSelectElement?: (id: string | null) => void;
  onElementMouseDown?: (e: React.MouseEvent, el: CardElement) => void;
  onResizeMouseDown?: (e: React.MouseEvent, el: CardElement, handle: ResizeHandle) => void;
  onQuickAction?: (action: 'duplicate' | 'delete' | 'lock' | 'up' | 'down', el: CardElement) => void;
  canvasRef?: React.RefObject<HTMLDivElement | null>;
  className?: string;
}

const renderEcclesiasticIcon = (iconName: string | undefined, size: number, color: string) => {
  const props = { size, color, strokeWidth: 1.8 };
  switch (iconName) {
    case 'crown':
      return <Crown {...props} />;
    case 'bible':
      return <BookOpen {...props} />;
    case 'shield':
      return <ShieldCheck {...props} />;
    case 'church':
      return <Church {...props} />;
    case 'cross':
      return <Cross {...props} />;
    case 'award':
      return <Award {...props} />;
    case 'flame':
      return <Flame {...props} />;
    case 'sparkles':
    default:
      return <Sparkles {...props} />;
  }
};

const getPatternBackground = (face: CardFaceConfig): React.CSSProperties => {
  const pattern = face.pattern || 'none';
  if (pattern === 'none') return {};
  const color = face.patternColor || '#ffffff';
  const alpha = Math.max(0.02, Math.min(0.45, (face.patternOpacity ?? 8) / 100));

  // Converter hex simples para rgba para suavidade
  const hexToRgba = (hex: string, a: number) => {
    const clean = hex.replace('#', '');
    if (clean.length === 6) {
      const r = parseInt(clean.slice(0, 2), 16);
      const g = parseInt(clean.slice(2, 4), 16);
      const b = parseInt(clean.slice(4, 6), 16);
      if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
        return `rgba(${r}, ${g}, ${b}, ${a})`;
      }
    }
    return `rgba(255, 255, 255, ${a})`;
  };

  const stroke = hexToRgba(color, alpha);

  if (pattern === 'dots') {
    return {
      backgroundImage: `radial-gradient(${stroke} 1.6px, transparent 1.6px)`,
      backgroundSize: '18px 18px',
    };
  }
  if (pattern === 'diagonal') {
    return {
      backgroundImage: `repeating-linear-gradient(135deg, ${stroke} 0px, ${stroke} 2px, transparent 2px, transparent 14px)`,
    };
  }
  if (pattern === 'grid') {
    return {
      backgroundImage: `linear-gradient(to right, ${stroke} 1px, transparent 1px), linear-gradient(to bottom, ${stroke} 1px, transparent 1px)`,
      backgroundSize: '24px 24px',
    };
  }
  if (pattern === 'guilloche') {
    return {
      backgroundImage: `repeating-radial-gradient(circle at 0 0, transparent 0, transparent 14px, ${stroke} 15px, transparent 16px), repeating-radial-gradient(circle at 100% 100%, transparent 0, transparent 14px, ${stroke} 15px, transparent 16px)`,
    };
  }
  return {};
};

export const CarteirinhaFaceCanvas: React.FC<CarteirinhaFaceCanvasProps> = ({
  faceKey,
  face,
  orientation,
  showGippSealOnBack = true,
  membro,
  igreja,
  interactive = false,
  selectedId = null,
  showGrid = false,
  showSafeZone = false,
  snapGuides = [],
  onSelectElement,
  onElementMouseDown,
  onResizeMouseDown,
  onQuickAction,
  canvasRef,
  className = '',
}) => {
  const width = orientation === 'vertical' ? CANVAS_W_VERTICAL : CANVAS_W_HORIZONTAL;
  const height = orientation === 'vertical' ? CANVAS_H_VERTICAL : CANVAS_H_HORIZONTAL;

  const baseBackground: React.CSSProperties =
    face.bgType === 'gradient'
      ? {
          backgroundImage: `linear-gradient(${face.bgAngle ?? 135}deg, ${face.bgColor || '#1e3a8a'} 0%, ${face.bgColor2 || '#0f172a'} 100%)`,
          backgroundColor: face.bgColor || '#1e3a8a',
        }
      : {
          backgroundColor: face.bgColor || '#ffffff',
        };

  const regNum = safeText(
    membro?.numero_registro ||
      membro?.registro ||
      (membro?.id ? String(membro.id).slice(-6).toUpperCase() : '000482')
  );
  const qrPayload = `GIPP-ID|${regNum}|${safeText(membro?.nome || 'MEMBRO')}|${safeText(membro?.cargo || 'MEMBRO')}`;

  return (
    <div
      ref={canvasRef}
      onMouseDown={() => {
        if (interactive && onSelectElement) onSelectElement(null);
      }}
      className={`relative overflow-hidden select-none ${className}`}
      style={{
        width: `${width}px`,
        height: `${height}px`,
        borderRadius: '31.8px', // 3.18mm exatos no espaço 10px/mm (padrão CR80)
        border: face.borderColor ? `2px solid ${face.borderColor}` : '1px solid #cbd5e1',
        ...baseBackground,
        printColorAdjust: 'exact',
        WebkitPrintColorAdjust: 'exact',
      }}
    >
      {/* Imagem de fundo personalizada */}
      {face.bgImage && (
        <img
          src={face.bgImage}
          alt=""
          crossOrigin="anonymous"
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          style={{ opacity: (face.bgImageOpacity ?? 100) / 100 }}
        />
      )}

      {/* Textura / padrão geométrico de segurança */}
      {face.pattern && face.pattern !== 'none' && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={getPatternBackground(face)}
        />
      )}

      {/* Grade de alinhamento (somente modo estúdio) */}
      {interactive && showGrid && (
        <div
          className="absolute inset-0 pointer-events-none z-[45]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(99,102,241,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(99,102,241,0.16) 1px, transparent 1px)',
            backgroundSize: '42.8px 42.8px',
          }}
        />
      )}

      {/* Margem de segurança de impressão (3mm = 30px) */}
      {interactive && showSafeZone && (
        <div
          className="absolute pointer-events-none z-[46] border border-dashed border-sky-500/70 rounded-[20px]"
          style={{ inset: '30px' }}
        >
          <span className="absolute -top-5 left-2 text-[10px] font-mono font-bold text-sky-600 bg-white/85 px-1.5 py-0.5 rounded">
            Área Segura 3mm
          </span>
        </div>
      )}

      {/* Guias magnéticas estilo Canva */}
      {interactive &&
        snapGuides.map((g, i) =>
          g.axis === 'x' ? (
            <div
              key={`gx-${i}`}
              className="absolute top-0 bottom-0 w-[1.5px] bg-fuchsia-500 pointer-events-none z-[60]"
              style={{ left: `${g.pos}%` }}
            />
          ) : (
            <div
              key={`gy-${i}`}
              className="absolute left-0 right-0 h-[1.5px] bg-fuchsia-500 pointer-events-none z-[60]"
              style={{ top: `${g.pos}%` }}
            />
          )
        )}

      {/* Dica sutil para prancheta criada do zero (somente no editor interativo) */}
      {interactive &&
        (face.elements || []).filter(
          (el) =>
            el.visible && !(el.type === 'selo_gipp' && faceKey === 'back' && !showGippSealOnBack)
        ).length === 0 && (
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-12 text-center z-[5]">
            <div className="px-6 py-4 rounded-2xl border-2 border-dashed border-indigo-400/50 bg-indigo-500/5 backdrop-blur-[1px]">
              <p className="text-[22px] font-bold text-indigo-500/90">
                Prancheta em Branco ({faceKey === 'front' ? 'Frente' : 'Verso'})
              </p>
              <p className="text-[15px] font-medium text-slate-500 mt-1">
                Use as abas à esquerda (Dados, Texto, Elementos ou Fundo) para montar sua carteirinha do zero.
              </p>
            </div>
          </div>
        )}

      {/* Camadas / Elementos do Cartão */}
      {(face.elements || []).map((el) => {
        if (!el.visible) return null;
        if (el.type === 'selo_gipp' && faceKey === 'back' && !showGippSealOnBack) return null;

        const isSelected = interactive && selectedId === el.id;
        const boxW = el.w ? (el.w / 100) * width : undefined;
        const boxH = el.h ? (el.h / 100) * height : undefined;

        const commonStyle: React.CSSProperties = {
          position: 'absolute',
          left: `${el.x}%`,
          top: `${el.y}%`,
          width: boxW !== undefined ? `${boxW}px` : undefined,
          height: boxH !== undefined ? `${boxH}px` : undefined,
          transform: `translate(-50%, -50%)${el.rotation ? ` rotate(${el.rotation}deg)` : ''}`,
          opacity: (el.opacity ?? 100) / 100,
          zIndex: isSelected ? 40 : undefined,
        };

        const renderSelectionChrome = () => {
          if (!isSelected) return null;
          const handles: { key: ResizeHandle; cls: string; cursor: string }[] =
            el.type === 'text' || el.type === 'line'
              ? [
                  { key: 'w', cls: '-left-1.5 top-1/2 -translate-y-1/2', cursor: 'ew-resize' },
                  { key: 'e', cls: '-right-1.5 top-1/2 -translate-y-1/2', cursor: 'ew-resize' },
                ]
              : [
                  { key: 'nw', cls: '-left-1.5 -top-1.5', cursor: 'nwse-resize' },
                  { key: 'ne', cls: '-right-1.5 -top-1.5', cursor: 'nesw-resize' },
                  { key: 'sw', cls: '-left-1.5 -bottom-1.5', cursor: 'nesw-resize' },
                  { key: 'se', cls: '-right-1.5 -bottom-1.5', cursor: 'nwse-resize' },
                ];

          return (
            <>
              <div className="absolute -inset-[2px] border-2 border-indigo-500 rounded-[4px] pointer-events-none" />
              {!el.locked &&
                handles.map((h) => (
                  <div
                    key={h.key}
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      onResizeMouseDown?.(e, el, h.key);
                    }}
                    className={`absolute w-3.5 h-3.5 bg-white border-2 border-indigo-600 rounded-full shadow-sm z-50 ${h.cls}`}
                    style={{ cursor: h.cursor }}
                  />
                ))}
              {/* Barra flutuante rápida estilo Canva */}
              {onQuickAction && (
                <div
                  onMouseDown={(e) => e.stopPropagation()}
                  className="absolute -top-11 left-1/2 -translate-x-1/2 bg-slate-900 text-white rounded-xl px-1.5 py-1 shadow-xl border border-slate-700 flex items-center gap-0.5 z-50 whitespace-nowrap"
                >
                  <button
                    type="button"
                    onClick={() => onQuickAction('up', el)}
                    className="p-1.5 hover:bg-slate-800 rounded-lg cursor-pointer"
                    title="Trazer para frente"
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickAction('down', el)}
                    className="p-1.5 hover:bg-slate-800 rounded-lg cursor-pointer"
                    title="Enviar para trás"
                  >
                    <ArrowDown size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickAction('duplicate', el)}
                    className="p-1.5 hover:bg-slate-800 rounded-lg cursor-pointer"
                    title="Duplicar (Ctrl+D)"
                  >
                    <Copy size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickAction('lock', el)}
                    className={`p-1.5 hover:bg-slate-800 rounded-lg cursor-pointer ${el.locked ? 'text-amber-400' : ''}`}
                    title={el.locked ? 'Desbloquear' : 'Bloquear camada'}
                  >
                    {el.locked ? <Lock size={13} /> : <Unlock size={13} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickAction('delete', el)}
                    className="p-1.5 hover:bg-rose-600/80 rounded-lg cursor-pointer text-rose-300 hover:text-white"
                    title="Remover camada (Del)"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              )}
            </>
          );
        };

        const interactiveProps = interactive
          ? {
              onMouseDown: (e: React.MouseEvent) => {
                e.stopPropagation();
                onElementMouseDown?.(e, el);
              },
              style: {
                ...commonStyle,
                cursor: el.locked ? 'not-allowed' : 'move',
              },
            }
          : { style: commonStyle };

        // 1. FORMAS / FAIXAS / MOLDURAS
        if (el.type === 'shape') {
          return (
            <div key={el.id} {...interactiveProps}>
              <div
                className="w-full h-full"
                style={{
                  backgroundColor: el.bgColor || el.color || '#1e3a8a',
                  border:
                    el.borderWidth && el.borderColor
                      ? `${el.borderWidth}px solid ${el.borderColor}`
                      : undefined,
                  borderRadius:
                    el.content === 'circle'
                      ? '9999px'
                      : `${el.borderRadius ?? 0}px`,
                  boxShadow: el.shadow ? '0 8px 20px rgba(0,0,0,0.18)' : undefined,
                  printColorAdjust: 'exact',
                  WebkitPrintColorAdjust: 'exact',
                }}
              />
              {renderSelectionChrome()}
            </div>
          );
        }

        // 2. LINHA DIVISÓRIA / LINHA DE ASSINATURA
        if (el.type === 'line') {
          return (
            <div
              key={el.id}
              {...interactiveProps}
              className="flex items-center justify-center"
              style={{
                ...interactiveProps.style,
                height: interactive ? `${Math.max(12, boxH ?? 3)}px` : `${Math.max(2, boxH ?? 3)}px`,
              }}
            >
              <div
                className="w-full"
                style={{
                  height: `${Math.max(2, boxH ?? 3)}px`,
                  backgroundColor: el.bgColor || el.color || '#334155',
                  borderRadius: '999px',
                }}
              />
              {renderSelectionChrome()}
            </div>
          );
        }

        // 3. LOGO DA IGREJA
        if (el.type === 'logo') {
          const logoSrc = igreja?.logo || igreja?.logo_url;
          return (
            <div key={el.id} {...interactiveProps}>
              <div
                className="w-full h-full overflow-hidden flex items-center justify-center p-1.5"
                style={{
                  backgroundColor: el.bgColor || '#ffffff',
                  border:
                    el.borderWidth && el.borderColor
                      ? `${el.borderWidth}px solid ${el.borderColor}`
                      : undefined,
                  borderRadius: `${el.borderRadius ?? 12}px`,
                }}
              >
                {logoSrc ? (
                  <img
                    src={logoSrc}
                    alt="Logo da Igreja"
                    crossOrigin="anonymous"
                    className="w-full h-full object-contain pointer-events-none"
                  />
                ) : (
                  <span className="font-black text-[#1e3a8a] text-[22px] tracking-tighter">
                    GIPP
                  </span>
                )}
              </div>
              {renderSelectionChrome()}
            </div>
          );
        }

        // 4. FOTO 3x4 DO MEMBRO
        if (el.type === 'image') {
          const photoSrc = membro?.foto || membro?.foto_url;
          return (
            <div key={el.id} {...interactiveProps}>
              <div
                className="w-full h-full overflow-hidden flex flex-col items-center justify-center"
                style={{
                  backgroundColor: el.bgColor || '#e2e8f0',
                  border: `${el.borderWidth ?? 2}px solid ${el.borderColor || '#cbd5e1'}`,
                  borderRadius: `${el.borderRadius ?? 14}px`,
                  boxShadow: el.shadow ? '0 8px 18px rgba(0,0,0,0.22)' : undefined,
                }}
              >
                {photoSrc ? (
                  <img
                    src={photoSrc}
                    alt="Foto 3x4"
                    crossOrigin="anonymous"
                    className="w-full h-full object-cover pointer-events-none"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center text-slate-400">
                    <User size={54} strokeWidth={1.6} />
                    <span className="text-[14px] font-bold uppercase tracking-widest mt-1.5">
                      Foto 3x4
                    </span>
                  </div>
                )}
              </div>
              {renderSelectionChrome()}
            </div>
          );
        }

        // 5. QR CODE DE VALIDAÇÃO REAL
        if (el.type === 'qr') {
          const innerSize = Math.max(60, Math.round(Math.min(boxW ?? 140, boxH ?? 140) - 16));
          return (
            <div key={el.id} {...interactiveProps}>
              <div
                className="w-full h-full flex items-center justify-center p-2"
                style={{
                  backgroundColor: el.bgColor || '#ffffff',
                  border:
                    el.borderWidth && el.borderColor
                      ? `${el.borderWidth}px solid ${el.borderColor}`
                      : '1px solid #cbd5e1',
                  borderRadius: `${el.borderRadius ?? 10}px`,
                }}
              >
                <QrCodeImg value={qrPayload} size={innerSize} className="w-full h-full object-contain pointer-events-none" />
              </div>
              {renderSelectionChrome()}
            </div>
          );
        }

        // 6. SELO OFICIAL DO GIPP (COMPONENTE AUTÊNTICO DO SISTEMA)
        if (el.type === 'selo_gipp') {
          // O SeloOficialGipp size="compact" renderiza em ~165x77px (306*0.54 x 142*0.54).
          // Escalamos proporcionalmente para caber perfeitamente na caixa (boxW x boxH) no espaço 856x540!
          const targetW = boxW ?? 350;
          const targetH = boxH ?? 156;
          const baseSealW = 165;
          const baseSealH = 77;
          const fitScale = Math.min(targetW / baseSealW, targetH / baseSealH);

          return (
            <div key={el.id} {...interactiveProps} className="flex items-center justify-center">
              <div
                className="pointer-events-none flex items-center justify-center"
                style={{
                  width: `${baseSealW * fitScale}px`,
                  height: `${baseSealH * fitScale}px`,
                  overflow: 'visible',
                }}
              >
                <div
                  style={{
                    transform: `scale(${fitScale})`,
                    transformOrigin: 'center center',
                  }}
                >
                  <SeloOficialGipp
                    igreja={igreja}
                    tipoDocumento="Carteirinha de Membro"
                    tituloAto="SELO OFICIAL GIPP"
                    titular={safeText(membro?.nome || 'MEMBRO OFICIAL')}
                    matricula={regNum}
                    size="compact"
                    forceVisible
                    clickable={false}
                  />
                </div>
              </div>
              {renderSelectionChrome()}
            </div>
          );
        }

        // 7. EMBLEMAS / ÍCONES VETORIAIS ECLESIÁSTICOS
        if (el.type === 'icon') {
          const iconPx = Math.max(24, Math.round(Math.min(boxW ?? 64, boxH ?? 64)));
          return (
            <div key={el.id} {...interactiveProps} className="flex items-center justify-center">
              {renderEcclesiasticIcon(el.content, iconPx, el.color || '#fbbf24')}
              {renderSelectionChrome()}
            </div>
          );
        }

        // 8. TEXTO (COM TAGS DINÂMICAS DO MEMBRO / IGREJA)
        const resolved = resolveCardTokens(el.content, membro, igreja);
        const fontSizePx = Math.round((el.size || 12) * 2.15);

        return (
          <div
            key={el.id}
            {...interactiveProps}
            style={{
              ...interactiveProps.style,
              color: el.color || '#0f172a',
              fontSize: `${fontSizePx}px`,
              fontWeight: el.bold ? 800 : 500,
              fontStyle: el.italic ? 'italic' : 'normal',
              textTransform: el.uppercase ? 'uppercase' : 'none',
              letterSpacing: el.letterSpacing ? `${el.letterSpacing}px` : undefined,
              lineHeight: el.lineHeight ?? (el.wrap ? 1.32 : 1.15),
              fontFamily: el.fontFamily || 'Plus Jakarta Sans, sans-serif',
              textAlign: el.alignment || 'left',
              whiteSpace: el.wrap ? 'normal' : 'nowrap',
              overflow: el.wrap ? 'visible' : 'hidden',
              textOverflow: el.wrap ? 'clip' : 'ellipsis',
              padding: '2px 4px',
            }}
          >
            {resolved}
            {renderSelectionChrome()}
          </div>
        );
      })}
    </div>
  );
};

// ============================================================================
// RENDERIZADOR EM ESCALA FÍSICA CR80 (85,6mm × 53,98mm) PARA MOTOR DE IMPRESSÃO
// ============================================================================
export const PrintableCR80CardPair: React.FC<{
  template: CarteirinhaTemplateV2;
  membro: any;
  igreja: any;
  showCropGuides?: boolean;
}> = ({ template, membro, igreja, showCropGuides = true }) => {
  const isVert = template.orientation === 'vertical';
  const physWmm = isVert ? CR80_HEIGHT_MM : CR80_WIDTH_MM;
  const physHmm = isVert ? CR80_WIDTH_MM : CR80_HEIGHT_MM;
  const virtualW = isVert ? CANVAS_W_VERTICAL : CANVAS_W_HORIZONTAL;
  const virtualH = isVert ? CANVAS_H_VERTICAL : CANVAS_H_HORIZONTAL;

  // CSS standard 96dpi: 1mm = 3.7795275591px -> 85.6mm = 323.5275px -> scale = 323.5275 / 856 = 0.37795275
  const mmScale = 3.7795275591 / 10;

  const renderPhysicalSide = (faceKey: CardFaceKey, label: string) => (
    <div className="flex flex-col items-center">
      <span className="text-[7.5px] font-bold uppercase tracking-widest text-slate-400 mb-1 print:text-slate-400">
        {label} • {physWmm.toFixed(1)} × {physHmm.toFixed(1)} mm
      </span>
      <div
        className={`relative overflow-hidden ${showCropGuides ? 'ring-1 ring-dashed ring-slate-400/80' : ''}`}
        style={{
          width: `${physWmm}mm`,
          height: `${physHmm}mm`,
          borderRadius: `${CR80_RADIUS_MM}mm`,
          printColorAdjust: 'exact',
          WebkitPrintColorAdjust: 'exact',
        }}
      >
        <div
          style={{
            width: `${virtualW}px`,
            height: `${virtualH}px`,
            transform: `scale(${mmScale})`,
            transformOrigin: 'top left',
          }}
        >
          <CarteirinhaFaceCanvas
            faceKey={faceKey}
            face={faceKey === 'front' ? template.front : template.back}
            orientation={template.orientation}
            showGippSealOnBack={template.showGippSealOnBack}
            membro={membro}
            igreja={igreja}
          />
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex flex-wrap items-center justify-center gap-4 avoid-break mb-5">
      {renderPhysicalSide('front', 'FRENTE')}
      {renderPhysicalSide('back', 'VERSO')}
    </div>
  );
};

// ============================================================================
// MINIATURA ESCALADA PARA GALERIA DE MODELOS E MODAL DE CONFIRMAÇÃO
// ============================================================================
export const CarteirinhaThumbnail: React.FC<{
  template: CarteirinhaTemplateV2;
  faceKey?: CardFaceKey;
  membro?: any;
  igreja?: any;
  widthPx?: number;
}> = ({ template, faceKey = 'front', membro, igreja, widthPx = 216 }) => {
  const isVert = template.orientation === 'vertical';
  const virtualW = isVert ? CANVAS_W_VERTICAL : CANVAS_W_HORIZONTAL;
  const virtualH = isVert ? CANVAS_H_VERTICAL : CANVAS_H_HORIZONTAL;
  const scale = widthPx / virtualW;
  const heightPx = Math.round(virtualH * scale);

  return (
    <div
      className="relative overflow-hidden shrink-0 rounded-lg shadow-xs border border-slate-200 dark:border-slate-700"
      style={{ width: `${widthPx}px`, height: `${heightPx}px` }}
    >
      <div
        style={{
          width: `${virtualW}px`,
          height: `${virtualH}px`,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          pointerEvents: 'none',
        }}
      >
        <CarteirinhaFaceCanvas
          faceKey={faceKey}
          face={faceKey === 'front' ? template.front : template.back}
          orientation={template.orientation}
          showGippSealOnBack={template.showGippSealOnBack}
          membro={membro}
          igreja={igreja}
        />
      </div>
    </div>
  );
};
