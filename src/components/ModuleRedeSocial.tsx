import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import jsPDF from 'jspdf';
import { toJpeg, toPng } from 'html-to-image';
import {
  AlignCenter,
  AlignHorizontalJustifyCenter,
  AlignHorizontalJustifyEnd,
  AlignHorizontalJustifyStart,
  AlignLeft,
  AlignRight,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  AlignVerticalJustifyStart,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bell,
  Bold,
  Building2,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Database,
  Download,
  Eye,
  EyeOff,
  FileDown,
  FilePlus2,
  FolderOpen,
  Grid,
  Image as ImageIcon,
  Italic,
  Layers,
  LayoutTemplate,
  Lock,
  Magnet,
  Mail,
  Maximize2,
  Minimize2,
  Monitor,
  Moon,
  Palette,
  Play,
  Plus,
  Printer,
  QrCode,
  Redo2,
  RefreshCw,
  Save,
  Search,
  Send,
  Shapes,
  Share2,
  Shield,
  SlidersHorizontal,
  Sparkles,
  StickyNote,
  Sun,
  Table2,
  Trash2,
  Type as TypeIcon,
  Underline,
  Undo2,
  Unlock,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { addDoc, collection, doc, setDoc } from 'firebase/firestore';
import { ChurchContext, copyToClipboard, playNotificationSound } from '../App';
import { dispatchWatchPushToMembers } from '../services/smartwatchService';
import {
  ARTE_CATEGORIES,
  ARTE_FONTS,
  ARTE_FORMATS,
  ARTE_GRADIENTS,
  ARTE_SOLID_COLORS,
  ArteElement,
  ArtePatternKind,
  ArteProject,
  ArteShapeKind,
  ArteSlide,
  ChurchArteEvent,
  SlideTransitionKind,
  createBlankArteProject,
  extractChurchArteProfile,
  getOfficialArteTemplates,
  hydrateArteProjectWithChurchData,
  resolveArteTokens,
} from '../utils/arteStudioTemplates';
import {
  ARTE_ICON_OPTIONS,
  ArtePresentationModal,
  ArteSlideCanvas,
  ArteSlideThumbnail,
  SnapGuidesState,
} from './ArteStudioRenderer';

const LOCAL_GALLERY_KEY = 'gipp_artes_galeria_v2';
const MAX_HISTORY = 35;

export const GALLERY_WALLPAPERS = [
  {
    name: 'Templo Minimalista',
    value: 'https://images.unsplash.com/photo-1438232992991-995b7058bbb3?auto=format&fit=crop&w=1920&q=80',
    thumb: 'https://images.unsplash.com/photo-1438232992991-995b7058bbb3?auto=format&fit=crop&w=400&q=70',
  },
  {
    name: 'Luz Celestial',
    value: 'https://images.unsplash.com/photo-1507692049790-de58290a4334?auto=format&fit=crop&w=1920&q=80',
    thumb: 'https://images.unsplash.com/photo-1507692049790-de58290a4334?auto=format&fit=crop&w=400&q=70',
  },
  {
    name: 'Adoração & Louvor',
    value: 'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?auto=format&fit=crop&w=1920&q=80',
    thumb: 'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?auto=format&fit=crop&w=400&q=70',
  },
  {
    name: 'Bíblia Sagrada',
    value: 'https://images.unsplash.com/photo-1504052434569-70ad5836ab65?auto=format&fit=crop&w=1920&q=80',
    thumb: 'https://images.unsplash.com/photo-1504052434569-70ad5836ab65?auto=format&fit=crop&w=400&q=70',
  },
  {
    name: 'Céu Estrelado',
    value: 'https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?auto=format&fit=crop&w=1920&q=80',
    thumb: 'https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?auto=format&fit=crop&w=400&q=70',
  },
  {
    name: 'Montanhas da Fé',
    value: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1920&q=80',
    thumb: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=400&q=70',
  },
  {
    name: 'Aurora Serena',
    value: 'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=1920&q=80',
    thumb: 'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=400&q=70',
  },
  {
    name: 'Arquitetura Clássica',
    value: 'https://images.unsplash.com/photo-1548625149-fc4a29cf7092?auto=format&fit=crop&w=1920&q=80',
    thumb: 'https://images.unsplash.com/photo-1548625149-fc4a29cf7092?auto=format&fit=crop&w=400&q=70',
  },
];

export const ANIMATION_OPTIONS = [
  {
    id: 'default',
    name: 'Padrão GIPP (Estrelas Suaves)',
    desc: 'Brilho estelar sutil com baixo consumo de recursos.',
    icon: Sparkles,
  },
  {
    id: 'stars',
    name: 'Céu Estrelado em Movimento',
    desc: 'Camadas de estrelas cintilantes em profundidade.',
    icon: Moon,
  },
  {
    id: 'aurora',
    name: 'Aurora Fluida',
    desc: 'Ondas luminosas suaves ao fundo da interface.',
    icon: Palette,
  },
  {
    id: 'win11',
    name: 'Fluido Moderno',
    desc: 'Esferas translúcidas com movimento orgânico.',
    icon: Monitor,
  },
  {
    id: 'premium_black',
    name: 'Obsidiana Elegante',
    desc: 'Contraste refinado para ambientes escuros.',
    icon: Shield,
  },
  {
    id: 'futuristic',
    name: 'Grade Futurista',
    desc: 'Linhas luminosas em perspectiva digital.',
    icon: Grid,
  },
  {
    id: 'none',
    name: 'Sem Animação (Desempenho Máximo)',
    desc: 'Desativa efeitos de fundo para máxima velocidade.',
    icon: EyeOff,
  },
];

type LeftToolTab = 'modelos' | 'formatos' | 'texto' | 'elementos' | 'fotos' | 'fundo' | 'camadas';

const deepClone = <T,>(obj: T): T => JSON.parse(JSON.stringify(obj));

const readFileAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

const makeId = (prefix: string) => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

export const ModuleRedeSocial: React.FC = () => {
  const {
    db,
    setDbState,
    user,
    dbFirestore,
    appId,
    addToast,
    setPrintMode,
    setPrintData,
    setPreviewOpen,
  } = useContext(ChurchContext);

  const churchProfile = useMemo(
    () => extractChurchArteProfile(db?.igreja, db),
    [db?.igreja, db?.departamentos, db?.agenda, db?.pastor_agenda]
  );

  const officialTemplates = useMemo(
    () => getOfficialArteTemplates(db?.igreja, db),
    [db?.igreja, db?.departamentos, db?.agenda, db?.pastor_agenda]
  );

  // Projeto ativo + histórico Undo/Redo (já pré-preenchido com os dados do banco da igreja logada)
  const [project, setProject] = useState<ArteProject>(() => deepClone(officialTemplates[0]));
  const [activeSlideIdx, setActiveSlideIdx] = useState<number>(0);
  const [history, setHistory] = useState<ArteProject[]>([]);
  const [future, setFuture] = useState<ArteProject[]>([]);
  const hasUserEditedRef = useRef<boolean>(false);

  // Sincroniza automaticamente o modelo inicial quando os dados reais da igreja chegam do Firestore
  useEffect(() => {
    if (hasUserEditedRef.current) return;
    const match = officialTemplates.find((t) => t.id === project.id);
    if (match) {
      setProject(deepClone(match));
    }
  }, [officialTemplates]);

  // Galeria de modelos salvos pelo usuário
  const [savedGallery, setSavedGallery] = useState<ArteProject[]>(() => {
    const fromDb = Array.isArray(db?.igreja?.artes_galeria) ? db.igreja.artes_galeria : [];
    try {
      const fromLocal = JSON.parse(localStorage.getItem(LOCAL_GALLERY_KEY) || '[]');
      const merged: ArteProject[] = [];
      const seen = new Set<string>();
      for (const item of [...fromDb, ...(Array.isArray(fromLocal) ? fromLocal : [])]) {
        if (item && item.version === 2 && item.id && !seen.has(item.id)) {
          seen.add(item.id);
          merged.push(item);
        }
      }
      return merged;
    } catch {
      return fromDb.filter((i: any) => i && i.version === 2);
    }
  });

  // Sincroniza galeria quando o Firestore atualizar db.igreja
  useEffect(() => {
    const fromDb = Array.isArray(db?.igreja?.artes_galeria) ? db.igreja.artes_galeria : [];
    if (fromDb.length > 0) {
      setSavedGallery((prev) => {
        const seen = new Set<string>();
        const merged: ArteProject[] = [];
        for (const item of [...fromDb, ...prev]) {
          if (item && item.version === 2 && item.id && !seen.has(item.id)) {
            seen.add(item.id);
            merged.push(item);
          }
        }
        return merged;
      });
    }
  }, [db?.igreja?.artes_galeria]);

  // Estados de interface do Estúdio
  const [activeTab, setActiveTab] = useState<LeftToolTab>('modelos');
  const [drawerOpen, setDrawerOpen] = useState<boolean>(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [studioDark, setStudioDark] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Controles de visualização do Canvas
  const [showGrid, setShowGrid] = useState<boolean>(false);
  const [showSafeZone, setShowSafeZone] = useState<boolean>(false);
  const [snapEnabled, setSnapEnabled] = useState<boolean>(true);
  const [snapGuides, setSnapGuides] = useState<SnapGuidesState>({ vertical: null, horizontal: null });
  const [zoomMode, setZoomMode] = useState<'fit' | 'manual'>('fit');
  const [manualZoom, setManualZoom] = useState<number>(0.45);
  const [stageBounds, setStageBounds] = useState<{ w: number; h: number }>({ w: 720, h: 520 });

  // Filtros de Modelos & Uploads locais
  const [templateSearch, setTemplateSearch] = useState<string>('');
  const [templateCategory, setTemplateCategory] = useState<string>('all');
  const [uploadedPhotos, setUploadedPhotos] = useState<{ id: string; name: string; src: string }[]>([]);
  const [confirmDeleteSavedId, setConfirmDeleteSavedId] = useState<string | null>(null);

  // Dimensões customizadas na aba Formatos
  const [customW, setCustomW] = useState<number>(1080);
  const [customH, setCustomH] = useState<number>(1080);

  // Modais e menus
  const [exportMenuOpen, setExportMenuOpen] = useState<boolean>(false);
  const [printMenuOpen, setPrintMenuOpen] = useState<boolean>(false);
  const [isPresenting, setIsPresenting] = useState<boolean>(false);
  const [isNewModalOpen, setIsNewModalOpen] = useState<boolean>(false);
  const [newForm, setNewForm] = useState({ name: 'Nova Arte de Congresso', formatId: 'feed_square', bgColor: '#0f172a' });
  const [isSaveAsModalOpen, setIsSaveAsModalOpen] = useState<boolean>(false);
  const [saveAsName, setSaveAsName] = useState<string>('');
  const [savingGallery, setSavingGallery] = useState<boolean>(false);

  // WhatsApp / Email / Push
  const [whatsappShareUrl, setWhatsappShareUrl] = useState<string | null>(null);
  const [isEmailModalOpen, setIsEmailModalOpen] = useState<boolean>(false);
  const [emailTo, setEmailTo] = useState<string>('');
  const [emailToName, setEmailToName] = useState<string>('');
  const [emailSubject, setEmailSubject] = useState<string>('');
  const [emailBody, setEmailBody] = useState<string>('');
  const [sendingEmail, setSendingEmail] = useState<boolean>(false);
  const [isPushModalOpen, setIsPushModalOpen] = useState<boolean>(false);
  const [pushTitle, setPushTitle] = useState<string>('');
  const [pushBody, setPushBody] = useState<string>('');
  const [pushTarget, setPushTarget] = useState<'todos' | 'obreiros' | 'jovens'>('todos');
  const [sendingPush, setSendingPush] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);

  // Refs para palco, canvas e exportação
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const canvasDomRef = useRef<HTMLDivElement | null>(null);
  const photoUploadRef = useRef<HTMLInputElement | null>(null);
  const bgUploadRef = useRef<HTMLInputElement | null>(null);
  const dragStateRef = useRef<{
    mode: 'move' | 'resize';
    elId: string;
    handle?: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
    hasMoved: boolean;
    snapshotBefore: ArteProject;
  } | null>(null);

  const activeSlide: ArteSlide = project.slides[activeSlideIdx] || project.slides[0];
  const selectedEl: ArteElement | null = useMemo(
    () => activeSlide?.elements.find((e) => e.id === selectedId) || null,
    [activeSlide, selectedId]
  );

  // Mantém customW/H sincronizado com o formato atual
  useEffect(() => {
    setCustomW(project.width);
    setCustomH(project.height);
  }, [project.width, project.height]);

  // Observa tamanho do palco central para auto-fit perfeito
  useEffect(() => {
    const el = stageContainerRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 80 && rect.height > 80) {
        setStageBounds({ w: rect.width, h: rect.height });
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [drawerOpen, isFullscreen]);

  const fitScale = useMemo(() => {
    const availW = Math.max(200, stageBounds.w - 56);
    const availH = Math.max(180, stageBounds.h - 56);
    return Math.min(1, availW / Math.max(1, project.width), availH / Math.max(1, project.height));
  }, [stageBounds.w, stageBounds.h, project.width, project.height]);

  const displayScale = zoomMode === 'fit' ? fitScale : manualZoom;

  // Helpers de estado + histórico
  const commitProjectChange = useCallback((updater: (prev: ArteProject) => ArteProject) => {
    hasUserEditedRef.current = true;
    setProject((prev) => {
      const next = updater(prev);
      setHistory((h) => [...h.slice(-(MAX_HISTORY - 1)), deepClone(prev)]);
      setFuture([]);
      return next;
    });
  }, []);

  const updateProjectSilently = useCallback((updater: (prev: ArteProject) => ArteProject) => {
    hasUserEditedRef.current = true;
    setProject((prev) => updater(prev));
  }, []);

  const updateActiveSlide = useCallback(
    (updater: (slide: ArteSlide) => ArteSlide, recordHistory = true) => {
      const fn = (prev: ArteProject): ArteProject => {
        const slides = prev.slides.map((s, idx) => (idx === activeSlideIdx ? updater(s) : s));
        return { ...prev, slides };
      };
      if (recordHistory) commitProjectChange(fn);
      else updateProjectSilently(fn);
    },
    [activeSlideIdx, commitProjectChange, updateProjectSilently]
  );

  const updateElement = useCallback(
    (elId: string, patch: Partial<ArteElement>, recordHistory = true) => {
      updateActiveSlide(
        (slide) => ({
          ...slide,
          elements: slide.elements.map((el) => (el.id === elId ? { ...el, ...patch } : el)),
        }),
        recordHistory
      );
    },
    [updateActiveSlide]
  );

  const handleUndo = useCallback(() => {
    setHistory((h) => {
      if (!h.length) return h;
      const previous = h[h.length - 1];
      setFuture((f) => [deepClone(project), ...f.slice(0, MAX_HISTORY - 1)]);
      setProject(previous);
      setActiveSlideIdx((idx) => Math.min(idx, Math.max(0, previous.slides.length - 1)));
      return h.slice(0, -1);
    });
  }, [project]);

  const handleRedo = useCallback(() => {
    setFuture((f) => {
      if (!f.length) return f;
      const next = f[0];
      setHistory((h) => [...h.slice(-(MAX_HISTORY - 1)), deepClone(project)]);
      setProject(next);
      setActiveSlideIdx((idx) => Math.min(idx, Math.max(0, next.slides.length - 1)));
      return f.slice(1);
    });
  }, [project]);

  // Ações de elementos
  const addElementToSlide = useCallback(
    (el: Omit<ArteElement, 'id'>) => {
      const newEl: ArteElement = { ...el, id: makeId(el.type) };
      updateActiveSlide((s) => ({ ...s, elements: [...s.elements, newEl] }), true);
      setSelectedId(newEl.id);
      setEditingTextId(null);
    },
    [updateActiveSlide]
  );

  const handleDuplicateElement = useCallback(
    (elId: string) => {
      const target = activeSlide.elements.find((e) => e.id === elId);
      if (!target) return;
      const clone: ArteElement = {
        ...deepClone(target),
        id: makeId(target.type),
        label: `${target.label} (Cópia)`,
        x: Math.min(92, target.x + 3),
        y: Math.min(92, target.y + 3),
        locked: false,
      };
      updateActiveSlide((s) => ({ ...s, elements: [...s.elements, clone] }), true);
      setSelectedId(clone.id);
    },
    [activeSlide, updateActiveSlide]
  );

  const handleDeleteElement = useCallback(
    (elId: string) => {
      updateActiveSlide(
        (s) => ({ ...s, elements: s.elements.filter((e) => e.id !== elId) }),
        true
      );
      if (selectedId === elId) setSelectedId(null);
      if (editingTextId === elId) setEditingTextId(null);
    },
    [editingTextId, selectedId, updateActiveSlide]
  );

  const handleLayerMove = useCallback(
    (elId: string, dir: 'up' | 'down') => {
      updateActiveSlide((s) => {
        const list = [...s.elements];
        const i = list.findIndex((e) => e.id === elId);
        if (i < 0) return s;
        const targetIdx = dir === 'up' ? Math.min(list.length - 1, i + 1) : Math.max(0, i - 1);
        if (targetIdx === i) return s;
        const [item] = list.splice(i, 1);
        list.splice(targetIdx, 0, item);
        return { ...s, elements: list };
      }, true);
    },
    [updateActiveSlide]
  );

  const handleAlignElement = (mode: 'left' | 'centerH' | 'right' | 'top' | 'centerV' | 'bottom') => {
    if (!selectedEl || selectedEl.locked) return;
    if (mode === 'left') updateElement(selectedEl.id, { x: selectedEl.w / 2 + 4 });
    if (mode === 'centerH') updateElement(selectedEl.id, { x: 50 });
    if (mode === 'right') updateElement(selectedEl.id, { x: 100 - selectedEl.w / 2 - 4 });
    if (mode === 'top') updateElement(selectedEl.id, { y: selectedEl.h / 2 + 4 });
    if (mode === 'centerV') updateElement(selectedEl.id, { y: 50 });
    if (mode === 'bottom') updateElement(selectedEl.id, { y: 100 - selectedEl.h / 2 - 4 });
  };

  // Drag & Resize com guias magnéticas (Canva)
  const handleStartDrag = useCallback(
    (e: React.PointerEvent, el: ArteElement) => {
      if (el.locked) return;
      e.preventDefault();
      dragStateRef.current = {
        mode: 'move',
        elId: el.id,
        startClientX: e.clientX,
        startClientY: e.clientY,
        origX: el.x,
        origY: el.y,
        origW: el.w,
        origH: el.h,
        hasMoved: false,
        snapshotBefore: deepClone(project),
      };
    },
    [project]
  );

  const handleStartResize = useCallback(
    (e: React.PointerEvent, el: ArteElement, handle: string) => {
      if (el.locked) return;
      e.preventDefault();
      dragStateRef.current = {
        mode: 'resize',
        elId: el.id,
        handle,
        startClientX: e.clientX,
        startClientY: e.clientY,
        origX: el.x,
        origY: el.y,
        origW: el.w,
        origH: el.h,
        hasMoved: false,
        snapshotBefore: deepClone(project),
      };
    },
    [project]
  );

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const st = dragStateRef.current;
      if (!st) return;

      const dxPx = (e.clientX - st.startClientX) / Math.max(0.1, displayScale);
      const dyPx = (e.clientY - st.startClientY) / Math.max(0.1, displayScale);
      const dxPct = (dxPx / Math.max(1, project.width)) * 100;
      const dyPct = (dyPx / Math.max(1, project.height)) * 100;

      if (Math.abs(dxPx) > 1 || Math.abs(dyPx) > 1) {
        st.hasMoved = true;
      }

      if (st.mode === 'move') {
        let nextX = Math.max(-10, Math.min(110, st.origX + dxPct));
        let nextY = Math.max(-10, Math.min(110, st.origY + dyPct));
        let vGuide: number | null = null;
        let hGuide: number | null = null;

        if (snapEnabled) {
          const snapTargets = [10, 25, 33.33, 50, 66.66, 75, 90];
          for (const t of snapTargets) {
            if (Math.abs(nextX - t) < 1.2) {
              nextX = t;
              vGuide = t;
              break;
            }
          }
          for (const t of snapTargets) {
            if (Math.abs(nextY - t) < 1.2) {
              nextY = t;
              hGuide = t;
              break;
            }
          }
        }

        setSnapGuides({ vertical: vGuide, horizontal: hGuide });
        updateElement(
          st.elId,
          { x: Number(nextX.toFixed(2)), y: Number(nextY.toFixed(2)) },
          false
        );
      } else {
        const h = st.handle || 'se';
        let nextW = st.origW;
        let nextH = st.origH;
        let nextX = st.origX;
        let nextY = st.origY;

        if (h.includes('e')) {
          nextW = Math.max(4, st.origW + dxPct);
          nextX = st.origX + (nextW - st.origW) / 2;
        }
        if (h.includes('w')) {
          nextW = Math.max(4, st.origW - dxPct);
          nextX = st.origX - (nextW - st.origW) / 2;
        }
        if (h.includes('s')) {
          nextH = Math.max(2, st.origH + dyPct);
          nextY = st.origY + (nextH - st.origH) / 2;
        }
        if (h.includes('n')) {
          nextH = Math.max(2, st.origH - dyPct);
          nextY = st.origY - (nextH - st.origH) / 2;
        }

        updateElement(
          st.elId,
          {
            x: Number(nextX.toFixed(2)),
            y: Number(nextY.toFixed(2)),
            w: Number(nextW.toFixed(2)),
            h: Number(nextH.toFixed(2)),
          },
          false
        );
      }
    };

    const onPointerUp = () => {
      const st = dragStateRef.current;
      if (!st) return;
      if (st.hasMoved) {
        setHistory((h) => [...h.slice(-(MAX_HISTORY - 1)), st.snapshotBefore]);
        setFuture([]);
      }
      dragStateRef.current = null;
      setSnapGuides({ vertical: null, horizontal: null });
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [displayScale, project.height, project.width, snapEnabled, updateElement]);

  // Atalhos de teclado do Estúdio (Canva / PowerPoint)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isPresenting || isNewModalOpen || isSaveAsModalOpen || isEmailModalOpen || isPushModalOpen) return;
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);
      if (isInput) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd' && selectedEl) {
        e.preventDefault();
        handleDuplicateElement(selectedEl.id);
        return;
      }
      if (e.key === 'Escape') {
        setSelectedId(null);
        setEditingTextId(null);
        setExportMenuOpen(false);
        setPrintMenuOpen(false);
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedEl && !selectedEl.locked) {
        e.preventDefault();
        handleDeleteElement(selectedEl.id);
        return;
      }
      if (selectedEl && !selectedEl.locked && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        const step = e.shiftKey ? 2 : 0.4;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        updateElement(selectedEl.id, {
          x: Number((selectedEl.x + dx).toFixed(2)),
          y: Number((selectedEl.y + dy).toFixed(2)),
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleDeleteElement,
    handleDuplicateElement,
    handleRedo,
    handleUndo,
    isEmailModalOpen,
    isNewModalOpen,
    isPresenting,
    isPushModalOpen,
    isSaveAsModalOpen,
    selectedEl,
    updateElement,
  ]);

  // ============================================================================
  // POWERPOINT: CONTROLE DE SLIDES / PÁGINAS
  // ============================================================================
  const handleAddSlide = () => {
    const newSlide: ArteSlide = {
      id: makeId('slide'),
      name: `Slide ${project.slides.length + 1}`,
      notes: '',
      transition: activeSlide.transition || 'fade',
      bgType: activeSlide.bgType,
      bgColor: activeSlide.bgColor,
      bgColor2: activeSlide.bgColor2,
      bgAngle: activeSlide.bgAngle,
      bgImage: null,
      bgImageOpacity: 100,
      overlayColor: '#000000',
      overlayOpacity: 0,
      pattern: activeSlide.pattern || 'none',
      patternColor: activeSlide.patternColor || '#ffffff',
      patternOpacity: activeSlide.patternOpacity ?? 10,
      elements: [
        {
          id: makeId('txt'),
          type: 'text',
          label: 'Título do Slide',
          x: 50,
          y: 26,
          w: 84,
          h: 16,
          text: `SLIDE ${project.slides.length + 1} — TÍTULO`,
          fontSize: Math.round(Math.min(project.width, project.height) * 0.06),
          fontFamily: 'Outfit',
          fontWeight: 900,
          color: '#ffffff',
          textAlign: 'center',
          textShadow: true,
        },
        {
          id: makeId('txt'),
          type: 'text',
          label: 'Conteúdo',
          x: 50,
          y: 54,
          w: 80,
          h: 22,
          text: 'Clique duas vezes para editar o texto ou adicione tabelas, fotos e ícones no menu lateral.',
          fontSize: Math.round(Math.min(project.width, project.height) * 0.03),
          fontFamily: 'Plus Jakarta Sans',
          fontWeight: 500,
          color: '#e2e8f0',
          textAlign: 'center',
          lineHeight: 1.4,
        },
      ],
    };
    commitProjectChange((prev) => ({ ...prev, slides: [...prev.slides, newSlide] }));
    setActiveSlideIdx(project.slides.length);
    setSelectedId(null);
    addToast('Novo slide adicionado à apresentação.', 'success');
  };

  const handleDuplicateSlide = (idx: number) => {
    const src = project.slides[idx];
    if (!src) return;
    const cloned: ArteSlide = {
      ...deepClone(src),
      id: makeId('slide'),
      name: `${src.name} (Cópia)`,
      elements: src.elements.map((el) => ({ ...deepClone(el), id: makeId(el.type) })),
    };
    commitProjectChange((prev) => {
      const next = [...prev.slides];
      next.splice(idx + 1, 0, cloned);
      return { ...prev, slides: next };
    });
    setActiveSlideIdx(idx + 1);
    setSelectedId(null);
  };

  const handleMoveSlide = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= project.slides.length) return;
    commitProjectChange((prev) => {
      const next = [...prev.slides];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return { ...prev, slides: next };
    });
    setActiveSlideIdx(target);
  };

  const handleDeleteSlide = (idx: number) => {
    if (project.slides.length <= 1) {
      addToast('O projeto precisa ter pelo menos 1 slide ou página.', 'warning');
      return;
    }
    commitProjectChange((prev) => ({
      ...prev,
      slides: prev.slides.filter((_, i) => i !== idx),
    }));
    setActiveSlideIdx((cur) => Math.max(0, Math.min(cur, project.slides.length - 2)));
    setSelectedId(null);
  };

  // ============================================================================
  // GALERIA: NOVO DO ZERO, CARREGAR MODELO E SALVAR COMO (FIRESTORE + LOCAL)
  // ============================================================================
  const persistGallery = async (nextGallery: ArteProject[]) => {
    setSavedGallery(nextGallery);
    try {
      localStorage.setItem(LOCAL_GALLERY_KEY, JSON.stringify(nextGallery));
    } catch {
      // ignora limite localStorage
    }
    if (typeof setDbState === 'function') {
      setDbState((prev: any) => ({
        ...prev,
        igreja: { ...(prev?.igreja || {}), artes_galeria: nextGallery },
      }));
    }
    if (dbFirestore && appId) {
      await setDoc(
        doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'settings', 'config'),
        { artes_galeria: nextGallery },
        { merge: true }
      );
    }
  };

  const handleLoadTemplate = (tpl: ArteProject) => {
    const hydrated = hydrateArteProjectWithChurchData(deepClone(tpl), db?.igreja, db);
    commitProjectChange(() => hydrated);
    hasUserEditedRef.current = false;
    setActiveSlideIdx(0);
    setSelectedId(null);
    setEditingTextId(null);
    setZoomMode('fit');
    addToast(`Modelo "${tpl.name}" carregado com os dados de ${churchProfile.nomeIgreja}.`, 'success');
  };

  const handleSyncChurchData = () => {
    const officialMatch = officialTemplates.find((t) => t.id === project.id);
    if (officialMatch) {
      commitProjectChange(() => deepClone(officialMatch));
      addToast(`Modelo atualizado com os dados oficiais de ${churchProfile.nomeIgreja}.`, 'success');
    } else {
      commitProjectChange((prev) => hydrateArteProjectWithChurchData(prev, db?.igreja, db));
      addToast(`Campos dinâmicos sincronizados com o banco de ${churchProfile.nomeIgreja}.`, 'success');
    }
  };

  const handleApplyAgendaEvent = (ev: ChurchArteEvent) => {
    const dataFormatada = ev.data
      ? ev.data.includes('-')
        ? ev.data.split('-').reverse().join('/')
        : ev.data
      : '';
    const faixaHorario = [dataFormatada, ev.hora ? `ÀS ${ev.hora}` : '', ev.local]
      .filter(Boolean)
      .join(' • ')
      .toUpperCase();

    updateActiveSlide((slide) => {
      const nextElements = slide.elements.map((el) => {
        if (el.type !== 'text') return el;
        const lbl = (el.label || '').toLowerCase();
        if (lbl.includes('título') || lbl.includes('titulo') || lbl.includes('hero')) {
          return { ...el, text: ev.titulo.toUpperCase() };
        }
        if (lbl.includes('data') || lbl.includes('horário') || lbl.includes('horario')) {
          return { ...el, text: faixaHorario || el.text };
        }
        return el;
      });
      return { ...slide, elements: nextElements };
    }, true);
    addToast(`Evento "${ev.titulo}" importado da Agenda da Igreja!`, 'success');
  };

  const handleCreateBlankProject = (e: React.FormEvent) => {
    e.preventDefault();
    const blank = createBlankArteProject({
      name: newForm.name || 'Nova Arte em Branco',
      formatId: newForm.formatId,
      bgColor: newForm.bgColor,
    });
    commitProjectChange(() => blank);
    setActiveSlideIdx(0);
    setSelectedId(null);
    setEditingTextId(null);
    setZoomMode('fit');
    setIsNewModalOpen(false);
    addToast('Novo projeto em branco criado. Personalize livremente!', 'success');
  };

  const handleSaveAsToGallery = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = saveAsName.trim();
    if (!cleanName) {
      addToast('Digite um nome para salvar o modelo na galeria.', 'warning');
      return;
    }
    setSavingGallery(true);
    try {
      const savedCopy: ArteProject = {
        ...deepClone(project),
        id: makeId('saved_arte'),
        name: cleanName,
        subtitle: `${project.width}×${project.height}px • ${project.slides.length} slide(s)`,
        savedAt: new Date().toISOString(),
      };
      const nextGallery = [savedCopy, ...savedGallery.slice(0, 29)];
      await persistGallery(nextGallery);
      updateProjectSilently((p) => ({ ...p, name: cleanName }));
      setIsSaveAsModalOpen(false);
      setSaveAsName('');
      addToast(`Modelo "${cleanName}" salvo na Galeria de Modelos!`, 'success');
    } catch (err) {
      console.error(err);
      addToast('Erro ao salvar modelo na galeria.', 'error');
    } finally {
      setSavingGallery(false);
    }
  };

  const handleDeleteSavedTemplate = async (id: string) => {
    try {
      const nextGallery = savedGallery.filter((t) => t.id !== id);
      await persistGallery(nextGallery);
      setConfirmDeleteSavedId(null);
      addToast('Modelo removido da sua galeria.', 'info');
    } catch (err) {
      console.error(err);
      addToast('Não foi possível remover o modelo.', 'error');
    }
  };

  // ============================================================================
  // FORMATO DO PROJETO (REDES SOCIAIS, STORIES, SLIDES 16:9, A4)
  // ============================================================================
  const applyFormat = (formatId: string, w: number, h: number, label?: string) => {
    commitProjectChange((prev) => ({
      ...prev,
      formatId,
      width: Math.max(320, Math.min(3840, w)),
      height: Math.max(320, Math.min(3840, h)),
      subtitle: label || `${w}×${h} px`,
    }));
    setZoomMode('fit');
    addToast(`Formato alterado para ${w} × ${h} px.`, 'info');
  };

  // ============================================================================
  // UPLOADS DE FOTOS E FUNDO
  // ============================================================================
  const handlePhotoFilesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files: File[] = Array.from(e.target.files || []) as File[];
    if (!files.length) return;
    const loaded: { id: string; name: string; src: string }[] = [];
    for (const file of files) {
      try {
        const src = await readFileAsDataUrl(file);
        loaded.push({ id: makeId('img'), name: file.name, src });
      } catch {
        // ignora erro individual
      }
    }
    if (loaded.length) {
      setUploadedPhotos((prev) => [...loaded, ...prev]);
      addToast(`${loaded.length} foto(s) carregada(s) na bandeja de mídia.`, 'success');
    }
    e.target.value = '';
  };

  const handleBgImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const src = await readFileAsDataUrl(file);
      updateActiveSlide((s) => ({
        ...s,
        bgImage: src,
        bgImageOpacity: 100,
        overlayOpacity: s.overlayOpacity && s.overlayOpacity > 0 ? s.overlayOpacity : 45,
      }));
      addToast('Imagem de fundo aplicada ao slide atual.', 'success');
    } catch {
      addToast('Erro ao carregar imagem de fundo.', 'error');
    }
    e.target.value = '';
  };

  // ============================================================================
  // EXPORTAÇÃO (PNG, JPEG, PDF MULTI-SLIDES), MOTOR DE IMPRESSÃO GIPP, WHATSAPP, EMAIL, PUSH
  // ============================================================================
  const captureCurrentSlideDataUrl = async (format: 'png' | 'jpeg' = 'png'): Promise<string | null> => {
    const prevSelected = selectedId;
    const prevEditing = editingTextId;
    const prevGrid = showGrid;
    const prevSafe = showSafeZone;
    setSelectedId(null);
    setEditingTextId(null);
    setShowGrid(false);
    setShowSafeZone(false);

    await new Promise((r) => setTimeout(r, 90));

    try {
      const node = canvasDomRef.current;
      if (!node) return null;
      const opts = {
        width: project.width,
        height: project.height,
        pixelRatio: 1.5,
        cacheBust: true,
        style: {
          transform: 'none',
          transformOrigin: 'top left',
        },
      };
      const url = format === 'jpeg' ? await toJpeg(node, { ...opts, quality: 0.94 }) : await toPng(node, opts);
      return url;
    } catch (err) {
      console.error('Erro ao capturar slide:', err);
      return null;
    } finally {
      setSelectedId(prevSelected);
      setEditingTextId(prevEditing);
      setShowGrid(prevGrid);
      setShowSafeZone(prevSafe);
    }
  };

  const handleDownloadImage = async (format: 'png' | 'jpeg') => {
    setExportMenuOpen(false);
    setIsExporting(true);
    addToast(`Renderizando slide em ${format.toUpperCase()} de alta definição...`, 'info');
    try {
      const url = await captureCurrentSlideDataUrl(format);
      if (!url) {
        addToast('Falha ao renderizar a imagem.', 'error');
        return;
      }
      const a = document.createElement('a');
      const slug = (project.name || 'arte_gipp').toLowerCase().replace(/[^a-z0-9]+/gi, '_');
      a.download = `${slug}_slide${activeSlideIdx + 1}.${format === 'jpeg' ? 'jpg' : 'png'}`;
      a.href = url;
      a.click();
      addToast(`Download ${format.toUpperCase()} concluído!`, 'success');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportPdfMultiSlides = async () => {
    setExportMenuOpen(false);
    setIsExporting(true);
    const originalSlide = activeSlideIdx;
    addToast(`Gerando PDF com ${project.slides.length} slide(s)...`, 'info');
    try {
      const orientation = project.width >= project.height ? 'l' : 'p';
      const pdf = new jsPDF({
        orientation,
        unit: 'px',
        format: [project.width, project.height],
      });

      for (let i = 0; i < project.slides.length; i++) {
        setActiveSlideIdx(i);
        await new Promise((r) => setTimeout(r, 140));
        const imgUrl = await captureCurrentSlideDataUrl('jpeg');
        if (imgUrl) {
          if (i > 0) pdf.addPage([project.width, project.height], orientation);
          pdf.addImage(imgUrl, 'JPEG', 0, 0, project.width, project.height);
        }
      }

      const slug = (project.name || 'apresentacao_gipp').toLowerCase().replace(/[^a-z0-9]+/gi, '_');
      pdf.save(`${slug}.pdf`);
      addToast('PDF exportado com sucesso!', 'success');
    } catch (err) {
      console.error(err);
      addToast('Erro ao gerar o PDF.', 'error');
    } finally {
      setActiveSlideIdx(originalSlide);
      setIsExporting(false);
    }
  };

  const handlePrintGipp = (scope: 'current' | 'all') => {
    setPrintMenuOpen(false);
    setSelectedId(null);
    setEditingTextId(null);
    setPrintData({
      project: deepClone(project),
      slideIndex: scope === 'all' ? 'all' : activeSlideIdx,
      igreja: db?.igreja,
      titulo: project.name,
    });
    setPrintMode('arte_studio');
    setPreviewOpen(true);
    addToast(
      scope === 'all'
        ? `Abrindo ${project.slides.length} slide(s) no Motor de Impressão GIPP.`
        : 'Abrindo arte no Motor de Impressão GIPP.',
      'success'
    );
  };

  const handleWhatsAppPrepare = async () => {
    setExportMenuOpen(false);
    setIsExporting(true);
    try {
      const url = await captureCurrentSlideDataUrl('png');
      if (url) {
        const a = document.createElement('a');
        a.download = `arte_gipp_${Date.now()}.png`;
        a.href = url;
        a.click();
      }
      const firstText = activeSlide.elements.find((e) => e.type === 'text')?.text || project.name;
      const resolved = resolveArteTokens(firstText, db?.igreja).replace(/\n/g, ' ');
      const caption = `Paz do Senhor! Compartilho a arte oficial:\n*${resolved}*\n\n${db?.igreja?.nome || 'Assembleia de Deus'}`;
      copyToClipboard(caption);
      playNotificationSound();
      setWhatsappShareUrl(`https://wa.me/?text=${encodeURIComponent(caption)}`);
      addToast('Imagem baixada e legenda copiada! Clique em Abrir WhatsApp no topo.', 'success');
    } finally {
      setIsExporting(false);
    }
  };

  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailTo.trim()) {
      addToast('Preencha o e-mail do destinatário.', 'warning');
      return;
    }
    setSendingEmail(true);
    try {
      const base64Url = (await captureCurrentSlideDataUrl('jpeg')) || '';
      const emailDoc = {
        appId: appId || 'system',
        to: emailTo.trim(),
        toName: emailToName.trim() || 'Membro GIPP',
        subject: emailSubject.trim() || `Arte Oficial: ${project.name}`,
        body: `${emailBody}\n\n[Arte criada no Estúdio de Artes GIPP]`,
        imageUrl: base64Url.substring(0, 500000),
        sentAt: new Date().toISOString(),
        sender: user?.usuario || 'Administrador',
      };
      if (dbFirestore && appId) {
        await addDoc(collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'emails'), emailDoc);
      }
      playNotificationSound();
      addToast('E-mail enviado e registrado na igreja!', 'success');
      setIsEmailModalOpen(false);
      setEmailBody('');
    } catch (err) {
      console.error(err);
      addToast('Falha ao enviar o e-mail.', 'error');
    } finally {
      setSendingEmail(false);
    }
  };

  const handleSendPush = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pushTitle.trim() || !pushBody.trim()) {
      addToast('Preencha o título e a mensagem do comunicado.', 'warning');
      return;
    }
    setSendingPush(true);
    try {
      const firstText = activeSlide.elements.find((el) => el.type === 'text')?.text || '';
      const resolved = resolveArteTokens(firstText, db?.igreja).replace(/\n/g, ' ');
      if (dbFirestore && appId) {
        await addDoc(collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'mural'), {
          titulo: pushTitle.trim(),
          conteudo: resolved ? `${pushBody.trim()}\n\n${resolved}` : pushBody.trim(),
          autor: user?.nome || user?.usuario || 'Secretaria Oficial',
          data: new Date().toISOString(),
          targetAudience: pushTarget,
          urgente: true,
        });
      }
      let watchSent = 0;
      try {
        const res = await dispatchWatchPushToMembers({
          pushSubscriptions: db?.push_subscriptions || [],
          title: pushTitle.trim(),
          body: pushBody.trim(),
          category: pushTarget === 'todos' ? 'aviso' : 'departamento',
          targetAudience: pushTarget,
          url: '/#portal_mural',
          watchActionView: 'portal_mural',
        });
        watchSent = res.sent;
      } catch {
        // ignora erro de push
      }
      playNotificationSound();
      addToast(
        watchSent > 0
          ? `Publicado no Mural e enviado para ${watchSent} celular(es)/smartwatch(es)!`
          : 'Comunicado publicado no Mural de Membros!',
        'success'
      );
      setIsPushModalOpen(false);
      setPushTitle('');
      setPushBody('');
    } catch (err) {
      console.error(err);
      addToast('Erro ao publicar comunicado.', 'error');
    } finally {
      setSendingPush(false);
    }
  };

  // Filtragem de modelos oficiais
  const filteredOfficialTemplates = useMemo(() => {
    const q = templateSearch.trim().toLowerCase();
    return officialTemplates.filter((t) => {
      const catOk = templateCategory === 'all' || t.category === templateCategory;
      const qOk =
        !q ||
        t.name.toLowerCase().includes(q) ||
        (t.subtitle || '').toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [officialTemplates, templateCategory, templateSearch]);

  // Helpers de tema (Studio Dark vs Studio Light)
  const ui = studioDark
    ? {
        shell: 'bg-[#0b101b] text-slate-100 border-slate-800',
        ribbon: 'bg-[#0f1626] border-slate-800',
        rail: 'bg-[#0c1220] border-slate-800',
        drawer: 'bg-[#11192b] border-slate-800',
        stage: 'bg-[#070b13]',
        inspector: 'bg-[#11192b] border-slate-800',
        filmstrip: 'bg-[#0f1626] border-slate-800',
        card: 'bg-slate-900/80 border-slate-800 hover:border-sky-500/60',
        input: 'bg-slate-950/90 border-slate-700/80 text-slate-100 placeholder-slate-500',
        muted: 'text-slate-400',
        btnGhost: 'text-slate-300 hover:bg-slate-800 hover:text-white',
      }
    : {
        shell: 'bg-slate-50 text-slate-900 border-slate-200',
        ribbon: 'bg-white border-slate-200',
        rail: 'bg-slate-100 border-slate-200',
        drawer: 'bg-white border-slate-200',
        stage: 'bg-slate-200/80',
        inspector: 'bg-white border-slate-200',
        filmstrip: 'bg-white border-slate-200',
        card: 'bg-slate-50 border-slate-200 hover:border-sky-500',
        input: 'bg-white border-slate-300 text-slate-900 placeholder-slate-400',
        muted: 'text-slate-500',
        btnGhost: 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900',
      };

  const RAIL_ITEMS: { id: LeftToolTab; label: string; icon: React.ReactNode }[] = [
    { id: 'modelos', label: 'Modelos', icon: <LayoutTemplate className="w-5 h-5" /> },
    { id: 'formatos', label: 'Formatos', icon: <Monitor className="w-5 h-5" /> },
    { id: 'texto', label: 'Texto', icon: <TypeIcon className="w-5 h-5" /> },
    { id: 'elementos', label: 'Elementos', icon: <Shapes className="w-5 h-5" /> },
    { id: 'fotos', label: 'Fotos', icon: <ImageIcon className="w-5 h-5" /> },
    { id: 'fundo', label: 'Fundo', icon: <Palette className="w-5 h-5" /> },
    { id: 'camadas', label: 'Camadas', icon: <Layers className="w-5 h-5" /> },
  ];

  // ============================================================================
  // RENDERIZAÇÃO PRINCIPAL DO ESTÚDIO CANVA + POWERPOINT
  // ============================================================================
  return (
    <div
      className={`flex flex-col overflow-hidden border rounded-xl shadow-xl ${ui.shell} ${
        isFullscreen ? 'fixed inset-0 z-[200] rounded-none border-0' : 'h-[calc(100vh-115px)] min-h-[680px]'
      }`}
    >
      {/* ===================== BARRA SUPERIOR (RIBBON) ===================== */}
      <header className={`h-14 px-3 border-b flex items-center justify-between gap-2 shrink-0 ${ui.ribbon}`}>
        {/* Esquerda: Identidade + Nome do Projeto + Novo / Salvar Como */}
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center text-white font-black text-xs shrink-0 shadow">
            EA
          </div>
          <div className="flex flex-col min-w-0">
            <input
              type="text"
              value={project.name}
              onChange={(e) => updateProjectSilently((p) => ({ ...p, name: e.target.value }))}
              className={`text-sm font-bold bg-transparent outline-none border-b border-transparent focus:border-sky-500 truncate w-44 sm:w-56 ${
                studioDark ? 'text-white' : 'text-slate-900'
              }`}
              title="Clique para renomear o projeto"
            />
            <span className={`text-[10px] tabular-nums truncate ${ui.muted}`}>
              {project.width} × {project.height} px • {project.slides.length} {project.slides.length === 1 ? 'slide' : 'slides'}
            </span>
          </div>

          <div className="hidden lg:flex items-center gap-1 ml-2 pl-2 border-l border-slate-700/40">
            <button
              type="button"
              onClick={() => {
                setNewForm({ name: 'Nova Arte AD', formatId: project.formatId || 'feed_square', bgColor: '#0f172a' });
                setIsNewModalOpen(true);
              }}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors ${ui.btnGhost}`}
              title="Criar novo projeto em branco do zero"
            >
              <FilePlus2 className="w-3.5 h-3.5 text-sky-400" />
              Novo do Zero
            </button>
            <button
              type="button"
              onClick={() => {
                setSaveAsName(project.name || 'Meu Modelo AD');
                setIsSaveAsModalOpen(true);
              }}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors ${ui.btnGhost}`}
              title="Salvar este modelo na Galeria da Igreja"
            >
              <Save className="w-3.5 h-3.5 text-emerald-400" />
              Salvar como
            </button>
          </div>
        </div>

        {/* Centro: Undo / Redo */}
        <div className="hidden md:flex items-center gap-1">
          <button
            type="button"
            disabled={!history.length}
            onClick={handleUndo}
            className={`p-2 rounded-lg transition-colors disabled:opacity-30 ${ui.btnGhost}`}
            title="Desfazer (Ctrl+Z)"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!future.length}
            onClick={handleRedo}
            className={`p-2 rounded-lg transition-colors disabled:opacity-30 ${ui.btnGhost}`}
            title="Refazer (Ctrl+Y)"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>

        {/* Direita: Apresentar PowerPoint + Imprimir GIPP + Exportar + Tema/Fullscreen */}
        <div className="flex items-center gap-1.5 shrink-0">
          {whatsappShareUrl && (
            <a
              href={whatsappShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setWhatsappShareUrl(null)}
              className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              Abrir WhatsApp
            </a>
          )}

          {/* Apresentar (PowerPoint Slideshow) */}
          <button
            type="button"
            onClick={() => setIsPresenting(true)}
            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-600 text-slate-950 flex items-center gap-1.5 whitespace-nowrap shadow-sm"
            title="Modo Apresentação em Tela Cheia (PowerPoint)"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span className="hidden sm:inline">Apresentar</span>
          </button>

          {/* Imprimir no Motor GIPP */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                if (project.slides.length === 1) {
                  handlePrintGipp('current');
                } else {
                  setPrintMenuOpen((v) => !v);
                  setExportMenuOpen(false);
                }
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-1.5 whitespace-nowrap shadow-sm"
              title="Imprimir usando o Motor de Impressão GIPP"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Imprimir GIPP</span>
              {project.slides.length > 1 && <ChevronDown className="w-3 h-3" />}
            </button>
            {printMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-60 rounded-xl border border-slate-700 bg-slate-950 text-slate-100 shadow-2xl p-1.5 z-50">
                <button
                  type="button"
                  onClick={() => handlePrintGipp('current')}
                  className="w-full px-3 py-2 text-left text-xs font-semibold rounded-lg hover:bg-slate-800 flex items-center gap-2"
                >
                  <Printer className="w-3.5 h-3.5 text-sky-400" />
                  Imprimir Slide Atual ({activeSlideIdx + 1})
                </button>
                <button
                  type="button"
                  onClick={() => handlePrintGipp('all')}
                  className="w-full px-3 py-2 text-left text-xs font-semibold rounded-lg hover:bg-slate-800 flex items-center gap-2"
                >
                  <Layers className="w-3.5 h-3.5 text-amber-400" />
                  Imprimir Todos os {project.slides.length} Slides
                </button>
              </div>
            )}
          </div>

          {/* Exportar & Publicar */}
          <div className="relative">
            <button
              type="button"
              disabled={isExporting}
              onClick={() => {
                setExportMenuOpen((v) => !v);
                setPrintMenuOpen(false);
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white flex items-center gap-1.5 whitespace-nowrap shadow-sm disabled:opacity-50"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isExporting ? 'Gerando...' : 'Exportar'}</span>
              <ChevronDown className="w-3 h-3" />
            </button>
            {exportMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-64 rounded-xl border border-slate-700 bg-slate-950 text-slate-100 shadow-2xl p-1.5 z-50 space-y-0.5">
                <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Baixar Arquivo
                </div>
                <button
                  type="button"
                  onClick={() => handleDownloadImage('png')}
                  className="w-full px-3 py-2 text-left text-xs font-semibold rounded-lg hover:bg-slate-800 flex items-center gap-2.5"
                >
                  <Download className="w-3.5 h-3.5 text-sky-400" />
                  Baixar PNG (Alta Definição)
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadImage('jpeg')}
                  className="w-full px-3 py-2 text-left text-xs font-semibold rounded-lg hover:bg-slate-800 flex items-center gap-2.5"
                >
                  <FileDown className="w-3.5 h-3.5 text-indigo-400" />
                  Baixar JPEG (Leve p/ Redes)
                </button>
                <button
                  type="button"
                  onClick={handleExportPdfMultiSlides}
                  className="w-full px-3 py-2 text-left text-xs font-semibold rounded-lg hover:bg-slate-800 flex items-center gap-2.5"
                >
                  <Layers className="w-3.5 h-3.5 text-amber-400" />
                  Exportar PDF ({project.slides.length} {project.slides.length === 1 ? 'página' : 'slides'})
                </button>

                <div className="h-px bg-slate-800 my-1" />
                <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Divulgação Direta
                </div>
                <button
                  type="button"
                  onClick={handleWhatsAppPrepare}
                  className="w-full px-3 py-2 text-left text-xs font-semibold rounded-lg hover:bg-slate-800 flex items-center gap-2.5"
                >
                  <Send className="w-3.5 h-3.5 text-emerald-400" />
                  Compartilhar no WhatsApp
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExportMenuOpen(false);
                    setEmailSubject(`Convite Oficial: ${project.name}`);
                    setIsEmailModalOpen(true);
                  }}
                  className="w-full px-3 py-2 text-left text-xs font-semibold rounded-lg hover:bg-slate-800 flex items-center gap-2.5"
                >
                  <Mail className="w-3.5 h-3.5 text-sky-400" />
                  Enviar por E-mail
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExportMenuOpen(false);
                    setPushTitle(project.name);
                    setIsPushModalOpen(true);
                  }}
                  className="w-full px-3 py-2 text-left text-xs font-semibold rounded-lg hover:bg-slate-800 flex items-center gap-2.5"
                >
                  <Bell className="w-3.5 h-3.5 text-amber-400" />
                  Publicar Mural + Smartwatch
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setStudioDark((v) => !v)}
            className={`p-2 rounded-lg transition-colors ${ui.btnGhost}`}
            title={studioDark ? 'Alternar para Estúdio Claro' : 'Alternar para Estúdio Escuro'}
          >
            {studioDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
          </button>
          <button
            type="button"
            onClick={() => setIsFullscreen((v) => !v)}
            className={`p-2 rounded-lg transition-colors ${ui.btnGhost}`}
            title={isFullscreen ? 'Sair da Tela Cheia' : 'Expandir Estúdio'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* ===================== CORPO PRINCIPAL (3 COLUNAS) ===================== */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* 1. RAIL DE FERRAMENTAS CANVA (ESQUERDA) */}
        <aside className={`w-16 border-r flex flex-col items-center py-2 gap-1 shrink-0 ${ui.rail}`}>
          {RAIL_ITEMS.map((item) => {
            const isActive = activeTab === item.id && drawerOpen;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (activeTab === item.id && drawerOpen) {
                    setDrawerOpen(false);
                  } else {
                    setActiveTab(item.id);
                    setDrawerOpen(true);
                  }
                }}
                className={`w-13 py-2 px-1 rounded-lg flex flex-col items-center justify-center gap-1 transition-colors ${
                  isActive
                    ? 'bg-sky-600 text-white shadow'
                    : studioDark
                    ? 'text-slate-400 hover:bg-slate-800/80 hover:text-slate-100'
                    : 'text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
                }`}
              >
                {item.icon}
                <span className="text-[10px] font-semibold leading-none">{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* 2. GAVETA CONTEXTUAL CANVA (300px) */}
        {drawerOpen && (
          <aside className={`w-[300px] border-r flex flex-col min-h-0 shrink-0 ${ui.drawer}`}>
            <div className="h-11 px-3 border-b border-slate-700/30 flex items-center justify-between shrink-0">
              <span className="text-xs font-extrabold uppercase tracking-wider">
                {RAIL_ITEMS.find((r) => r.id === activeTab)?.label}
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className={`p-1 rounded ${ui.btnGhost}`}
                title="Recolher painel"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-4">
              {/* --- ABA MODELOS (CONGRESSOS & CONFERÊNCIAS AD + GALERIA SALVA) --- */}
              {activeTab === 'modelos' && (
                <>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setNewForm({ name: 'Nova Arte AD', formatId: project.formatId || 'feed_square', bgColor: '#0f172a' });
                        setIsNewModalOpen(true);
                      }}
                      className="px-2.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <FilePlus2 className="w-3.5 h-3.5" />
                      Novo do Zero
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSaveAsName(project.name || 'Meu Modelo');
                        setIsSaveAsModalOpen(true);
                      }}
                      className="px-2.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Salvar como
                    </button>
                  </div>

                  {/* Card de Sincronização com o Banco da Igreja Logada */}
                  <div className={`p-2.5 rounded-lg border space-y-1.5 ${ui.card}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400 flex items-center gap-1">
                        <Database className="w-3 h-3" />
                        Banco da Igreja Ativo
                      </span>
                      <button
                        type="button"
                        onClick={handleSyncChurchData}
                        className="text-[10px] font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                        title="Puxar novamente os dados cadastrais da igreja logada"
                      >
                        <RefreshCw className="w-3 h-3" />
                        Sincronizar
                      </button>
                    </div>
                    <div className="text-xs font-bold truncate" title={churchProfile.nomeIgreja}>
                      {churchProfile.nomeIgreja}
                    </div>
                    <div className={`text-[10px] truncate ${ui.muted}`}>
                      {churchProfile.pastor} • {churchProfile.cidadeUf}
                    </div>
                  </div>

                  {/* Busca */}
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={templateSearch}
                      onChange={(e) => setTemplateSearch(e.target.value)}
                      placeholder="Buscar UMAD, UFAD, SEMAD, EBO..."
                      className={`w-full pl-8 pr-2.5 py-1.5 rounded-lg border text-xs outline-none focus:border-sky-500 ${ui.input}`}
                    />
                  </div>

                  {/* Categorias */}
                  <div className="flex flex-wrap gap-1">
                    {ARTE_CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setTemplateCategory(cat.id)}
                        className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                          templateCategory === cat.id
                            ? 'bg-sky-600 text-white'
                            : studioDark
                            ? 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  {/* Meus Modelos Salvos */}
                  {savedGallery.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                          <FolderOpen className="w-3.5 h-3.5" />
                          Meus Modelos ({savedGallery.length})
                        </span>
                      </div>
                      <div className="space-y-2">
                        {savedGallery.map((tpl) => (
                          <div
                            key={tpl.id}
                            className={`p-2 rounded-lg border transition-colors ${ui.card}`}
                          >
                            <div
                              onClick={() => handleLoadTemplate(tpl)}
                              className="flex items-center gap-2.5 cursor-pointer"
                            >
                              <div className="rounded overflow-hidden border border-slate-700/60 bg-slate-950 flex items-center justify-center w-14 h-14 shrink-0">
                                <ArteSlideThumbnail
                                  slide={tpl.slides[0]}
                                  width={tpl.width}
                                  height={tpl.height}
                                  maxWidth={54}
                                  maxHeight={54}
                                  igreja={db?.igreja}
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-bold truncate">{tpl.name}</div>
                                <div className={`text-[10px] tabular-nums ${ui.muted}`}>
                                  {tpl.width}×{tpl.height} • {tpl.slides.length} slide(s)
                                </div>
                              </div>
                            </div>
                            <div className="mt-1.5 pt-1.5 border-t border-slate-700/30 flex items-center justify-end gap-1.5">
                              {confirmDeleteSavedId === tpl.id ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteSavedTemplate(tpl.id)}
                                    className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold"
                                  >
                                    Confirmar exclusão
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteSavedId(null)}
                                    className="px-2 py-0.5 rounded bg-slate-700 text-white text-[10px]"
                                  >
                                    Cancelar
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteSavedId(tpl.id)}
                                  className="text-[10px] text-rose-400 hover:text-rose-300 flex items-center gap-1"
                                >
                                  <Trash2 className="w-3 h-3" />
                                  Excluir
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Modelos Oficiais das Assembleias de Deus */}
                  <div className="space-y-2">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      Modelos Oficiais AD ({filteredOfficialTemplates.length})
                    </div>
                    <div className="space-y-2">
                      {filteredOfficialTemplates.map((tpl) => (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => handleLoadTemplate(tpl)}
                          className={`w-full text-left p-2 rounded-lg border transition-all flex items-center gap-2.5 ${ui.card}`}
                        >
                          <div className="rounded overflow-hidden border border-slate-700/60 bg-slate-950 flex items-center justify-center w-16 h-16 shrink-0">
                            <ArteSlideThumbnail
                              slide={tpl.slides[0]}
                              width={tpl.width}
                              height={tpl.height}
                              maxWidth={62}
                              maxHeight={62}
                              igreja={db?.igreja}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold leading-snug line-clamp-2">{tpl.name}</div>
                            <div className={`text-[10px] mt-0.5 truncate ${ui.muted}`}>{tpl.subtitle}</div>
                            <div className="mt-1 flex items-center gap-2 text-[10px] tabular-nums text-sky-400 font-semibold">
                              <span>
                                {tpl.width}×{tpl.height}
                              </span>
                              {tpl.slides.length > 1 && (
                                <span className="text-amber-400">• {tpl.slides.length} slides</span>
                              )}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* --- ABA FORMATOS (REDES SOCIAIS, STORIES, SLIDES, A4) --- */}
              {activeTab === 'formatos' && (
                <>
                  <p className={`text-xs leading-relaxed ${ui.muted}`}>
                    Alterne instantaneamente entre Posts, Carrossel, Stories/Reels, Slides PowerPoint 16:9 ou Cartaz A4.
                  </p>
                  <div className="space-y-1.5">
                    {ARTE_FORMATS.map((fmt) => {
                      const active = project.width === fmt.width && project.height === fmt.height;
                      return (
                        <button
                          key={fmt.id}
                          type="button"
                          onClick={() => applyFormat(fmt.id, fmt.width, fmt.height, fmt.label)}
                          className={`w-full p-2.5 rounded-lg border text-left flex items-center justify-between transition-colors ${
                            active
                              ? 'border-sky-500 bg-sky-500/15'
                              : ui.card
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">{fmt.label}</div>
                            <div className={`text-[10px] truncate ${ui.muted}`}>{fmt.description}</div>
                          </div>
                          <div className="text-right shrink-0 ml-2">
                            <div className="text-[11px] font-extrabold text-sky-400 tabular-nums">{fmt.ratioLabel}</div>
                            <div className={`text-[10px] tabular-nums ${ui.muted}`}>
                              {fmt.width}×{fmt.height}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Dimensão Personalizada */}
                  <div className="pt-3 border-t border-slate-700/30 space-y-2">
                    <div className="text-[11px] font-bold uppercase tracking-wider">Tamanho Personalizado (px)</div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className={`text-[10px] font-semibold ${ui.muted}`}>Largura</label>
                        <input
                          type="number"
                          min={320}
                          max={3840}
                          value={customW}
                          onChange={(e) => setCustomW(Number(e.target.value))}
                          className={`w-full mt-0.5 px-2 py-1.5 rounded-lg border text-xs tabular-nums ${ui.input}`}
                        />
                      </div>
                      <div>
                        <label className={`text-[10px] font-semibold ${ui.muted}`}>Altura</label>
                        <input
                          type="number"
                          min={320}
                          max={3840}
                          value={customH}
                          onChange={(e) => setCustomH(Number(e.target.value))}
                          className={`w-full mt-0.5 px-2 py-1.5 rounded-lg border text-xs tabular-nums ${ui.input}`}
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => applyFormat('custom', customW, customH, `Personalizado (${customW}×${customH})`)}
                      className="w-full py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold"
                    >
                      Aplicar Dimensão
                    </button>
                  </div>
                </>
              )}

              {/* --- ABA TEXTO (COMBO TIPOGRAFIA CANVA) --- */}
              {activeTab === 'texto' && (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() =>
                      addElementToSlide({
                        type: 'text',
                        label: 'Título de Impacto',
                        x: 50,
                        y: 35,
                        w: 84,
                        h: 16,
                        text: 'CONGRESSO GERAL',
                        fontSize: Math.round(Math.min(project.width, project.height) * 0.085),
                        fontFamily: 'Outfit',
                        fontWeight: 900,
                        color: '#ffffff',
                        textAlign: 'center',
                        textShadow: true,
                      })
                    }
                    className="w-full py-3 px-3 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-left"
                  >
                    <div className="text-base font-black leading-tight">Inserir Título</div>
                    <div className="text-[10px] text-sky-100">Destaque principal de Congresso ou Culto</div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      addElementToSlide({
                        type: 'text',
                        label: 'Subtítulo',
                        x: 50,
                        y: 50,
                        w: 78,
                        h: 10,
                        text: 'TEMA DO EVENTO • ASSEMBLEIA DE DEUS',
                        fontSize: Math.round(Math.min(project.width, project.height) * 0.036),
                        fontFamily: 'Plus Jakarta Sans',
                        fontWeight: 700,
                        color: '#fbbf24',
                        textAlign: 'center',
                        letterSpacing: 3,
                      })
                    }
                    className={`w-full py-2.5 px-3 rounded-lg border text-left ${ui.card}`}
                  >
                    <div className="text-sm font-bold">Inserir Subtítulo</div>
                    <div className={`text-[10px] ${ui.muted}`}>Tema, departamento ou preletores</div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      addElementToSlide({
                        type: 'text',
                        label: 'Versículo Bíblico',
                        x: 50,
                        y: 64,
                        w: 80,
                        h: 14,
                        text: '"Porque onde estiverem dois ou três reunidos em meu nome, aí estou eu no meio deles." (Mt 18:20)',
                        fontSize: Math.round(Math.min(project.width, project.height) * 0.03),
                        fontFamily: 'Playfair Display',
                        fontWeight: 500,
                        italic: true,
                        color: '#fef3c7',
                        textAlign: 'center',
                        lineHeight: 1.35,
                      })
                    }
                    className={`w-full py-2.5 px-3 rounded-lg border text-left ${ui.card}`}
                  >
                    <div className="text-sm italic font-serif">Versículo Bíblico</div>
                    <div className={`text-[10px] ${ui.muted}`}>Tipografia editorial clássica em itálico</div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      addElementToSlide({
                        type: 'text',
                        label: 'Faixa de Data / Horário',
                        x: 50,
                        y: 78,
                        w: 70,
                        h: 9,
                        text: 'SÁBADO E DOMINGO • 19H • ENTRADA FRANCA',
                        fontSize: Math.round(Math.min(project.width, project.height) * 0.025),
                        fontFamily: 'Outfit',
                        fontWeight: 800,
                        color: '#0f172a',
                        textBgColor: '#fbbf24',
                        textPaddingX: 24,
                        textPaddingY: 12,
                        borderRadius: 10,
                        textAlign: 'center',
                        letterSpacing: 2,
                      })
                    }
                    className={`w-full py-2.5 px-3 rounded-lg border text-left ${ui.card}`}
                  >
                    <div className="text-xs font-extrabold text-amber-400">Faixa de Destaque</div>
                    <div className={`text-[10px] ${ui.muted}`}>Texto com fundo colorido para data e local</div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      addElementToSlide({
                        type: 'text',
                        label: 'Rodapé da Igreja',
                        x: 50,
                        y: 92,
                        w: 88,
                        h: 8,
                        text: `${churchProfile.nomeIgrejaUpper} • ${churchProfile.endereco} • ${churchProfile.pastor}`,
                        fontSize: Math.round(Math.min(project.width, project.height) * 0.021),
                        fontFamily: 'Plus Jakarta Sans',
                        fontWeight: 700,
                        color: '#e2e8f0',
                        textAlign: 'center',
                      })
                    }
                    className={`w-full py-2.5 px-3 rounded-lg border text-left ${ui.card}`}
                  >
                    <div className="text-xs font-bold">Assinatura Completa da Igreja</div>
                    <div className={`text-[10px] truncate ${ui.muted}`}>
                      {churchProfile.nomeIgreja} • {churchProfile.pastor}
                    </div>
                  </button>

                  {/* Blocos Puxados Direto do Banco da Igreja Logada */}
                  <div className="pt-3 border-t border-slate-700/30 space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-sky-400 flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5" />
                      Dados do Banco da Igreja
                    </div>
                    {[
                      { label: 'Nome da Igreja', value: churchProfile.nomeIgrejaUpper },
                      { label: 'Pastor Presidente', value: `Presidência: ${churchProfile.pastor}` },
                      ...(churchProfile.vicePresidente
                        ? [{ label: 'Vice-Presidente', value: `Vice-Presidência: ${churchProfile.vicePresidente}` }]
                        : []),
                      { label: 'Endereço Completo', value: churchProfile.endereco },
                      ...(churchProfile.telefone
                        ? [{ label: 'Telefone / WhatsApp', value: `Informações: ${churchProfile.telefone}` }]
                        : []),
                      ...(churchProfile.instagram
                        ? [{ label: 'Instagram Oficial', value: `Instagram: ${churchProfile.instagram}` }]
                        : []),
                      ...(churchProfile.site
                        ? [{ label: 'Site da Igreja', value: churchProfile.site }]
                        : []),
                      ...(churchProfile.chavePix
                        ? [{ label: 'Chave Pix / Ofertas', value: `Chave Pix: ${churchProfile.chavePix}` }]
                        : []),
                    ].map((field) => (
                      <button
                        key={field.label}
                        type="button"
                        onClick={() =>
                          addElementToSlide({
                            type: 'text',
                            label: field.label,
                            x: 50,
                            y: 84,
                            w: 84,
                            h: 7,
                            text: field.value,
                            fontSize: Math.round(Math.min(project.width, project.height) * 0.024),
                            fontFamily: 'Plus Jakarta Sans',
                            fontWeight: 700,
                            color: '#ffffff',
                            textAlign: 'center',
                            textShadow: true,
                          })
                        }
                        className={`w-full px-2.5 py-2 rounded-lg border text-left transition-colors ${ui.card}`}
                      >
                        <div className="text-[10px] font-bold uppercase text-sky-400">{field.label}</div>
                        <div className="text-xs font-semibold truncate">{field.value}</div>
                      </button>
                    ))}
                  </div>

                  {/* Puxar Eventos Reais da Agenda da Igreja */}
                  {churchProfile.upcomingEvents.length > 0 && (
                    <div className="pt-3 border-t border-slate-700/30 space-y-1.5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" />
                        Puxar da Agenda ({churchProfile.upcomingEvents.length})
                      </div>
                      <p className={`text-[10px] leading-snug ${ui.muted}`}>
                        Clique em um evento cadastrado para preencher título e data na arte atual.
                      </p>
                      <div className="space-y-1.5">
                        {churchProfile.upcomingEvents.slice(0, 6).map((ev) => (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => handleApplyAgendaEvent(ev)}
                            className={`w-full px-2.5 py-2 rounded-lg border text-left transition-colors ${ui.card}`}
                          >
                            <div className="text-xs font-bold truncate">{ev.titulo}</div>
                            <div className={`text-[10px] truncate ${ui.muted}`}>
                              {[ev.data, ev.hora, ev.local].filter(Boolean).join(' • ')}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* --- ABA ELEMENTOS (FORMAS, VIDRO, TABELA POWERPOINT, QR CODE, ÍCONES) --- */}
              {activeTab === 'elementos' && (
                <>
                  {/* Recursos PowerPoint & Igreja */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                      Recursos PowerPoint & Igreja
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        addElementToSlide({
                          type: 'table',
                          label: 'Tabela de Programação',
                          x: 50,
                          y: 55,
                          w: 84,
                          h: 42,
                          tableHeaders: ['Horário', 'Programação', 'Responsável'],
                          tableRows: [
                            { col1: '18:30', col2: 'Oração e Recepção', col3: 'Equipe de Oração' },
                            { col1: '19:00', col2: 'Louvor Congregacional', col3: 'Ministério de Louvor' },
                            { col1: '20:00', col2: 'Ministração da Palavra', col3: 'Preletor Convidado' },
                          ],
                          tableHeaderBg: '#f59e0b',
                          tableHeaderColor: '#0f172a',
                          tableRowBg: 'rgba(15,23,42,0.88)',
                          tableTextColor: '#ffffff',
                          borderRadius: 16,
                          shadow: true,
                        })
                      }
                      className={`w-full p-2.5 rounded-lg border text-left flex items-center gap-2.5 ${ui.card}`}
                    >
                      <Table2 className="w-5 h-5 text-amber-400 shrink-0" />
                      <div>
                        <div className="text-xs font-bold">Tabela de Programação</div>
                        <div className={`text-[10px] ${ui.muted}`}>Cronograma editável estilo PowerPoint</div>
                      </div>
                    </button>

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          addElementToSlide({
                            type: 'qr',
                            label: 'QR Code Inscrição',
                            x: 84,
                            y: 82,
                            w: 18,
                            h: 18,
                            qrValue: churchProfile.qrUrl,
                            bgColor: '#ffffff',
                            borderRadius: 12,
                            shadow: true,
                          })
                        }
                        className={`p-2.5 rounded-lg border flex flex-col items-center gap-1 ${ui.card}`}
                      >
                        <QrCode className="w-5 h-5 text-sky-400" />
                        <span className="text-[11px] font-bold">QR Code</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          addElementToSlide({
                            type: 'logo',
                            label: 'Logo da Igreja',
                            x: 50,
                            y: 14,
                            w: 16,
                            h: 16,
                            borderRadius: 16,
                          })
                        }
                        className={`p-2.5 rounded-lg border flex flex-col items-center gap-1 ${ui.card}`}
                      >
                        <Shield className="w-5 h-5 text-emerald-400" />
                        <span className="text-[11px] font-bold">Logo Igreja</span>
                      </button>
                    </div>
                  </div>

                  {/* Formas e Linhas */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider">Formas & Cartões</div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { kind: 'rect', label: 'Retângulo' },
                          { kind: 'glass', label: 'Vidro' },
                          { kind: 'pill', label: 'Pílula' },
                          { kind: 'circle', label: 'Círculo' },
                          { kind: 'triangle', label: 'Triângulo' },
                          { kind: 'diamond', label: 'Losango' },
                        ] as { kind: ArteShapeKind; label: string }[]
                      ).map((sh) => (
                        <button
                          key={sh.kind}
                          type="button"
                          onClick={() =>
                            addElementToSlide({
                              type: 'shape',
                              shapeKind: sh.kind,
                              label: sh.label,
                              x: 50,
                              y: 50,
                              w: sh.kind === 'pill' ? 46 : 28,
                              h: sh.kind === 'pill' ? 9 : 22,
                              bgColor: sh.kind === 'glass' ? 'rgba(255,255,255,0.12)' : '#1e3a8a',
                              borderColor: sh.kind === 'glass' ? 'rgba(255,255,255,0.35)' : '#fbbf24',
                              borderWidth: sh.kind === 'glass' ? 2 : 0,
                              borderRadius: sh.kind === 'rect' || sh.kind === 'glass' ? 18 : 0,
                              shadow: true,
                            })
                          }
                          className={`p-2 rounded-lg border text-center text-[11px] font-semibold ${ui.card}`}
                        >
                          {sh.label}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        addElementToSlide({
                          type: 'line',
                          label: 'Linha Divisória',
                          x: 50,
                          y: 50,
                          w: 60,
                          h: 3,
                          bgColor: '#fbbf24',
                          borderWidth: 4,
                          lineStyle: 'solid',
                        })
                      }
                      className={`w-full py-2 rounded-lg border text-xs font-semibold ${ui.card}`}
                    >
                      + Linha Divisória Horizontal
                    </button>
                  </div>

                  {/* Ícones Vetoriais AD */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider">Ícones Eclesiásticos & Eventos</div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {ARTE_ICON_OPTIONS.map((ic) => (
                        <button
                          key={ic.id}
                          type="button"
                          onClick={() =>
                            addElementToSlide({
                              type: 'icon',
                              iconName: ic.id,
                              label: ic.label,
                              x: 50,
                              y: 24,
                              w: 12,
                              h: 12,
                              color: '#fbbf24',
                            })
                          }
                          className={`px-2 py-1.5 rounded-lg border text-left text-[11px] font-medium truncate ${ui.card}`}
                        >
                          {ic.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* --- ABA FOTOS / UPLOADS --- */}
              {activeTab === 'fotos' && (
                <div className="space-y-3">
                  <input
                    ref={photoUploadRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={handlePhotoFilesUpload}
                  />
                  <button
                    type="button"
                    onClick={() => photoUploadRef.current?.click()}
                    className="w-full py-3 px-3 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold flex items-center justify-center gap-2"
                  >
                    <Upload className="w-4 h-4" />
                    Enviar Fotos do Computador
                  </button>
                  <p className={`text-[11px] leading-relaxed ${ui.muted}`}>
                    Adicione fotos de preletores, cantores, igreja ou cultos para inserir como camada recortada ou plano de fundo.
                  </p>

                  {uploadedPhotos.length === 0 ? (
                    <div className={`p-6 rounded-xl border border-dashed text-center text-xs ${ui.muted}`}>
                      Nenhuma foto enviada nesta sessão ainda.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      {uploadedPhotos.map((photo) => (
                        <div key={photo.id} className={`rounded-lg border overflow-hidden ${ui.card}`}>
                          <img
                            src={photo.src}
                            alt={photo.name}
                            className="w-full h-24 object-cover cursor-pointer"
                            onClick={() =>
                              addElementToSlide({
                                type: 'image',
                                label: photo.name,
                                src: photo.src,
                                x: 50,
                                y: 50,
                                w: 42,
                                h: 42,
                                objectFit: 'cover',
                                borderRadius: 18,
                                borderColor: '#ffffff',
                                borderWidth: 4,
                                shadow: true,
                              })
                            }
                          />
                          <div className="p-1.5 flex items-center justify-between gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                addElementToSlide({
                                  type: 'image',
                                  label: photo.name,
                                  src: photo.src,
                                  x: 50,
                                  y: 50,
                                  w: 42,
                                  h: 42,
                                  objectFit: 'cover',
                                  borderRadius: 18,
                                  shadow: true,
                                })
                              }
                              className="text-[10px] font-bold text-sky-400 hover:underline"
                            >
                              + Camada
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                updateActiveSlide((s) => ({
                                  ...s,
                                  bgImage: photo.src,
                                  bgImageOpacity: 100,
                                  overlayOpacity: s.overlayOpacity || 45,
                                }));
                                addToast('Foto aplicada como fundo do slide.', 'success');
                              }}
                              className="text-[10px] font-bold text-amber-400 hover:underline"
                            >
                              Usar Fundo
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* --- ABA FUNDO (CORES, DEGRADÊS, PADRÕES, FOTO DE FUNDO) --- */}
              {activeTab === 'fundo' && (
                <div className="space-y-4">
                  {/* Tipo Sólido vs Degradê */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateActiveSlide((s) => ({ ...s, bgType: 'solid' }))}
                      className={`py-1.5 rounded-lg text-xs font-bold border ${
                        activeSlide.bgType === 'solid' ? 'bg-sky-600 text-white border-sky-500' : ui.card
                      }`}
                    >
                      Cor Sólida
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateActiveSlide((s) => ({
                          ...s,
                          bgType: 'gradient',
                          bgColor2: s.bgColor2 || '#1e3a8a',
                          bgAngle: s.bgAngle ?? 135,
                        }))
                      }
                      className={`py-1.5 rounded-lg text-xs font-bold border ${
                        activeSlide.bgType === 'gradient' ? 'bg-sky-600 text-white border-sky-500' : ui.card
                      }`}
                    >
                      Degradê
                    </button>
                  </div>

                  {/* Seletores de Cor */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className={`text-[10px] font-bold ${ui.muted}`}>Cor Principal</label>
                      <input
                        type="color"
                        value={activeSlide.bgColor}
                        onChange={(e) => updateActiveSlide((s) => ({ ...s, bgColor: e.target.value }))}
                        className="w-full h-9 mt-1 rounded cursor-pointer border border-slate-700"
                      />
                    </div>
                    {activeSlide.bgType === 'gradient' && (
                      <div>
                        <label className={`text-[10px] font-bold ${ui.muted}`}>Cor Secundária</label>
                        <input
                          type="color"
                          value={activeSlide.bgColor2 || '#1e3a8a'}
                          onChange={(e) => updateActiveSlide((s) => ({ ...s, bgColor2: e.target.value }))}
                          className="w-full h-9 mt-1 rounded cursor-pointer border border-slate-700"
                        />
                      </div>
                    )}
                  </div>

                  {activeSlide.bgType === 'gradient' && (
                    <div>
                      <div className="flex justify-between text-[10px] font-semibold">
                        <span className={ui.muted}>Ângulo do Degradê</span>
                        <span className="tabular-nums">{activeSlide.bgAngle ?? 135}°</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={360}
                        value={activeSlide.bgAngle ?? 135}
                        onChange={(e) => updateActiveSlide((s) => ({ ...s, bgAngle: Number(e.target.value) }), false)}
                        className="w-full accent-sky-500"
                      />
                    </div>
                  )}

                  {/* Paleta de Degradês Prontos */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider">Degradês Profissionais</div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {ARTE_GRADIENTS.map((g) => (
                        <button
                          key={g.name}
                          type="button"
                          title={g.name}
                          onClick={() =>
                            updateActiveSlide((s) => ({
                              ...s,
                              bgType: 'gradient',
                              bgColor: g.c1,
                              bgColor2: g.c2,
                              bgAngle: g.angle,
                            }))
                          }
                          className="h-9 rounded-lg border border-white/15 hover:scale-105 transition-transform"
                          style={{ background: `linear-gradient(${g.angle}deg, ${g.c1}, ${g.c2})` }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Paleta Sólida */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider">Cores Rápidas</div>
                    <div className="grid grid-cols-5 gap-1.5">
                      {ARTE_SOLID_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => updateActiveSlide((s) => ({ ...s, bgType: 'solid', bgColor: c }))}
                          className="h-7 rounded-md border border-white/20"
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Padrão Decorativo */}
                  <div className="space-y-2 pt-2 border-t border-slate-700/30">
                    <div className="text-[11px] font-bold uppercase tracking-wider">Textura / Padrão</div>
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          { id: 'none', label: 'Nenhum' },
                          { id: 'rays', label: 'Raios' },
                          { id: 'guilloche', label: 'Guilhoche' },
                          { id: 'dots', label: 'Pontos' },
                          { id: 'diagonal', label: 'Diagonal' },
                          { id: 'grid', label: 'Grade' },
                        ] as { id: ArtePatternKind; label: string }[]
                      ).map((pat) => (
                        <button
                          key={pat.id}
                          type="button"
                          onClick={() => updateActiveSlide((s) => ({ ...s, pattern: pat.id }))}
                          className={`py-1.5 rounded text-[11px] font-semibold border ${
                            (activeSlide.pattern || 'none') === pat.id ? 'bg-sky-600 text-white border-sky-500' : ui.card
                          }`}
                        >
                          {pat.label}
                        </button>
                      ))}
                    </div>
                    {activeSlide.pattern && activeSlide.pattern !== 'none' && (
                      <div>
                        <div className="flex justify-between text-[10px]">
                          <span className={ui.muted}>Intensidade do Padrão</span>
                          <span className="tabular-nums">{activeSlide.patternOpacity ?? 12}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={60}
                          value={activeSlide.patternOpacity ?? 12}
                          onChange={(e) =>
                            updateActiveSlide((s) => ({ ...s, patternOpacity: Number(e.target.value) }), false)
                          }
                          className="w-full accent-sky-500"
                        />
                      </div>
                    )}
                  </div>

                  {/* Imagem de Fundo + Sobreposição Escura */}
                  <div className="space-y-2 pt-2 border-t border-slate-700/30">
                    <div className="text-[11px] font-bold uppercase tracking-wider">Foto de Fundo</div>
                    <input ref={bgUploadRef} type="file" accept="image/*" className="hidden" onChange={handleBgImageUpload} />
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => bgUploadRef.current?.click()}
                        className="flex-1 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        Escolher Foto
                      </button>
                      {activeSlide.bgImage && (
                        <button
                          type="button"
                          onClick={() => updateActiveSlide((s) => ({ ...s, bgImage: null, overlayOpacity: 0 }))}
                          className="px-2.5 py-2 rounded-lg bg-rose-600/20 text-rose-400 text-xs font-bold"
                        >
                          Remover
                        </button>
                      )}
                    </div>
                    <div>
                      <div className="flex justify-between text-[10px]">
                        <span className={ui.muted}>Escurecimento (Contraste)</span>
                        <span className="tabular-nums">{activeSlide.overlayOpacity ?? 0}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={85}
                        value={activeSlide.overlayOpacity ?? 0}
                        onChange={(e) =>
                          updateActiveSlide((s) => ({ ...s, overlayOpacity: Number(e.target.value) }), false)
                        }
                        className="w-full accent-sky-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* --- ABA CAMADAS & POWERPOINT (TRANSIÇÕES + NOTAS + ORDEM) --- */}
              {activeTab === 'camadas' && (
                <div className="space-y-4">
                  {/* Configurações PowerPoint do Slide */}
                  <div className="space-y-2 pb-3 border-b border-slate-700/30">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                      Slide Atual (PowerPoint)
                    </div>
                    <div>
                      <label className={`text-[10px] font-semibold ${ui.muted}`}>Nome do Slide</label>
                      <input
                        type="text"
                        value={activeSlide.name}
                        onChange={(e) => updateActiveSlide((s) => ({ ...s, name: e.target.value }), false)}
                        className={`w-full mt-0.5 px-2.5 py-1.5 rounded-lg border text-xs ${ui.input}`}
                      />
                    </div>
                    <div>
                      <label className={`text-[10px] font-semibold ${ui.muted}`}>Transição na Apresentação</label>
                      <div className="grid grid-cols-4 gap-1 mt-1">
                        {(
                          [
                            { id: 'none', label: 'Nenhuma' },
                            { id: 'fade', label: 'Esmaecer' },
                            { id: 'slide', label: 'Deslizar' },
                            { id: 'zoom', label: 'Zoom' },
                          ] as { id: SlideTransitionKind; label: string }[]
                        ).map((tr) => (
                          <button
                            key={tr.id}
                            type="button"
                            onClick={() => updateActiveSlide((s) => ({ ...s, transition: tr.id }))}
                            className={`py-1 rounded text-[10px] font-bold border ${
                              (activeSlide.transition || 'fade') === tr.id
                                ? 'bg-amber-500 text-slate-950 border-amber-400'
                                : ui.card
                            }`}
                          >
                            {tr.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className={`text-[10px] font-semibold flex items-center gap-1 ${ui.muted}`}>
                        <StickyNote className="w-3 h-3 text-amber-400" />
                        Notas do Apresentador
                      </label>
                      <textarea
                        rows={3}
                        value={activeSlide.notes || ''}
                        onChange={(e) => updateActiveSlide((s) => ({ ...s, notes: e.target.value }), false)}
                        placeholder="Escreva avisos, versículos ou falas para ler durante o Modo Apresentação..."
                        className={`w-full mt-1 px-2.5 py-1.5 rounded-lg border text-xs resize-none ${ui.input}`}
                      />
                    </div>
                  </div>

                  {/* Lista de Camadas (Ordem Reversa: Topo -> Base) */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider">
                      Camadas ({activeSlide.elements.length})
                    </div>
                    {activeSlide.elements.length === 0 ? (
                      <div className={`text-xs py-4 text-center ${ui.muted}`}>Sem camadas neste slide.</div>
                    ) : (
                      [...activeSlide.elements].reverse().map((el) => {
                        const isSel = selectedId === el.id;
                        return (
                          <div
                            key={el.id}
                            onClick={() => setSelectedId(el.id)}
                            className={`px-2 py-1.5 rounded-lg border flex items-center justify-between gap-1.5 cursor-pointer ${
                              isSel ? 'border-sky-500 bg-sky-500/15' : ui.card
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-semibold truncate">{el.label || el.type}</div>
                              <div className={`text-[10px] uppercase ${ui.muted}`}>{el.type}</div>
                            </div>
                            <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                onClick={() => handleLayerMove(el.id, 'up')}
                                className={`p-1 rounded ${ui.btnGhost}`}
                                title="Subir camada"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleLayerMove(el.id, 'down')}
                                className={`p-1 rounded ${ui.btnGhost}`}
                                title="Descer camada"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => updateElement(el.id, { visible: el.visible === false })}
                                className={`p-1 rounded ${ui.btnGhost}`}
                                title="Mostrar/Ocultar"
                              >
                                {el.visible === false ? <EyeOff className="w-3 h-3 text-slate-500" /> : <Eye className="w-3 h-3" />}
                              </button>
                              <button
                                type="button"
                                onClick={() => updateElement(el.id, { locked: !el.locked })}
                                className={`p-1 rounded ${ui.btnGhost}`}
                                title="Bloquear/Desbloquear"
                              >
                                {el.locked ? <Lock className="w-3 h-3 text-amber-400" /> : <Unlock className="w-3 h-3" />}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteElement(el.id)}
                                className="p-1 rounded text-rose-400 hover:bg-rose-500/20"
                                title="Excluir"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
          </aside>
        )}

        {/* 3. PALCO CENTRAL + FILMSTRIP POWERPOINT */}
        <main className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
          {/* Sub-barra do Palco */}
          <div className={`h-10 px-3 border-b flex items-center justify-between gap-2 shrink-0 ${ui.ribbon}`}>
            <div className="flex items-center gap-1">
              {!drawerOpen && (
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  className={`px-2 py-1 rounded text-xs font-semibold flex items-center gap-1 ${ui.btnGhost}`}
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                  Painel
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowGrid((v) => !v)}
                className={`px-2 py-1 rounded text-xs font-semibold flex items-center gap-1 ${
                  showGrid ? 'bg-sky-600 text-white' : ui.btnGhost
                }`}
                title="Grade de alinhamento (Regra dos Terços)"
              >
                <Grid className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">Grade</span>
              </button>
              <button
                type="button"
                onClick={() => setShowSafeZone((v) => !v)}
                className={`px-2 py-1 rounded text-xs font-semibold flex items-center gap-1 ${
                  showSafeZone ? 'bg-amber-500 text-slate-950' : ui.btnGhost
                }`}
                title="Área segura para Stories/Reels e Impressão"
              >
                <Shield className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">Margem Segura</span>
              </button>
              <button
                type="button"
                onClick={() => setSnapEnabled((v) => !v)}
                className={`px-2 py-1 rounded text-xs font-semibold flex items-center gap-1 ${
                  snapEnabled ? 'bg-pink-600 text-white' : ui.btnGhost
                }`}
                title="Alinhamento Magnético Automático"
              >
                <Magnet className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">Imã</span>
              </button>
            </div>

            <div className={`text-[11px] font-semibold truncate hidden sm:block ${ui.muted}`}>
              {activeSlide.name} • Duplo clique no texto para editar direto na arte
            </div>

            {/* Controles de Zoom */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setZoomMode('manual');
                  setManualZoom((z) => Math.max(0.15, Number((z - 0.08).toFixed(2))));
                }}
                className={`p-1 rounded ${ui.btnGhost}`}
                title="Diminuir Zoom"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] font-bold tabular-nums w-11 text-center">
                {Math.round(displayScale * 100)}%
              </span>
              <button
                type="button"
                onClick={() => {
                  setZoomMode('manual');
                  setManualZoom((z) => Math.min(1.5, Number((z + 0.08).toFixed(2))));
                }}
                className={`p-1 rounded ${ui.btnGhost}`}
                title="Aumentar Zoom"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoomMode('fit')}
                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  zoomMode === 'fit' ? 'bg-sky-600 text-white' : ui.btnGhost
                }`}
              >
                Ajustar
              </button>
            </div>
          </div>

          {/* Área do Canvas WYSIWYG */}
          <div
            ref={stageContainerRef}
            onPointerDown={(e) => {
              if (e.target === e.currentTarget) {
                setSelectedId(null);
                setEditingTextId(null);
              }
            }}
            className={`flex-1 overflow-auto flex items-center justify-center p-6 ${ui.stage}`}
          >
            <div
              className="relative shadow-[0_24px_70px_rgba(0,0,0,0.55)] ring-1 ring-white/10 shrink-0"
              style={{
                width: `${Math.round(project.width * displayScale)}px`,
                height: `${Math.round(project.height * displayScale)}px`,
              }}
            >
              <div
                style={{
                  width: `${project.width}px`,
                  height: `${project.height}px`,
                  transform: `scale(${displayScale})`,
                  transformOrigin: 'top left',
                }}
              >
                <ArteSlideCanvas
                  canvasRef={canvasDomRef}
                  slide={activeSlide}
                  width={project.width}
                  height={project.height}
                  igreja={db?.igreja}
                  interactive={true}
                  displayScale={displayScale}
                  selectedId={selectedId}
                  editingTextId={editingTextId}
                  showGrid={showGrid}
                  showSafeZone={showSafeZone}
                  snapGuides={snapGuides}
                  onCanvasBackgroundClick={() => {
                    setSelectedId(null);
                    setEditingTextId(null);
                  }}
                  onSelectElement={(id) => {
                    setSelectedId(id);
                    if (editingTextId && editingTextId !== id) setEditingTextId(null);
                  }}
                  onStartDrag={handleStartDrag}
                  onStartResize={handleStartResize}
                  onDoubleClickText={(el) => setEditingTextId(el.id)}
                  onInlineTextChange={(id, value) => updateElement(id, { text: value }, false)}
                  onInlineTextBlur={() => setEditingTextId(null)}
                  onQuickLayerMove={handleLayerMove}
                  onQuickDuplicate={handleDuplicateElement}
                  onQuickToggleLock={(id) => {
                    const target = activeSlide.elements.find((e) => e.id === id);
                    if (target) updateElement(id, { locked: !target.locked });
                  }}
                  onQuickDelete={handleDeleteElement}
                />
              </div>
            </div>
          </div>

          {/* FILMSTRIP INFERIOR (MICROSOFT POWERPOINT MULTI-SLIDES) */}
          <div className={`h-24 px-3 border-t flex items-center gap-2.5 overflow-x-auto shrink-0 ${ui.filmstrip}`}>
            {project.slides.map((sl, idx) => {
              const isCurrent = idx === activeSlideIdx;
              return (
                <div
                  key={sl.id}
                  onClick={() => {
                    setActiveSlideIdx(idx);
                    setSelectedId(null);
                    setEditingTextId(null);
                  }}
                  className={`group relative flex items-center gap-2 p-1.5 rounded-lg border cursor-pointer shrink-0 transition-all ${
                    isCurrent
                      ? 'border-sky-500 bg-sky-500/15 ring-1 ring-sky-500/40'
                      : ui.card
                  }`}
                >
                  <span className="text-[10px] font-extrabold tabular-nums w-4 text-center opacity-70">
                    {idx + 1}
                  </span>
                  <div className="w-[74px] h-[52px] rounded overflow-hidden bg-slate-950 flex items-center justify-center border border-slate-700/60">
                    <ArteSlideThumbnail
                      slide={sl}
                      width={project.width}
                      height={project.height}
                      maxWidth={74}
                      maxHeight={52}
                      igreja={db?.igreja}
                    />
                  </div>
                  <div className="flex flex-col gap-0.5 pr-1">
                    <span className="text-[10px] font-bold max-w-[82px] truncate">{sl.name}</span>
                    <div className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveSlide(idx, -1)}
                        className="p-0.5 rounded hover:bg-slate-700/60 disabled:opacity-25"
                        title="Mover slide para esquerda"
                      >
                        <ArrowLeft className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === project.slides.length - 1}
                        onClick={() => handleMoveSlide(idx, 1)}
                        className="p-0.5 rounded hover:bg-slate-700/60 disabled:opacity-25"
                        title="Mover slide para direita"
                      >
                        <ArrowRight className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicateSlide(idx)}
                        className="p-0.5 rounded hover:bg-slate-700/60"
                        title="Duplicar slide"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      {project.slides.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteSlide(idx)}
                          className="p-0.5 rounded text-rose-400 hover:bg-rose-500/20"
                          title="Excluir slide"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            <button
              type="button"
              onClick={handleAddSlide}
              className={`h-[64px] px-3 rounded-lg border border-dashed flex flex-col items-center justify-center gap-1 shrink-0 transition-colors ${
                studioDark
                  ? 'border-slate-700 hover:border-sky-500 text-slate-300 hover:text-sky-400'
                  : 'border-slate-300 hover:border-sky-500 text-slate-600 hover:text-sky-600'
              }`}
              title="Adicionar novo slide / página (PowerPoint / Carrossel)"
            >
              <Plus className="w-4 h-4" />
              <span className="text-[10px] font-bold whitespace-nowrap">Novo Slide</span>
            </button>
          </div>
        </main>

        {/* 4. INSPETOR CONTEXTUAL DE PROPRIEDADES (DIREITA, 280px) */}
        <aside className={`w-[280px] border-l flex flex-col min-h-0 shrink-0 hidden lg:flex ${ui.inspector}`}>
          <div className="h-11 px-3 border-b border-slate-700/30 flex items-center justify-between shrink-0">
            <span className="text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-sky-400" />
              {selectedEl ? `Editar: ${selectedEl.label}` : 'Propriedades'}
            </span>
            {selectedEl && (
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className={`p-1 rounded ${ui.btnGhost}`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-4">
            {!selectedEl ? (
              <div className="space-y-4">
                <div className={`p-3 rounded-xl border ${ui.card}`}>
                  <div className="text-xs font-bold">Nenhum elemento selecionado</div>
                  <p className={`text-[11px] mt-1 leading-relaxed ${ui.muted}`}>
                    Clique em qualquer texto, forma, foto ou tabela na arte para ajustar cores, fontes, alinhamento e efeitos.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">Ações Rápidas</div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('texto');
                      setDrawerOpen(true);
                    }}
                    className={`w-full px-3 py-2 rounded-lg border text-left text-xs font-semibold flex items-center gap-2 ${ui.card}`}
                  >
                    <TypeIcon className="w-3.5 h-3.5 text-sky-400" />
                    Adicionar Texto / Versículo
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('elementos');
                      setDrawerOpen(true);
                    }}
                    className={`w-full px-3 py-2 rounded-lg border text-left text-xs font-semibold flex items-center gap-2 ${ui.card}`}
                  >
                    <Table2 className="w-3.5 h-3.5 text-amber-400" />
                    Inserir Tabela / QR / Ícones
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePrintGipp('current')}
                    className={`w-full px-3 py-2 rounded-lg border text-left text-xs font-semibold flex items-center gap-2 ${ui.card}`}
                  >
                    <Printer className="w-3.5 h-3.5 text-indigo-400" />
                    Imprimir no Motor GIPP
                  </button>
                </div>

                <div className={`p-3 rounded-xl border text-[11px] space-y-1 ${ui.card}`}>
                  <div className="font-bold text-xs mb-1">Atalhos Profissionais</div>
                  <div className="flex justify-between">
                    <span className={ui.muted}>Desfazer / Refazer</span>
                    <span className="font-mono">Ctrl+Z / Y</span>
                  </div>
                  <div className="flex justify-between">
                    <span className={ui.muted}>Duplicar camada</span>
                    <span className="font-mono">Ctrl+D</span>
                  </div>
                  <div className="flex justify-between">
                    <span className={ui.muted}>Mover preciso</span>
                    <span className="font-mono">Setas ↑↓←→</span>
                  </div>
                  <div className="flex justify-between">
                    <span className={ui.muted}>Editar texto inline</span>
                    <span className="font-mono">Duplo clique</span>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {/* Barra de Alinhamento no Canvas (6 direções) */}
                <div>
                  <div className={`text-[10px] font-bold uppercase tracking-wider mb-1.5 ${ui.muted}`}>
                    Alinhar na Página
                  </div>
                  <div className="grid grid-cols-6 gap-1">
                    {[
                      { id: 'left', icon: <AlignHorizontalJustifyStart className="w-3.5 h-3.5" />, title: 'Alinhar à Esquerda' },
                      { id: 'centerH', icon: <AlignHorizontalJustifyCenter className="w-3.5 h-3.5" />, title: 'Centralizar Horizontal' },
                      { id: 'right', icon: <AlignHorizontalJustifyEnd className="w-3.5 h-3.5" />, title: 'Alinhar à Direita' },
                      { id: 'top', icon: <AlignVerticalJustifyStart className="w-3.5 h-3.5" />, title: 'Alinhar ao Topo' },
                      { id: 'centerV', icon: <AlignVerticalJustifyCenter className="w-3.5 h-3.5" />, title: 'Centralizar Vertical' },
                      { id: 'bottom', icon: <AlignVerticalJustifyEnd className="w-3.5 h-3.5" />, title: 'Alinhar à Base' },
                    ].map((al) => (
                      <button
                        key={al.id}
                        type="button"
                        title={al.title}
                        onClick={() => handleAlignElement(al.id as any)}
                        className={`p-1.5 rounded border flex items-center justify-center ${ui.card}`}
                      >
                        {al.icon}
                      </button>
                    ))}
                  </div>
                </div>

                {/* ================= EDITOR DE TEXTO ================= */}
                {selectedEl.type === 'text' && (
                  <div className="space-y-3">
                    <div>
                      <label className={`text-[10px] font-bold uppercase ${ui.muted}`}>Conteúdo do Texto</label>
                      <textarea
                        rows={3}
                        value={selectedEl.text || ''}
                        onChange={(e) => updateElement(selectedEl.id, { text: e.target.value }, false)}
                        className={`w-full mt-1 px-2.5 py-1.5 rounded-lg border text-xs resize-y ${ui.input}`}
                      />
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {[
                          { lbl: '+Igreja', val: churchProfile.nomeIgreja },
                          { lbl: '+Pastor', val: churchProfile.pastor },
                          { lbl: '+Endereço', val: churchProfile.endereco },
                          ...(churchProfile.telefone ? [{ lbl: '+Fone', val: churchProfile.telefone }] : []),
                          ...(churchProfile.instagram ? [{ lbl: '+Instagram', val: churchProfile.instagram }] : []),
                          ...(churchProfile.site ? [{ lbl: '+Site', val: churchProfile.site }] : []),
                          ...(churchProfile.chavePix ? [{ lbl: '+Pix', val: churchProfile.chavePix }] : []),
                        ].map((item) => (
                          <button
                            key={item.lbl}
                            type="button"
                            title={`Inserir: ${item.val}`}
                            onClick={() =>
                              updateElement(selectedEl.id, {
                                text: `${selectedEl.text || ''} ${item.val}`.trim(),
                              })
                            }
                            className="px-1.5 py-0.5 rounded bg-sky-600/20 text-sky-400 text-[10px] font-semibold hover:bg-sky-600/30"
                          >
                            {item.lbl}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className={`text-[10px] font-bold uppercase ${ui.muted}`}>Fonte</label>
                      <select
                        value={selectedEl.fontFamily || 'Outfit'}
                        onChange={(e) => updateElement(selectedEl.id, { fontFamily: e.target.value })}
                        className={`w-full mt-1 px-2 py-1.5 rounded-lg border text-xs ${ui.input}`}
                      >
                        {ARTE_FONTS.map((f) => (
                          <option key={f.value} value={f.value}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className={`text-[10px] font-bold ${ui.muted}`}>Tamanho (px)</label>
                        <input
                          type="number"
                          min={12}
                          max={280}
                          value={selectedEl.fontSize || 42}
                          onChange={(e) => updateElement(selectedEl.id, { fontSize: Number(e.target.value) })}
                          className={`w-full mt-0.5 px-2 py-1.5 rounded-lg border text-xs tabular-nums ${ui.input}`}
                        />
                      </div>
                      <div>
                        <label className={`text-[10px] font-bold ${ui.muted}`}>Cor do Texto</label>
                        <input
                          type="color"
                          value={selectedEl.color || '#ffffff'}
                          onChange={(e) => updateElement(selectedEl.id, { color: e.target.value })}
                          className="w-full h-8 mt-0.5 rounded cursor-pointer border border-slate-700"
                        />
                      </div>
                    </div>

                    {/* Estilo e Alinhamento */}
                    <div className="flex items-center justify-between gap-1">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            updateElement(selectedEl.id, {
                              fontWeight: (selectedEl.fontWeight || 700) >= 700 ? 400 : 800,
                            })
                          }
                          className={`p-1.5 rounded border ${(selectedEl.fontWeight || 700) >= 700 ? 'bg-sky-600 text-white border-sky-500' : ui.card}`}
                          title="Negrito"
                        >
                          <Bold className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateElement(selectedEl.id, { italic: !selectedEl.italic })}
                          className={`p-1.5 rounded border ${selectedEl.italic ? 'bg-sky-600 text-white border-sky-500' : ui.card}`}
                          title="Itálico"
                        >
                          <Italic className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateElement(selectedEl.id, { underline: !selectedEl.underline })}
                          className={`p-1.5 rounded border ${selectedEl.underline ? 'bg-sky-600 text-white border-sky-500' : ui.card}`}
                          title="Sublinhado"
                        >
                          <Underline className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateElement(selectedEl.id, { uppercase: !selectedEl.uppercase })}
                          className={`px-1.5 py-1 rounded border text-[10px] font-extrabold ${selectedEl.uppercase ? 'bg-sky-600 text-white border-sky-500' : ui.card}`}
                          title="Maiúsculas"
                        >
                          AA
                        </button>
                      </div>
                      <div className="flex items-center gap-1">
                        {(['left', 'center', 'right'] as const).map((al) => (
                          <button
                            key={al}
                            type="button"
                            onClick={() => updateElement(selectedEl.id, { textAlign: al })}
                            className={`p-1.5 rounded border ${(selectedEl.textAlign || 'center') === al ? 'bg-sky-600 text-white border-sky-500' : ui.card}`}
                          >
                            {al === 'left' ? (
                              <AlignLeft className="w-3.5 h-3.5" />
                            ) : al === 'right' ? (
                              <AlignRight className="w-3.5 h-3.5" />
                            ) : (
                              <AlignCenter className="w-3.5 h-3.5" />
                            )}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Espaçamento + Sombra + Fundo de Destaque */}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className={`text-[10px] ${ui.muted}`}>Espaço Letras ({selectedEl.letterSpacing ?? 0})</label>
                        <input
                          type="range"
                          min={-4}
                          max={24}
                          value={selectedEl.letterSpacing ?? 0}
                          onChange={(e) => updateElement(selectedEl.id, { letterSpacing: Number(e.target.value) }, false)}
                          className="w-full accent-sky-500"
                        />
                      </div>
                      <div>
                        <label className={`text-[10px] ${ui.muted}`}>Entrelinha ({selectedEl.lineHeight ?? 1.15})</label>
                        <input
                          type="range"
                          min={0.85}
                          max={2.2}
                          step={0.05}
                          value={selectedEl.lineHeight ?? 1.15}
                          onChange={(e) => updateElement(selectedEl.id, { lineHeight: Number(e.target.value) }, false)}
                          className="w-full accent-sky-500"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={!!selectedEl.textShadow}
                          onChange={(e) => updateElement(selectedEl.id, { textShadow: e.target.checked })}
                          className="accent-sky-500"
                        />
                        Sombra no Texto
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          updateElement(selectedEl.id, {
                            textBgColor:
                              selectedEl.textBgColor && selectedEl.textBgColor !== 'transparent'
                                ? 'transparent'
                                : '#fbbf24',
                          })
                        }
                        className="text-[11px] font-bold text-amber-400 hover:underline"
                      >
                        {selectedEl.textBgColor && selectedEl.textBgColor !== 'transparent'
                          ? 'Remover Faixa'
                          : '+ Fundo Faixa'}
                      </button>
                    </div>

                    {selectedEl.textBgColor && selectedEl.textBgColor !== 'transparent' && (
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className={`text-[10px] ${ui.muted}`}>Cor da Faixa</label>
                          <input
                            type="color"
                            value={selectedEl.textBgColor.startsWith('#') ? selectedEl.textBgColor : '#fbbf24'}
                            onChange={(e) => updateElement(selectedEl.id, { textBgColor: e.target.value })}
                            className="w-full h-8 mt-0.5 rounded border border-slate-700"
                          />
                        </div>
                        <div>
                          <label className={`text-[10px] ${ui.muted}`}>Arredondamento</label>
                          <input
                            type="number"
                            min={0}
                            max={60}
                            value={selectedEl.borderRadius ?? 8}
                            onChange={(e) => updateElement(selectedEl.id, { borderRadius: Number(e.target.value) })}
                            className={`w-full mt-0.5 px-2 py-1.5 rounded border text-xs tabular-nums ${ui.input}`}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ================= EDITOR DE FORMA / VIDRO ================= */}
                {selectedEl.type === 'shape' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className={`text-[10px] ${ui.muted}`}>Cor Principal</label>
                        <input
                          type="color"
                          value={selectedEl.bgColor?.startsWith('#') ? selectedEl.bgColor : '#1e3a8a'}
                          onChange={(e) => updateElement(selectedEl.id, { bgColor: e.target.value })}
                          className="w-full h-8 mt-0.5 rounded border border-slate-700"
                        />
                      </div>
                      <div>
                        <label className={`text-[10px] ${ui.muted}`}>Cor Borda</label>
                        <input
                          type="color"
                          value={selectedEl.borderColor?.startsWith('#') ? selectedEl.borderColor : '#fbbf24'}
                          onChange={(e) => updateElement(selectedEl.id, { borderColor: e.target.value })}
                          className="w-full h-8 mt-0.5 rounded border border-slate-700"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className={`text-[10px] ${ui.muted}`}>Espessura Borda</label>
                        <input
                          type="number"
                          min={0}
                          max={24}
                          value={selectedEl.borderWidth ?? 0}
                          onChange={(e) => updateElement(selectedEl.id, { borderWidth: Number(e.target.value) })}
                          className={`w-full mt-0.5 px-2 py-1.5 rounded border text-xs tabular-nums ${ui.input}`}
                        />
                      </div>
                      <div>
                        <label className={`text-[10px] ${ui.muted}`}>Raio Canto (px)</label>
                        <input
                          type="number"
                          min={0}
                          max={200}
                          value={selectedEl.borderRadius ?? 0}
                          onChange={(e) => updateElement(selectedEl.id, { borderRadius: Number(e.target.value) })}
                          className={`w-full mt-0.5 px-2 py-1.5 rounded border text-xs tabular-nums ${ui.input}`}
                        />
                      </div>
                    </div>
                    <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!!selectedEl.shadow}
                        onChange={(e) => updateElement(selectedEl.id, { shadow: e.target.checked })}
                        className="accent-sky-500"
                      />
                      Sombra Projetada
                    </label>
                  </div>
                )}

                {/* ================= EDITOR DE LINHA ================= */}
                {selectedEl.type === 'line' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className={`text-[10px] ${ui.muted}`}>Cor da Linha</label>
                        <input
                          type="color"
                          value={selectedEl.bgColor || '#fbbf24'}
                          onChange={(e) => updateElement(selectedEl.id, { bgColor: e.target.value })}
                          className="w-full h-8 mt-0.5 rounded border border-slate-700"
                        />
                      </div>
                      <div>
                        <label className={`text-[10px] ${ui.muted}`}>Espessura (px)</label>
                        <input
                          type="number"
                          min={1}
                          max={24}
                          value={selectedEl.borderWidth ?? 3}
                          onChange={(e) => updateElement(selectedEl.id, { borderWidth: Number(e.target.value) })}
                          className={`w-full mt-0.5 px-2 py-1.5 rounded border text-xs tabular-nums ${ui.input}`}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {(['solid', 'dashed', 'dotted'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => updateElement(selectedEl.id, { lineStyle: st })}
                          className={`py-1 rounded text-[11px] font-bold border ${
                            (selectedEl.lineStyle || 'solid') === st ? 'bg-sky-600 text-white border-sky-500' : ui.card
                          }`}
                        >
                          {st === 'solid' ? 'Contínua' : st === 'dashed' ? 'Tracejada' : 'Pontilhada'}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* ================= EDITOR DE FOTO (FILTROS & RECORTE) ================= */}
                {selectedEl.type === 'image' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-3 gap-1">
                      <button
                        type="button"
                        onClick={() => updateElement(selectedEl.id, { borderRadius: 0 })}
                        className={`py-1 rounded text-[10px] font-bold border ${ui.card}`}
                      >
                        Reto
                      </button>
                      <button
                        type="button"
                        onClick={() => updateElement(selectedEl.id, { borderRadius: 28 })}
                        className={`py-1 rounded text-[10px] font-bold border ${ui.card}`}
                      >
                        Suave
                      </button>
                      <button
                        type="button"
                        onClick={() => updateElement(selectedEl.id, { borderRadius: 999 })}
                        className={`py-1 rounded text-[10px] font-bold border ${ui.card}`}
                      >
                        Circular
                      </button>
                    </div>
                    {[
                      { key: 'brightness', label: 'Brilho', min: 40, max: 180, def: 100 },
                      { key: 'contrast', label: 'Contraste', min: 50, max: 180, def: 100 },
                      { key: 'saturate', label: 'Saturação', min: 0, max: 200, def: 100 },
                      { key: 'grayscale', label: 'Preto & Branco', min: 0, max: 100, def: 0 },
                    ].map((flt) => (
                      <div key={flt.key}>
                        <div className="flex justify-between text-[10px]">
                          <span className={ui.muted}>{flt.label}</span>
                          <span className="tabular-nums">{(selectedEl as any)[flt.key] ?? flt.def}%</span>
                        </div>
                        <input
                          type="range"
                          min={flt.min}
                          max={flt.max}
                          value={(selectedEl as any)[flt.key] ?? flt.def}
                          onChange={(e) => updateElement(selectedEl.id, { [flt.key]: Number(e.target.value) } as any, false)}
                          className="w-full accent-sky-500"
                        />
                      </div>
                    ))}
                  </div>
                )}

                {/* ================= EDITOR DE ÍCONE ================= */}
                {selectedEl.type === 'icon' && (
                  <div className="space-y-3">
                    <div>
                      <label className={`text-[10px] ${ui.muted}`}>Cor do Ícone</label>
                      <input
                        type="color"
                        value={selectedEl.color || '#fbbf24'}
                        onChange={(e) => updateElement(selectedEl.id, { color: e.target.value })}
                        className="w-full h-8 mt-0.5 rounded border border-slate-700"
                      />
                    </div>
                    <div>
                      <label className={`text-[10px] ${ui.muted}`}>Trocar Ícone</label>
                      <select
                        value={selectedEl.iconName || 'flame'}
                        onChange={(e) => updateElement(selectedEl.id, { iconName: e.target.value })}
                        className={`w-full mt-1 px-2 py-1.5 rounded-lg border text-xs ${ui.input}`}
                      >
                        {ARTE_ICON_OPTIONS.map((ic) => (
                          <option key={ic.id} value={ic.id}>
                            {ic.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {/* ================= EDITOR DE QR CODE ================= */}
                {selectedEl.type === 'qr' && (
                  <div className="space-y-2">
                    <label className={`text-[10px] font-bold uppercase ${ui.muted}`}>
                      Link / Inscrição / Chave Pix
                    </label>
                    <input
                      type="text"
                      value={selectedEl.qrValue || ''}
                      onChange={(e) => updateElement(selectedEl.id, { qrValue: e.target.value }, false)}
                      placeholder="https://..."
                      className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${ui.input}`}
                    />
                  </div>
                )}

                {/* ================= EDITOR DE TABELA POWERPOINT ================= */}
                {selectedEl.type === 'table' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className={`text-[10px] ${ui.muted}`}>Cor Cabeçalho</label>
                        <input
                          type="color"
                          value={selectedEl.tableHeaderBg || '#f59e0b'}
                          onChange={(e) => updateElement(selectedEl.id, { tableHeaderBg: e.target.value })}
                          className="w-full h-7 mt-0.5 rounded border border-slate-700"
                        />
                      </div>
                      <div>
                        <label className={`text-[10px] ${ui.muted}`}>Texto Cabeçalho</label>
                        <input
                          type="color"
                          value={selectedEl.tableHeaderColor || '#0f172a'}
                          onChange={(e) => updateElement(selectedEl.id, { tableHeaderColor: e.target.value })}
                          className="w-full h-7 mt-0.5 rounded border border-slate-700"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase text-amber-400">Linhas do Cronograma</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateElement(selectedEl.id, {
                              tableRows: [
                                ...(selectedEl.tableRows || []),
                                { col1: '20:30', col2: 'Nova Atividade', col3: 'Responsável' },
                              ],
                            })
                          }
                          className="text-[10px] font-bold text-sky-400 hover:underline flex items-center gap-0.5"
                        >
                          <Plus className="w-3 h-3" /> Linha
                        </button>
                      </div>

                      {(selectedEl.tableRows || []).map((row, rIdx) => (
                        <div key={rIdx} className={`p-2 rounded-lg border space-y-1 ${ui.card}`}>
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold text-slate-400">Linha {rIdx + 1}</span>
                            <button
                              type="button"
                              onClick={() =>
                                updateElement(selectedEl.id, {
                                  tableRows: (selectedEl.tableRows || []).filter((_, i) => i !== rIdx),
                                })
                              }
                              className="text-rose-400 hover:text-rose-300"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                          <input
                            type="text"
                            value={row.col1}
                            onChange={(e) => {
                              const next = [...(selectedEl.tableRows || [])];
                              next[rIdx] = { ...next[rIdx], col1: e.target.value };
                              updateElement(selectedEl.id, { tableRows: next }, false);
                            }}
                            placeholder="Horário / Dia"
                            className={`w-full px-2 py-1 rounded border text-[11px] ${ui.input}`}
                          />
                          <input
                            type="text"
                            value={row.col2}
                            onChange={(e) => {
                              const next = [...(selectedEl.tableRows || [])];
                              next[rIdx] = { ...next[rIdx], col2: e.target.value };
                              updateElement(selectedEl.id, { tableRows: next }, false);
                            }}
                            placeholder="Programação"
                            className={`w-full px-2 py-1 rounded border text-[11px] ${ui.input}`}
                          />
                          <input
                            type="text"
                            value={row.col3}
                            onChange={(e) => {
                              const next = [...(selectedEl.tableRows || [])];
                              next[rIdx] = { ...next[rIdx], col3: e.target.value };
                              updateElement(selectedEl.id, { tableRows: next }, false);
                            }}
                            placeholder="Preletor / Equipe"
                            className={`w-full px-2 py-1 rounded border text-[11px] ${ui.input}`}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* ================= POSIÇÃO, TAMANHO, ROTAÇÃO, OPACIDADE ================= */}
                <div className="pt-3 border-t border-slate-700/30 space-y-2.5">
                  <div className={`text-[10px] font-bold uppercase tracking-wider ${ui.muted}`}>
                    Posição & Transformação
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className={`text-[10px] ${ui.muted}`}>X (%)</label>
                      <input
                        type="number"
                        step={0.5}
                        value={selectedEl.x}
                        onChange={(e) => updateElement(selectedEl.id, { x: Number(e.target.value) })}
                        className={`w-full px-2 py-1 rounded border text-xs tabular-nums ${ui.input}`}
                      />
                    </div>
                    <div>
                      <label className={`text-[10px] ${ui.muted}`}>Y (%)</label>
                      <input
                        type="number"
                        step={0.5}
                        value={selectedEl.y}
                        onChange={(e) => updateElement(selectedEl.id, { y: Number(e.target.value) })}
                        className={`w-full px-2 py-1 rounded border text-xs tabular-nums ${ui.input}`}
                      />
                    </div>
                    <div>
                      <label className={`text-[10px] ${ui.muted}`}>Largura (%)</label>
                      <input
                        type="number"
                        step={0.5}
                        min={2}
                        max={120}
                        value={selectedEl.w}
                        onChange={(e) => updateElement(selectedEl.id, { w: Number(e.target.value) })}
                        className={`w-full px-2 py-1 rounded border text-xs tabular-nums ${ui.input}`}
                      />
                    </div>
                    <div>
                      <label className={`text-[10px] ${ui.muted}`}>Altura (%)</label>
                      <input
                        type="number"
                        step={0.5}
                        min={1}
                        max={120}
                        value={selectedEl.h}
                        onChange={(e) => updateElement(selectedEl.id, { h: Number(e.target.value) })}
                        className={`w-full px-2 py-1 rounded border text-xs tabular-nums ${ui.input}`}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px]">
                      <span className={ui.muted}>Rotação</span>
                      <span className="tabular-nums">{selectedEl.rotation ?? 0}°</span>
                    </div>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      value={selectedEl.rotation ?? 0}
                      onChange={(e) => updateElement(selectedEl.id, { rotation: Number(e.target.value) }, false)}
                      className="w-full accent-sky-500"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px]">
                      <span className={ui.muted}>Opacidade</span>
                      <span className="tabular-nums">{selectedEl.opacity ?? 100}%</span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={100}
                      value={selectedEl.opacity ?? 100}
                      onChange={(e) => updateElement(selectedEl.id, { opacity: Number(e.target.value) }, false)}
                      className="w-full accent-sky-500"
                    />
                  </div>
                </div>
              </>
            )}
          </div>
        </aside>
      </div>

      {/* ===================== MODAL: NOVO PROJETO DO ZERO ===================== */}
      {isNewModalOpen && (
        <div className="fixed inset-0 z-[500] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateBlankProject}
            className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 text-white p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold flex items-center gap-2">
                <FilePlus2 className="w-5 h-5 text-sky-400" />
                Novo Projeto do Zero
              </h3>
              <button type="button" onClick={() => setIsNewModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-300">Nome do Projeto</label>
              <input
                type="text"
                required
                value={newForm.name}
                onChange={(e) => setNewForm((f) => ({ ...f, name: e.target.value }))}
                className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-300">Formato Inicial</label>
              <select
                value={newForm.formatId}
                onChange={(e) => setNewForm((f) => ({ ...f, formatId: e.target.value }))}
                className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
              >
                {ARTE_FORMATS.map((fmt) => (
                  <option key={fmt.id} value={fmt.id}>
                    {fmt.label} ({fmt.width}×{fmt.height}px)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-300">Cor de Fundo Inicial</label>
              <div className="flex items-center gap-2 mt-1">
                <input
                  type="color"
                  value={newForm.bgColor}
                  onChange={(e) => setNewForm((f) => ({ ...f, bgColor: e.target.value }))}
                  className="h-9 w-16 rounded border border-slate-700 cursor-pointer"
                />
                {['#0f172a', '#1e3a8a', '#450a0a', '#2e0249', '#ffffff'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setNewForm((f) => ({ ...f, bgColor: c }))}
                    className="w-7 h-7 rounded-md border border-white/25"
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsNewModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-xs font-bold text-white"
              >
                Criar Tela em Branco
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ===================== MODAL: SALVAR COMO NA GALERIA ===================== */}
      {isSaveAsModalOpen && (
        <div className="fixed inset-0 z-[500] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveAsToGallery}
            className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 text-white p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold flex items-center gap-2">
                <Save className="w-5 h-5 text-emerald-400" />
                Salvar Modelo na Galeria
              </h3>
              <button type="button" onClick={() => setIsSaveAsModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex justify-center p-3 rounded-xl bg-slate-950 border border-slate-800">
              <ArteSlideThumbnail
                slide={activeSlide}
                width={project.width}
                height={project.height}
                maxWidth={220}
                maxHeight={150}
                igreja={db?.igreja}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-300">Nome do Modelo na Galeria</label>
              <input
                type="text"
                required
                value={saveAsName}
                onChange={(e) => setSaveAsName(e.target.value)}
                placeholder="Ex.: Congresso UMAD 2026 - Modelo Oficial"
                className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsSaveAsModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingGallery}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white flex items-center gap-1.5 disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                {savingGallery ? 'Salvando...' : 'Salvar na Galeria'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ===================== MODAL: ENVIAR POR E-MAIL ===================== */}
      {isEmailModalOpen && (
        <div className="fixed inset-0 z-[500] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSendEmail}
            className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 text-white p-5 space-y-3 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold flex items-center gap-2">
                <Mail className="w-5 h-5 text-sky-400" />
                Enviar Arte por E-mail
              </h3>
              <button type="button" onClick={() => setIsEmailModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              type="email"
              required
              placeholder="E-mail do destinatário"
              value={emailTo}
              onChange={(e) => setEmailTo(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
            />
            <input
              type="text"
              placeholder="Nome do destinatário (opcional)"
              value={emailToName}
              onChange={(e) => setEmailToName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
            />
            <input
              type="text"
              placeholder="Assunto"
              value={emailSubject}
              onChange={(e) => setEmailSubject(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
            />
            <textarea
              rows={3}
              placeholder="Mensagem acompanhando a arte..."
              value={emailBody}
              onChange={(e) => setEmailBody(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEmailModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-slate-800 text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={sendingEmail}
                className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-xs font-bold text-white disabled:opacity-50"
              >
                {sendingEmail ? 'Enviando...' : 'Enviar E-mail'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ===================== MODAL: PUBLICAR MURAL + SMARTWATCH ===================== */}
      {isPushModalOpen && (
        <div className="fixed inset-0 z-[500] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSendPush}
            className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 text-white p-5 space-y-3 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold flex items-center gap-2">
                <Bell className="w-5 h-5 text-amber-400" />
                Publicar no Mural + Smartwatch
              </h3>
              <button type="button" onClick={() => setIsPushModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              type="text"
              required
              placeholder="Título do comunicado"
              value={pushTitle}
              onChange={(e) => setPushTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
            />
            <textarea
              rows={3}
              required
              placeholder="Descrição do evento / convite..."
              value={pushBody}
              onChange={(e) => setPushBody(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
            />
            <select
              value={pushTarget}
              onChange={(e) => setPushTarget(e.target.value as any)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
            >
              <option value="todos">Toda a Igreja</option>
              <option value="obreiros">Somente Obreiros</option>
              <option value="jovens">Somente Jovens (UMAD)</option>
            </select>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsPushModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-slate-800 text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={sendingPush}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold disabled:opacity-50"
              >
                {sendingPush ? 'Publicando...' : 'Publicar Agora'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ===================== MODAL: APRESENTAÇÃO POWERPOINT TELA CHEIA ===================== */}
      <ArtePresentationModal
        isOpen={isPresenting}
        onClose={() => setIsPresenting(false)}
        project={project}
        initialSlideIndex={activeSlideIdx}
        igreja={db?.igreja}
      />
    </div>
  );
};

export default ModuleRedeSocial;

