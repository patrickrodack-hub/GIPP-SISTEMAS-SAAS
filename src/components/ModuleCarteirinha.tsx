import React, { useState, useEffect, useContext, useRef, useMemo, useCallback } from 'react';
import { toPng } from 'html-to-image';
import {
  IdCard,
  Maximize,
  Minimize,
  Plus,
  Minus,
  Download,
  Trash2,
  Printer,
  Type as TypeIcon,
  Layers,
  Image as ImageIcon,
  Eye,
  EyeOff,
  RotateCcw,
  RotateCw,
  Smartphone,
  MonitorPlay,
  Bold,
  Italic,
  Lock,
  Unlock,
  Phone,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Shapes,
  Mail,
  Bell,
  Search,
  Check,
  Crown,
  User,
  Users,
  Save,
  QrCode,
  ArrowUp,
  ArrowDown,
  Copy,
  Sun,
  Moon,
  ShieldCheck,
  LayoutTemplate,
  Palette,
  Grid,
  Scan,
  Magnet,
  FlipHorizontal2,
  Columns2,
  AlignHorizontalJustifyStart,
  AlignHorizontalJustifyCenter,
  AlignHorizontalJustifyEnd,
  AlignVerticalJustifyStart,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  BookOpen,
  Church,
  Cross,
  Award,
  Flame,
  Minus as LineIcon,
  UserSquare2,
  X,
  Upload,
  ChevronLeft,
  ChevronRight,
  FilePlus2,
  BookmarkPlus,
} from 'lucide-react';

import { collection, doc, addDoc, setDoc } from 'firebase/firestore';

import {
  ChurchContext,
  Button,
  FormInput,
  copyToClipboard,
  getTodayDate,
} from '../App';

import {
  CANVAS_H_HORIZONTAL,
  CANVAS_H_VERTICAL,
  CANVAS_W_HORIZONTAL,
  CANVAS_W_VERTICAL,
  CR80_HEIGHT_MM,
  CR80_WIDTH_MM,
  CURATED_GRADIENTS,
  CardElement,
  CardFaceConfig,
  CardFaceKey,
  CardOrientation,
  CardPatternType,
  CarteirinhaTemplateV2,
  DYNAMIC_MEMBER_TAGS,
  SOLID_SWATCHES,
  STUDIO_FONTS,
  createBlankCarteirinhaTemplate,
  getOfficialCarteirinhaTemplates,
  hasSavedCustomDefaultTemplate,
  normalizeCarteirinhaTemplate,
} from '../utils/carteirinhaTemplates';

import {
  CarteirinhaFaceCanvas,
  CarteirinhaThumbnail,
  ResizeHandle,
} from './CarteirinhaCardRenderer';

type LeftToolTab = 'templates' | 'data' | 'text' | 'elements' | 'background' | 'seal_layers';
type CanvasViewMode = 'front' | 'back' | 'both';

const ECCLESIASTIC_ICONS = [
  { id: 'crown', label: 'Coroa', Icon: Crown },
  { id: 'bible', label: 'Bíblia', Icon: BookOpen },
  { id: 'shield', label: 'Escudo', Icon: ShieldCheck },
  { id: 'church', label: 'Igreja', Icon: Church },
  { id: 'cross', label: 'Cruz', Icon: Cross },
  { id: 'award', label: 'Medalha', Icon: Award },
  { id: 'flame', label: 'Chama', Icon: Flame },
  { id: 'sparkles', label: 'Brilho', Icon: Sparkles },
];

const cloneTemplate = (t: CarteirinhaTemplateV2): CarteirinhaTemplateV2 =>
  JSON.parse(JSON.stringify(t));

const ModuleCarteirinha: React.FC = () => {
  const {
    db,
    setDbState,
    dbFirestore,
    appId,
    addToast,
    setPrintMode,
    setPrintData,
    setPreviewOpen,
    theme: appTheme,
  } = useContext(ChurchContext);

  const officialTemplates = useMemo(
    () => getOfficialCarteirinhaTemplates(db?.igreja),
    [db?.igreja?.cor_tema, db?.igreja?.nome]
  );

  // Estado principal do documento (Frente + Verso CR80)
  const [template, setTemplate] = useState<CarteirinhaTemplateV2>(() => {
    if (db?.igreja?.carteirinha_custom) {
      return normalizeCarteirinhaTemplate(db.igreja.carteirinha_custom, db?.igreja);
    }
    try {
      const localSaved = localStorage.getItem('gipp_custom_carteirinha_v2');
      if (localSaved) {
        return normalizeCarteirinhaTemplate(JSON.parse(localSaved), db?.igreja);
      }
    } catch {
      // ignora erro de parse
    }
    return cloneTemplate(getOfficialCarteirinhaTemplates(db?.igreja)[0]);
  });

  // Histórico Undo/Redo
  const [history, setHistory] = useState<CarteirinhaTemplateV2[]>([]);
  const [historyPointer, setHistoryPointer] = useState(-1);

  // Controles do estúdio Canva
  const [themeMode, setThemeMode] = useState<'light' | 'dark'>(
    appTheme === 'light' ? 'light' : 'dark'
  );
  const [activeTab, setActiveTab] = useState<'editor' | 'batch_print'>('editor');
  const [leftTool, setLeftTool] = useState<LeftToolTab>('templates');
  const [leftDrawerOpen, setLeftDrawerOpen] = useState(true);
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const [viewMode, setViewMode] = useState<CanvasViewMode>('front');
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [zoom, setZoom] = useState(0.74);

  // Guias visuais estilo Canva
  const [showGrid, setShowGrid] = useState(false);
  const [showSafeZone, setShowSafeZone] = useState(true);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [snapGuides, setSnapGuides] = useState<{ axis: 'x' | 'y'; pos: number }[]>([]);

  // Seleção & Interação (Arrastar / Redimensionar)
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const interactionRef = useRef<{
    mode: 'drag' | 'resize';
    elementId: string;
    handle?: ResizeHandle;
    startClientX: number;
    startClientY: number;
    startEl: CardElement;
    moved: boolean;
  } | null>(null);

  // Prévia de membro & fila de impressão
  const [previewMemberId, setPreviewMemberId] = useState<string>('');
  const [printQueue, setPrintQueue] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [galleryPreviewSide, setGalleryPreviewSide] = useState<CardFaceKey>('front');

  // Galeria de modelos personalizados salvos pelo usuário ("Salvar como")
  const [savedGalleryTemplates, setSavedGalleryTemplates] = useState<CarteirinhaTemplateV2[]>(() => {
    const fromDb = db?.igreja?.carteirinha_modelos_galeria;
    if (Array.isArray(fromDb) && fromDb.length > 0) {
      return fromDb.map((item: any) => normalizeCarteirinhaTemplate(item, db?.igreja));
    }
    try {
      const localList = localStorage.getItem('gipp_carteirinha_gallery_v2');
      if (localList) {
        const parsed = JSON.parse(localList);
        if (Array.isArray(parsed)) {
          return parsed.map((item: any) => normalizeCarteirinhaTemplate(item, db?.igreja));
        }
      }
    } catch {
      // ignora erro de parse
    }
    return [];
  });

  useEffect(() => {
    const fromDb = db?.igreja?.carteirinha_modelos_galeria;
    if (Array.isArray(fromDb)) {
      setSavedGalleryTemplates(
        fromDb.map((item: any) => normalizeCarteirinhaTemplate(item, db?.igreja))
      );
    }
  }, [db?.igreja?.carteirinha_modelos_galeria]);

  const [pendingDeleteGalleryId, setPendingDeleteGalleryId] = useState<string | null>(null);

  // Modais
  const [isConfirmSaveOpen, setIsConfirmSaveOpen] = useState(false);
  const [savingModel, setSavingModel] = useState(false);

  // Modal "Novo Modelo (do Zero)"
  const [isNewBlankModalOpen, setIsNewBlankModalOpen] = useState(false);
  const [newBlankName, setNewBlankName] = useState('Novo Modelo de Carteirinha');
  const [newBlankOrientation, setNewBlankOrientation] = useState<CardOrientation>('horizontal');
  const [newBlankBgColor, setNewBlankBgColor] = useState('#ffffff');
  const [newBlankIncludeSeal, setNewBlankIncludeSeal] = useState(true);

  // Modal "Salvar Como (na Galeria)"
  const [isSaveAsModalOpen, setIsSaveAsModalOpen] = useState(false);
  const [saveAsName, setSaveAsName] = useState('');
  const [saveAsSubtitle, setSaveAsSubtitle] = useState('');
  const [saveAsMode, setSaveAsMode] = useState<'new' | 'overwrite'>('new');
  const [saveAsSetDefault, setSaveAsSetDefault] = useState(false);
  const [savingAsGallery, setSavingAsGallery] = useState(false);

  const [isSendEmailOpen, setIsSendEmailOpen] = useState(false);
  const [isSendPushOpen, setIsSendPushOpen] = useState(false);
  const [sharingBase64, setSharingBase64] = useState<string | null>(null);

  // Formulários de compartilhamento
  const [emailTo, setEmailTo] = useState('');
  const [emailSubject, setEmailSubject] = useState('Sua Nova Credencial Digital Oficial');
  const [emailBody, setEmailBody] = useState(
    'Olá! Segue anexa a sua credencial eclesiástica oficial gerada através do sistema GIPP.'
  );
  const [pushTitle, setPushTitle] = useState('Sua Credencial Está Pronta!');
  const [pushBody, setPushBody] = useState(
    'Acesse o portal de membros para conferir sua nova carteirinha digital oficial.'
  );
  const [sendingEmail, setSendingEmail] = useState(false);
  const [sendingPush, setSendingPush] = useState(false);

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const templateRef = useRef<CarteirinhaTemplateV2>(template);
  templateRef.current = template;

  const activeFaceKey: CardFaceKey = viewMode === 'back' ? 'back' : 'front';
  const activeFace: CardFaceConfig =
    activeFaceKey === 'front' ? template.front : template.back;
  const activeElement = useMemo(
    () => activeFace.elements.find((e) => e.id === selectedElementId) || null,
    [activeFace.elements, selectedElementId]
  );

  const isCurrentSystemDefault = useMemo(
    () =>
      hasSavedCustomDefaultTemplate(db?.igreja) &&
      db?.igreja?.carteirinha_custom?.id === template.id,
    [db?.igreja, template.id]
  );

  // Inicializa histórico uma vez
  useEffect(() => {
    setHistory([cloneTemplate(template)]);
    setHistoryPointer(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const commitHistory = useCallback(
    (next: CarteirinhaTemplateV2) => {
      setHistory((prev) => {
        const sliced = prev.slice(0, historyPointer + 1);
        sliced.push(cloneTemplate(next));
        if (sliced.length > 30) sliced.shift();
        setHistoryPointer(sliced.length - 1);
        return sliced;
      });
    },
    [historyPointer]
  );

  const applyTemplateUpdate = useCallback(
    (updater: (prev: CarteirinhaTemplateV2) => CarteirinhaTemplateV2, recordHistory = true) => {
      setTemplate((prev) => {
        const next = updater(prev);
        if (recordHistory) {
          commitHistory(next);
        }
        return next;
      });
    },
    [commitHistory]
  );

  const undo = useCallback(() => {
    if (historyPointer <= 0) return;
    const prev = history[historyPointer - 1];
    if (prev) {
      setTemplate(cloneTemplate(prev));
      setHistoryPointer((p) => p - 1);
      setSelectedElementId(null);
      addToast('Alteração desfeita', 'info');
    }
  }, [history, historyPointer, addToast]);

  const redo = useCallback(() => {
    if (historyPointer >= history.length - 1) return;
    const next = history[historyPointer + 1];
    if (next) {
      setTemplate(cloneTemplate(next));
      setHistoryPointer((p) => p + 1);
      setSelectedElementId(null);
      addToast('Alteração refeita', 'info');
    }
  }, [history, historyPointer, addToast]);

  // Membro ativo para pré-visualização ao vivo
  const activeMemberObj = useMemo(() => {
    const list = db?.membros || [];
    if (previewMemberId) {
      return list.find((m: any) => m.id === previewMemberId) || null;
    }
    return list[0] || null;
  }, [db?.membros, previewMemberId]);

  const filteredMembersList = useMemo(() => {
    const list = db?.membros || [];
    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase();
    return list.filter(
      (m: any) =>
        (m.nome || '').toLowerCase().includes(q) ||
        (m.cargo || '').toLowerCase().includes(q) ||
        (m.cpf || '').includes(searchQuery)
    );
  }, [db?.membros, searchQuery]);

  // ============================================================================
  // OPERAÇÕES SOBRE FACE E ELEMENTOS
  // ============================================================================
  const updateActiveFace = useCallback(
    (updater: (face: CardFaceConfig) => CardFaceConfig, recordHistory = true) => {
      applyTemplateUpdate(
        (prev) => ({
          ...prev,
          [activeFaceKey]: updater(prev[activeFaceKey]),
        }),
        recordHistory
      );
    },
    [activeFaceKey, applyTemplateUpdate]
  );

  const updateElement = useCallback(
    (id: string, patch: Partial<CardElement>, recordHistory = true) => {
      updateActiveFace(
        (face) => ({
          ...face,
          elements: face.elements.map((el) => (el.id === id ? { ...el, ...patch } : el)),
        }),
        recordHistory
      );
    },
    [updateActiveFace]
  );

  const addElement = useCallback(
    (newEl: Omit<CardElement, 'id'> & { id?: string }) => {
      const id = newEl.id || `el_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const fullEl: CardElement = { ...newEl, id } as CardElement;
      if (viewMode === 'both') setViewMode('front');
      updateActiveFace((face) => ({
        ...face,
        elements: [...face.elements, fullEl],
      }));
      setSelectedElementId(id);
      addToast(`${fullEl.label} adicionado à ${activeFaceKey === 'front' ? 'Frente' : 'Verso'}`, 'success');
    },
    [updateActiveFace, activeFaceKey, viewMode, addToast]
  );

  const duplicateElement = useCallback(
    (id: string) => {
      const existing = activeFace.elements.find((el) => el.id === id);
      if (!existing) return;
      const copy: CardElement = {
        ...JSON.parse(JSON.stringify(existing)),
        id: `el_${Date.now()}_dup`,
        label: `${existing.label} (Cópia)`,
        x: Math.min(94, existing.x + 3),
        y: Math.min(94, existing.y + 4),
        locked: false,
      };
      updateActiveFace((face) => ({
        ...face,
        elements: [...face.elements, copy],
      }));
      setSelectedElementId(copy.id);
      addToast('Elemento duplicado', 'success');
    },
    [activeFace.elements, updateActiveFace, addToast]
  );

  const deleteElement = useCallback(
    (id: string) => {
      const target = activeFace.elements.find((el) => el.id === id);
      if (!target) return;
      if (target.type === 'selo_gipp' && activeFaceKey === 'back') {
        applyTemplateUpdate((prev) => ({ ...prev, showGippSealOnBack: false }));
        setSelectedElementId(null);
        addToast('Selo Oficial do GIPP ocultado no verso', 'info');
        return;
      }
      updateActiveFace((face) => ({
        ...face,
        elements: face.elements.filter((el) => el.id !== id),
      }));
      setSelectedElementId(null);
      addToast('Elemento removido', 'info');
    },
    [activeFace.elements, activeFaceKey, applyTemplateUpdate, updateActiveFace, addToast]
  );

  const reorderElement = useCallback(
    (id: string, direction: 'up' | 'down') => {
      updateActiveFace((face) => {
        const idx = face.elements.findIndex((el) => el.id === id);
        if (idx === -1) return face;
        const targetIdx = direction === 'up' ? idx + 1 : idx - 1;
        if (targetIdx < 0 || targetIdx >= face.elements.length) return face;
        const copy = [...face.elements];
        const tmp = copy[idx];
        copy[idx] = copy[targetIdx];
        copy[targetIdx] = tmp;
        return { ...face, elements: copy };
      });
    },
    [updateActiveFace]
  );

  const alignElement = (
    id: string,
    mode: 'left' | 'centerX' | 'right' | 'top' | 'centerY' | 'bottom'
  ) => {
    const el = activeFace.elements.find((item) => item.id === id);
    if (!el) return;
    const halfW = (el.w || 20) / 2;
    const halfH = (el.h || 8) / 2;
    if (mode === 'left') updateElement(id, { x: Math.max(4, Number((4 + halfW).toFixed(1))) });
    if (mode === 'centerX') updateElement(id, { x: 50 });
    if (mode === 'right') updateElement(id, { x: Math.min(96, Number((96 - halfW).toFixed(1))) });
    if (mode === 'top') updateElement(id, { y: Math.max(5, Number((5 + halfH).toFixed(1))) });
    if (mode === 'centerY') updateElement(id, { y: 50 });
    if (mode === 'bottom') updateElement(id, { y: Math.min(95, Number((95 - halfH).toFixed(1))) });
  };

  // Alternar Selo Oficial GIPP no Verso
  const toggleGippSealOnBack = (enabled: boolean) => {
    applyTemplateUpdate((prev) => {
      const hasSeal = prev.back.elements.some((el) => el.type === 'selo_gipp');
      let nextBackElements = prev.back.elements;
      if (enabled && !hasSeal) {
        nextBackElements = [
          ...prev.back.elements,
          {
            id: 'selo_gipp',
            type: 'selo_gipp',
            label: 'Selo Oficial do GIPP',
            x: 75.5,
            y: 80,
            w: 41,
            h: 29,
            visible: true,
          },
        ];
      } else if (enabled && hasSeal) {
        nextBackElements = prev.back.elements.map((el) =>
          el.type === 'selo_gipp' ? { ...el, visible: true } : el
        );
      }
      return {
        ...prev,
        showGippSealOnBack: enabled,
        back: { ...prev.back, elements: nextBackElements },
      };
    });
    addToast(
      enabled
        ? 'Selo Oficial do GIPP ativado no verso da carteirinha'
        : 'Selo Oficial do GIPP desativado no verso',
      'info'
    );
  };

  const positionGippSeal = (preset: 'bottom_right' | 'bottom_center' | 'top_right') => {
    const coords =
      preset === 'bottom_right'
        ? { x: 75.5, y: 80, w: 41, h: 29 }
        : preset === 'bottom_center'
          ? { x: 50, y: 81, w: 42, h: 29 }
          : { x: 75.5, y: 20, w: 41, h: 29 };

    applyTemplateUpdate((prev) => {
      const hasSeal = prev.back.elements.some((el) => el.type === 'selo_gipp');
      const nextElements = hasSeal
        ? prev.back.elements.map((el) =>
            el.type === 'selo_gipp' ? { ...el, ...coords, visible: true } : el
          )
        : [
            ...prev.back.elements,
            {
              id: 'selo_gipp',
              type: 'selo_gipp' as const,
              label: 'Selo Oficial do GIPP',
              ...coords,
              visible: true,
            },
          ];
      return {
        ...prev,
        showGippSealOnBack: true,
        back: { ...prev.back, elements: nextElements },
      };
    });
    setViewMode('back');
    setSelectedElementId('selo_gipp');
  };

  // ============================================================================
  // DRAG & RESIZE ESTILO CANVA COM GUIAS MAGNÉTICAS
  // ============================================================================
  const handleElementMouseDown = (e: React.MouseEvent, el: CardElement) => {
    setSelectedElementId(el.id);
    if (el.locked) return;
    interactionRef.current = {
      mode: 'drag',
      elementId: el.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startEl: { ...el },
      moved: false,
    };
  };

  const handleResizeMouseDown = (e: React.MouseEvent, el: CardElement, handle: ResizeHandle) => {
    if (el.locked) return;
    interactionRef.current = {
      mode: 'resize',
      elementId: el.id,
      handle,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startEl: { ...el },
      moved: false,
    };
  };

  useEffect(() => {
    const handleGlobalMouseMove = (e: MouseEvent) => {
      const inter = interactionRef.current;
      if (!inter || !canvasRef.current) return;

      const rect = canvasRef.current.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const dxPct = ((e.clientX - inter.startClientX) / rect.width) * 100;
      const dyPct = ((e.clientY - inter.startClientY) / rect.height) * 100;
      if (Math.abs(dxPct) > 0.1 || Math.abs(dyPct) > 0.1) {
        inter.moved = true;
      }

      if (inter.mode === 'drag') {
        let nextX = Math.max(0, Math.min(100, inter.startEl.x + dxPct));
        let nextY = Math.max(0, Math.min(100, inter.startEl.y + dyPct));

        const guides: { axis: 'x' | 'y'; pos: number }[] = [];
        if (snapEnabled) {
          const snapTargetsX = [50, 3.5, 96.5];
          const snapTargetsY = [50, 5.5, 94.5];
          for (const tx of snapTargetsX) {
            if (Math.abs(nextX - tx) < 1.3) {
              nextX = tx;
              guides.push({ axis: 'x', pos: tx });
              break;
            }
          }
          for (const ty of snapTargetsY) {
            if (Math.abs(nextY - ty) < 1.6) {
              nextY = ty;
              guides.push({ axis: 'y', pos: ty });
              break;
            }
          }
        }

        setSnapGuides(guides);
        updateElement(
          inter.elementId,
          { x: Number(nextX.toFixed(1)), y: Number(nextY.toFixed(1)) },
          false
        );
      } else if (inter.mode === 'resize') {
        const startW = inter.startEl.w ?? 25;
        const startH = inter.startEl.h ?? 15;
        let nextW = startW;
        let nextH = startH;
        const h = inter.handle;

        if (h === 'e' || h === 'ne' || h === 'se') nextW = Math.max(4, Math.min(100, startW + dxPct * 2));
        if (h === 'w' || h === 'nw' || h === 'sw') nextW = Math.max(4, Math.min(100, startW - dxPct * 2));
        if (h === 'se' || h === 'sw') nextH = Math.max(3, Math.min(100, startH + dyPct * 2));
        if (h === 'ne' || h === 'nw') nextH = Math.max(3, Math.min(100, startH - dyPct * 2));

        // Mantém proporção para QR Code e Selo Oficial GIPP
        if (inter.startEl.type === 'qr') {
          const ratio =
            templateRef.current.orientation === 'vertical'
              ? CANVAS_W_VERTICAL / CANVAS_H_VERTICAL
              : CANVAS_W_HORIZONTAL / CANVAS_H_HORIZONTAL;
          nextH = Number((nextW * ratio).toFixed(1));
        } else if (inter.startEl.type === 'selo_gipp') {
          nextH = Number((nextW * 0.72).toFixed(1));
        }

        updateElement(
          inter.elementId,
          {
            w: Number(nextW.toFixed(1)),
            ...(inter.startEl.type === 'text' ? {} : { h: Number(nextH.toFixed(1)) }),
          },
          false
        );
      }
    };

    const handleGlobalMouseUp = () => {
      const inter = interactionRef.current;
      if (!inter) return;
      if (inter.moved) {
        commitHistory(templateRef.current);
      }
      interactionRef.current = null;
      setSnapGuides([]);
    };

    window.addEventListener('mousemove', handleGlobalMouseMove);
    window.addEventListener('mouseup', handleGlobalMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleGlobalMouseMove);
      window.removeEventListener('mouseup', handleGlobalMouseUp);
    };
  }, [snapEnabled, updateElement, commitHistory]);

  // Atalhos de teclado (Ctrl+Z, Ctrl+Y, Ctrl+D, Del, Setas, Esc)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isInput) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
        return;
      }
      if (e.key === 'Escape') {
        setSelectedElementId(null);
        return;
      }
      if (!selectedElementId || activeTab !== 'editor') return;

      const el = activeFace.elements.find((item) => item.id === selectedElementId);
      if (!el) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        duplicateElement(selectedElementId);
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        deleteElement(selectedElementId);
        return;
      }
      if (!el.locked && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        const step = e.shiftKey ? 2 : 0.5;
        if (e.key === 'ArrowLeft') updateElement(el.id, { x: Math.max(0, Number((el.x - step).toFixed(1))) });
        if (e.key === 'ArrowRight') updateElement(el.id, { x: Math.min(100, Number((el.x + step).toFixed(1))) });
        if (e.key === 'ArrowUp') updateElement(el.id, { y: Math.max(0, Number((el.y - step).toFixed(1))) });
        if (e.key === 'ArrowDown') updateElement(el.id, { y: Math.min(100, Number((el.y + step).toFixed(1))) });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    selectedElementId,
    activeTab,
    activeFace.elements,
    undo,
    redo,
    duplicateElement,
    deleteElement,
    updateElement,
  ]);

  // ============================================================================
  // CARREGAR MODELO OFICIAL PRONTO
  // ============================================================================
  const handleSelectOfficialTemplate = (preset: CarteirinhaTemplateV2) => {
    const cloned = cloneTemplate(preset);
    setTemplate(cloned);
    setSelectedElementId(null);
    commitHistory(cloned);
    addToast(`Modelo "${preset.name}" carregado para edição`, 'success');
  };

  // ============================================================================
  // UPLOAD DE IMAGEM DE FUNDO PARA A FACE ATIVA (FRENTE OU VERSO)
  // ============================================================================
  const handleBgImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      updateActiveFace((face) => ({
        ...face,
        bgImage: dataUrl,
        bgImageOpacity: face.bgImageOpacity ?? 100,
      }));
      addToast(`Imagem de fundo aplicada na ${activeFaceKey === 'front' ? 'Frente' : 'Verso'}`, 'success');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // ============================================================================
  // PERSISTÊNCIA DA GALERIA DE MODELOS PERSONALIZADOS
  // ============================================================================
  const persistGalleryTemplates = async (
    nextGallery: CarteirinhaTemplateV2[],
    alsoSetDefault?: CarteirinhaTemplateV2
  ) => {
    const configPatch: Record<string, any> = {
      carteirinha_modelos_galeria: nextGallery,
    };
    if (alsoSetDefault) {
      configPatch.carteirinha_custom = alsoSetDefault;
    }

    if (dbFirestore && appId) {
      await setDoc(
        doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'settings', 'config'),
        configPatch,
        { merge: true }
      );
    }

    if (typeof setDbState === 'function') {
      setDbState((prev: any) => ({
        ...prev,
        igreja: {
          ...(prev?.igreja || {}),
          ...configPatch,
        },
      }));
    }

    try {
      localStorage.setItem('gipp_carteirinha_gallery_v2', JSON.stringify(nextGallery));
      if (alsoSetDefault) {
        localStorage.setItem('gipp_custom_carteirinha_v2', JSON.stringify(alsoSetDefault));
      }
    } catch {
      // ignora quota de localStorage
    }

    setSavedGalleryTemplates(nextGallery);
  };

  // Abrir modal de Novo Modelo em Branco (do Zero)
  const openNewBlankModal = () => {
    setNewBlankName(`Modelo Personalizado ${savedGalleryTemplates.length + 1}`);
    setNewBlankOrientation('horizontal');
    setNewBlankBgColor('#ffffff');
    setNewBlankIncludeSeal(true);
    setIsNewBlankModalOpen(true);
  };

  // Criar Novo Modelo do Zero
  const handleCreateBlankModel = (e: React.FormEvent) => {
    e.preventDefault();
    const blank = createBlankCarteirinhaTemplate({
      name: newBlankName.trim() || 'Novo Modelo em Branco',
      subtitle: 'Criado do zero no Estúdio GIPP · CR80',
      orientation: newBlankOrientation,
      bgColor: newBlankBgColor,
      showGippSealOnBack: newBlankIncludeSeal,
    });
    setTemplate(blank);
    setSelectedElementId(null);
    setViewMode('front');
    setActiveTab('editor');
    setLeftTool('data');
    setLeftDrawerOpen(true);
    commitHistory(blank);
    setIsNewBlankModalOpen(false);
    addToast(`Novo modelo "${blank.name}" criado do zero! Adicione elementos pelo menu esquerdo.`, 'success');
  };

  // Abrir modal "Salvar Como"
  const openSaveAsModal = () => {
    const existsInGallery = savedGalleryTemplates.some((item) => item.id === template.id);
    setSaveAsMode(existsInGallery ? 'new' : 'new');
    setSaveAsName(
      existsInGallery ? `${template.name} (Cópia)` : template.name || 'Novo Modelo Personalizado'
    );
    setSaveAsSubtitle(template.subtitle || 'Modelo personalizado salvo na galeria GIPP');
    setSaveAsSetDefault(false);
    setIsSaveAsModalOpen(true);
  };

  // Confirmar "Salvar Como" na Galeria de Modelos
  const handleConfirmSaveAs = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = saveAsName.trim();
    if (!cleanName) {
      return addToast('Informe um nome para salvar o modelo na galeria.', 'warning');
    }

    setSavingAsGallery(true);
    try {
      const existsInGallery = savedGalleryTemplates.some((item) => item.id === template.id);
      const isOverwriting = saveAsMode === 'overwrite' && existsInGallery;
      const nowIso = new Date().toISOString();

      const modelToSave: CarteirinhaTemplateV2 = {
        ...cloneTemplate(template),
        version: 2,
        id: isOverwriting ? template.id : `custom_gallery_${Date.now()}`,
        name: cleanName,
        subtitle: saveAsSubtitle.trim() || 'Modelo personalizado salvo na galeria GIPP',
        isDefault: saveAsSetDefault ? true : false,
        savedAt: nowIso,
      };

      const nextGallery = isOverwriting
        ? savedGalleryTemplates.map((item) => (item.id === modelToSave.id ? modelToSave : item))
        : [modelToSave, ...savedGalleryTemplates];

      await persistGalleryTemplates(nextGallery, saveAsSetDefault ? modelToSave : undefined);

      setTemplate(modelToSave);
      setIsSaveAsModalOpen(false);
      setLeftTool('templates');
      setLeftDrawerOpen(true);
      addToast(
        saveAsSetDefault
          ? `Modelo "${cleanName}" salvo na galeria e definido como padrão do sistema!`
          : `Modelo "${cleanName}" salvo com sucesso na Galeria de Modelos!`,
        'success'
      );
    } catch (err) {
      console.error(err);
      addToast('Falha ao salvar o modelo na galeria. Tente novamente.', 'error');
    } finally {
      setSavingAsGallery(false);
    }
  };

  // Excluir modelo salvo da galeria
  const handleDeleteGalleryTemplate = async (id: string) => {
    const target = savedGalleryTemplates.find((m) => m.id === id);
    if (!target) return;
    try {
      const nextGallery = savedGalleryTemplates.filter((m) => m.id !== id);
      await persistGalleryTemplates(nextGallery);
      setPendingDeleteGalleryId(null);
      addToast(`Modelo "${target.name}" removido da galeria.`, 'info');
    } catch (err) {
      console.error(err);
      addToast('Falha ao remover modelo da galeria.', 'error');
    }
  };

  // ============================================================================
  // SALVAR COMO MODELO PADRÃO DO SISTEMA (COM CONFIRMAÇÃO OBRIGATÓRIA)
  // ============================================================================
  const handleConfirmSaveAsDefault = async () => {
    setSavingModel(true);
    const payloadToSave: CarteirinhaTemplateV2 = {
      ...cloneTemplate(template),
      version: 2,
      isDefault: true,
      savedAt: new Date().toISOString(),
    };

    try {
      // Se o modelo atual pertence à galeria personalizada, mantém a galeria atualizada também
      const inGallery = savedGalleryTemplates.some((item) => item.id === payloadToSave.id);
      const nextGallery = inGallery
        ? savedGalleryTemplates.map((item) => (item.id === payloadToSave.id ? payloadToSave : item))
        : savedGalleryTemplates;

      const configPatch: Record<string, any> = {
        carteirinha_custom: payloadToSave,
      };
      if (inGallery) {
        configPatch.carteirinha_modelos_galeria = nextGallery;
      }

      // 1. Persiste no Firestore (configuração oficial da igreja)
      if (dbFirestore && appId) {
        await setDoc(
          doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'settings', 'config'),
          configPatch,
          { merge: true }
        );
      }

      // 2. Atualiza estado local do sistema imediatamente para refletir no Cadastro de Membros
      if (typeof setDbState === 'function') {
        setDbState((prev: any) => ({
          ...prev,
          igreja: {
            ...(prev?.igreja || {}),
            ...configPatch,
          },
        }));
      }

      if (inGallery) {
        setSavedGalleryTemplates(nextGallery);
      }

      // 3. Backup local
      try {
        localStorage.setItem('gipp_custom_carteirinha_v2', JSON.stringify(payloadToSave));
        if (inGallery) {
          localStorage.setItem('gipp_carteirinha_gallery_v2', JSON.stringify(nextGallery));
        }
      } catch {
        // ignora quota de localStorage caso haja imagem muito grande
      }

      setTemplate(payloadToSave);
      setIsConfirmSaveOpen(false);
      addToast(
        'Modelo salvo e definido como Carteirinha Padrão oficial de todo o sistema!',
        'success'
      );
    } catch (err) {
      console.error(err);
      addToast('Falha ao salvar o modelo padrão. Tente novamente.', 'error');
    } finally {
      setSavingModel(false);
    }
  };

  // ============================================================================
  // IMPRESSÃO PELO MOTOR OFICIAL GIPP (INDIVIDUAL OU EM LOTE)
  // ============================================================================
  const triggerSinglePrintGipp = () => {
    const targetMember = activeMemberObj || {
      id: 'demo_000482',
      nome: 'JOÃO CARLOS DA SILVA',
      cargo: 'Presbítero',
      cpf: '123.456.789-00',
      numero_registro: '000482',
      status: 'Ativo',
      congregacao: 'Templo Sede',
    };

    setPrintData({
      igreja: {
        ...(db?.igreja || {}),
        carteirinha_custom: cloneTemplate(template),
      },
      membros: [targetMember],
      membro: targetMember,
      data: new Date().toISOString(),
    });
    setPrintMode('carteirinha_custom');
    setPreviewOpen(true);
    addToast('Abrindo prévia no Motor de Impressão GIPP (padrão CR80 85,6×53,98mm)', 'info');
  };

  const triggerBatchPrintGipp = () => {
    if (printQueue.length === 0) {
      return addToast('Selecione ao menos um membro para imprimir em lote.', 'warning');
    }
    const queueMembers = (db?.membros || []).filter((m: any) => printQueue.includes(m.id));
    setPrintData({
      igreja: {
        ...(db?.igreja || {}),
        carteirinha_custom: cloneTemplate(template),
      },
      membros: queueMembers,
      data: new Date().toISOString(),
    });
    setPrintMode('carteirinha_custom');
    setPreviewOpen(true);
    addToast(
      `Abrindo lote de ${queueMembers.length} carteirinha(s) Frente e Verso no Motor GIPP`,
      'info'
    );
  };

  // ============================================================================
  // EXPORTAÇÃO PNG E COMPARTILHAMENTO (PRESERVADOS)
  // ============================================================================
  const generatePngURL = async (): Promise<string | null> => {
    if (!canvasRef.current) return null;
    const prevSelected = selectedElementId;
    const prevGrid = showGrid;
    const prevSafe = showSafeZone;
    setSelectedElementId(null);
    setShowGrid(false);
    setShowSafeZone(false);
    await new Promise((r) => setTimeout(r, 180));

    try {
      const dataUrl = await toPng(canvasRef.current, {
        pixelRatio: 2.2,
        cacheBust: true,
        backgroundColor: activeFace.bgColor || '#ffffff',
      });
      return dataUrl;
    } catch (e) {
      console.error(e);
      return null;
    } finally {
      setSelectedElementId(prevSelected);
      setShowGrid(prevGrid);
      setShowSafeZone(prevSafe);
    }
  };

  const handleDownloadPng = async () => {
    if (viewMode === 'both') {
      setViewMode('front');
      await new Promise((r) => setTimeout(r, 150));
    }
    addToast('Gerando imagem PNG em alta resolução...', 'info');
    const url = await generatePngURL();
    if (url) {
      const link = document.createElement('a');
      const sideTag = activeFaceKey === 'front' ? 'Frente' : 'Verso';
      link.download = `Carteirinha_${sideTag}_${activeMemberObj?.nome || 'membro'}.png`;
      link.href = url;
      link.click();
      addToast(`Download (${sideTag}) concluído!`, 'success');
    }
  };

  const handleWhatsAppShare = async () => {
    if (viewMode === 'both') {
      setViewMode('front');
      await new Promise((r) => setTimeout(r, 150));
    }
    const url = await generatePngURL();
    if (url) {
      const link = document.createElement('a');
      link.download = `Carteirinha_${activeMemberObj?.nome || 'membro'}.png`;
      link.href = url;
      link.click();
    }
    const text = `Prezado(a) *${activeMemberObj?.nome || 'Membro'}*, segue anexa a sua *Carteirinha Oficial de Membro* emitida pelo sistema da igreja.`;
    copyToClipboard(text);
    addToast('Imagem baixada e mensagem copiada para enviar no WhatsApp!', 'success');
  };

  const openEmailModal = async () => {
    if (viewMode === 'both') {
      setViewMode('front');
      await new Promise((r) => setTimeout(r, 150));
    }
    addToast('Preparando anexo da carteirinha...', 'info');
    const base64 = await generatePngURL();
    if (base64) {
      setSharingBase64(base64);
      setEmailTo(activeMemberObj?.email || '');
      setIsSendEmailOpen(true);
    }
  };

  const sendEmailReal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailTo) return addToast('Preencha o e-mail de destino', 'warning');
    setSendingEmail(true);
    try {
      const emailDoc = {
        appId: appId || 'system',
        to: emailTo,
        toName: activeMemberObj?.nome || 'Membro',
        subject: emailSubject,
        body: `${emailBody}\n\n[Carteirinha Eclesiástica Oficial - Sistema GIPP]`,
        imageUrl: sharingBase64?.substring(0, 150000),
        sentAt: new Date().toISOString(),
      };
      if (dbFirestore && appId) {
        await addDoc(collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'emails'), emailDoc);
        addToast('E-mail com credencial registrado e disparado!', 'success');
        setIsSendEmailOpen(false);
      } else {
        addToast('Envio disponível apenas com Firebase conectado.', 'warning');
      }
    } catch (err) {
      console.error(err);
      addToast('Falha no envio do e-mail', 'error');
    } finally {
      setSendingEmail(false);
    }
  };

  const sendPushReal = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendingPush(true);
    try {
      const pushDoc = {
        titulo: pushTitle,
        mensagem: pushBody,
        data: getTodayDate(),
        categoria: 'aviso',
        targetAudience: activeMemberObj?.id ? activeMemberObj.id : 'todos',
        createdAt: new Date().toISOString(),
      };
      if (dbFirestore && appId) {
        await addDoc(
          collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'notificacoes'),
          pushDoc
        );
        addToast('Aviso enviado ao Portal de Membros!', 'success');
        setIsSendPushOpen(false);
      } else {
        addToast('Envio disponível apenas com Firebase conectado.', 'warning');
      }
    } catch (err) {
      console.error(err);
      addToast('Falha ao enviar aviso', 'error');
    } finally {
      setSendingPush(false);
    }
  };

  const isDark = themeMode === 'dark';
  const cardVirtualW =
    template.orientation === 'vertical' ? CANVAS_W_VERTICAL : CANVAS_W_HORIZONTAL;
  const cardVirtualH =
    template.orientation === 'vertical' ? CANVAS_H_VERTICAL : CANVAS_H_HORIZONTAL;
  const physWmm = template.orientation === 'vertical' ? CR80_HEIGHT_MM : CR80_WIDTH_MM;
  const physHmm = template.orientation === 'vertical' ? CR80_WIDTH_MM : CR80_HEIGHT_MM;

  const railItems: { id: LeftToolTab; label: string; Icon: React.FC<{ size?: number }> }[] = [
    { id: 'templates', label: 'Modelos', Icon: LayoutTemplate },
    { id: 'data', label: 'Dados', Icon: UserSquare2 },
    { id: 'text', label: 'Texto', Icon: TypeIcon },
    { id: 'elements', label: 'Elementos', Icon: Shapes },
    { id: 'background', label: 'Fundo', Icon: Palette },
    { id: 'seal_layers', label: 'Selo & Camadas', Icon: ShieldCheck },
  ];

  const handleQuickCanvasAction = (
    action: 'duplicate' | 'delete' | 'lock' | 'up' | 'down',
    el: CardElement
  ) => {
    if (action === 'duplicate') duplicateElement(el.id);
    if (action === 'delete') deleteElement(el.id);
    if (action === 'lock') updateElement(el.id, { locked: !el.locked });
    if (action === 'up') reorderElement(el.id, 'up');
    if (action === 'down') reorderElement(el.id, 'down');
  };

  return (
    <div
      className={`flex flex-col border overflow-hidden relative transition-colors duration-200 ${
        isDark
          ? 'bg-slate-950 border-slate-800 text-slate-100'
          : 'bg-slate-100 border-slate-200 text-slate-800'
      } ${
        isFullScreen
          ? 'fixed inset-0 z-[120] h-screen w-screen rounded-none border-0'
          : 'h-[86vh] min-h-[680px] rounded-2xl shadow-sm'
      }`}
    >
      {/* ==================================================================== */}
      {/* 1. BARRA SUPERIOR DO ESTÚDIO (ESTILO CANVA PRO)                      */}
      {/* ==================================================================== */}
      <header
        className={`h-14 border-b px-3.5 flex items-center justify-between gap-2.5 shrink-0 z-30 ${
          isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
        }`}
      >
        {/* Identidade + Nome do Modelo */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <IdCard size={18} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={template.name}
                onChange={(e) =>
                  setTemplate((prev) => ({ ...prev, name: e.target.value }))
                }
                className={`bg-transparent font-bold text-sm border-b border-transparent focus:border-indigo-500 outline-none w-44 sm:w-64 truncate ${
                  isDark ? 'text-white' : 'text-slate-900'
                }`}
                placeholder="Nome do modelo de carteirinha..."
              />
            </div>
            <div
              className={`text-[11px] flex items-center gap-1.5 truncate ${
                isDark ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              <span>Estúdio GIPP</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {physWmm.toFixed(1)}×{physHmm.toFixed(2)} mm (CR80)
              </span>
              {isCurrentSystemDefault && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                    <CheckCircle2 size={11} /> Padrão ativo do sistema
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Controles Centrais: Undo/Redo + Alternador Editor/Lote */}
        <div className="hidden lg:flex items-center gap-2">
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={undo}
              disabled={historyPointer <= 0}
              className={`p-2 rounded-lg transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                isDark
                  ? 'text-slate-300 hover:bg-slate-800'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
              title="Desfazer (Ctrl+Z)"
            >
              <RotateCcw size={15} />
            </button>
            <button
              type="button"
              onClick={redo}
              disabled={historyPointer >= history.length - 1}
              className={`p-2 rounded-lg transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                isDark
                  ? 'text-slate-300 hover:bg-slate-800'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
              title="Refazer (Ctrl+Y)"
            >
              <RotateCw size={15} />
            </button>
          </div>

          <div className={`h-5 w-px ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`} />

          <div
            className={`flex p-0.5 rounded-xl border ${
              isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-200'
            }`}
          >
            <button
              type="button"
              onClick={() => setActiveTab('editor')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === 'editor'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : isDark
                    ? 'text-slate-400 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Editor Visual
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('batch_print')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap tabular-nums transition-colors cursor-pointer ${
                activeTab === 'batch_print'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : isDark
                    ? 'text-slate-400 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Impressão em Lote ({printQueue.length})
            </button>
          </div>
        </div>

        {/* Ações Principais: Novo Modelo + Salvar Como + Imprimir Motor GIPP + Salvar Padrão */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={openNewBlankModal}
            className={`px-2.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              isDark
                ? 'bg-slate-950 hover:bg-slate-800 border-slate-700 text-slate-200'
                : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-800'
            }`}
            title="Criar um novo modelo de carteirinha do zero (prancheta em branco)"
          >
            <FilePlus2 size={14} className="text-emerald-500" />
            <span className="hidden xl:inline">Novo Modelo</span>
            <span className="xl:hidden hidden sm:inline">Novo</span>
          </button>

          <button
            type="button"
            onClick={openSaveAsModal}
            className={`px-2.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              isDark
                ? 'bg-slate-950 hover:bg-slate-800 border-slate-700 text-slate-200'
                : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-800'
            }`}
            title="Salvar este design como um novo modelo na Galeria de Modelos"
          >
            <BookmarkPlus size={14} className="text-sky-500" />
            <span className="hidden md:inline">Salvar como</span>
          </button>

          <button
            type="button"
            onClick={triggerSinglePrintGipp}
            className={`px-2.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              isDark
                ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-100'
                : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800'
            }`}
            title="Imprimir Frente e Verso em medida oficial de cartão de crédito pelo Motor GIPP"
          >
            <Printer size={14} className="text-indigo-500" />
            <span className="hidden sm:inline">Imprimir</span>
          </button>

          <button
            type="button"
            onClick={() => setIsConfirmSaveOpen(true)}
            className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-xs transition-colors cursor-pointer"
            title="Salvar este modelo como Carteirinha Padrão do Sistema"
          >
            <Save size={14} />
            <span>Salvar Padrão</span>
          </button>

          <button
            type="button"
            onClick={() => setThemeMode(isDark ? 'light' : 'dark')}
            className={`p-2 rounded-xl border transition-colors cursor-pointer ${
              isDark
                ? 'bg-slate-950 hover:bg-slate-800 text-amber-400 border-slate-800'
                : 'bg-slate-100 hover:bg-slate-200 text-amber-600 border-slate-200'
            }`}
            title={isDark ? 'Tema Claro' : 'Tema Escuro'}
          >
            {isDark ? <Sun size={15} /> : <Moon size={15} />}
          </button>

          <button
            type="button"
            onClick={() => setIsFullScreen(!isFullScreen)}
            className={`p-2 rounded-xl border transition-colors cursor-pointer ${
              isDark
                ? 'bg-slate-950 hover:bg-slate-800 text-indigo-400 border-slate-800'
                : 'bg-slate-100 hover:bg-slate-200 text-indigo-600 border-slate-200'
            }`}
            title={isFullScreen ? 'Sair da Tela Cheia' : 'Expandir Estúdio'}
          >
            {isFullScreen ? <Minimize size={15} /> : <Maximize size={15} />}
          </button>
        </div>
      </header>

      {/* ==================================================================== */}
      {/* 2. CORPO PRINCIPAL DO WORKSPACE                                      */}
      {/* ==================================================================== */}
      <div className="flex-1 flex overflow-hidden min-h-0">
        {activeTab === 'editor' && (
          <>
            {/* 2A. TRILHO DE FERRAMENTAS CANVA (ESQUERDA) */}
            <aside
              className={`w-[66px] border-r flex flex-col items-center py-2.5 gap-1 shrink-0 z-20 ${
                isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-900 border-slate-800'
              }`}
            >
              {railItems.map(({ id, label, Icon }) => {
                const active = leftTool === id && leftDrawerOpen;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      if (leftTool === id) {
                        setLeftDrawerOpen(!leftDrawerOpen);
                      } else {
                        setLeftTool(id);
                        setLeftDrawerOpen(true);
                      }
                    }}
                    className={`w-[54px] py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                      active
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/80'
                    }`}
                    title={label}
                  >
                    <Icon size={17} />
                    <span className="text-[9.5px] font-semibold leading-tight text-center">
                      {label.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </aside>

            {/* 2B. PAINEL CONTEXTUAL ESQUERDO (EXPANSÍVEL ESTILO CANVA) */}
            {leftDrawerOpen && (
              <div
                className={`w-[288px] border-r flex flex-col shrink-0 overflow-hidden z-10 ${
                  isDark
                    ? 'bg-slate-900 border-slate-800 text-slate-200'
                    : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                <div
                  className={`px-4 py-3 border-b flex items-center justify-between shrink-0 ${
                    isDark ? 'border-slate-800' : 'border-slate-200'
                  }`}
                >
                  <span className="text-xs font-bold uppercase tracking-wider">
                    {railItems.find((r) => r.id === leftTool)?.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => setLeftDrawerOpen(false)}
                    className={`p-1 rounded-lg cursor-pointer ${
                      isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'
                    }`}
                    title="Recolher painel"
                  >
                    <ChevronLeft size={15} />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar p-3.5 space-y-4">
                  {/* ABA 1: MODELOS (NOVO DO ZERO + MEUS MODELOS SALVOS + OFICIAIS) */}
                  {leftTool === 'templates' && (
                    <div className="space-y-4">
                      {/* Botões rápidos de criação e salvamento na galeria */}
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={openNewBlankModal}
                          className="py-2 px-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-xs"
                        >
                          <FilePlus2 size={13} /> Novo do Zero
                        </button>
                        <button
                          type="button"
                          onClick={openSaveAsModal}
                          className={`py-2 px-2.5 rounded-xl border text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                            isDark
                              ? 'bg-slate-950 border-slate-700 hover:border-sky-500 text-sky-400'
                              : 'bg-sky-50 border-sky-200 hover:border-sky-400 text-sky-700'
                          }`}
                        >
                          <BookmarkPlus size={13} /> Salvar Como
                        </button>
                      </div>

                      {/* Alternador Frente / Verso para prévia da galeria */}
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-slate-500">
                          Prévia dos modelos:
                        </span>
                        <div
                          className={`flex p-0.5 rounded-lg border text-[10px] font-semibold ${
                            isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-200'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setGalleryPreviewSide('front')}
                            className={`px-2 py-0.5 rounded cursor-pointer ${
                              galleryPreviewSide === 'front'
                                ? 'bg-indigo-600 text-white'
                                : 'text-slate-500'
                            }`}
                          >
                            Frente
                          </button>
                          <button
                            type="button"
                            onClick={() => setGalleryPreviewSide('back')}
                            className={`px-2 py-0.5 rounded cursor-pointer ${
                              galleryPreviewSide === 'back'
                                ? 'bg-indigo-600 text-white'
                                : 'text-slate-500'
                            }`}
                          >
                            Verso
                          </button>
                        </div>
                      </div>

                      {/* SEÇÃO A: MEUS MODELOS SALVOS NA GALERIA */}
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                            Meus Modelos Salvos ({savedGalleryTemplates.length})
                          </span>
                        </div>

                        {savedGalleryTemplates.length === 0 ? (
                          <div
                            className={`p-3 rounded-xl border border-dashed text-[11px] text-center space-y-1.5 ${
                              isDark
                                ? 'border-slate-800 bg-slate-950/40 text-slate-400'
                                : 'border-slate-300 bg-slate-50 text-slate-500'
                            }`}
                          >
                            <p>Nenhum modelo personalizado salvo ainda.</p>
                            <p className="text-[10.5px]">
                              Crie um modelo do zero ou edite um modelo pronto e clique em{' '}
                              <strong>Salvar como</strong> para adicioná-lo aqui.
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {savedGalleryTemplates.map((customItem) => {
                              const isSelectedCustom = template.id === customItem.id;
                              const isConfirmingDelete = pendingDeleteGalleryId === customItem.id;
                              return (
                                <div
                                  key={customItem.id}
                                  onClick={() => handleSelectOfficialTemplate(customItem)}
                                  className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                                    isSelectedCustom
                                      ? isDark
                                        ? 'border-sky-500 bg-sky-950/35'
                                        : 'border-sky-500 bg-sky-50/70'
                                      : isDark
                                        ? 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                                        : 'border-slate-200 bg-slate-50/60 hover:border-sky-300'
                                  }`}
                                >
                                  <div className="flex justify-center mb-2">
                                    <CarteirinhaThumbnail
                                      template={customItem}
                                      faceKey={galleryPreviewSide}
                                      membro={activeMemberObj}
                                      igreja={db?.igreja}
                                      widthPx={232}
                                    />
                                  </div>
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                      <p
                                        className={`text-xs font-bold leading-snug truncate ${
                                          isDark ? 'text-white' : 'text-slate-900'
                                        }`}
                                      >
                                        {customItem.name}
                                      </p>
                                      <p className="text-[10.5px] text-slate-500 mt-0.5 leading-snug line-clamp-2">
                                        {customItem.subtitle || 'Modelo personalizado CR80'}
                                      </p>
                                    </div>
                                    {isSelectedCustom && (
                                      <CheckCircle2
                                        size={15}
                                        className="text-sky-500 shrink-0 mt-0.5"
                                      />
                                    )}
                                  </div>

                                  {/* Ações rápidas do item salvo */}
                                  <div
                                    onClick={(e) => e.stopPropagation()}
                                    className="mt-2 pt-2 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2"
                                  >
                                    {isConfirmingDelete ? (
                                      <div className="flex items-center justify-between w-full gap-1.5">
                                        <span className="text-[10.5px] font-semibold text-rose-500">
                                          Excluir da galeria?
                                        </span>
                                        <div className="flex items-center gap-1">
                                          <button
                                            type="button"
                                            onClick={() => setPendingDeleteGalleryId(null)}
                                            className="px-2 py-0.5 rounded text-[10px] font-semibold text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                                          >
                                            Não
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleDeleteGalleryTemplate(customItem.id)
                                            }
                                            className="px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
                                          >
                                            Sim
                                          </button>
                                        </div>
                                      </div>
                                    ) : (
                                      <>
                                        <span className="text-[10px] text-slate-400 font-mono">
                                          {customItem.orientation === 'vertical'
                                            ? 'Retrato'
                                            : 'Horizontal'}
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => setPendingDeleteGalleryId(customItem.id)}
                                          className="text-[10.5px] font-semibold text-rose-500 hover:text-rose-600 flex items-center gap-1 cursor-pointer"
                                          title="Remover modelo salvo da galeria"
                                        >
                                          <Trash2 size={11} /> Excluir
                                        </button>
                                      </>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* SEÇÃO B: MODELOS OFICIAIS PRONTOS GIPP */}
                      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                        <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 block">
                          Modelos Oficiais GIPP ({officialTemplates.length})
                        </span>

                        <div className="space-y-3">
                          {officialTemplates.map((preset) => {
                            const isSelectedPreset = template.id === preset.id;
                            return (
                              <div
                                key={preset.id}
                                onClick={() => handleSelectOfficialTemplate(preset)}
                                className={`p-2.5 rounded-xl border transition-all cursor-pointer group ${
                                  isSelectedPreset
                                    ? isDark
                                      ? 'border-indigo-500 bg-indigo-950/40'
                                      : 'border-indigo-500 bg-indigo-50/70'
                                    : isDark
                                      ? 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                                      : 'border-slate-200 bg-slate-50/60 hover:border-indigo-300'
                                }`}
                              >
                                <div className="flex justify-center mb-2">
                                  <CarteirinhaThumbnail
                                    template={preset}
                                    faceKey={galleryPreviewSide}
                                    membro={activeMemberObj}
                                    igreja={db?.igreja}
                                    widthPx={232}
                                  />
                                </div>
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p
                                      className={`text-xs font-bold leading-snug ${
                                        isDark ? 'text-white' : 'text-slate-900'
                                      }`}
                                    >
                                      {preset.name}
                                    </p>
                                    <p className="text-[10.5px] text-slate-500 mt-0.5 leading-snug">
                                      {preset.subtitle}
                                    </p>
                                  </div>
                                  {isSelectedPreset && (
                                    <CheckCircle2
                                      size={15}
                                      className="text-indigo-500 shrink-0 mt-0.5"
                                    />
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ABA 2: DADOS DINÂMICOS DO MEMBRO E DA IGREJA */}
                  {leftTool === 'data' && (
                    <div className="space-y-4">
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        Clique em qualquer campo para inseri-lo na face ativa (
                        <strong>{activeFaceKey === 'front' ? 'Frente' : 'Verso'}</strong>). Os
                        dados são preenchidos automaticamente com o cadastro real.
                      </p>

                      {/* Mídia & Componentes Especiais */}
                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-2">
                          Componentes Visuais
                        </label>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              addElement({
                                type: 'image',
                                label: 'Foto 3x4',
                                x: 18,
                                y: 58,
                                w: 21,
                                h: 44,
                                bgColor: '#e2e8f0',
                                borderColor: '#cbd5e1',
                                borderWidth: 2,
                                borderRadius: 12,
                                visible: true,
                              })
                            }
                            className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors ${
                              isDark
                                ? 'bg-slate-950 border-slate-800 hover:border-indigo-500'
                                : 'bg-slate-50 border-slate-200 hover:border-indigo-400'
                            }`}
                          >
                            <User size={14} className="text-indigo-500" /> Foto 3x4
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              addElement({
                                type: 'logo',
                                label: 'Logo da Igreja',
                                x: 12,
                                y: 15,
                                w: 11,
                                h: 17,
                                bgColor: '#ffffff',
                                borderRadius: 12,
                                visible: true,
                              })
                            }
                            className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors ${
                              isDark
                                ? 'bg-slate-950 border-slate-800 hover:border-indigo-500'
                                : 'bg-slate-50 border-slate-200 hover:border-indigo-400'
                            }`}
                          >
                            <Church size={14} className="text-indigo-500" /> Logo Igreja
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              addElement({
                                type: 'qr',
                                label: 'QR Code Oficial',
                                x: 85,
                                y: 68,
                                w: 17,
                                h: 27,
                                bgColor: '#ffffff',
                                borderColor: '#cbd5e1',
                                borderWidth: 1,
                                borderRadius: 10,
                                visible: true,
                              })
                            }
                            className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors ${
                              isDark
                                ? 'bg-slate-950 border-slate-800 hover:border-indigo-500'
                                : 'bg-slate-50 border-slate-200 hover:border-indigo-400'
                            }`}
                          >
                            <QrCode size={14} className="text-indigo-500" /> QR Code
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setViewMode('back');
                              toggleGippSealOnBack(true);
                              setSelectedElementId('selo_gipp');
                            }}
                            className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors ${
                              isDark
                                ? 'bg-sky-950/40 border-sky-800/70 text-sky-300 hover:border-sky-500'
                                : 'bg-sky-50 border-sky-200 text-sky-800 hover:border-sky-400'
                            }`}
                          >
                            <ShieldCheck size={14} className="text-sky-500" /> Selo GIPP
                          </button>
                        </div>
                      </div>

                      {/* Campos Dinâmicos do Membro */}
                      {(['membro', 'igreja', 'documento'] as const).map((cat) => (
                        <div key={cat}>
                          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1.5">
                            {cat === 'membro'
                              ? 'Campos do Membro'
                              : cat === 'igreja'
                                ? 'Campos da Igreja'
                                : 'Emissão & Validade'}
                          </label>
                          <div className="space-y-1">
                            {DYNAMIC_MEMBER_TAGS.filter((t) => t.category === cat).map((item) => (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => {
                                  const isDarkBg =
                                    activeFace.bgColor &&
                                    ['#0', '#1', '#2', '#3', '#4', '#5', '#6', '#7'].some((p) =>
                                      activeFace.bgColor.toLowerCase().startsWith(p)
                                    );
                                  addElement({
                                    type: 'text',
                                    label: item.label,
                                    x: 50,
                                    y: 50,
                                    w: 58,
                                    content: item.tag,
                                    color: isDarkBg ? '#ffffff' : '#0f172a',
                                    size: item.tag === '{{NOME}}' ? 15 : 11,
                                    bold: item.tag === '{{NOME}}' || item.tag === '{{CARGO}}',
                                    fontFamily: 'Plus Jakarta Sans',
                                    alignment: 'left',
                                    visible: true,
                                  });
                                }}
                                className={`w-full px-2.5 py-2 rounded-lg border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                  isDark
                                    ? 'bg-slate-950/70 border-slate-800 hover:border-indigo-500'
                                    : 'bg-slate-50 border-slate-200 hover:border-indigo-400'
                                }`}
                              >
                                <span className="text-xs font-semibold truncate">{item.label}</span>
                                <span className="text-[10px] font-mono text-indigo-500 shrink-0">
                                  + Inserir
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* ABA 3: TEXTO & TIPOGRAFIA */}
                  {leftTool === 'text' && (
                    <div className="space-y-3">
                      <p className="text-[11px] text-slate-500">
                        Adicione blocos de texto livre ou com combinações de variáveis na face ativa.
                      </p>

                      {[
                        {
                          title: 'Adicionar Título',
                          preview: 'TÍTULO PRINCIPAL',
                          size: 16,
                          bold: true,
                          uppercase: true,
                          fontFamily: 'Outfit',
                          previewCls: 'text-base font-extrabold tracking-tight',
                        },
                        {
                          title: 'Adicionar Subtítulo',
                          preview: 'Subtítulo ou Departamento',
                          size: 12,
                          bold: true,
                          uppercase: false,
                          fontFamily: 'Plus Jakarta Sans',
                          previewCls: 'text-sm font-bold',
                        },
                        {
                          title: 'Adicionar Rótulo / Campo',
                          preview: 'CARGO: {{CARGO}}',
                          size: 10,
                          bold: false,
                          uppercase: false,
                          fontFamily: 'Plus Jakarta Sans',
                          previewCls: 'text-xs font-medium',
                        },
                        {
                          title: 'Adicionar Versículo / Nota Legal',
                          preview: '“Sê fiel até à morte...” (Ap 2:10)',
                          size: 9.5,
                          bold: false,
                          italic: true,
                          wrap: true,
                          fontFamily: 'Georgia, serif',
                          previewCls: 'text-xs italic font-serif',
                        },
                      ].map((preset) => (
                        <button
                          key={preset.title}
                          type="button"
                          onClick={() => {
                            const isDarkBg = ['#0', '#1', '#2', '#3', '#4', '#5', '#6', '#7'].some(
                              (p) => (activeFace.bgColor || '').toLowerCase().startsWith(p)
                            );
                            addElement({
                              type: 'text',
                              label: preset.title,
                              x: 50,
                              y: 50,
                              w: 70,
                              content: preset.preview,
                              color: isDarkBg ? '#ffffff' : '#0f172a',
                              size: preset.size,
                              bold: preset.bold,
                              italic: preset.italic,
                              uppercase: preset.uppercase,
                              wrap: preset.wrap,
                              fontFamily: preset.fontFamily,
                              alignment: 'center',
                              visible: true,
                            });
                          }}
                          className={`w-full p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                            isDark
                              ? 'bg-slate-950 border-slate-800 hover:border-indigo-500'
                              : 'bg-slate-50 border-slate-200 hover:border-indigo-400'
                          }`}
                        >
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-indigo-500 block mb-1">
                            {preset.title}
                          </span>
                          <span className={`block truncate ${preset.previewCls}`}>
                            {preset.preview}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* ABA 4: ELEMENTOS GRÁFICOS & EMBLEMAS */}
                  {leftTool === 'elements' && (
                    <div className="space-y-4">
                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-2">
                          Formas & Divisórias
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              addElement({
                                type: 'shape',
                                label: 'Faixa / Retângulo',
                                x: 50,
                                y: 20,
                                w: 60,
                                h: 14,
                                content: 'rect',
                                bgColor: '#1e3a8a',
                                borderRadius: 10,
                                visible: true,
                              })
                            }
                            className={`p-3 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1.5 cursor-pointer ${
                              isDark
                                ? 'bg-slate-950 border-slate-800 hover:border-indigo-500'
                                : 'bg-slate-50 border-slate-200 hover:border-indigo-400'
                            }`}
                          >
                            <div className="w-10 h-5 rounded bg-indigo-600" />
                            <span>Retângulo</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              addElement({
                                type: 'shape',
                                label: 'Círculo Decorativo',
                                x: 50,
                                y: 50,
                                w: 16,
                                h: 25,
                                content: 'circle',
                                bgColor: '#fbbf24',
                                borderRadius: 999,
                                visible: true,
                              })
                            }
                            className={`p-3 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1.5 cursor-pointer ${
                              isDark
                                ? 'bg-slate-950 border-slate-800 hover:border-indigo-500'
                                : 'bg-slate-50 border-slate-200 hover:border-indigo-400'
                            }`}
                          >
                            <div className="w-6 h-6 rounded-full bg-amber-500" />
                            <span>Círculo</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              addElement({
                                type: 'line',
                                label: 'Linha Horizontal',
                                x: 50,
                                y: 65,
                                w: 50,
                                h: 0.6,
                                bgColor: '#334155',
                                visible: true,
                              })
                            }
                            className={`p-3 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1.5 cursor-pointer ${
                              isDark
                                ? 'bg-slate-950 border-slate-800 hover:border-indigo-500'
                                : 'bg-slate-50 border-slate-200 hover:border-indigo-400'
                            }`}
                          >
                            <LineIcon size={20} className="text-slate-500" />
                            <span>Linha / Assinatura</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              addElement({
                                type: 'shape',
                                label: 'Moldura Contorno',
                                x: 50,
                                y: 50,
                                w: 92,
                                h: 86,
                                content: 'rect',
                                bgColor: 'transparent',
                                borderColor: '#d97706',
                                borderWidth: 2,
                                borderRadius: 16,
                                visible: true,
                              })
                            }
                            className={`p-3 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1.5 cursor-pointer ${
                              isDark
                                ? 'bg-slate-950 border-slate-800 hover:border-indigo-500'
                                : 'bg-slate-50 border-slate-200 hover:border-indigo-400'
                            }`}
                          >
                            <div className="w-10 h-6 rounded border-2 border-amber-500" />
                            <span>Moldura</span>
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-2">
                          Emblemas Eclesiásticos
                        </label>
                        <div className="grid grid-cols-4 gap-1.5">
                          {ECCLESIASTIC_ICONS.map(({ id, label, Icon }) => (
                            <button
                              key={id}
                              type="button"
                              onClick={() =>
                                addElement({
                                  type: 'icon',
                                  label: `Emblema ${label}`,
                                  x: 50,
                                  y: 50,
                                  w: 9,
                                  h: 14,
                                  content: id,
                                  color: '#fbbf24',
                                  visible: true,
                                })
                              }
                              className={`p-2.5 rounded-xl border flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                                isDark
                                  ? 'bg-slate-950 border-slate-800 hover:border-indigo-500 text-amber-400'
                                  : 'bg-slate-50 border-slate-200 hover:border-indigo-400 text-indigo-600'
                              }`}
                              title={label}
                            >
                              <Icon size={18} />
                              <span className="text-[9.5px] font-medium text-slate-500 truncate w-full text-center">
                                {label}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ABA 5: FUNDO, GRADIENTES, TEXTURA & IMAGEM */}
                  {leftTool === 'background' && (
                    <div className="space-y-4">
                      <div
                        className={`p-2.5 rounded-xl border text-xs ${
                          isDark
                            ? 'bg-slate-950 border-slate-800 text-slate-300'
                            : 'bg-indigo-50/60 border-indigo-200 text-indigo-900'
                        }`}
                      >
                        Personalizando o fundo da face:{' '}
                        <strong>{activeFaceKey === 'front' ? 'FRENTE' : 'VERSO'}</strong>
                      </div>

                      {/* Tipo de fundo: Sólido ou Gradiente */}
                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1.5">
                          Preenchimento
                        </label>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(['solid', 'gradient'] as const).map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() =>
                                updateActiveFace((f) => ({
                                  ...f,
                                  bgType: t,
                                  bgColor2: f.bgColor2 || '#0f172a',
                                  bgAngle: f.bgAngle ?? 135,
                                }))
                              }
                              className={`py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                                activeFace.bgType === t
                                  ? 'bg-indigo-600 text-white border-indigo-600'
                                  : isDark
                                    ? 'bg-slate-950 border-slate-800 text-slate-400'
                                    : 'bg-slate-50 border-slate-200 text-slate-600'
                              }`}
                            >
                              {t === 'solid' ? 'Cor Sólida' : 'Degradê'}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Seletor de cores */}
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium">Cor Principal</span>
                          <input
                            type="color"
                            value={activeFace.bgColor || '#ffffff'}
                            onChange={(e) =>
                              updateActiveFace((f) => ({ ...f, bgColor: e.target.value }))
                            }
                            className="w-10 h-7 rounded cursor-pointer border-0 bg-transparent"
                          />
                        </div>

                        {activeFace.bgType === 'gradient' && (
                          <>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-medium">Segunda Cor</span>
                              <input
                                type="color"
                                value={activeFace.bgColor2 || '#0f172a'}
                                onChange={(e) =>
                                  updateActiveFace((f) => ({ ...f, bgColor2: e.target.value }))
                                }
                                className="w-10 h-7 rounded cursor-pointer border-0 bg-transparent"
                              />
                            </div>
                            <div>
                              <div className="flex justify-between text-[11px] mb-1">
                                <span>Ângulo do Degradê</span>
                                <span className="font-mono tabular-nums">
                                  {activeFace.bgAngle ?? 135}°
                                </span>
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={360}
                                value={activeFace.bgAngle ?? 135}
                                onChange={(e) =>
                                  updateActiveFace((f) => ({
                                    ...f,
                                    bgAngle: Number(e.target.value),
                                  }))
                                }
                                className="w-full accent-indigo-600 cursor-pointer"
                              />
                            </div>
                          </>
                        )}
                      </div>

                      {/* Paleta rápida */}
                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1.5">
                          Cores Sólidas
                        </label>
                        <div className="grid grid-cols-5 gap-1.5">
                          {SOLID_SWATCHES.map((hex) => (
                            <button
                              key={hex}
                              type="button"
                              onClick={() =>
                                updateActiveFace((f) => ({
                                  ...f,
                                  bgType: 'solid',
                                  bgColor: hex,
                                }))
                              }
                              className={`h-7 rounded-lg border cursor-pointer ${
                                activeFace.bgColor === hex && activeFace.bgType === 'solid'
                                  ? 'ring-2 ring-indigo-500 border-white'
                                  : isDark
                                    ? 'border-white/15'
                                    : 'border-slate-300'
                              }`}
                              style={{ backgroundColor: hex }}
                              title={hex}
                            />
                          ))}
                        </div>
                      </div>

                      {/* Degradês prontos */}
                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1.5">
                          Degradês Institucionais
                        </label>
                        <div className="grid grid-cols-2 gap-1.5">
                          {CURATED_GRADIENTS.map((g) => (
                            <button
                              key={g.name}
                              type="button"
                              onClick={() =>
                                updateActiveFace((f) => ({
                                  ...f,
                                  bgType: 'gradient',
                                  bgColor: g.c1,
                                  bgColor2: g.c2,
                                  bgAngle: g.angle,
                                }))
                              }
                              className="h-9 rounded-lg border border-black/15 px-2 flex items-end pb-1 text-[10px] font-bold text-white shadow-xs cursor-pointer overflow-hidden"
                              style={{
                                backgroundImage: `linear-gradient(${g.angle}deg, ${g.c1}, ${g.c2})`,
                                color: g.c1 === '#ffffff' || g.c1 === '#fffbeb' ? '#1e293b' : '#ffffff',
                              }}
                            >
                              <span className="truncate">{g.name}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Textura de Segurança */}
                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1.5">
                          Textura de Segurança
                        </label>
                        <select
                          value={activeFace.pattern || 'none'}
                          onChange={(e) =>
                            updateActiveFace((f) => ({
                              ...f,
                              pattern: e.target.value as CardPatternType,
                              patternColor: f.patternColor || '#1e3a8a',
                              patternOpacity: f.patternOpacity ?? 8,
                            }))
                          }
                          className={`w-full border rounded-lg px-2.5 py-2 text-xs font-medium cursor-pointer ${
                            isDark
                              ? 'bg-slate-950 border-slate-800 text-slate-200'
                              : 'bg-slate-50 border-slate-200 text-slate-700'
                          }`}
                        >
                          <option value="none">Sem textura</option>
                          <option value="guilloche">Guilhoche (Papel-Moeda)</option>
                          <option value="dots">Pontilhado Moderno</option>
                          <option value="diagonal">Linhas Diagonais</option>
                          <option value="grid">Grade Fina</option>
                        </select>
                      </div>

                      {/* Borda do Cartão */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium">Cor da Borda Externa</span>
                        <input
                          type="color"
                          value={activeFace.borderColor || '#cbd5e1'}
                          onChange={(e) =>
                            updateActiveFace((f) => ({ ...f, borderColor: e.target.value }))
                          }
                          className="w-10 h-7 rounded cursor-pointer border-0 bg-transparent"
                        />
                      </div>

                      {/* Upload de Imagem de Fundo */}
                      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                          Imagem de Fundo (Arte Própria)
                        </label>
                        <label
                          className={`w-full py-2.5 px-3 rounded-xl border border-dashed flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer transition-colors ${
                            isDark
                              ? 'bg-slate-950 border-slate-700 hover:border-indigo-500 text-indigo-400'
                              : 'bg-slate-50 border-slate-300 hover:border-indigo-500 text-indigo-600'
                          }`}
                        >
                          <Upload size={14} /> Enviar Imagem ({activeFaceKey === 'front' ? 'Frente' : 'Verso'})
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleBgImageUpload}
                          />
                        </label>

                        {activeFace.bgImage && (
                          <div className="space-y-2">
                            <div>
                              <div className="flex justify-between text-[11px] mb-1">
                                <span>Opacidade da Imagem</span>
                                <span className="font-mono tabular-nums">
                                  {activeFace.bgImageOpacity ?? 100}%
                                </span>
                              </div>
                              <input
                                type="range"
                                min={10}
                                max={100}
                                value={activeFace.bgImageOpacity ?? 100}
                                onChange={(e) =>
                                  updateActiveFace((f) => ({
                                    ...f,
                                    bgImageOpacity: Number(e.target.value),
                                  }))
                                }
                                className="w-full accent-indigo-600 cursor-pointer"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                updateActiveFace((f) => ({ ...f, bgImage: null }))
                              }
                              className="w-full py-1.5 rounded-lg text-xs font-semibold text-rose-600 bg-rose-50 dark:bg-rose-950/40 dark:text-rose-400 border border-rose-200 dark:border-rose-900 cursor-pointer"
                            >
                              Remover imagem de fundo
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* ABA 6: SELO OFICIAL DO GIPP & CAMADAS */}
                  {leftTool === 'seal_layers' && (
                    <div className="space-y-4">
                      {/* Card dedicado do Selo Oficial do GIPP no Verso */}
                      <div
                        className={`p-3.5 rounded-xl border space-y-3 ${
                          isDark
                            ? 'bg-sky-950/30 border-sky-800/60'
                            : 'bg-sky-50/70 border-sky-200'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <ShieldCheck size={17} className="text-sky-600 dark:text-sky-400 shrink-0" />
                            <div>
                              <p className="text-xs font-bold">Selo Oficial do GIPP</p>
                              <p className="text-[10.5px] text-slate-500">
                                Autenticação no verso do cartão
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={template.showGippSealOnBack}
                            onClick={() => toggleGippSealOnBack(!template.showGippSealOnBack)}
                            className={`w-10 h-5 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
                              template.showGippSealOnBack ? 'bg-sky-600' : 'bg-slate-400'
                            }`}
                          >
                            <div
                              className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
                                template.showGippSealOnBack ? 'translate-x-5' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>

                        {template.showGippSealOnBack && (
                          <div className="space-y-2 pt-1">
                            <span className="text-[10.5px] font-semibold text-slate-500 block">
                              Posicionamento rápido no Verso:
                            </span>
                            <div className="grid grid-cols-3 gap-1">
                              {[
                                { id: 'bottom_right' as const, label: 'Inf. Dir.' },
                                { id: 'bottom_center' as const, label: 'Central' },
                                { id: 'top_right' as const, label: 'Sup. Dir.' },
                              ].map((pos) => (
                                <button
                                  key={pos.id}
                                  type="button"
                                  onClick={() => positionGippSeal(pos.id)}
                                  className={`py-1.5 px-2 rounded-lg text-[10.5px] font-semibold border cursor-pointer transition-colors ${
                                    isDark
                                      ? 'bg-slate-900 border-slate-700 hover:border-sky-500 text-slate-200'
                                      : 'bg-white border-sky-200 hover:border-sky-500 text-sky-900'
                                  }`}
                                >
                                  {pos.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Lista de Camadas da Face Atual */}
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            Camadas · {activeFaceKey === 'front' ? 'Frente' : 'Verso'} (
                            {activeFace.elements.length})
                          </span>
                          <Layers size={13} className="text-slate-400" />
                        </div>

                        <div className="space-y-1">
                          {[...activeFace.elements].reverse().map((el) => {
                            const selected = selectedElementId === el.id;
                            return (
                              <div
                                key={el.id}
                                onClick={() => setSelectedElementId(el.id)}
                                className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                                  selected
                                    ? isDark
                                      ? 'bg-indigo-950/70 border-indigo-500 text-indigo-200'
                                      : 'bg-indigo-50 border-indigo-400 text-indigo-900'
                                    : isDark
                                      ? 'bg-slate-950/60 border-slate-800 hover:bg-slate-800/70 text-slate-300'
                                      : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700'
                                }`}
                              >
                                <span className="truncate font-medium">{el.label}</span>
                                <div className="flex items-center gap-0.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      updateElement(el.id, { visible: !el.visible });
                                    }}
                                    className="p-1 rounded hover:bg-black/10 cursor-pointer"
                                    title={el.visible ? 'Ocultar' : 'Exibir'}
                                  >
                                    {el.visible ? <Eye size={12} /> : <EyeOff size={12} />}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      updateElement(el.id, { locked: !el.locked });
                                    }}
                                    className={`p-1 rounded hover:bg-black/10 cursor-pointer ${
                                      el.locked ? 'text-amber-500' : ''
                                    }`}
                                    title={el.locked ? 'Desbloquear' : 'Bloquear'}
                                  >
                                    {el.locked ? <Lock size={12} /> : <Unlock size={12} />}
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 2C. ÁREA CENTRAL DA PRANCHETA (CANVA WORKBENCH) */}
            <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
              {/* Sub-barra superior do canvas: Frente / Verso / Ambos + Membro + Guias + Export */}
              <div
                className={`min-h-12 px-3.5 py-1.5 border-b flex flex-wrap items-center justify-between gap-2 shrink-0 ${
                  isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'
                }`}
              >
                {/* Seletor Frente / Verso / Ambos */}
                <div className="flex items-center gap-2">
                  <div
                    className={`flex p-0.5 rounded-xl border ${
                      isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-200'
                    }`}
                  >
                    {(
                      [
                        { id: 'front', label: 'Frente' },
                        { id: 'back', label: 'Verso' },
                        { id: 'both', label: 'Frente + Verso' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setViewMode(m.id);
                          setSelectedElementId(null);
                        }}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
                          viewMode === m.id
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : isDark
                              ? 'text-slate-400 hover:text-white'
                              : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {m.id === 'both' && <Columns2 size={13} />}
                        {m.label}
                      </button>
                    ))}
                  </div>

                  {/* Seletor de membro ao vivo */}
                  <select
                    value={previewMemberId}
                    onChange={(e) => setPreviewMemberId(e.target.value)}
                    className={`border rounded-lg text-xs font-medium py-1.5 px-2.5 max-w-[190px] truncate cursor-pointer focus:outline-none focus:border-indigo-500 ${
                      isDark
                        ? 'bg-slate-950 border-slate-800 text-slate-200'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                    title="Pré-visualizar carteirinha com dados de um membro real"
                  >
                    <option value="">
                      {db?.membros?.[0]?.nome
                        ? `Prévia: ${db.membros[0].nome}`
                        : 'Membro Demonstrativo'}
                    </option>
                    {(db?.membros || []).map((m: any) => (
                      <option key={m.id} value={m.id}>
                        {m.nome} ({m.cargo || 'Membro'})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Ferramentas de guia & compartilhamento rápido */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setShowGrid(!showGrid)}
                    className={`p-1.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                      showGrid
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : isDark
                          ? 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
                    }`}
                    title="Exibir/ocultar grade de alinhamento"
                  >
                    <Grid size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSafeZone(!showSafeZone)}
                    className={`p-1.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                      showSafeZone
                        ? 'bg-sky-600 text-white border-sky-600'
                        : isDark
                          ? 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
                    }`}
                    title="Margem segura de corte (3mm)"
                  >
                    <Scan size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSnapEnabled(!snapEnabled)}
                    className={`p-1.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                      snapEnabled
                        ? 'bg-fuchsia-600 text-white border-fuchsia-600'
                        : isDark
                          ? 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
                    }`}
                    title="Alinhamento magnético (Snap)"
                  >
                    <Magnet size={14} />
                  </button>

                  <div className={`h-5 w-px mx-0.5 ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`} />

                  <button
                    type="button"
                    onClick={handleDownloadPng}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                      isDark
                        ? 'bg-slate-950 border-slate-800 text-sky-400 hover:bg-slate-800'
                        : 'bg-slate-50 border-slate-200 text-sky-700 hover:bg-slate-100'
                    }`}
                    title="Baixar imagem PNG da face atual"
                  >
                    <Download size={13} /> PNG
                  </button>
                  <button
                    type="button"
                    onClick={handleWhatsAppShare}
                    className={`p-1.5 rounded-lg border cursor-pointer transition-colors ${
                      isDark
                        ? 'bg-slate-950 border-slate-800 text-emerald-400 hover:bg-slate-800'
                        : 'bg-slate-50 border-slate-200 text-emerald-600 hover:bg-slate-100'
                    }`}
                    title="Compartilhar via WhatsApp"
                  >
                    <Phone size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={openEmailModal}
                    className={`p-1.5 rounded-lg border cursor-pointer transition-colors ${
                      isDark
                        ? 'bg-slate-950 border-slate-800 text-pink-400 hover:bg-slate-800'
                        : 'bg-slate-50 border-slate-200 text-pink-600 hover:bg-slate-100'
                    }`}
                    title="Enviar por E-mail"
                  >
                    <Mail size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPushTitle(
                        `Sua Credencial de ${activeMemberObj?.cargo || 'Membro'} Está Pronta!`
                      );
                      setIsSendPushOpen(true);
                    }}
                    className={`p-1.5 rounded-lg border cursor-pointer transition-colors ${
                      isDark
                        ? 'bg-slate-950 border-slate-800 text-amber-400 hover:bg-slate-800'
                        : 'bg-slate-50 border-slate-200 text-amber-600 hover:bg-slate-100'
                    }`}
                    title="Notificar membro via Push no Portal"
                  >
                    <Bell size={14} />
                  </button>
                </div>
              </div>

              {/* Mesa de Trabalho (Dot Grid Canvas Backdrop) */}
              <div
                onClick={() => setSelectedElementId(null)}
                className={`flex-1 overflow-auto flex flex-col items-center justify-center p-6 relative ${
                  isDark ? 'bg-slate-950' : 'bg-slate-200/75'
                }`}
                style={{
                  backgroundImage: isDark
                    ? 'radial-gradient(rgba(148,163,184,0.14) 1px, transparent 1px)'
                    : 'radial-gradient(rgba(15,23,42,0.12) 1px, transparent 1px)',
                  backgroundSize: '20px 20px',
                }}
              >
                {viewMode === 'both' ? (
                  /* VISUALIZAÇÃO DUPLA FRENTE + VERSO LADO A LADO */
                  <div className="flex flex-col items-center gap-6 my-auto">
                    <div className="text-center">
                      <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                        Prévia Completa · Frente e Verso (Padrão Cartão de Crédito CR80)
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                        Dimensão física exata de impressão: {physWmm.toFixed(1)} × {physHmm.toFixed(2)} mm
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-8">
                      {(['front', 'back'] as const).map((side) => {
                        const previewScale = Math.min(0.56, zoom * 0.72);
                        return (
                          <div key={side} className="flex flex-col items-center gap-2.5">
                            <div className="flex items-center justify-between w-full px-1">
                              <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                                {side === 'front' ? 'Frente do Cartão' : 'Verso do Cartão'}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setViewMode(side);
                                }}
                                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                              >
                                Editar {side === 'front' ? 'Frente' : 'Verso'}
                              </button>
                            </div>
                            <div
                              onClick={(e) => {
                                e.stopPropagation();
                                setViewMode(side);
                              }}
                              className="cursor-pointer rounded-[20px] shadow-2xl hover:ring-4 hover:ring-indigo-500/50 transition-all overflow-hidden"
                              style={{
                                width: `${Math.round(cardVirtualW * previewScale)}px`,
                                height: `${Math.round(cardVirtualH * previewScale)}px`,
                              }}
                            >
                              <div
                                style={{
                                  width: `${cardVirtualW}px`,
                                  height: `${cardVirtualH}px`,
                                  transform: `scale(${previewScale})`,
                                  transformOrigin: 'top left',
                                  pointerEvents: 'none',
                                }}
                              >
                                <CarteirinhaFaceCanvas
                                  faceKey={side}
                                  face={side === 'front' ? template.front : template.back}
                                  orientation={template.orientation}
                                  showGippSealOnBack={template.showGippSealOnBack}
                                  membro={activeMemberObj}
                                  igreja={db?.igreja}
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={triggerSinglePrintGipp}
                        className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-2 shadow-sm cursor-pointer"
                      >
                        <Printer size={14} /> Imprimir Frente e Verso (Motor GIPP)
                      </button>
                    </div>
                  </div>
                ) : (
                  /* MODO DE EDIÇÃO INTERATIVA DA FACE (FRENTE OU VERSO) */
                  <div className="flex flex-col items-center gap-3 my-auto">
                    <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      <span className="uppercase tracking-wider font-bold text-indigo-600 dark:text-indigo-400">
                        Editando: {activeFaceKey === 'front' ? 'Frente' : 'Verso'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {physWmm.toFixed(1)} × {physHmm.toFixed(2)} mm (Cartão de Crédito CR80)
                      </span>
                      {activeFaceKey === 'back' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              template.showGippSealOnBack
                                ? 'text-sky-600 dark:text-sky-400 font-semibold'
                                : 'text-slate-400'
                            }
                          >
                            Selo GIPP {template.showGippSealOnBack ? 'Ativo' : 'Oculto'}
                          </span>
                        </>
                      )}
                    </div>

                    {/* Container escalado com tamanho real calculado para scroll suave */}
                    <div
                      style={{
                        width: `${Math.round(cardVirtualW * zoom)}px`,
                        height: `${Math.round(cardVirtualH * zoom)}px`,
                      }}
                      className="relative shrink-0"
                    >
                      <div
                        style={{
                          width: `${cardVirtualW}px`,
                          height: `${cardVirtualH}px`,
                          transform: `scale(${zoom})`,
                          transformOrigin: 'top left',
                        }}
                        className="shadow-[0_24px_55px_-15px_rgba(15,23,42,0.45)] rounded-[32px]"
                      >
                        <CarteirinhaFaceCanvas
                          canvasRef={canvasRef}
                          faceKey={activeFaceKey}
                          face={activeFace}
                          orientation={template.orientation}
                          showGippSealOnBack={template.showGippSealOnBack}
                          membro={activeMemberObj}
                          igreja={db?.igreja}
                          interactive
                          selectedId={selectedElementId}
                          showGrid={showGrid}
                          showSafeZone={showSafeZone}
                          snapGuides={snapGuides}
                          onSelectElement={setSelectedElementId}
                          onElementMouseDown={handleElementMouseDown}
                          onResizeMouseDown={handleResizeMouseDown}
                          onQuickAction={handleQuickCanvasAction}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Rodapé do Canvas: Zoom + Virar Cartão + Atalhos */}
              <div
                className={`h-11 px-4 border-t flex items-center justify-between gap-3 text-xs shrink-0 ${
                  isDark
                    ? 'bg-slate-900 border-slate-800 text-slate-400'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode(activeFaceKey === 'front' ? 'back' : 'front');
                      setSelectedElementId(null);
                    }}
                    className={`px-2.5 py-1 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                      isDark
                        ? 'bg-slate-950 border-slate-800 text-slate-200 hover:border-indigo-500'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-indigo-400'
                    }`}
                  >
                    <FlipHorizontal2 size={13} className="text-indigo-500" />
                    Virar para {activeFaceKey === 'front' ? 'Verso' : 'Frente'}
                  </button>

                  <span className="hidden xl:inline text-[11px] text-slate-500">
                    Arraste para posicionar · Cantos redimensionam · Setas ajustam fino · Del remove
                  </span>
                </div>

                {/* Controle de Zoom */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.4, Number((z - 0.08).toFixed(2))))}
                    className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                    title="Diminuir zoom"
                  >
                    <Minus size={13} />
                  </button>
                  <input
                    type="range"
                    min={0.4}
                    max={1.35}
                    step={0.02}
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="w-24 accent-indigo-600 cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(1.35, Number((z + 0.08).toFixed(2))))}
                    className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                    title="Aumentar zoom"
                  >
                    <Plus size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom(0.74)}
                    className="font-mono tabular-nums text-[11px] font-semibold w-11 text-center hover:text-indigo-500 cursor-pointer"
                    title="Restaurar zoom padrão"
                  >
                    {Math.round(zoom * 100)}%
                  </button>
                </div>
              </div>
            </main>

            {/* 2D. INSPETOR DE PROPRIEDADES DIREITO (CONTEXTUAL) */}
            {rightPanelOpen ? (
              <aside
                className={`w-[276px] border-l flex flex-col shrink-0 overflow-hidden z-10 ${
                  isDark
                    ? 'bg-slate-900 border-slate-800 text-slate-200'
                    : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                <div
                  className={`px-4 py-3 border-b flex items-center justify-between shrink-0 ${
                    isDark ? 'border-slate-800' : 'border-slate-200'
                  }`}
                >
                  <span className="text-xs font-bold uppercase tracking-wider truncate">
                    {activeElement ? activeElement.label : 'Propriedades do Cartão'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setRightPanelOpen(false)}
                    className={`p-1 rounded-lg cursor-pointer ${
                      isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'
                    }`}
                    title="Recolher inspetor"
                  >
                    <ChevronRight size={15} />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar p-3.5 space-y-4">
                  {activeElement ? (
                    <>
                      {/* Barra de Alinhamento Rápido */}
                      <div>
                        <label className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 block mb-1.5">
                          Alinhar no Cartão
                        </label>
                        <div className="grid grid-cols-6 gap-1">
                          {[
                            { m: 'left' as const, Icon: AlignHorizontalJustifyStart, t: 'Esquerda' },
                            { m: 'centerX' as const, Icon: AlignHorizontalJustifyCenter, t: 'Centro Horizontal' },
                            { m: 'right' as const, Icon: AlignHorizontalJustifyEnd, t: 'Direita' },
                            { m: 'top' as const, Icon: AlignVerticalJustifyStart, t: 'Topo' },
                            { m: 'centerY' as const, Icon: AlignVerticalJustifyCenter, t: 'Centro Vertical' },
                            { m: 'bottom' as const, Icon: AlignVerticalJustifyEnd, t: 'Base' },
                          ].map(({ m, Icon, t }) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => alignElement(activeElement.id, m)}
                              className={`p-1.5 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                                isDark
                                  ? 'bg-slate-950 border-slate-800 hover:border-indigo-500 text-slate-300'
                                  : 'bg-slate-50 border-slate-200 hover:border-indigo-400 text-slate-600'
                              }`}
                              title={t}
                            >
                              <Icon size={13} />
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* PROPRIEDADES DE TEXTO */}
                      {activeElement.type === 'text' && (
                        <div className="space-y-3">
                          <div>
                            <label className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                              Conteúdo / Variáveis
                            </label>
                            <textarea
                              rows={2}
                              value={activeElement.content || ''}
                              onChange={(e) =>
                                updateElement(activeElement.id, { content: e.target.value })
                              }
                              className={`w-full border rounded-lg p-2 text-xs focus:outline-none focus:border-indigo-500 ${
                                isDark
                                  ? 'bg-slate-950 border-slate-800 text-white'
                                  : 'bg-slate-50 border-slate-200 text-slate-800'
                              }`}
                            />
                            <div className="flex flex-wrap gap-1 mt-1.5">
                              {['{{NOME}}', '{{CARGO}}', '{{REGISTRO}}', '{{CPF}}', '{{BATISMO}}', '{{VALIDADE}}', '{{PASTOR}}'].map(
                                (tag) => (
                                  <button
                                    key={tag}
                                    type="button"
                                    onClick={() =>
                                      updateElement(activeElement.id, {
                                        content: `${activeElement.content || ''}${
                                          activeElement.content ? ' ' : ''
                                        }${tag}`,
                                      })
                                    }
                                    className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono border cursor-pointer ${
                                      isDark
                                        ? 'bg-slate-950 border-slate-800 text-indigo-400 hover:border-indigo-500'
                                        : 'bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100'
                                    }`}
                                  >
                                    +{tag.replace(/[{}]/g, '')}
                                  </button>
                                )
                              )}
                            </div>
                          </div>

                          <div>
                            <label className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                              Tipografia
                            </label>
                            <select
                              value={activeElement.fontFamily || 'Plus Jakarta Sans'}
                              onChange={(e) =>
                                updateElement(activeElement.id, { fontFamily: e.target.value })
                              }
                              className={`w-full border rounded-lg px-2.5 py-1.5 text-xs cursor-pointer ${
                                isDark
                                  ? 'bg-slate-950 border-slate-800 text-white'
                                  : 'bg-slate-50 border-slate-200 text-slate-800'
                              }`}
                            >
                              {STUDIO_FONTS.map((f) => (
                                <option key={f.value} value={f.value}>
                                  {f.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <div className="flex justify-between text-[11px] mb-1">
                              <span>Tamanho da Fonte</span>
                              <span className="font-mono tabular-nums">
                                {activeElement.size ?? 12}pt
                              </span>
                            </div>
                            <input
                              type="range"
                              min={6}
                              max={28}
                              step={0.5}
                              value={activeElement.size ?? 12}
                              onChange={(e) =>
                                updateElement(activeElement.id, { size: Number(e.target.value) })
                              }
                              className="w-full accent-indigo-600 cursor-pointer"
                            />
                          </div>

                          {/* Negrito, Itálico, Maiúsculas, Quebra */}
                          <div className="grid grid-cols-4 gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                updateElement(activeElement.id, { bold: !activeElement.bold })
                              }
                              className={`py-1.5 rounded-lg border text-xs font-bold flex items-center justify-center cursor-pointer ${
                                activeElement.bold
                                  ? 'bg-indigo-600 text-white border-indigo-600'
                                  : isDark
                                    ? 'bg-slate-950 border-slate-800'
                                    : 'bg-slate-50 border-slate-200'
                              }`}
                              title="Negrito"
                            >
                              <Bold size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateElement(activeElement.id, { italic: !activeElement.italic })
                              }
                              className={`py-1.5 rounded-lg border text-xs flex items-center justify-center cursor-pointer ${
                                activeElement.italic
                                  ? 'bg-indigo-600 text-white border-indigo-600'
                                  : isDark
                                    ? 'bg-slate-950 border-slate-800'
                                    : 'bg-slate-50 border-slate-200'
                              }`}
                              title="Itálico"
                            >
                              <Italic size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateElement(activeElement.id, {
                                  uppercase: !activeElement.uppercase,
                                })
                              }
                              className={`py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer ${
                                activeElement.uppercase
                                  ? 'bg-indigo-600 text-white border-indigo-600'
                                  : isDark
                                    ? 'bg-slate-950 border-slate-800'
                                    : 'bg-slate-50 border-slate-200'
                              }`}
                              title="Maiúsculas"
                            >
                              AA
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateElement(activeElement.id, { wrap: !activeElement.wrap })
                              }
                              className={`py-1.5 rounded-lg border text-[10px] font-bold cursor-pointer ${
                                activeElement.wrap
                                  ? 'bg-indigo-600 text-white border-indigo-600'
                                  : isDark
                                    ? 'bg-slate-950 border-slate-800'
                                    : 'bg-slate-50 border-slate-200'
                              }`}
                              title="Permitir múltiplas linhas"
                            >
                              Wrap
                            </button>
                          </div>

                          {/* Alinhamento do texto */}
                          <div className="grid grid-cols-3 gap-1">
                            {(
                              [
                                { v: 'left', Icon: AlignLeft },
                                { v: 'center', Icon: AlignCenter },
                                { v: 'right', Icon: AlignRight },
                              ] as const
                            ).map(({ v, Icon }) => (
                              <button
                                key={v}
                                type="button"
                                onClick={() => updateElement(activeElement.id, { alignment: v })}
                                className={`py-1.5 rounded-lg border flex items-center justify-center cursor-pointer ${
                                  (activeElement.alignment || 'left') === v
                                    ? 'bg-indigo-600 text-white border-indigo-600'
                                    : isDark
                                      ? 'bg-slate-950 border-slate-800'
                                      : 'bg-slate-50 border-slate-200'
                                }`}
                              >
                                <Icon size={13} />
                              </button>
                            ))}
                          </div>

                          {/* Cor do texto */}
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium">Cor do Texto</span>
                            <input
                              type="color"
                              value={activeElement.color || '#0f172a'}
                              onChange={(e) =>
                                updateElement(activeElement.id, { color: e.target.value })
                              }
                              className="w-10 h-7 rounded cursor-pointer border-0 bg-transparent"
                            />
                          </div>
                        </div>
                      )}

                      {/* PROPRIEDADES DE FORMA / FOTO / LOGO / QR / LINHA / ÍCONE */}
                      {['shape', 'image', 'logo', 'qr', 'line', 'icon'].includes(
                        activeElement.type
                      ) && (
                        <div className="space-y-3">
                          {activeElement.type === 'icon' && (
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-medium">Cor do Emblema</span>
                              <input
                                type="color"
                                value={activeElement.color || '#fbbf24'}
                                onChange={(e) =>
                                  updateElement(activeElement.id, { color: e.target.value })
                                }
                                className="w-10 h-7 rounded cursor-pointer border-0 bg-transparent"
                              />
                            </div>
                          )}

                          {['shape', 'line', 'logo', 'image', 'qr'].includes(
                            activeElement.type
                          ) && (
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-medium">Cor de Preenchimento</span>
                              <input
                                type="color"
                                value={
                                  activeElement.bgColor &&
                                  activeElement.bgColor !== 'transparent'
                                    ? activeElement.bgColor
                                    : '#1e3a8a'
                                }
                                onChange={(e) =>
                                  updateElement(activeElement.id, { bgColor: e.target.value })
                                }
                                className="w-10 h-7 rounded cursor-pointer border-0 bg-transparent"
                              />
                            </div>
                          )}

                          {['shape', 'image', 'logo', 'qr'].includes(activeElement.type) && (
                            <>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-medium">Cor da Borda</span>
                                <input
                                  type="color"
                                  value={activeElement.borderColor || '#cbd5e1'}
                                  onChange={(e) =>
                                    updateElement(activeElement.id, {
                                      borderColor: e.target.value,
                                      borderWidth: activeElement.borderWidth || 2,
                                    })
                                  }
                                  className="w-10 h-7 rounded cursor-pointer border-0 bg-transparent"
                                />
                              </div>

                              <div>
                                <div className="flex justify-between text-[11px] mb-1">
                                  <span>Espessura da Borda</span>
                                  <span className="font-mono tabular-nums">
                                    {activeElement.borderWidth ?? 0}px
                                  </span>
                                </div>
                                <input
                                  type="range"
                                  min={0}
                                  max={8}
                                  value={activeElement.borderWidth ?? 0}
                                  onChange={(e) =>
                                    updateElement(activeElement.id, {
                                      borderWidth: Number(e.target.value),
                                    })
                                  }
                                  className="w-full accent-indigo-600 cursor-pointer"
                                />
                              </div>

                              <div>
                                <div className="flex justify-between text-[11px] mb-1">
                                  <span>Arredondamento</span>
                                  <span className="font-mono tabular-nums">
                                    {activeElement.borderRadius ?? 0}px
                                  </span>
                                </div>
                                <input
                                  type="range"
                                  min={0}
                                  max={120}
                                  value={activeElement.borderRadius ?? 0}
                                  onChange={(e) =>
                                    updateElement(activeElement.id, {
                                      borderRadius: Number(e.target.value),
                                    })
                                  }
                                  className="w-full accent-indigo-600 cursor-pointer"
                                />
                              </div>
                            </>
                          )}
                        </div>
                      )}

                      {/* PROPRIEDADES DO SELO OFICIAL GIPP */}
                      {activeElement.type === 'selo_gipp' && (
                        <div className="space-y-3">
                          <div
                            className={`p-3 rounded-xl border text-[11px] leading-relaxed ${
                              isDark
                                ? 'bg-sky-950/30 border-sky-800/60 text-sky-200'
                                : 'bg-sky-50 border-sky-200 text-sky-900'
                            }`}
                          >
                            O <strong>Selo Oficial do GIPP</strong> gera automaticamente código
                            serial único, QR Code de validação e dados da secretaria da igreja no
                            verso da carteirinha.
                          </div>
                          <div className="grid grid-cols-3 gap-1">
                            <button
                              type="button"
                              onClick={() => positionGippSeal('bottom_right')}
                              className="py-1.5 rounded-lg text-[10.5px] font-semibold border border-sky-300 dark:border-sky-800 cursor-pointer"
                            >
                              Inf. Dir.
                            </button>
                            <button
                              type="button"
                              onClick={() => positionGippSeal('bottom_center')}
                              className="py-1.5 rounded-lg text-[10.5px] font-semibold border border-sky-300 dark:border-sky-800 cursor-pointer"
                            >
                              Central
                            </button>
                            <button
                              type="button"
                              onClick={() => positionGippSeal('top_right')}
                              className="py-1.5 rounded-lg text-[10.5px] font-semibold border border-sky-300 dark:border-sky-800 cursor-pointer"
                            >
                              Sup. Dir.
                            </button>
                          </div>
                        </div>
                      )}

                      {/* POSIÇÃO, DIMENSÕES, ROTAÇÃO & OPACIDADE */}
                      <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                        <label className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 block">
                          Posição & Dimensões
                        </label>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <span className="text-[10px] text-slate-500 block">X (%)</span>
                            <input
                              type="number"
                              step={0.5}
                              value={activeElement.x}
                              onChange={(e) =>
                                updateElement(activeElement.id, { x: Number(e.target.value) })
                              }
                              className={`w-full border rounded-lg px-2 py-1 font-mono tabular-nums ${
                                isDark
                                  ? 'bg-slate-950 border-slate-800 text-white'
                                  : 'bg-slate-50 border-slate-200 text-slate-800'
                              }`}
                            />
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 block">Y (%)</span>
                            <input
                              type="number"
                              step={0.5}
                              value={activeElement.y}
                              onChange={(e) =>
                                updateElement(activeElement.id, { y: Number(e.target.value) })
                              }
                              className={`w-full border rounded-lg px-2 py-1 font-mono tabular-nums ${
                                isDark
                                  ? 'bg-slate-950 border-slate-800 text-white'
                                  : 'bg-slate-50 border-slate-200 text-slate-800'
                              }`}
                            />
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 block">Largura (%)</span>
                            <input
                              type="number"
                              min={4}
                              max={100}
                              step={1}
                              value={activeElement.w ?? 30}
                              onChange={(e) =>
                                updateElement(activeElement.id, { w: Number(e.target.value) })
                              }
                              className={`w-full border rounded-lg px-2 py-1 font-mono tabular-nums ${
                                isDark
                                  ? 'bg-slate-950 border-slate-800 text-white'
                                  : 'bg-slate-50 border-slate-200 text-slate-800'
                              }`}
                            />
                          </div>
                          {activeElement.type !== 'text' && (
                            <div>
                              <span className="text-[10px] text-slate-500 block">Altura (%)</span>
                              <input
                                type="number"
                                min={1}
                                max={100}
                                step={1}
                                value={activeElement.h ?? 20}
                                onChange={(e) =>
                                  updateElement(activeElement.id, { h: Number(e.target.value) })
                                }
                                className={`w-full border rounded-lg px-2 py-1 font-mono tabular-nums ${
                                  isDark
                                    ? 'bg-slate-950 border-slate-800 text-white'
                                    : 'bg-slate-50 border-slate-200 text-slate-800'
                                }`}
                              />
                            </div>
                          )}
                        </div>

                        <div>
                          <div className="flex justify-between text-[11px] mb-1">
                            <span>Opacidade</span>
                            <span className="font-mono tabular-nums">
                              {activeElement.opacity ?? 100}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={10}
                            max={100}
                            value={activeElement.opacity ?? 100}
                            onChange={(e) =>
                              updateElement(activeElement.id, { opacity: Number(e.target.value) })
                            }
                            className="w-full accent-indigo-600 cursor-pointer"
                          />
                        </div>

                        <div>
                          <div className="flex justify-between text-[11px] mb-1">
                            <span>Rotação</span>
                            <span className="font-mono tabular-nums">
                              {activeElement.rotation ?? 0}°
                            </span>
                          </div>
                          <input
                            type="range"
                            min={-180}
                            max={180}
                            value={activeElement.rotation ?? 0}
                            onChange={(e) =>
                              updateElement(activeElement.id, { rotation: Number(e.target.value) })
                            }
                            className="w-full accent-indigo-600 cursor-pointer"
                          />
                        </div>
                      </div>

                      {/* Ações da camada */}
                      <div className="pt-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => duplicateElement(activeElement.id)}
                          className={`py-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                            isDark
                              ? 'bg-slate-950 border-slate-800 hover:border-indigo-500'
                              : 'bg-slate-50 border-slate-200 hover:border-indigo-400'
                          }`}
                        >
                          <Copy size={13} /> Duplicar
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteElement(activeElement.id)}
                          className="py-2 rounded-lg border border-rose-300 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 size={13} /> Excluir
                        </button>
                      </div>
                    </>
                  ) : (
                    /* NENHUM ELEMENTO SELECIONADO: RESUMO DO CARTÃO CR80 & SELO GIPP */
                    <div className="space-y-4">
                      <div
                        className={`p-3.5 rounded-xl border space-y-2 ${
                          isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <p className="text-xs font-bold">Especificação Física Oficial</p>
                        <div className="space-y-1 text-[11px] text-slate-500">
                          <div className="flex justify-between">
                            <span>Padrão Internacional:</span>
                            <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                              ISO 7810 ID-1 (CR80)
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Medida (Cartão de Crédito):</span>
                            <span className="font-mono font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                              {physWmm.toFixed(1)} × {physHmm.toFixed(2)} mm
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Cantos Arredondados:</span>
                            <span className="font-mono font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                              3,18 mm
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Orientação */}
                      <div>
                        <label className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 block mb-1.5">
                          Orientação do Cartão
                        </label>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(
                            [
                              { id: 'horizontal', label: 'Horizontal', Icon: MonitorPlay },
                              { id: 'vertical', label: 'Retrato', Icon: Smartphone },
                            ] as const
                          ).map(({ id, label, Icon }) => (
                            <button
                              key={id}
                              type="button"
                              onClick={() =>
                                applyTemplateUpdate((prev) => ({
                                  ...prev,
                                  orientation: id as CardOrientation,
                                }))
                              }
                              className={`py-2 px-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                                template.orientation === id
                                  ? 'bg-indigo-600 text-white border-indigo-600'
                                  : isDark
                                    ? 'bg-slate-950 border-slate-800 text-slate-400'
                                    : 'bg-slate-50 border-slate-200 text-slate-600'
                              }`}
                            >
                              <Icon size={14} /> {label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Atalho Selo Oficial GIPP no Verso */}
                      <div
                        className={`p-3.5 rounded-xl border space-y-2.5 ${
                          isDark
                            ? 'bg-sky-950/30 border-sky-800/60'
                            : 'bg-sky-50/70 border-sky-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <ShieldCheck size={16} className="text-sky-600 dark:text-sky-400" />
                            <span className="text-xs font-bold">Selo Oficial GIPP (Verso)</span>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={template.showGippSealOnBack}
                            onClick={() => toggleGippSealOnBack(!template.showGippSealOnBack)}
                            className={`w-10 h-5 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
                              template.showGippSealOnBack ? 'bg-sky-600' : 'bg-slate-400'
                            }`}
                          >
                            <div
                              className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
                                template.showGippSealOnBack ? 'translate-x-5' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>
                        <p className="text-[11px] text-slate-500 leading-relaxed">
                          Adiciona o selo holográfico oficial de autenticidade do GIPP no verso da
                          carteirinha.
                        </p>
                      </div>

                      <div className="text-[11px] text-slate-500 leading-relaxed">
                        Clique em qualquer texto, foto, faixa, QR Code ou selo na prancheta para
                        editar suas fontes, cores, dimensões e alinhamento.
                      </div>
                    </div>
                  )}
                </div>
              </aside>
            ) : (
              <button
                type="button"
                onClick={() => setRightPanelOpen(true)}
                className={`w-8 border-l flex items-center justify-center cursor-pointer transition-colors ${
                  isDark
                    ? 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                    : 'bg-white border-slate-200 text-slate-500 hover:text-slate-900'
                }`}
                title="Abrir painel de propriedades"
              >
                <ChevronLeft size={16} />
              </button>
            )}
          </>
        )}

        {/* ==================================================================== */}
        {/* ABA 2: IMPRESSÃO EM LOTE VIA MOTOR GIPP                              */}
        {/* ==================================================================== */}
        {activeTab === 'batch_print' && (
          <div
            className={`flex-1 p-5 flex flex-col md:flex-row gap-5 overflow-hidden ${
              isDark ? 'bg-slate-950 text-slate-200' : 'bg-slate-50 text-slate-800'
            }`}
          >
            <div
              className={`w-full md:w-80 border rounded-2xl p-5 flex flex-col gap-5 shrink-0 ${
                isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
              }`}
            >
              <div>
                <h3 className={`font-bold text-base mb-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  Impressão em Lote · Motor GIPP
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Selecione os membros abaixo para gerar a prancha Frente e Verso em escala real de
                  cartão de crédito (85,6 × 53,98 mm).
                </p>
              </div>

              <div className="flex justify-center">
                <CarteirinhaThumbnail
                  template={template}
                  faceKey="front"
                  membro={activeMemberObj}
                  igreja={db?.igreja}
                  widthPx={236}
                />
              </div>

              <div
                className={`p-4 border rounded-xl flex flex-col gap-3 ${
                  isDark
                    ? 'bg-slate-950 border-emerald-900/50'
                    : 'bg-emerald-50/50 border-emerald-200/80'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-slate-500">Membros selecionados</span>
                  <span className="text-sm font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                    {printQueue.length}
                  </span>
                </div>
                <Button
                  onClick={triggerBatchPrintGipp}
                  variant="success"
                  disabled={printQueue.length === 0}
                  className="w-full py-2.5 flex items-center justify-center gap-2 font-semibold text-xs cursor-pointer"
                >
                  <Printer size={15} /> Imprimir Lote (Motor GIPP)
                </Button>
              </div>
            </div>

            <div
              className={`flex-1 border rounded-2xl p-5 flex flex-col overflow-hidden ${
                isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mb-4">
                <div className="relative w-full sm:w-72">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                    <Search size={14} />
                  </span>
                  <input
                    type="text"
                    placeholder="Filtrar por nome, cargo ou CPF..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className={`w-full border rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-indigo-500 ${
                      isDark
                        ? 'bg-slate-950 border-slate-800 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-800'
                    }`}
                  />
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPrintQueue((db?.membros || []).map((m: any) => m.id))}
                    className={`text-xs font-semibold px-3 py-1.5 rounded-lg border cursor-pointer tabular-nums ${
                      isDark
                        ? 'text-indigo-300 bg-indigo-950/50 border-indigo-800/60'
                        : 'text-indigo-700 bg-indigo-50 border-indigo-200'
                    }`}
                  >
                    Selecionar todos ({db?.membros?.length || 0})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrintQueue([])}
                    className={`text-xs font-semibold px-3 py-1.5 rounded-lg border cursor-pointer ${
                      isDark
                        ? 'text-slate-300 bg-slate-950 border-slate-800'
                        : 'text-slate-600 bg-slate-50 border-slate-200'
                    }`}
                  >
                    Limpar
                  </button>
                </div>
              </div>

              <div
                className={`flex-1 overflow-y-auto custom-scrollbar border rounded-xl p-2 space-y-1 ${
                  isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50/70'
                }`}
              >
                {filteredMembersList.map((m: any) => {
                  const isQueued = printQueue.includes(m.id);
                  return (
                    <div
                      key={m.id}
                      onClick={() =>
                        setPrintQueue((prev) =>
                          prev.includes(m.id)
                            ? prev.filter((id) => id !== m.id)
                            : [...prev, m.id]
                        )
                      }
                      className={`flex items-center justify-between p-2.5 rounded-xl border transition-colors cursor-pointer ${
                        isQueued
                          ? isDark
                            ? 'bg-indigo-950/50 border-indigo-500 text-indigo-200'
                            : 'bg-indigo-50 border-indigo-400 text-indigo-900'
                          : isDark
                            ? 'bg-slate-900 border-transparent hover:bg-slate-800'
                            : 'bg-white border-transparent hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                            isQueued
                              ? 'bg-indigo-600 border-indigo-600 text-white'
                              : isDark
                                ? 'border-slate-700 bg-slate-950'
                                : 'border-slate-300 bg-white'
                          }`}
                        >
                          {isQueued && <Check size={10} className="stroke-[3]" />}
                        </div>
                        <div className="w-8 h-8 rounded-full overflow-hidden border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 shrink-0 flex items-center justify-center">
                          {m.foto || m.foto_url ? (
                            <img
                              src={m.foto || m.foto_url}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <User size={14} className="text-slate-400" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <span className="block font-semibold text-xs truncate">{m.nome}</span>
                          <span className="block text-[11px] text-slate-500 truncate">
                            {m.cargo || 'Membro'} · {m.congregacao || 'Sede'}
                          </span>
                        </div>
                      </div>
                      <span className="text-[11px] font-mono tabular-nums text-slate-500 shrink-0 pl-3">
                        {m.cpf || 'Sem CPF'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ==================================================================== */}
      {/* MODAL: CRIAR NOVO MODELO DO ZERO (PRANCHETA EM BRANCO CR80)          */}
      {/* ==================================================================== */}
      {isNewBlankModalOpen && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4"
          onClick={() => setIsNewBlankModalOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleCreateBlankModel}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md rounded-2xl border shadow-2xl overflow-hidden ${
              isDark
                ? 'bg-slate-900 border-slate-800 text-slate-100'
                : 'bg-white border-slate-200 text-slate-800'
            }`}
          >
            <div
              className={`px-5 py-4 border-b flex items-center justify-between gap-3 ${
                isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <FilePlus2 size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold leading-tight">
                    Criar Novo Modelo do Zero
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Prancheta em branco Frente e Verso · Padrão CR80 (85,6 × 53,98 mm)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsNewBlankModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="text-xs font-semibold block mb-1.5 text-slate-500">
                  Nome do Novo Modelo
                </label>
                <input
                  type="text"
                  required
                  value={newBlankName}
                  onChange={(e) => setNewBlankName(e.target.value)}
                  placeholder="Ex: Credencial Departamento de Jovens"
                  className={`w-full border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 ${
                    isDark
                      ? 'bg-slate-950 border-slate-800 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                />
              </div>

              <div>
                <label className="text-xs font-semibold block mb-1.5 text-slate-500">
                  Orientação do Cartão (CR80)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'horizontal', label: 'Horizontal (85,6 × 53,98 mm)', Icon: MonitorPlay },
                      { id: 'vertical', label: 'Retrato (53,98 × 85,6 mm)', Icon: Smartphone },
                    ] as const
                  ).map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setNewBlankOrientation(id)}
                      className={`p-2.5 rounded-xl border text-[11px] font-semibold flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                        newBlankOrientation === id
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : isDark
                            ? 'bg-slate-950 border-slate-800 text-slate-300'
                            : 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      <Icon size={15} />
                      <span className="text-center leading-tight">{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold block mb-1.5 text-slate-500">
                  Cor Inicial da Prancheta
                </label>
                <div className="flex items-center gap-2">
                  {[
                    { hex: '#ffffff', title: 'Branco' },
                    { hex: '#fffbeb', title: 'Marfim' },
                    { hex: db?.igreja?.cor_tema || '#1e3a8a', title: 'Cor da Igreja' },
                    { hex: '#0f172a', title: 'Obsidiana' },
                    { hex: '#064e3b', title: 'Esmeralda' },
                  ].map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => setNewBlankBgColor(c.hex)}
                      className={`w-8 h-8 rounded-lg border cursor-pointer ${
                        newBlankBgColor === c.hex
                          ? 'ring-2 ring-indigo-500 border-white'
                          : 'border-slate-300 dark:border-slate-700'
                      }`}
                      style={{ backgroundColor: c.hex }}
                      title={c.title}
                    />
                  ))}
                  <input
                    type="color"
                    value={newBlankBgColor}
                    onChange={(e) => setNewBlankBgColor(e.target.value)}
                    className="w-8 h-8 rounded cursor-pointer border-0 bg-transparent"
                    title="Outra cor"
                  />
                </div>
              </div>

              <label
                className={`flex items-center justify-between gap-3 p-3 rounded-xl border cursor-pointer ${
                  isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  <ShieldCheck size={16} className="text-sky-500 shrink-0" />
                  <div>
                    <span className="text-xs font-semibold block">
                      Incluir Selo Oficial do GIPP no Verso
                    </span>
                    <span className="text-[10.5px] text-slate-500">
                      Você pode ativar ou ocultar depois a qualquer momento
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={newBlankIncludeSeal}
                  onChange={(e) => setNewBlankIncludeSeal(e.target.checked)}
                  className="w-4 h-4 accent-indigo-600 cursor-pointer"
                />
              </label>
            </div>

            <div
              className={`px-5 py-3.5 border-t flex items-center justify-end gap-2 ${
                isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50'
              }`}
            >
              <button
                type="button"
                onClick={() => setIsNewBlankModalOpen(false)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                  isDark
                    ? 'hover:bg-slate-800 text-slate-300'
                    : 'hover:bg-slate-200 text-slate-600'
                }`}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <FilePlus2 size={14} /> Criar Prancheta em Branco
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL: SALVAR COMO (SALVAR NOVO MODELO NA GALERIA)                   */}
      {/* ==================================================================== */}
      {isSaveAsModalOpen && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4"
          onClick={() => !savingAsGallery && setIsSaveAsModalOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleConfirmSaveAs}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-xl rounded-2xl border shadow-2xl overflow-hidden ${
              isDark
                ? 'bg-slate-900 border-slate-800 text-slate-100'
                : 'bg-white border-slate-200 text-slate-800'
            }`}
          >
            <div
              className={`px-5 py-4 border-b flex items-center justify-between gap-3 ${
                isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-sky-100 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                  <BookmarkPlus size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold leading-tight">
                    Salvar Como · Galeria de Modelos
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Adicione este design (Frente e Verso) à sua coleção de modelos reutilizáveis
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !savingAsGallery && setIsSaveAsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Prévia Frente + Verso */}
              <div
                className={`p-3 rounded-xl border flex flex-wrap items-center justify-center gap-4 ${
                  isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex flex-col items-center gap-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Frente
                  </span>
                  <CarteirinhaThumbnail
                    template={template}
                    faceKey="front"
                    membro={activeMemberObj}
                    igreja={db?.igreja}
                    widthPx={208}
                  />
                </div>
                <div className="flex flex-col items-center gap-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Verso
                  </span>
                  <CarteirinhaThumbnail
                    template={template}
                    faceKey="back"
                    membro={activeMemberObj}
                    igreja={db?.igreja}
                    widthPx={208}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold block mb-1 text-slate-500">
                    Nome do Modelo na Galeria *
                  </label>
                  <input
                    type="text"
                    required
                    value={saveAsName}
                    onChange={(e) => setSaveAsName(e.target.value)}
                    placeholder="Ex: Credencial Obreiros 2026"
                    className={`w-full border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 ${
                      isDark
                        ? 'bg-slate-950 border-slate-800 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold block mb-1 text-slate-500">
                    Descrição Curta (opcional)
                  </label>
                  <input
                    type="text"
                    value={saveAsSubtitle}
                    onChange={(e) => setSaveAsSubtitle(e.target.value)}
                    placeholder="Ex: Modelo oficial para diáconos e presbíteros"
                    className={`w-full border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 ${
                      isDark
                        ? 'bg-slate-950 border-slate-800 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  />
                </div>
              </div>

              {savedGalleryTemplates.some((item) => item.id === template.id) && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSaveAsMode('new')}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                      saveAsMode === 'new'
                        ? 'bg-sky-600 text-white border-sky-600'
                        : isDark
                          ? 'bg-slate-950 border-slate-800 text-slate-300'
                          : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    Criar Novo Modelo na Galeria
                  </button>
                  <button
                    type="button"
                    onClick={() => setSaveAsMode('overwrite')}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                      saveAsMode === 'overwrite'
                        ? 'bg-sky-600 text-white border-sky-600'
                        : isDark
                          ? 'bg-slate-950 border-slate-800 text-slate-300'
                          : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    Atualizar Modelo Atual
                  </button>
                </div>
              )}

              <label
                className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer ${
                  saveAsSetDefault
                    ? isDark
                      ? 'bg-amber-950/30 border-amber-800/70'
                      : 'bg-amber-50 border-amber-300'
                    : isDark
                      ? 'bg-slate-950 border-slate-800'
                      : 'bg-slate-50 border-slate-200'
                }`}
              >
                <input
                  type="checkbox"
                  checked={saveAsSetDefault}
                  onChange={(e) => setSaveAsSetDefault(e.target.checked)}
                  className="w-4 h-4 mt-0.5 accent-indigo-600 cursor-pointer shrink-0"
                />
                <div className="text-xs leading-relaxed">
                  <span className="font-semibold block">
                    Definir também como carteirinha padrão do sistema
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Se marcado, o sistema assumirá este modelo automaticamente nas emissões do
                    Cadastro de Membros e demais módulos.
                  </span>
                </div>
              </label>
            </div>

            <div
              className={`px-5 py-3.5 border-t flex items-center justify-end gap-2 ${
                isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50'
              }`}
            >
              <button
                type="button"
                disabled={savingAsGallery}
                onClick={() => setIsSaveAsModalOpen(false)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                  isDark
                    ? 'hover:bg-slate-800 text-slate-300'
                    : 'hover:bg-slate-200 text-slate-600'
                }`}
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingAsGallery}
                className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <BookmarkPlus size={14} />
                {savingAsGallery ? 'Salvando...' : 'Salvar na Galeria'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL DE CONFIRMAÇÃO: SALVAR MODELO COMO PADRÃO DO SISTEMA           */}
      {/* ==================================================================== */}
      {isConfirmSaveOpen && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4"
          onClick={() => !savingModel && setIsConfirmSaveOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-xl rounded-2xl border shadow-2xl overflow-hidden ${
              isDark
                ? 'bg-slate-900 border-slate-800 text-slate-100'
                : 'bg-white border-slate-200 text-slate-800'
            }`}
          >
            <div
              className={`px-5 py-4 border-b flex items-center justify-between gap-3 ${
                isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <AlertTriangle size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold leading-tight">
                    Confirmar Modelo Padrão de Carteirinha
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Este modelo será adotado automaticamente em todo o sistema GIPP
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !savingModel && setIsConfirmSaveOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Ao salvar <strong>“{template.name}”</strong>, o sistema assumirá automaticamente
                este modelo (<strong>Frente e Verso</strong>) como a{' '}
                <strong>carteirinha padrão oficial</strong> para todas as emissões — incluindo o{' '}
                <strong>Cadastro de Membros</strong>, a emissão em lote e o Motor de Impressão
                GIPP. Deseja confirmar?
              </p>

              {/* Prévia Frente + Verso no Modal */}
              <div
                className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-center gap-4 ${
                  isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex flex-col items-center gap-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Frente
                  </span>
                  <CarteirinhaThumbnail
                    template={template}
                    faceKey="front"
                    membro={activeMemberObj}
                    igreja={db?.igreja}
                    widthPx={216}
                  />
                </div>
                <div className="flex flex-col items-center gap-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Verso
                  </span>
                  <CarteirinhaThumbnail
                    template={template}
                    faceKey="back"
                    membro={activeMemberObj}
                    igreja={db?.igreja}
                    widthPx={216}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-[11px]">
                <div
                  className={`p-2.5 rounded-lg border ${
                    isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <span className="text-slate-500 block">Dimensão Oficial</span>
                  <strong className="font-mono tabular-nums">
                    {physWmm.toFixed(1)} × {physHmm.toFixed(2)} mm (CR80)
                  </strong>
                </div>
                <div
                  className={`p-2.5 rounded-lg border ${
                    isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <span className="text-slate-500 block">Selo Oficial do GIPP no Verso</span>
                  <strong
                    className={
                      template.showGippSealOnBack
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-500'
                    }
                  >
                    {template.showGippSealOnBack ? 'Ativado' : 'Desativado'}
                  </strong>
                </div>
              </div>
            </div>

            <div
              className={`px-5 py-3.5 border-t flex items-center justify-end gap-2 ${
                isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50'
              }`}
            >
              <button
                type="button"
                disabled={savingModel}
                onClick={() => setIsConfirmSaveOpen(false)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                  isDark
                    ? 'hover:bg-slate-800 text-slate-300'
                    : 'hover:bg-slate-200 text-slate-600'
                }`}
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={savingModel}
                onClick={handleConfirmSaveAsDefault}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 size={14} />
                {savingModel ? 'Salvando...' : 'Confirmar e Definir como Padrão'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAIS DE COMPARTILHAMENTO (E-MAIL E PUSH PORTAL)                    */}
      {/* ==================================================================== */}
      {isSendEmailOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <form
            onSubmit={sendEmailReal}
            className={`border rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl ${
              isDark
                ? 'bg-slate-900 border-slate-800 text-slate-200'
                : 'bg-white border-slate-200 text-slate-800'
            }`}
          >
            <div
              className={`px-5 py-4 border-b flex items-center justify-between ${
                isDark ? 'border-slate-800' : 'border-slate-200'
              }`}
            >
              <span className="text-sm font-bold">Enviar Carteirinha por E-mail</span>
              <button
                type="button"
                onClick={() => setIsSendEmailOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <FormInput
                id="em_to"
                label="Destinatário"
                type="email"
                value={emailTo}
                onChange={(val: any) =>
                  setEmailTo(typeof val === 'string' ? val : (val?.target?.value ?? ''))
                }
                required
              />
              <FormInput
                id="em_sub"
                label="Assunto"
                type="text"
                value={emailSubject}
                onChange={(val: any) =>
                  setEmailSubject(typeof val === 'string' ? val : (val?.target?.value ?? ''))
                }
                required
              />
              <div>
                <label className="text-xs font-semibold block mb-1.5 text-slate-500">
                  Mensagem
                </label>
                <textarea
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  className={`w-full border rounded-xl p-3 text-xs h-24 focus:outline-none focus:border-indigo-500 ${
                    isDark
                      ? 'bg-slate-950 border-slate-800 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-800'
                  }`}
                />
              </div>
              {sharingBase64 && (
                <div
                  className={`p-3 border rounded-xl flex items-center gap-3 ${
                    isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <img
                    src={sharingBase64}
                    alt=""
                    className="w-20 h-12 object-cover rounded border border-slate-300 dark:border-slate-700"
                  />
                  <div className="text-xs">
                    <span className="font-semibold block">carteirinha_oficial.png</span>
                    <span className="text-[11px] text-slate-500">Anexo em alta resolução</span>
                  </div>
                </div>
              )}
            </div>
            <div
              className={`px-5 py-3.5 border-t flex justify-end gap-2 ${
                isDark ? 'border-slate-800 bg-slate-950/40' : 'border-slate-200 bg-slate-50'
              }`}
            >
              <button
                type="button"
                onClick={() => setIsSendEmailOpen(false)}
                className="px-4 py-2 text-xs font-semibold rounded-xl cursor-pointer text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800"
              >
                Cancelar
              </button>
              <Button type="submit" variant="primary" disabled={sendingEmail}>
                {sendingEmail ? 'Enviando...' : 'Enviar E-mail'}
              </Button>
            </div>
          </form>
        </div>
      )}

      {isSendPushOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <form
            onSubmit={sendPushReal}
            className={`border rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl ${
              isDark
                ? 'bg-slate-900 border-slate-800 text-slate-200'
                : 'bg-white border-slate-200 text-slate-800'
            }`}
          >
            <div
              className={`px-5 py-4 border-b flex items-center justify-between ${
                isDark ? 'border-slate-800' : 'border-slate-200'
              }`}
            >
              <span className="text-sm font-bold">Notificar Membro no Portal</span>
              <button
                type="button"
                onClick={() => setIsSendPushOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <FormInput
                id="ps_title"
                label="Título"
                type="text"
                value={pushTitle}
                onChange={(val: any) =>
                  setPushTitle(typeof val === 'string' ? val : (val?.target?.value ?? ''))
                }
                required
              />
              <div>
                <label className="text-xs font-semibold block mb-1.5 text-slate-500">
                  Mensagem
                </label>
                <textarea
                  value={pushBody}
                  onChange={(e) => setPushBody(e.target.value)}
                  className={`w-full border rounded-xl p-3 text-xs h-24 focus:outline-none focus:border-indigo-500 ${
                    isDark
                      ? 'bg-slate-950 border-slate-800 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-800'
                  }`}
                  required
                />
              </div>
              <div
                className={`p-3 border rounded-xl flex items-center gap-2.5 text-xs ${
                  isDark
                    ? 'bg-indigo-950/30 border-indigo-900/50 text-slate-300'
                    : 'bg-indigo-50 border-indigo-200 text-slate-700'
                }`}
              >
                <Users size={15} className="text-indigo-500 shrink-0" />
                <span>
                  Destinatário: <strong>{activeMemberObj?.nome || 'Todos os membros'}</strong>
                </span>
              </div>
            </div>
            <div
              className={`px-5 py-3.5 border-t flex justify-end gap-2 ${
                isDark ? 'border-slate-800 bg-slate-950/40' : 'border-slate-200 bg-slate-50'
              }`}
            >
              <button
                type="button"
                onClick={() => setIsSendPushOpen(false)}
                className="px-4 py-2 text-xs font-semibold rounded-xl cursor-pointer text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800"
              >
                Cancelar
              </button>
              <Button type="submit" variant="primary" disabled={sendingPush}>
                {sendingPush ? 'Enviando...' : 'Enviar Aviso'}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default ModuleCarteirinha;
