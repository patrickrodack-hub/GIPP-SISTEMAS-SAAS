import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Church,
  Clock,
  Copy,
  Crown,
  Flame,
  Globe,
  Heart,
  Layers,
  Lock,
  MapPin,
  Megaphone,
  Mic,
  Music,
  Play,
  Plus,
  Shield,
  Sparkles,
  Star,
  StickyNote,
  Trash2,
  Unlock,
  Users,
  X,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import {
  ArteElement,
  ArtePatternKind,
  ArteProject,
  ArteSlide,
  resolveArteTokens,
} from '../utils/arteStudioTemplates';
import { QrCodeImg } from './print/printConfig';

export const ARTE_ICON_OPTIONS: { id: string; label: string }[] = [
  { id: 'flame', label: 'Chama Pentecostal' },
  { id: 'bible', label: 'Bíblia Sagrada' },
  { id: 'crown', label: 'Coroa / Glória' },
  { id: 'church', label: 'Templo / Igreja' },
  { id: 'cross', label: 'Cruz / Cristo' },
  { id: 'shield', label: 'Escudo da Fé' },
  { id: 'globe', label: 'Globo / Missões' },
  { id: 'sparkles', label: 'Estrelas / Avivamento' },
  { id: 'heart', label: 'Coração / Família' },
  { id: 'star', label: 'Estrela Destaque' },
  { id: 'award', label: 'Selo / Honra' },
  { id: 'calendar', label: 'Calendário / Data' },
  { id: 'clock', label: 'Relógio / Horário' },
  { id: 'mapPin', label: 'Local / Endereço' },
  { id: 'mic', label: 'Microfone / Preletor' },
  { id: 'music', label: 'Louvor / Música' },
  { id: 'users', label: 'Congresso / Pessoas' },
  { id: 'megaphone', label: 'Anúncio / Convite' },
];

const renderVectorIcon = (name: string | undefined, color: string) => {
  const props = {
    style: { width: '100%', height: '100%', color },
    strokeWidth: 1.8,
  };
  switch (name) {
    case 'flame':
      return <Flame {...props} />;
    case 'bible':
      return <BookOpen {...props} />;
    case 'crown':
      return <Crown {...props} />;
    case 'church':
      return <Church {...props} />;
    case 'shield':
      return <Shield {...props} />;
    case 'globe':
      return <Globe {...props} />;
    case 'sparkles':
      return <Sparkles {...props} />;
    case 'heart':
      return <Heart {...props} />;
    case 'star':
      return <Star {...props} />;
    case 'award':
      return <Award {...props} />;
    case 'calendar':
      return <Calendar {...props} />;
    case 'clock':
      return <Clock {...props} />;
    case 'mapPin':
      return <MapPin {...props} />;
    case 'mic':
      return <Mic {...props} />;
    case 'music':
      return <Music {...props} />;
    case 'users':
      return <Users {...props} />;
    case 'megaphone':
      return <Megaphone {...props} />;
    case 'cross':
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" style={{ width: '100%', height: '100%' }}>
          <line x1="12" y1="2" x2="12" y2="22" />
          <line x1="5" y1="8.5" x2="19" y2="8.5" />
        </svg>
      );
  }
};

const renderBackgroundPattern = (
  pattern: ArtePatternKind | undefined,
  color: string,
  opacity: number,
  uid: string
) => {
  if (!pattern || pattern === 'none' || opacity <= 0) return null;
  const op = Math.max(0, Math.min(1, opacity / 100));

  if (pattern === 'rays') {
    return (
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        viewBox="0 0 1000 1000"
        preserveAspectRatio="none"
        style={{ opacity: op }}
      >
        <g transform="translate(500, 420)">
          {Array.from({ length: 18 }).map((_, i) => (
            <polygon
              key={i}
              points="0,0 -42,-900 42,-900"
              fill={color}
              transform={`rotate(${i * 20})`}
              opacity={i % 2 === 0 ? 0.55 : 0.25}
            />
          ))}
        </g>
      </svg>
    );
  }

  if (pattern === 'guilloche') {
    return (
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        viewBox="0 0 1000 1000"
        preserveAspectRatio="none"
        style={{ opacity: op }}
      >
        <g fill="none" stroke={color} strokeWidth="1.5">
          {[120, 190, 260, 330, 400, 480, 560, 640].map((r) => (
            <circle key={r} cx="500" cy="500" r={r} strokeDasharray="10 8" />
          ))}
          <ellipse cx="500" cy="500" rx="460" ry="260" transform="rotate(25 500 500)" />
          <ellipse cx="500" cy="500" rx="460" ry="260" transform="rotate(-25 500 500)" />
        </g>
      </svg>
    );
  }

  const patId = `arte-pat-${pattern}-${uid}`;
  return (
    <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ opacity: op }}>
      <defs>
        {pattern === 'dots' && (
          <pattern id={patId} width="36" height="36" patternUnits="userSpaceOnUse">
            <circle cx="6" cy="6" r="2.5" fill={color} />
          </pattern>
        )}
        {pattern === 'diagonal' && (
          <pattern id={patId} width="32" height="32" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="32" stroke={color} strokeWidth="2.5" />
          </pattern>
        )}
        {pattern === 'grid' && (
          <pattern id={patId} width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M 48 0 L 0 0 0 48" fill="none" stroke={color} strokeWidth="1.5" />
          </pattern>
        )}
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patId})`} />
    </svg>
  );
};

export interface SnapGuidesState {
  vertical: number | null; // %
  horizontal: number | null; // %
}

export interface ArteSlideCanvasProps {
  slide: ArteSlide;
  width: number;
  height: number;
  igreja?: any;
  interactive?: boolean;
  displayScale?: number;
  selectedId?: string | null;
  editingTextId?: string | null;
  showGrid?: boolean;
  showSafeZone?: boolean;
  snapGuides?: SnapGuidesState;
  onCanvasBackgroundClick?: () => void;
  onSelectElement?: (id: string) => void;
  onStartDrag?: (e: React.PointerEvent, el: ArteElement) => void;
  onStartResize?: (e: React.PointerEvent, el: ArteElement, handle: string) => void;
  onDoubleClickText?: (el: ArteElement) => void;
  onInlineTextChange?: (id: string, value: string) => void;
  onInlineTextBlur?: () => void;
  onQuickLayerMove?: (id: string, dir: 'up' | 'down') => void;
  onQuickDuplicate?: (id: string) => void;
  onQuickToggleLock?: (id: string) => void;
  onQuickDelete?: (id: string) => void;
  canvasRef?: React.RefObject<HTMLDivElement | null>;
}

export const ArteSlideCanvas: React.FC<ArteSlideCanvasProps> = ({
  slide,
  width,
  height,
  igreja,
  interactive = false,
  displayScale = 0.5,
  selectedId = null,
  editingTextId = null,
  showGrid = false,
  showSafeZone = false,
  snapGuides,
  onCanvasBackgroundClick,
  onSelectElement,
  onStartDrag,
  onStartResize,
  onDoubleClickText,
  onInlineTextChange,
  onInlineTextBlur,
  onQuickLayerMove,
  onQuickDuplicate,
  onQuickToggleLock,
  onQuickDelete,
  canvasRef,
}) => {
  const bgStyle: React.CSSProperties =
    slide.bgType === 'gradient'
      ? {
          background: `linear-gradient(${slide.bgAngle ?? 135}deg, ${slide.bgColor} 0%, ${slide.bgColor2 || slide.bgColor} 100%)`,
        }
      : { backgroundColor: slide.bgColor };

  const invScale = Math.max(0.65, 1 / Math.max(0.15, displayScale));
  const isVerticalStories = height / Math.max(1, width) > 1.5;

  const renderElementBody = (el: ArteElement) => {
    if (el.type === 'text') {
      const isEditing = interactive && editingTextId === el.id;
      const resolvedText = isEditing ? el.text || '' : resolveArteTokens(el.text, igreja);
      const baseTextStyle: React.CSSProperties = {
        fontSize: `${el.fontSize || 42}px`,
        fontFamily: `'${el.fontFamily || 'Outfit'}', sans-serif`,
        fontWeight: el.fontWeight || 700,
        fontStyle: el.italic ? 'italic' : 'normal',
        textDecoration: el.underline ? 'underline' : 'none',
        textTransform: el.uppercase ? 'uppercase' : 'none',
        color: el.color || '#ffffff',
        textAlign: el.textAlign || 'center',
        letterSpacing: el.letterSpacing ? `${el.letterSpacing}px` : undefined,
        lineHeight: el.lineHeight || 1.15,
        textShadow: el.textShadow
          ? `0 4px ${el.shadowBlur ?? 18}px ${el.shadowColor || 'rgba(0,0,0,0.55)'}`
          : undefined,
        backgroundColor: el.textBgColor && el.textBgColor !== 'transparent' ? el.textBgColor : undefined,
        padding:
          el.textBgColor && el.textBgColor !== 'transparent'
            ? `${el.textPaddingY ?? 10}px ${el.textPaddingX ?? 22}px`
            : undefined,
        borderRadius: el.borderRadius ? `${el.borderRadius}px` : undefined,
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
      };

      if (isEditing) {
        return (
          <textarea
            autoFocus
            value={el.text || ''}
            onChange={(e) => onInlineTextChange?.(el.id, e.target.value)}
            onBlur={() => onInlineTextBlur?.()}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onInlineTextBlur?.();
              e.stopPropagation();
            }}
            onPointerDown={(e) => e.stopPropagation()}
            className="w-full h-full resize-none outline-none border-2 border-sky-400 bg-black/20"
            style={{
              ...baseTextStyle,
              display: 'block',
              overflow: 'hidden',
            }}
          />
        );
      }

      return (
        <div
          className="w-full h-full flex items-center"
          style={{
            justifyContent:
              el.textAlign === 'left' ? 'flex-start' : el.textAlign === 'right' ? 'flex-end' : 'center',
          }}
        >
          <div style={{ ...baseTextStyle, width: el.textBgColor && el.textBgColor !== 'transparent' ? 'auto' : '100%' }}>
            {resolvedText}
          </div>
        </div>
      );
    }

    if (el.type === 'shape') {
      const kind = el.shapeKind || 'rect';
      const isGlass = kind === 'glass';
      const fill =
        el.bgColor2 && el.bgColor2 !== el.bgColor
          ? `linear-gradient(${el.bgAngle ?? 135}deg, ${el.bgColor || '#1e293b'}, ${el.bgColor2})`
          : el.bgColor || (isGlass ? 'rgba(255,255,255,0.1)' : '#1e293b');

      const clipPath =
        kind === 'triangle'
          ? 'polygon(50% 0%, 0% 100%, 100% 100%)'
          : kind === 'diamond'
          ? 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)'
          : undefined;

      const radius =
        kind === 'circle'
          ? '9999px'
          : kind === 'pill'
          ? '9999px'
          : `${el.borderRadius ?? 0}px`;

      return (
        <div
          className="w-full h-full"
          style={{
            background: fill,
            borderRadius: clipPath ? undefined : radius,
            clipPath,
            border:
              el.borderWidth && el.borderWidth > 0 && !clipPath
                ? `${el.borderWidth}px solid ${el.borderColor || '#ffffff'}`
                : undefined,
            backdropFilter: isGlass ? 'blur(14px)' : undefined,
            WebkitBackdropFilter: isGlass ? 'blur(14px)' : undefined,
            boxShadow: el.shadow ? '0 22px 44px rgba(0,0,0,0.38)' : undefined,
          }}
        />
      );
    }

    if (el.type === 'line') {
      return (
        <div className="w-full h-full flex items-center">
          <div
            className="w-full"
            style={{
              borderTopWidth: `${Math.max(1, el.borderWidth || 3)}px`,
              borderTopStyle: el.lineStyle || 'solid',
              borderTopColor: el.bgColor || el.borderColor || '#fbbf24',
            }}
          />
        </div>
      );
    }

    if (el.type === 'image') {
      const filters = [
        `brightness(${el.brightness ?? 100}%)`,
        `contrast(${el.contrast ?? 100}%)`,
        `saturate(${el.saturate ?? 100}%)`,
        `grayscale(${el.grayscale ?? 0}%)`,
      ].join(' ');
      return (
        <div
          className="w-full h-full overflow-hidden flex items-center justify-center bg-slate-800/40"
          style={{
            borderRadius: `${el.borderRadius ?? 0}px`,
            border:
              el.borderWidth && el.borderWidth > 0
                ? `${el.borderWidth}px solid ${el.borderColor || '#ffffff'}`
                : undefined,
            boxShadow: el.shadow ? '0 18px 38px rgba(0,0,0,0.4)' : undefined,
          }}
        >
          {el.src ? (
            <img
              src={el.src}
              alt={el.label}
              draggable={false}
              className="w-full h-full"
              style={{
                objectFit: el.objectFit || 'cover',
                filter: filters,
              }}
            />
          ) : (
            <div className="text-center text-white/70 p-4" style={{ fontSize: 22 }}>
              Espaço para Foto
            </div>
          )}
        </div>
      );
    }

    if (el.type === 'logo') {
      const logoSrc = el.src || igreja?.logo;
      return (
        <div
          className="w-full h-full flex items-center justify-center overflow-hidden"
          style={{
            borderRadius: `${el.borderRadius ?? 16}px`,
            backgroundColor: el.bgColor && el.bgColor !== 'transparent' ? el.bgColor : undefined,
            border:
              el.borderWidth && el.borderWidth > 0
                ? `${el.borderWidth}px solid ${el.borderColor || '#ffffff'}`
                : undefined,
          }}
        >
          {logoSrc ? (
            <img
              src={logoSrc}
              alt="Logo da Igreja"
              draggable={false}
              className="w-full h-full object-contain p-1"
            />
          ) : (
            <div
              className="w-full h-full flex flex-col items-center justify-center border-2 border-dashed border-amber-300/60 bg-slate-900/40 text-amber-200 rounded-xl"
            >
              <Church style={{ width: '44%', height: '44%' }} />
              <span style={{ fontSize: Math.max(12, Math.min(width, height) * 0.015), fontWeight: 700, marginTop: 4 }}>
                LOGO AD
              </span>
            </div>
          )}
        </div>
      );
    }

    if (el.type === 'icon') {
      return (
        <div
          className="w-full h-full flex items-center justify-center"
          style={{
            backgroundColor: el.bgColor && el.bgColor !== 'transparent' ? el.bgColor : undefined,
            borderRadius: `${el.borderRadius ?? 0}px`,
            padding: el.bgColor && el.bgColor !== 'transparent' ? '18%' : undefined,
          }}
        >
          {renderVectorIcon(el.iconName, el.color || '#fbbf24')}
        </div>
      );
    }

    if (el.type === 'qr') {
      const payload = resolveArteTokens(el.qrValue || 'https://assembleiadedeus.org.br', igreja);
      return (
        <div
          className="w-full h-full flex items-center justify-center p-2"
          style={{
            backgroundColor: el.bgColor || '#ffffff',
            borderRadius: `${el.borderRadius ?? 14}px`,
            border:
              el.borderWidth && el.borderWidth > 0
                ? `${el.borderWidth}px solid ${el.borderColor || '#e2e8f0'}`
                : undefined,
            boxShadow: el.shadow ? '0 12px 26px rgba(0,0,0,0.32)' : undefined,
          }}
        >
          <QrCodeImg value={payload} size={220} className="w-full h-full object-contain" />
        </div>
      );
    }

    if (el.type === 'table') {
      const headers = el.tableHeaders || ['Horário', 'Atividade', 'Responsável'];
      const rows = el.tableRows || [];
      const tableFontSize = Math.max(18, Math.round(Math.min(width, height) * 0.021));
      return (
        <div
          className="w-full h-full overflow-hidden flex flex-col"
          style={{
            borderRadius: `${el.borderRadius ?? 16}px`,
            border: `2px solid ${el.borderColor || 'rgba(255,255,255,0.2)'}`,
            backgroundColor: el.tableRowBg || 'rgba(15,23,42,0.85)',
            boxShadow: el.shadow ? '0 18px 36px rgba(0,0,0,0.35)' : undefined,
            fontFamily: `'${el.fontFamily || 'Plus Jakarta Sans'}', sans-serif`,
          }}
        >
          <div
            className="grid grid-cols-12 font-extrabold uppercase tracking-wider shrink-0"
            style={{
              backgroundColor: el.tableHeaderBg || '#f59e0b',
              color: el.tableHeaderColor || '#0f172a',
              fontSize: `${Math.round(tableFontSize * 0.88)}px`,
              padding: `${Math.round(tableFontSize * 0.65)}px ${Math.round(tableFontSize * 0.9)}px`,
            }}
          >
            <div className="col-span-3 truncate">{headers[0]}</div>
            <div className="col-span-5 truncate">{headers[1]}</div>
            <div className="col-span-4 truncate">{headers[2]}</div>
          </div>
          <div className="flex-1 flex flex-col divide-y divide-white/10">
            {rows.map((row, idx) => (
              <div
                key={idx}
                className="grid grid-cols-12 items-center flex-1"
                style={{
                  backgroundColor: idx % 2 === 1 ? 'rgba(255,255,255,0.05)' : 'transparent',
                  color: el.tableTextColor || '#f8fafc',
                  fontSize: `${tableFontSize}px`,
                  padding: `${Math.round(tableFontSize * 0.45)}px ${Math.round(tableFontSize * 0.9)}px`,
                }}
              >
                <div className="col-span-3 font-bold truncate" style={{ color: el.tableHeaderBg || '#fbbf24' }}>
                  {resolveArteTokens(row.col1, igreja)}
                </div>
                <div className="col-span-5 font-semibold truncate">{resolveArteTokens(row.col2, igreja)}</div>
                <div className="col-span-4 opacity-90 truncate">{resolveArteTokens(row.col3, igreja)}</div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <div
      ref={canvasRef}
      onPointerDown={(e) => {
        if (interactive && e.target === e.currentTarget) {
          onCanvasBackgroundClick?.();
        }
      }}
      className="relative overflow-hidden select-none"
      style={{
        width: `${width}px`,
        height: `${height}px`,
        ...bgStyle,
      }}
    >
      {/* Imagem de Fundo */}
      {slide.bgImage && (
        <img
          src={slide.bgImage}
          alt=""
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          style={{ opacity: (slide.bgImageOpacity ?? 100) / 100 }}
        />
      )}

      {/* Sobreposição (Scrim) de contraste */}
      {(slide.overlayOpacity ?? 0) > 0 && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundColor: slide.overlayColor || '#000000',
            opacity: (slide.overlayOpacity ?? 0) / 100,
          }}
        />
      )}

      {/* Padrão geométrico decorativo */}
      {renderBackgroundPattern(
        slide.pattern,
        slide.patternColor || '#ffffff',
        slide.patternOpacity ?? 10,
        slide.id
      )}

      {/* Elementos da Camada */}
      {slide.elements.map((el) => {
        if (el.visible === false) return null;
        const isSelected = interactive && selectedId === el.id;
        const isEditing = interactive && editingTextId === el.id;
        const leftPx = ((el.x - el.w / 2) / 100) * width;
        const topPx = ((el.y - el.h / 2) / 100) * height;
        const elWidthPx = (el.w / 100) * width;
        const elHeightPx = (el.h / 100) * height;

        return (
          <div
            key={el.id}
            onPointerDown={(e) => {
              if (!interactive) return;
              e.stopPropagation();
              onSelectElement?.(el.id);
              if (!el.locked && !isEditing) {
                onStartDrag?.(e, el);
              }
            }}
            onDoubleClick={(e) => {
              if (!interactive || el.locked) return;
              if (el.type === 'text') {
                e.stopPropagation();
                onDoubleClickText?.(el);
              }
            }}
            style={{
              position: 'absolute',
              left: `${leftPx}px`,
              top: `${topPx}px`,
              width: `${elWidthPx}px`,
              height: `${elHeightPx}px`,
              transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
              opacity: (el.opacity ?? 100) / 100,
              cursor: !interactive ? 'default' : el.locked ? 'not-allowed' : isEditing ? 'text' : 'move',
              zIndex: isSelected ? 50 : undefined,
            }}
          >
            {renderElementBody(el)}

            {/* Caixa de Seleção + Alças Canva */}
            {isSelected && (
              <>
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    border: `${Math.max(2, Math.round(2 * invScale))}px solid ${el.locked ? '#f59e0b' : '#38bdf8'}`,
                    boxShadow: '0 0 0 1px rgba(15,23,42,0.45)',
                  }}
                />

                {/* Barra Flutuante de Ação Rápida (estilo Canva) */}
                {!isEditing && (
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    style={{
                      position: 'absolute',
                      left: '50%',
                      top: `${-46 * invScale}px`,
                      transform: `translateX(-50%) scale(${invScale})`,
                      transformOrigin: 'bottom center',
                    }}
                    className="flex items-center gap-0.5 bg-slate-950/95 text-white border border-slate-700/80 rounded-lg px-1.5 py-1 shadow-2xl whitespace-nowrap z-50"
                  >
                    <button
                      type="button"
                      title="Trazer para frente"
                      onClick={() => onQuickLayerMove?.(el.id, 'up')}
                      className="p-1.5 rounded hover:bg-slate-800 text-slate-200"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Enviar para trás"
                      onClick={() => onQuickLayerMove?.(el.id, 'down')}
                      className="p-1.5 rounded hover:bg-slate-800 text-slate-200"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <div className="w-px h-4 bg-slate-700 mx-0.5" />
                    <button
                      type="button"
                      title="Duplicar (Ctrl+D)"
                      onClick={() => onQuickDuplicate?.(el.id)}
                      className="p-1.5 rounded hover:bg-slate-800 text-slate-200"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      title={el.locked ? 'Desbloquear camada' : 'Bloquear camada'}
                      onClick={() => onQuickToggleLock?.(el.id)}
                      className={`p-1.5 rounded hover:bg-slate-800 ${el.locked ? 'text-amber-400' : 'text-slate-200'}`}
                    >
                      {el.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      title="Excluir (Del)"
                      onClick={() => onQuickDelete?.(el.id)}
                      className="p-1.5 rounded hover:bg-rose-600/30 text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* Alças de Redimensionamento */}
                {!el.locked && !isEditing && (
                  <>
                    {[
                      { id: 'nw', left: '0%', top: '0%', cursor: 'nwse-resize' },
                      { id: 'ne', left: '100%', top: '0%', cursor: 'nesw-resize' },
                      { id: 'sw', left: '0%', top: '100%', cursor: 'nesw-resize' },
                      { id: 'se', left: '100%', top: '100%', cursor: 'nwse-resize' },
                      { id: 'e', left: '100%', top: '50%', cursor: 'ew-resize' },
                      { id: 'w', left: '0%', top: '50%', cursor: 'ew-resize' },
                    ].map((h) => {
                      const handleSize = Math.round(12 * invScale);
                      return (
                        <div
                          key={h.id}
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            onStartResize?.(e, el, h.id);
                          }}
                          style={{
                            position: 'absolute',
                            left: h.left,
                            top: h.top,
                            width: `${handleSize}px`,
                            height: `${handleSize}px`,
                            transform: 'translate(-50%, -50%)',
                            cursor: h.cursor,
                            borderRadius: h.id === 'e' || h.id === 'w' ? '4px' : '9999px',
                            borderWidth: `${Math.max(2, Math.round(2 * invScale))}px`,
                          }}
                          className="bg-white border-sky-500 shadow-md z-50"
                        />
                      );
                    })}
                  </>
                )}
              </>
            )}
          </div>
        );
      })}

      {/* Grade de Alinhamento (Regra dos Terços + Centro) */}
      {interactive && showGrid && (
        <div className="absolute inset-0 pointer-events-none z-40">
          {[33.33, 50, 66.66].map((p) => (
            <React.Fragment key={p}>
              <div
                className="absolute top-0 bottom-0"
                style={{
                  left: `${p}%`,
                  borderLeft: `${Math.max(1, Math.round(1.5 * invScale))}px dashed ${p === 50 ? 'rgba(56,189,248,0.55)' : 'rgba(255,255,255,0.25)'}`,
                }}
              />
              <div
                className="absolute left-0 right-0"
                style={{
                  top: `${p}%`,
                  borderTop: `${Math.max(1, Math.round(1.5 * invScale))}px dashed ${p === 50 ? 'rgba(56,189,248,0.55)' : 'rgba(255,255,255,0.25)'}`,
                }}
              />
            </React.Fragment>
          ))}
        </div>
      )}

      {/* Margem de Segurança (Stories/Reels UI ou Impressão) */}
      {interactive && showSafeZone && (
        <div className="absolute inset-0 pointer-events-none z-40">
          <div
            className="absolute"
            style={{
              left: '5%',
              right: '5%',
              top: isVerticalStories ? '12%' : '5%',
              bottom: isVerticalStories ? '16%' : '5%',
              border: `${Math.max(2, Math.round(2 * invScale))}px dashed rgba(251,191,36,0.75)`,
              borderRadius: `${Math.round(8 * invScale)}px`,
            }}
          />
        </div>
      )}

      {/* Guias Magnéticas Magenta (Snap) */}
      {interactive && snapGuides?.vertical !== null && snapGuides?.vertical !== undefined && (
        <div
          className="absolute top-0 bottom-0 pointer-events-none z-50"
          style={{
            left: `${snapGuides.vertical}%`,
            borderLeft: `${Math.max(2, Math.round(2 * invScale))}px solid #ec4899`,
          }}
        />
      )}
      {interactive && snapGuides?.horizontal !== null && snapGuides?.horizontal !== undefined && (
        <div
          className="absolute left-0 right-0 pointer-events-none z-50"
          style={{
            top: `${snapGuides.horizontal}%`,
            borderTop: `${Math.max(2, Math.round(2 * invScale))}px solid #ec4899`,
          }}
        />
      )}

      {/* Estado de Tela em Branco */}
      {interactive && slide.elements.filter((e) => e.visible !== false).length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div
            style={{ transform: `scale(${invScale})` }}
            className="px-6 py-4 rounded-xl border border-dashed border-white/30 bg-slate-950/50 text-center text-white/80 max-w-xs"
          >
            <p className="text-sm font-bold">Tela em Branco</p>
            <p className="text-xs text-white/60 mt-1">
              Use o painel à esquerda para adicionar títulos, fotos, formas, ícones ou tabelas.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// MINIATURA ESCALADA PARA FILMSTRIP POWERPOINT & GALERIA DE MODELOS
// ============================================================================
export const ArteSlideThumbnail: React.FC<{
  slide: ArteSlide;
  width: number;
  height: number;
  maxWidth: number;
  maxHeight: number;
  igreja?: any;
  className?: string;
}> = ({ slide, width, height, maxWidth, maxHeight, igreja, className = '' }) => {
  const scale = Math.min(maxWidth / Math.max(1, width), maxHeight / Math.max(1, height));
  const scaledW = Math.round(width * scale);
  const scaledH = Math.round(height * scale);

  return (
    <div
      className={`relative overflow-hidden shrink-0 ${className}`}
      style={{ width: `${scaledW}px`, height: `${scaledH}px` }}
    >
      <div
        style={{
          width: `${width}px`,
          height: `${height}px`,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          pointerEvents: 'none',
        }}
      >
        <ArteSlideCanvas slide={slide} width={width} height={height} igreja={igreja} interactive={false} />
      </div>
    </div>
  );
};

// ============================================================================
// MODO APRESENTAÇÃO EM TELA CHEIA (ESTILO MICROSOFT POWERPOINT)
// ============================================================================
export const ArtePresentationModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  project: ArteProject;
  initialSlideIndex?: number;
  igreja?: any;
}> = ({ isOpen, onClose, project, initialSlideIndex = 0, igreja }) => {
  const [idx, setIdx] = useState(initialSlideIndex);
  const [showNotes, setShowNotes] = useState(false);
  const [animKey, setAnimKey] = useState(0);
  const [viewport, setViewport] = useState({ w: 1280, h: 720 });

  useEffect(() => {
    if (isOpen) {
      setIdx(Math.min(initialSlideIndex, Math.max(0, project.slides.length - 1)));
      setAnimKey((k) => k + 1);
    }
  }, [isOpen, initialSlideIndex, project.slides.length]);

  useEffect(() => {
    if (!isOpen) return;
    const updateSize = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault();
        setIdx((prev) => {
          const next = Math.min(project.slides.length - 1, prev + 1);
          if (next !== prev) setAnimKey((k) => k + 1);
          return next;
        });
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        setIdx((prev) => {
          const next = Math.max(0, prev - 1);
          if (next !== prev) setAnimKey((k) => k + 1);
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose, project.slides.length]);

  if (!isOpen || !project.slides.length) return null;

  const activeSlide = project.slides[idx] || project.slides[0];
  const availW = viewport.w - (showNotes ? 340 : 48);
  const availH = viewport.h - 110;
  const scale = Math.min(availW / Math.max(1, project.width), availH / Math.max(1, project.height));
  const transition = activeSlide.transition || 'fade';

  const transitionClass =
    transition === 'zoom'
      ? 'animate-in zoom-in-95 fade-in duration-300'
      : transition === 'slide'
      ? 'animate-in slide-in-from-right-8 fade-in duration-300'
      : transition === 'fade'
      ? 'animate-in fade-in duration-300'
      : '';

  return (
    <div className="fixed inset-0 z-[9999] bg-black flex flex-col select-none">
      {/* Barra Superior Discreta */}
      <div className="h-12 px-4 flex items-center justify-between bg-slate-950/90 border-b border-slate-800/80 text-white shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <Play className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="text-sm font-bold truncate">{project.name}</span>
          <span className="text-xs text-slate-400 tabular-nums shrink-0">
            Slide {idx + 1} / {project.slides.length}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowNotes((v) => !v)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition-colors ${
              showNotes
                ? 'bg-amber-500 text-slate-950 border-amber-400'
                : 'bg-slate-900 text-slate-200 border-slate-700 hover:bg-slate-800'
            }`}
          >
            <StickyNote className="w-3.5 h-3.5" />
            Notas do Apresentador
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white flex items-center gap-1.5"
          >
            <X className="w-3.5 h-3.5" />
            Sair (ESC)
          </button>
        </div>
      </div>

      {/* Área do Slide */}
      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 flex items-center justify-center relative p-4 overflow-hidden">
          <div
            key={`${activeSlide.id}-${animKey}`}
            className={`shadow-2xl ${transitionClass}`}
            style={{
              width: `${Math.round(project.width * scale)}px`,
              height: `${Math.round(project.height * scale)}px`,
            }}
          >
            <div
              style={{
                width: `${project.width}px`,
                height: `${project.height}px`,
                transform: `scale(${scale})`,
                transformOrigin: 'top left',
              }}
            >
              <ArteSlideCanvas slide={activeSlide} width={project.width} height={project.height} igreja={igreja} interactive={false} />
            </div>
          </div>

          {/* Botões laterais de navegação */}
          {idx > 0 && (
            <button
              type="button"
              onClick={() => {
                setIdx((p) => Math.max(0, p - 1));
                setAnimKey((k) => k + 1);
              }}
              className="absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-slate-900/75 hover:bg-slate-800 text-white border border-white/15 flex items-center justify-center transition-colors"
              title="Slide Anterior (←)"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
          )}
          {idx < project.slides.length - 1 && (
            <button
              type="button"
              onClick={() => {
                setIdx((p) => Math.min(project.slides.length - 1, p + 1));
                setAnimKey((k) => k + 1);
              }}
              className="absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-slate-900/75 hover:bg-slate-800 text-white border border-white/15 flex items-center justify-center transition-colors"
              title="Próximo Slide (→)"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          )}
        </div>

        {/* Painel de Notas do Apresentador */}
        {showNotes && (
          <div className="w-80 bg-slate-950 border-l border-slate-800 p-4 flex flex-col shrink-0">
            <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-wider mb-3">
              <StickyNote className="w-4 h-4" />
              Notas — {activeSlide.name}
            </div>
            <div className="flex-1 overflow-y-auto text-sm text-slate-200 leading-relaxed whitespace-pre-wrap bg-slate-900/70 border border-slate-800 rounded-lg p-3.5">
              {activeSlide.notes?.trim()
                ? activeSlide.notes
                : 'Nenhuma nota registrada para este slide. Adicione anotações de pregação, avisos ou falas na aba Camadas & Slides.'}
            </div>
          </div>
        )}
      </div>

      {/* Barra de Progresso Inferior */}
      <div className="h-12 px-4 bg-slate-950/90 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400 shrink-0">
        <span>Use as setas ← → ou Espaço para avançar</span>
        <div className="flex items-center gap-1.5">
          {project.slides.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setIdx(i);
                setAnimKey((k) => k + 1);
              }}
              className={`h-2 rounded-full transition-all ${
                i === idx ? 'w-7 bg-amber-400' : 'w-2 bg-slate-700 hover:bg-slate-500'
              }`}
              title={s.name}
            />
          ))}
        </div>
        <span className="tabular-nums">
          {project.width} × {project.height} px
        </span>
      </div>
    </div>
  );
};

// ============================================================================
// MOTOR DE IMPRESSÃO GIPP — RENDERIZADOR DE ARTES & SLIDES EM A4 COLORIDO
// ============================================================================
export const PrintableArteStudioView: React.FC<{
  data: any;
  orientation?: string;
}> = ({ data, orientation = 'portrait' }) => {
  const project: ArteProject | undefined = data?.project;
  const igreja = data?.igreja;
  const slideIndex: number | 'all' = data?.slideIndex ?? 'all';

  if (!project || !project.slides?.length) {
    return (
      <div className="p-8 text-center text-slate-600 text-sm">
        Nenhuma arte selecionada para impressão no Motor GIPP.
      </div>
    );
  }

  const slidesToPrint =
    slideIndex === 'all'
      ? project.slides
      : [project.slides[Math.min(Math.max(0, Number(slideIndex)), project.slides.length - 1)]];

  const isLandscape = orientation === 'landscape';
  const pageW = isLandscape ? 1123 : 794;
  const pageH = isLandscape ? 794 : 1123;
  const padX = 28;
  const padTop = 26;
  const footerH = 38;
  const maxContentW = pageW - padX * 2;
  const maxContentH = pageH - padTop - footerH - 18;
  const scale = Math.min(maxContentW / Math.max(1, project.width), maxContentH / Math.max(1, project.height));
  const renderedW = Math.round(project.width * scale);
  const renderedH = Math.round(project.height * scale);

  return (
    <div className="bg-white text-slate-900">
      {slidesToPrint.map((slide, i) => (
        <div
          key={slide.id}
          className={`flex flex-col items-center justify-between bg-white ${
            i < slidesToPrint.length - 1 ? 'break-after-page' : ''
          }`}
          style={{
            width: `${pageW}px`,
            height: `${pageH}px`,
            padding: `${padTop}px ${padX}px 16px ${padX}px`,
            pageBreakAfter: i < slidesToPrint.length - 1 ? 'always' : 'auto',
          }}
        >
          <div className="flex-1 w-full flex items-center justify-center">
            <div
              className="overflow-hidden border border-slate-200 shadow-sm"
              style={{
                width: `${renderedW}px`,
                height: `${renderedH}px`,
              }}
            >
              <div
                style={{
                  width: `${project.width}px`,
                  height: `${project.height}px`,
                  transform: `scale(${scale})`,
                  transformOrigin: 'top left',
                }}
              >
                <ArteSlideCanvas
                  slide={slide}
                  width={project.width}
                  height={project.height}
                  igreja={igreja}
                  interactive={false}
                />
              </div>
            </div>
          </div>

          <div
            className="w-full flex items-center justify-between border-t border-slate-200 pt-2 text-[10px] text-slate-500"
            style={{ height: `${footerH}px` }}
          >
            <div className="font-semibold text-slate-700 truncate">
              {igreja?.nome || 'Assembleia de Deus'} — {project.name}
            </div>
            <div className="tabular-nums shrink-0">
              {slide.name} ({i + 1}/{slidesToPrint.length}) • {project.width}×{project.height}px • Motor de Impressão GIPP
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
