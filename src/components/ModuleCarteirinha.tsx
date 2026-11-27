import React, { useState, useEffect, useContext, useRef, useMemo } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { toPng, toJpeg } from 'html-to-image';
import { 
  IdCard, Maximize, Minimize, Plus, Minus, Download, Share2, Trash2, Printer,
  Type as TypeIcon, Layers, Image as ImageIcon, Eye, EyeOff, Sparkles,
  FileText, RotateCcw, RotateCw, Smartphone, MonitorPlay, CheckCircle, Trash, Bold, Italic, Lock, Unlock, Phone, AlignLeft,
  AlignCenter, AlignRight, Shapes, Mail, Bell, FileDown, Search, Check, Crown, Star,
  User, Users, Save, QrCode, Sliders, ArrowUp, ArrowDown, Copy, Sun, Moon
} from 'lucide-react';

import { 
  getFirestore, collection, doc, addDoc, updateDoc, deleteDoc, 
  setDoc, onSnapshot, query, writeBatch, where, getDocs
} from 'firebase/firestore';

import {
  ChurchContext, Button, FormInput, FormSelect,
  copyToClipboard, playNotificationSound, getTodayDate
} from '../App';

// Preset credentials and designs
const PRESET_TEMPLATES = [
  {
    id: 'assembleia_membro_horizontal',
    name: 'Assembleia de Deus: Credencial de Membro (Horizontal)',
    orientation: 'horizontal',
    bgColor: '#1e3a8a',
    bgImage: null as string | null,
    fields: [
      { id: 'logo', type: 'sticker', label: 'Símbolo Bíblia', x: 16, y: 22, size: 36, color: '#ffd700', visible: true, content: '📖', rotation: 0 },
      { id: 'igreja', type: 'text', label: 'Igreja Assembleia de Deus', x: 55, y: 18, size: 14, color: '#ffd700', bold: true, visible: true, fontFamily: 'Outfit', alignment: 'center' },
      { id: 'lbl_titulo', type: 'text', label: 'CARTÃO DE MEMBRO OFICIAL', x: 55, y: 27, size: 10, color: '#ffffff', bold: true, visible: true, fontFamily: 'Plus Jakarta Sans', alignment: 'center' },
      { id: 'foto', type: 'image', label: 'Foto de Perfil', x: 18, y: 68, w: 15, h: 21, visible: true },
      { id: 'nome', type: 'text', label: 'Nome Completo', x: 34, y: 48, size: 18, color: '#ffffff', bold: true, visible: true, fontFamily: 'Outfit', alignment: 'left' },
      { id: 'cargo', type: 'text', label: 'Função Eclesiástica', x: 34, y: 57, size: 11, color: '#93c5fd', bold: true, visible: true, fontFamily: 'Plus Jakarta Sans', alignment: 'left' },
      { id: 'cpf', type: 'text', label: 'CPF', x: 34, y: 66, size: 10, color: '#cbd5e1', bold: false, visible: true, fontFamily: 'JetBrains Mono', alignment: 'left' },
      { id: 'registro', type: 'text', label: 'Reg. Membro', x: 34, y: 74, size: 10, color: '#ffd700', bold: true, visible: true, fontFamily: 'JetBrains Mono', alignment: 'left' },
      { id: 'qr', type: 'qr', label: 'QR Validade', x: 84, y: 68, w: 12, h: 12, visible: true }
    ]
  },
  {
    id: 'assembleia_obreiro_horizontal',
    name: 'Assembleia de Deus: Credencial de Obreiro / Oficial (Horizontal)',
    orientation: 'horizontal',
    bgColor: '#064e3b',
    bgImage: null as string | null,
    fields: [
      { id: 'logo', type: 'sticker', label: 'Símbolo Pomba', x: 16, y: 22, size: 36, color: '#ffd700', visible: true, content: '🕊️', rotation: 0 },
      { id: 'igreja', type: 'text', label: 'CONREMA - ASSEMBLEIA DE DEUS', x: 55, y: 18, size: 13, color: '#ffd700', bold: true, visible: true, fontFamily: 'Outfit', alignment: 'center' },
      { id: 'lbl_titulo', type: 'text', label: 'CREDENCIAL DE MINISTÉRIO AUTORIZADO', x: 55, y: 27, size: 9, color: '#ffffff', bold: true, visible: true, fontFamily: 'Plus Jakarta Sans', alignment: 'center' },
      { id: 'foto', type: 'image', label: 'Foto do Obreiro', x: 18, y: 68, w: 15, h: 21, visible: true },
      { id: 'nome', type: 'text', label: 'Nome do Obreiro', x: 34, y: 48, size: 18, color: '#ffffff', bold: true, visible: true, fontFamily: 'Outfit', alignment: 'left' },
      { id: 'cargo', type: 'text', label: 'Função: Diácono/Presbítero/Evangelista', x: 34, y: 57, size: 11, color: '#ffd700', bold: true, visible: true, fontFamily: 'Plus Jakarta Sans', alignment: 'left' },
      { id: 'cpf', type: 'text', label: 'Documento CPF', x: 34, y: 66, size: 10, color: '#cbd5e1', bold: false, visible: true, fontFamily: 'JetBrains Mono', alignment: 'left' },
      { id: 'registro', type: 'text', label: 'Reg. Ministério', x: 34, y: 74, size: 10, color: '#ffffff', bold: true, visible: true, fontFamily: 'JetBrains Mono', alignment: 'left' },
      { id: 'qr', type: 'qr', label: 'QR de Segurança', x: 84, y: 68, w: 12, h: 12, visible: true }
    ]
  },
  {
    id: 'assembleia_cgadb_vertical',
    name: 'CGADB: Credencial de Ministro Nacional (Retrato)',
    orientation: 'vertical',
    bgColor: '#082f49',
    bgImage: null as string | null,
    fields: [
      { id: 'logo', type: 'sticker', label: 'Emblema Glóbulo', x: 50, y: 14, size: 42, color: '#f59e0b', visible: true, content: '🌐', rotation: 0 },
      { id: 'igreja', type: 'text', label: 'C.G.A.D.B.', x: 50, y: 24, size: 18, color: '#f59e0b', bold: true, visible: true, fontFamily: 'Outfit', alignment: 'center' },
      { id: 'lbl_titulo', type: 'text', label: 'CONVENÇÃO GERAL DAS ASSEMBLEIAS DE DEUS NO BRASIL', x: 50, y: 31, size: 9, color: '#ffffff', bold: true, visible: true, fontFamily: 'Plus Jakarta Sans', alignment: 'center' },
      { id: 'foto', type: 'image', label: 'Ministro', x: 50, y: 48, w: 22, h: 22, visible: true },
      { id: 'nome', type: 'text', label: 'Nome do Pastor Solicitante', x: 50, y: 62, size: 15, color: '#ffffff', bold: true, visible: true, fontFamily: 'Outfit', alignment: 'center' },
      { id: 'cargo', type: 'text', label: 'Cargo: Pastor / Evangelista', x: 50, y: 69, size: 12, color: '#f59e0b', bold: true, visible: true, fontFamily: 'Plus Jakarta Sans', alignment: 'center' },
      { id: 'cpf', type: 'text', label: 'CPF do Ministro', x: 50, y: 75, size: 10, color: '#e2e8f0', bold: false, visible: true, fontFamily: 'JetBrains Mono', alignment: 'center' },
      { id: 'registro', type: 'text', label: 'Registro Nacional CGADB', x: 50, y: 81, size: 10, color: '#38bdf8', bold: true, visible: true, fontFamily: 'JetBrains Mono', alignment: 'center' },
      { id: 'qr', type: 'qr', label: 'Segurança Convenção', x: 50, y: 91, w: 14, h: 10, visible: true }
    ]
  },
  {
    id: 'pastor_gold',
    name: 'Credencial Ministerial (Ouro Real)',
    orientation: 'horizontal',
    bgColor: '#1e1b4b',
    bgImage: null as string | null,
    fields: [
      { id: 'logo', type: 'sticker', label: 'Emblema Coroa', x: 50, y: 16, size: 40, color: '#fbbf24', visible: true, content: '👑', rotation: 0 },
      { id: 'igreja', type: 'text', label: 'Nome da Igreja', x: 50, y: 28, size: 14, color: '#fbbf24', bold: true, visible: true, fontFamily: 'Outfit', alignment: 'center' },
      { id: 'lbl_titulo', type: 'text', label: 'Título Principal', x: 50, y: 36, size: 11, color: '#ffffff', bold: true, visible: true, fontFamily: 'Plus Jakarta Sans', alignment: 'center' },
      { id: 'foto', type: 'image', label: 'Foto do Ministro', x: 18, y: 68, w: 14, h: 22, visible: true },
      { id: 'nome', type: 'text', label: 'Nome Integrante', x: 34, y: 50, size: 20, color: '#ffffff', bold: true, visible: true, fontFamily: 'Outfit', alignment: 'left' },
      { id: 'cargo', type: 'text', label: 'Cargo do Ministro', x: 34, y: 59, size: 12, color: '#fbbf24', bold: true, visible: true, fontFamily: 'Plus Jakarta Sans', alignment: 'left' },
      { id: 'registro', type: 'text', label: 'Registro ID', x: 34, y: 69, size: 10, color: '#94a3b8', bold: false, visible: true, fontFamily: 'JetBrains Mono', alignment: 'left' },
      { id: 'cpf', type: 'text', label: 'CPF', x: 34, y: 77, size: 10, color: '#cbd5e1', bold: false, visible: true, fontFamily: 'JetBrains Mono', alignment: 'left' },
      { id: 'qr', type: 'qr', label: 'QR Code Segurança', x: 84, y: 68, w: 12, h: 12, visible: true }
    ]
  },
  {
    id: 'diacono_emerald',
    name: 'Membro e Oficiais (Esmeralda)',
    orientation: 'horizontal',
    bgColor: '#022c22',
    bgImage: null as string | null,
    fields: [
      { id: 'logo', type: 'sticker', label: 'Emblema Pomba', x: 50, y: 15, size: 36, color: '#10b981', visible: true, content: '🕊️', rotation: 0 },
      { id: 'igreja', type: 'text', label: 'Nome da Igreja', x: 50, y: 27, size: 14, color: '#6ee7b7', bold: true, visible: true, fontFamily: 'Outfit', alignment: 'center' },
      { id: 'lbl_titulo', type: 'text', label: 'Título', x: 50, y: 35, size: 10, color: '#ffffff', bold: true, visible: true, fontFamily: 'Plus Jakarta Sans', alignment: 'center' },
      { id: 'foto', type: 'image', label: 'Foto', x: 18, y: 68, w: 14, h: 22, visible: true },
      { id: 'nome', type: 'text', label: 'Nome', x: 34, y: 50, size: 18, color: '#ffffff', bold: true, visible: true, fontFamily: 'Outfit', alignment: 'left' },
      { id: 'cargo', type: 'text', label: 'Cargo', x: 34, y: 59, size: 12, color: '#34d399', bold: true, visible: true, fontFamily: 'Plus Jakarta Sans', alignment: 'left' },
      { id: 'cpf', type: 'text', label: 'CPF', x: 34, y: 72, size: 10, color: '#cbd5e1', bold: false, visible: true, fontFamily: 'JetBrains Mono', alignment: 'left' },
      { id: 'qr', type: 'qr', label: 'QR Code', x: 84, y: 68, w: 12, h: 12, visible: true }
    ]
  },
  {
    id: 'membro_vertical',
    name: 'Identificação Eclesiástica (Retrato)',
    orientation: 'vertical',
    bgColor: '#0f172a',
    bgImage: null as string | null,
    fields: [
      { id: 'logo', type: 'sticker', label: 'Emblema Cruz', x: 50, y: 12, size: 40, color: '#38bdf8', visible: true, content: '✝️', rotation: 0 },
      { id: 'igreja', type: 'text', label: 'Assembleia de Deus', x: 50, y: 22, size: 15, color: '#ffffff', bold: true, visible: true, fontFamily: 'Outfit', alignment: 'center' },
      { id: 'foto', type: 'image', label: 'Foto Perfil', x: 50, y: 44, w: 26, h: 24, visible: true },
      { id: 'nome', type: 'text', label: 'Nome', x: 50, y: 62, size: 18, color: '#ffffff', bold: true, visible: true, fontFamily: 'Outfit', alignment: 'center' },
      { id: 'cargo', type: 'text', label: 'Cargo', x: 50, y: 69, size: 11, color: '#fbbf24', bold: true, visible: true, fontFamily: 'Plus Jakarta Sans', alignment: 'center' },
      { id: 'registro', type: 'text', label: 'RE', x: 50, y: 75, size: 10, color: '#94a3b8', bold: false, visible: true, fontFamily: 'JetBrains Mono', alignment: 'center' },
      { id: 'qr', type: 'qr', label: 'QR Código', x: 50, y: 86, w: 15, h: 11, visible: true }
    ]
  }
];

const PRESET_COLORS = [
  '#0f172a', '#1e1b4b', '#022c22', '#450a0a', '#1e3a8a', '#581c87', '#312e81', '#1e293b',
  '#111827', '#ffffff', '#ffd700', '#2563eb', '#16a34a', '#dc2626', '#db2777', '#f59e0b'
];

const STICKERS = [
  { id: 'cross', label: 'Cruz', icon: '✝️' },
  { id: 'bible', label: 'Bíblia', icon: '📖' },
  { id: 'dove', label: 'Pomba', icon: '🕊️' },
  { id: 'fire', label: 'Fogo', icon: '🔥' },
  { id: 'sparkles', label: 'Brilho', icon: '✨' },
  { id: 'crown', label: 'Coroa', icon: '👑' },
  { id: 'praise', label: 'Louvor', icon: '🙌' },
  { id: 'wheat', label: 'Trigo', icon: '🌾' }
];

const SHAPES = [
  { id: 'rect', label: 'Retângulo', icon: '⬛' },
  { id: 'circle', label: 'Círculo', icon: '⚪' }
];

interface FieldState {
  id: string;
  type: 'text' | 'image' | 'qr' | 'shape' | 'sticker';
  label: string;
  x: number; // 0-100 percentage
  y: number; // 0-100 percentage
  w?: number; // width percentage (used for images, qr, shapes)
  h?: number; // height percentage
  color?: string;
  size?: number;
  bold?: boolean;
  italic?: boolean;
  visible: boolean;
  fontFamily?: string;
  alignment?: 'left' | 'center' | 'right';
  content?: string; // used for custom text/stickers
  rotation?: number; // 0-360
  opacity?: number; // 0-100
  locked?: boolean;
}

const ModuleCarteirinha = () => {
  const { db, setDoc, doc, dbFirestore, appId, addToast, setPrintMode, setPrintData, setPreviewOpen, theme: appTheme } = useContext(ChurchContext);
  
  const PRESET_TEMPLATES_DYNAMIC = useMemo(() => {
    const churchName = db?.igreja?.nome || '(Igreja do Cadastro)';
    return PRESET_TEMPLATES.map(t => {
      const name = t.name.replace(/CGADB/g, churchName);
      const fields = t.fields.map(f => {
        let label = f.label;
        if (label) {
          label = label.replace(/CGADB/g, churchName)
                       .replace(/C\.G\.A\.D\.B\./g, churchName.toUpperCase())
                       .replace(/CONVENÇÃO GERAL DAS ASSEMBLEIAS DE DEUS NO BRASIL/g, `CONVENÇÃO DE ${churchName.toUpperCase()}`);
        }
        return { ...f, label };
      });
      return { ...t, name, fields };
    });
  }, [db?.igreja?.nome]);

  // High-level controls
  const [themeMode, setThemeMode] = useState<'light' | 'dark'>(appTheme === 'light' ? 'light' : 'dark');
  const [activeTab, setActiveTab] = useState<'editor' | 'batch_print' | 'projects'>('editor');
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [zoom, setZoom] = useState(0.85);
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);
  const [draggingField, setDraggingField] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [searchQuery, setSearchQuery] = useState('');

  // Loaded/Created Project config
  const [projectName, setProjectName] = useState('Modelo Padrão de Carteirinha');
  const [orientation, setOrientation] = useState<'horizontal' | 'vertical'>('horizontal');
  const [layout, setLayout] = useState<{
    bg: string;
    bgImage: string | null;
    fields: FieldState[];
  }>(() => {
    const custom = db.igreja?.carteirinha_custom;
    if (custom && custom.fields) {
      return {
        bg: custom.bg || '#0f172a',
        bgImage: custom.bgImage || null,
        fields: custom.fields
      };
    }
    return {
      bg: '#0f172a',
      bgImage: null,
      fields: PRESET_TEMPLATES_DYNAMIC[0].fields as FieldState[]
    };
  });

  // History for Undo/Redo
  const [history, setHistory] = useState<{ bg: string; bgImage: string | null; fields: FieldState[] }[]>([]);
  const [historyPointer, setHistoryPointer] = useState(-1);

  // Active member for Live View/Preview rendering
  const [previewMemberId, setPreviewMemberId] = useState<string>('');
  const [printQueue, setPrintQueue] = useState<string[]>([]);

  // Modais de compartilhamento
  const [isSendEmailOpen, setIsSendEmailOpen] = useState(false);
  const [isSendPushOpen, setIsSendPushOpen] = useState(false);
  const [sharingBase64, setSharingBase64] = useState<string | null>(null);

  // Formulários de Compartilhamento
  const [emailTo, setEmailTo] = useState('');
  const [emailSubject, setEmailSubject] = useState('Sua Nova Credencial Digital');
  const [emailBody, setEmailBody] = useState('Olá! Em anexo está a sua credencial eclesiástica oficial gerada através do sistema.');
  const [pushTitle, setPushTitle] = useState('Sua Credencial Está Pronta!');
  const [pushBody, setPushBody] = useState('Acesse o portal de membros para conferir sua nova carteira digital oficial.');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [sendingPush, setSendingPush] = useState(false);

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Initialize history
  useEffect(() => {
    setHistory([{ bg: layout.bg, bgImage: layout.bgImage, fields: JSON.parse(JSON.stringify(layout.fields)) }]);
    setHistoryPointer(0);
  }, []);

  const saveHistoryState = (nextFields: FieldState[], nextBg = layout.bg, nextBgImage = layout.bgImage) => {
    const nextHist = history.slice(0, historyPointer + 1);
    nextHist.push({ bg: nextBg, bgImage: nextBgImage, fields: JSON.parse(JSON.stringify(nextFields)) });
    if (nextHist.length > 20) nextHist.shift();
    setHistory(nextHist);
    setHistoryPointer(nextHist.length - 1);
  };

  const undo = () => {
    if (historyPointer > 0) {
      const prev = history[historyPointer - 1];
      setLayout({ bg: prev.bg, bgImage: prev.bgImage, fields: JSON.parse(JSON.stringify(prev.fields)) });
      setHistoryPointer(historyPointer - 1);
      setSelectedFieldId(null);
      addToast("Ação desfeita", "info");
    }
  };

  const redo = () => {
    if (historyPointer < history.length - 1) {
      const next = history[historyPointer + 1];
      setLayout({ bg: next.bg, bgImage: next.bgImage, fields: JSON.parse(JSON.stringify(next.fields)) });
      setHistoryPointer(historyPointer + 1);
      setSelectedFieldId(null);
      addToast("Ação refeita", "info");
    }
  };

  // Switch size/aspect and autofit
  const handleOrientationChange = (orient: 'horizontal' | 'vertical') => {
    setOrientation(orient);
    addToast(`Orientação alterada para ${orient === 'horizontal' ? 'Paisagem' : 'Retrato'}`, "info");
  };

  // Get active preview member object
  const activeMemberObj = useMemo(() => {
    const list = db.membros || [];
    if (previewMemberId) {
      return list.find((m: any) => m.id === previewMemberId) || null;
    }
    return list[0] || null;
  }, [db.membros, previewMemberId]);

  // Helper replacing dynamic tags
  const renderDynamicText = (field: FieldState) => {
    let base = field.content || '';
    if (field.id === 'nome') base = '{{NOME}}';
    if (field.id === 'cargo') base = '{{CARGO}}';
    if (field.id === 'cpf') base = '{{CPF}}';
    if (field.id === 'registro') base = '{{REGISTRO}}';
    if (field.id === 'igreja') base = '{{IGREJA}}';

    if (!activeMemberObj) {
      return base
        .replace(/\{\{NOME\}\}/g, 'NOME DO MEMBRO')
        .replace(/\{\{CARGO\}\}/g, 'PRESÍBTERO / COOPERADOR')
        .replace(/\{\{IGREJA\}\}/g, db.igreja?.nome || 'ASSEMBLEIA DE DEUS')
        .replace(/\{\{CPF\}\}/g, '000.000.000-00')
        .replace(/\{\{REGISTRO\}\}/g, 'REG-2026');
    }

    return base
      .replace(/\{\{NOME\}\}/g, activeMemberObj.nome || 'MEMBRO SEM NOME')
      .replace(/\{\{CARGO\}\}/g, activeMemberObj.cargo || 'MEMBRO')
      .replace(/\{\{IGREJA\}\}/g, db.igreja?.nome || 'ASSEMBLEIA DE DEUS')
      .replace(/\{\{CPF\}\}/g, activeMemberObj.cpf || '000.000.000-00')
      .replace(/\{\{REGISTRO\}\}/g, activeMemberObj.registro || activeMemberObj.id || 'N/A');
  };

  // Drag handles
  const handleMouseDown = (e: React.MouseEvent, id: string) => {
    const field = layout.fields.find(f => f.id === id);
    if (!field || field.locked) return;
    e.stopPropagation();
    setSelectedFieldId(id);
    setDraggingField(id);

    if (canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      const xPct = ((e.clientX - rect.left) / rect.width) * 100;
      const yPct = ((e.clientY - rect.top) / rect.height) * 100;
      setDragOffset({ x: xPct - field.x, y: yPct - field.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!draggingField || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    let newX = ((e.clientX - rect.left) / rect.width) * 100 - dragOffset.x;
    let newY = ((e.clientY - rect.top) / rect.height) * 100 - dragOffset.y;

    newX = Math.round(Math.max(0, Math.min(100, newX)));
    newY = Math.round(Math.max(0, Math.min(100, newY)));

    setLayout(prev => ({
      ...prev,
      fields: prev.fields.map(f => f.id === draggingField ? { ...f, x: newX, y: newY } : f)
    }));
  };

  const handleMouseUp = () => {
    if (draggingField) {
      setDraggingField(null);
      saveHistoryState(layout.fields);
    }
  };

  const updateFieldProperty = (id: string, prop: keyof FieldState, value: any) => {
    const nextFields = layout.fields.map(f => f.id === id ? { ...f, [prop]: value } : f);
    setLayout(prev => ({ ...prev, fields: nextFields }));
    saveHistoryState(nextFields);
  };

  const addField = (type: 'text' | 'shape' | 'sticker') => {
    const newId = `custom_${Date.now()}`;
    let newField: FieldState = {
      id: newId,
      type,
      label: type === 'text' ? 'Novo Texto' : type === 'shape' ? 'Nova Forma' : 'Símbolo Coroa',
      x: 50,
      y: 50,
      visible: true,
      color: '#ffffff',
      rotation: 0,
      opacity: 100,
      fontFamily: 'Inter',
      alignment: 'center'
    };

    if (type === 'text') {
      newField.content = 'TEXTO EDITÁVEL';
      newField.size = 14;
      newField.bold = true;
    } else if (type === 'shape') {
      newField.w = 20;
      newField.h = 10;
      newField.color = '#3b82f6';
      newField.content = 'rect'; // rect or circle
    } else if (type === 'sticker') {
      newField.content = '👑';
      newField.size = 36;
    }

    const nextFields = [...layout.fields, newField];
    setLayout(prev => ({ ...prev, fields: nextFields }));
    saveHistoryState(nextFields);
    setSelectedFieldId(newId);
    addToast("Elemento inserido à prancheta", "success");
  };

  const duplicateField = (id: string) => {
    const existing = layout.fields.find(f => f.id === id);
    if (existing) {
      const copy: FieldState = {
        ...JSON.parse(JSON.stringify(existing)),
        id: `dup_${Date.now()}`,
        x: Math.min(95, existing.x + 4),
        y: Math.min(95, existing.y + 4)
      };
      const nextFields = [...layout.fields, copy];
      setLayout(prev => ({ ...prev, fields: nextFields }));
      saveHistoryState(nextFields);
      setSelectedFieldId(copy.id);
      addToast("Camada clonada com sucesso!", "success");
    }
  };

  const deleteField = (id: string) => {
    if (['foto', 'nome', 'cargo', 'igreja', 'qr'].includes(id)) {
      return addToast("Este é um campo essencial do sistema e não pode ser deletado, apenas ocultado.", "warning");
    }
    const nextFields = layout.fields.filter(f => f.id !== id);
    setLayout(prev => ({ ...prev, fields: nextFields }));
    saveHistoryState(nextFields);
    setSelectedFieldId(null);
    addToast("Elemento removido", "info");
  };

  const reorderField = (id: string, direction: 'up' | 'down') => {
    const idx = layout.fields.findIndex(f => f.id === id);
    if (idx === -1) return;
    const targetIdx = direction === 'up' ? idx + 1 : idx - 1;
    if (targetIdx < 0 || targetIdx >= layout.fields.length) return;

    const nextFields = [...layout.fields];
    const prev = nextFields[idx];
    nextFields[idx] = nextFields[targetIdx];
    nextFields[targetIdx] = prev;

    setLayout(prevLayout => ({ ...prevLayout, fields: nextFields }));
    saveHistoryState(nextFields);
  };

  // Upload BG Action
  const handleBgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        const nextBgImg = reader.result as string;
        setLayout(prev => ({ ...prev, bgImage: nextBgImg }));
        saveHistoryState(layout.fields, layout.bg, nextBgImg);
        addToast("Fundo importado!", "success");
      };
      reader.readAsDataURL(file);
    }
  };

  // Clear BG Image
  const clearBgImage = () => {
    setLayout(prev => ({ ...prev, bgImage: null }));
    saveHistoryState(layout.fields, layout.bg, null);
    addToast("Fundo redefinido para cor sólida", "info");
  };

  // Save layout permanently to Firestore
  const handleSaveModel = async () => {
    try {
      if (dbFirestore && appId) {
        await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'settings', 'config'), { 
          carteirinha_custom: { ...layout, orientation, name: projectName }
        }, { merge: true });
        addToast("Modelo de credencial atualizado para toda a congregação!", "success");
      } else {
        localStorage.setItem('gipp_custom_carteirinha', JSON.stringify({ ...layout, orientation, name: projectName }));
        addToast("Salvo localmente (sem Firebase)", "info");
      }
    } catch (e) {
      console.error(e);
      addToast("Falha técnica ao gravar modelo.", "error");
    }
  };

  // Exporters high quality
  const generatePngURL = async (): Promise<string | null> => {
    if (!canvasRef.current) return null;
    const prevSelected = selectedFieldId;
    setSelectedFieldId(null);
    await new Promise(r => setTimeout(r, 200));

    try {
      const dataUrl = await toPng(canvasRef.current, {
        pixelRatio: 2.2,
        cacheBust: true,
        backgroundColor: layout.bg
      });
      setSelectedFieldId(prevSelected);
      return dataUrl;
    } catch (e) {
      console.error(e);
      setSelectedFieldId(prevSelected);
      return null;
    }
  };

  const saveToLocalFiles = async () => {
    addToast("Compilando imagem ultrarresolução...", "info");
    const url = await generatePngURL();
    if (url) {
      const link = document.createElement('a');
      link.download = `Credencial_${activeMemberObj?.nome || 'membro'}.png`;
      link.href = url;
      link.click();
      addToast("Download concluído com sucesso!", "success");
    }
  };

  const handleWhatsApp = async () => {
    addToast("Gerando arquivo para WhatsApp...", "info");
    const url = await generatePngURL();
    if (!url) return;

    // Disparar download da imagem
    const link = document.createElement('a');
    link.download = `Credencial_${activeMemberObj?.nome || 'membro'}.png`;
    link.href = url;
    link.click();

    const text = `Prezado(a) *${activeMemberObj?.nome || 'Membro'}*, segue anexa a sua nova *Credencial de Identidade Eclesiástica Digital* gerada no portal da nossa amada igreja. Favor salvar em seu aparelho!`;
    copyToClipboard(text);

    setTimeout(() => {
      window.open(`https://web.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
      addToast("Texto copiado! Selecione o contato na aba do WhatsApp aberta.", "success");
    }, 1200);
  };

  const openEmailModal = async () => {
    addToast("Renderizando credencial para anexo...", "info");
    const base64 = await generatePngURL();
    if (base64) {
      setSharingBase64(base64);
      setEmailTo(activeMemberObj?.email || '');
      setIsSendEmailOpen(true);
    }
  };

  const sendEmailReal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailTo) return addToast("Preencha o e-mail de destino", "warning");
    setSendingEmail(true);

    try {
      const emailDoc = {
        appId: appId || 'system',
        to: emailTo,
        toName: activeMemberObj?.nome || 'Integrante',
        subject: emailSubject,
        body: `${emailBody}\n\n[Credencial Eclesiástica Gerada Online]`,
        imageUrl: sharingBase64?.substring(0, 150000), // optimized base64
        sentAt: new Date().toISOString()
      };

      if (dbFirestore && appId) {
        await addDoc(collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'emails'), emailDoc);
        addToast("E-mail com credencial disparado e gravado!", "success");
        setIsSendEmailOpen(false);
      }
    } catch (e) {
      console.error(e);
      addToast("Falha no envio de email", "error");
    } finally {
      setSendingEmail(false);
    }
  };

  const openPushModal = () => {
    setPushTitle(`Sua Credencial de ${activeMemberObj?.cargo || 'Membro'} Está Pronta!`);
    setIsSendPushOpen(true);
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
        createdAt: new Date().toISOString()
      };

      if (dbFirestore && appId) {
        await addDoc(collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'notificacoes'), pushDoc);
        addToast("Aviso por push enviado com sucesso no portal!", "success");
        setIsSendPushOpen(false);
      }
    } catch (e) {
      console.error(e);
      addToast("Erro e falha de banco", "error");
    } finally {
      setSendingPush(false);
    }
  };

  // Print queue selection helper
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setPrintQueue((db.membros || []).map((m: any) => m.id));
    } else {
      setPrintQueue([]);
    }
  };

  const handleToggleQueue = (id: string) => {
    setPrintQueue(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  // Print sheets
  const triggerBatchPrint = () => {
    if (printQueue.length === 0) return addToast("Selecione ao menos um membro para imprimir.", "warning");
    addToast("Abrindo prancha de impressão comercial...", "info");

    const queueMembers = (db.membros || []).filter((m: any) => printQueue.includes(m.id));

    // Prepare full data payload matching mode `carteirinha_custom`
    const payload = {
      igreja: {
        ...db.igreja,
        carteirinha_custom: {
          ...layout,
          orientation
        }
      },
      membros: queueMembers
    };

    setPrintData(payload);
    setPrintMode('carteirinha_custom');
    setPreviewOpen(true);
  };

  // Filter members on print table
  const filteredMembersList = useMemo(() => {
    const list = db.membros || [];
    if (!searchQuery.trim()) return list;
    return list.filter((m: any) => 
      (m.nome || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
      (m.cargo || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.cpf || '').includes(searchQuery)
    );
  }, [db.membros, searchQuery]);

  const activeField = layout.fields.find(f => f.id === selectedFieldId);
  const isDark = themeMode === 'dark';

  return (
    <div className={`flex flex-col border ${isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'} overflow-hidden relative transition-colors duration-200 ${isFullScreen ? 'fixed inset-0 z-[120] h-screen w-screen rounded-none border-0' : 'h-[85vh] min-h-[650px] rounded-2xl shadow-sm'}`}>
      
      {/* 1. TOP CONTROL HEADER BAR */}
      <div className={`min-h-16 py-2.5 border-b ${isDark ? 'border-slate-800 bg-slate-950' : 'border-slate-200 bg-white'} flex flex-wrap items-center justify-between gap-3 px-4 md:px-5 shrink-0 z-30`}>
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-xs shrink-0">
            <IdCard size={20} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                className={`bg-transparent font-bold ${isDark ? 'text-white' : 'text-slate-900'} text-sm border-b border-transparent focus:border-indigo-500 outline-none w-44 sm:w-60 truncate`}
                placeholder="Nome do Modelo..."
              />
              <button
                type="button"
                onClick={handleSaveModel}
                className={`px-2.5 py-1 rounded-lg border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isDark
                    ? 'text-emerald-400 hover:bg-emerald-950/60 bg-emerald-950/40 border-emerald-800/60'
                    : 'text-emerald-700 hover:bg-emerald-100 bg-emerald-50 border-emerald-200'
                }`}
                title="Salvar Modelo no Sistema"
              >
                <Save size={13} />
                <span>Salvar</span>
              </button>
            </div>
            <p className={`text-[11px] font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Estúdio de Credenciais GIPP
            </p>
          </div>
        </div>

        {/* UNDO / REDO / ZOOM */}
        <div className="hidden md:flex items-center gap-2">
          <button
            type="button"
            onClick={undo}
            disabled={historyPointer <= 0}
            className={`p-2 rounded-lg transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
              isDark ? 'text-slate-400 hover:bg-slate-800 hover:text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
            title="Desfazer"
          >
            <RotateCcw size={16} />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={historyPointer >= history.length - 1}
            className={`p-2 rounded-lg transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
              isDark ? 'text-slate-400 hover:bg-slate-800 hover:text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
            title="Refazer"
          >
            <RotateCw size={16} />
          </button>

          <div className={`h-5 w-px mx-1 ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}></div>

          <div className={`flex items-center gap-1.5 ${isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-700'} px-2.5 py-1.5 rounded-xl border text-xs font-semibold font-mono tabular-nums`}>
            <button type="button" onClick={() => setZoom(Math.max(0.2, zoom - 0.05))} className="hover:text-indigo-500 cursor-pointer p-0.5"><Minus size={13} /></button>
            <span className="w-11 text-center text-[11px]">{(zoom * 100).toFixed(0)}%</span>
            <button type="button" onClick={() => setZoom(Math.min(1.6, zoom + 0.05))} className="hover:text-indigo-500 cursor-pointer p-0.5"><Plus size={13} /></button>
          </div>
        </div>

        {/* GENERAL ACTIONS BAR */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setThemeMode(isDark ? 'light' : 'dark')}
            className={`p-2.5 rounded-xl transition-colors border cursor-pointer ${
              isDark
                ? 'bg-slate-900 hover:bg-slate-800 text-amber-400 border-slate-800'
                : 'bg-slate-100 hover:bg-slate-200 text-amber-600 border-slate-200'
            }`}
            title={isDark ? "Mudar estúdio para modo claro" : "Mudar estúdio para modo escuro"}
          >
            {isDark ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          <button
            type="button"
            onClick={() => setIsFullScreen(!isFullScreen)}
            className={`p-2.5 rounded-xl transition-colors border cursor-pointer ${
              isDark
                ? 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-indigo-400'
                : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-indigo-600'
            }`}
            title={isFullScreen ? "Sair da Tela Cheia" : "Tela Cheia"}
          >
            {isFullScreen ? <Minimize size={16} /> : <Maximize size={16} />}
          </button>

          <div className={`flex ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-100 border-slate-200'} p-1 rounded-xl border`}>
            <button
              type="button"
              onClick={() => setActiveTab('editor')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === 'editor'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : isDark ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Design
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('batch_print')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap tabular-nums transition-colors cursor-pointer ${
                activeTab === 'batch_print'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : isDark ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Fila Impressão ({printQueue.length})
            </button>
          </div>
        </div>
      </div>

      {/* 2. WORKSPACE CONSOLE */}
      <div className="flex-1 flex overflow-hidden">

        {/* TAB 1: DESIGNER WORKSPACE */}
        {activeTab === 'editor' && (
          <>
            {/* LEFT BAR: CONTROLS & LAYERS */}
            <div className={`w-72 ${isDark ? 'bg-slate-950 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700'} border-r flex flex-col shrink-0 overflow-y-auto custom-scrollbar`}>
              <div className={`px-4 py-3 border-b ${isDark ? 'border-slate-800 bg-slate-900/50' : 'border-slate-200 bg-slate-50'} flex items-center justify-between`}>
                <span className={`text-xs font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Elementos & Fundo</span>
                <Sliders size={14} className="text-indigo-500" />
              </div>

              <div className="p-4 space-y-5">
                {/* PREVIEW MEMBER SELECT */}
                <div>
                  <FormSelect
                    id="preview_member"
                    label="Visualizar Dados De:"
                    value={previewMemberId}
                    onChange={(val) => {
                      setPreviewMemberId(val);
                      addToast("Dados do membro aplicados no canvas!", "info");
                    }}
                    options={[
                      { value: '', label: 'Membro Demonstrativo' },
                      ...(db.membros || []).map((m: any) => ({ value: m.id, label: `${m.nome} (${m.cargo || 'Membro'})` }))
                    ]}
                  />
                </div>

                {/* TEMPLATE QUICK ACTIONS */}
                <div>
                  <label className={`text-xs font-semibold block mb-2 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    Modelos Rápidos GIPP
                  </label>
                  <div className="space-y-1.5">
                    {PRESET_TEMPLATES_DYNAMIC.map(p => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setLayout({
                            bg: p.bgColor,
                            bgImage: p.bgImage,
                            fields: p.fields as FieldState[]
                          });
                          setOrientation(p.orientation as 'horizontal' | 'vertical');
                          setSelectedFieldId(null);
                          saveHistoryState(p.fields as FieldState[], p.bgColor, p.bgImage);
                          addToast(`Carregado: ${p.name}`, "success");
                        }}
                        className={`w-full text-left p-2.5 rounded-xl border transition-colors flex items-center gap-2 cursor-pointer ${
                          isDark
                            ? 'border-slate-800 bg-slate-900 hover:bg-slate-800 hover:border-indigo-500 text-slate-200'
                            : 'border-slate-200 bg-slate-50 hover:bg-indigo-50/60 hover:border-indigo-400 text-slate-800'
                        }`}
                      >
                        <Crown size={14} className="text-indigo-500 shrink-0" />
                        <span className="text-xs font-medium truncate">{p.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* ORIENTATION PICKER */}
                <div>
                  <label className={`text-xs font-semibold block mb-2 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    Formato / Proporção
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleOrientationChange('horizontal')}
                      className={`p-2.5 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                        orientation === 'horizontal'
                          ? isDark
                            ? 'bg-indigo-950/60 border-indigo-500 text-indigo-300'
                            : 'bg-indigo-50 border-indigo-500 text-indigo-700'
                          : isDark
                            ? 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <MonitorPlay size={16} /> Horizontal
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOrientationChange('vertical')}
                      className={`p-2.5 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                        orientation === 'vertical'
                          ? isDark
                            ? 'bg-indigo-950/60 border-indigo-500 text-indigo-300'
                            : 'bg-indigo-50 border-indigo-500 text-indigo-700'
                          : isDark
                            ? 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <Smartphone size={16} /> Retrato
                    </button>
                  </div>
                </div>

                {/* CANVAS BACKGROUND */}
                <div>
                  <label className={`text-xs font-semibold block mb-2 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    Fundo Personalizado
                  </label>
                  <div className="space-y-2">
                    <label className={`w-full flex items-center justify-center gap-2 border rounded-xl py-2.5 cursor-pointer text-xs font-semibold transition-colors ${
                      isDark
                        ? 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-indigo-400'
                        : 'bg-slate-50 hover:bg-indigo-50 border-slate-200 text-indigo-600'
                    }`}>
                      <ImageIcon size={14} /> Carregar Background
                      <input type="file" className="hidden" accept="image/*" onChange={handleBgUpload} />
                    </label>
                    {layout.bgImage && (
                      <button
                        type="button"
                        onClick={clearBgImage}
                        className={`w-full text-[11px] font-semibold py-1.5 border border-dashed rounded-lg transition-colors cursor-pointer ${
                          isDark
                            ? 'text-rose-400 border-rose-900 bg-rose-950/30 hover:bg-rose-950/50'
                            : 'text-rose-600 border-rose-300 bg-rose-50 hover:bg-rose-100'
                        }`}
                      >
                        Limpar imagem de fundo
                      </button>
                    )}
                    <div className="grid grid-cols-4 gap-1.5 pt-1">
                      {PRESET_COLORS.map(c => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => {
                            setLayout(prev => ({ ...prev, bg: c }));
                            saveHistoryState(layout.fields, c, layout.bgImage);
                          }}
                          className={`h-6 rounded-md border shadow-inner cursor-pointer ${layout.bg === c ? 'ring-2 ring-indigo-500 border-white' : isDark ? 'border-white/15' : 'border-slate-300'}`}
                          style={{ backgroundColor: c }}
                          title={c}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* ADD NEW ELEMENTS BAR */}
                <div className={`pt-4 border-t ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                  <label className={`text-xs font-semibold block mb-2.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    Adicionar na Prancheta
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => addField('text')}
                      className={`p-2 border rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        isDark
                          ? 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-200'
                          : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                      }`}
                    >
                      <TypeIcon size={14} /> Texto
                    </button>
                    <button
                      type="button"
                      onClick={() => addField('shape')}
                      className={`p-2 border rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        isDark
                          ? 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-200'
                          : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                      }`}
                    >
                      <Shapes size={14} /> Retângulo
                    </button>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 mt-2">
                    {STICKERS.map(s => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          const newId = `stk_${Date.now()}`;
                          const fields = [...layout.fields, {
                            id: newId, type: 'sticker', label: s.label, x: 50, y: 50, visible: true, size: 36, color: '#f59e0b', content: s.icon, rotation: 0
                          } as FieldState];
                          setLayout(p => ({ ...p, fields }));
                          saveHistoryState(fields);
                          setSelectedFieldId(newId);
                        }}
                        className={`p-1.5 border rounded-lg text-sm transition-colors cursor-pointer ${
                          isDark
                            ? 'bg-slate-900 hover:bg-slate-800 border-slate-800'
                            : 'bg-slate-50 hover:bg-slate-100 border-slate-200'
                        }`}
                        title={s.label}
                      >
                        {s.icon}
                      </button>
                    ))}
                  </div>
                </div>

                {/* LAYERS MANAGER */}
                <div className={`pt-4 border-t ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                  <label className={`text-xs font-semibold block mb-2.5 tabular-nums ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    Camadas de Elementos ({layout.fields.length})
                  </label>
                  <div className={`space-y-1 p-1.5 rounded-xl border ${isDark ? 'bg-slate-900/60 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                    {layout.fields.map((f, i) => (
                      <div
                        key={f.id}
                        onClick={() => setSelectedFieldId(f.id)}
                        className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors ${
                          selectedFieldId === f.id
                            ? isDark
                              ? 'bg-indigo-950/70 text-indigo-300 font-semibold border border-indigo-800/60'
                              : 'bg-indigo-50 text-indigo-700 font-semibold border border-indigo-200'
                            : isDark
                              ? 'hover:bg-slate-800/60 text-slate-400 border border-transparent'
                              : 'hover:bg-slate-100 text-slate-600 border border-transparent'
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate">
                          <span className={`text-[10px] font-mono tabular-nums ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>#{i + 1}</span>
                          <span className="text-xs truncate">{f.label}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); updateFieldProperty(f.id, 'visible', !f.visible); }}
                            className={`p-1 rounded cursor-pointer ${isDark ? 'hover:bg-slate-700' : 'hover:bg-slate-200'}`}
                            title={f.visible ? 'Ocultar camada' : 'Exibir camada'}
                          >
                            {f.visible ? <Eye size={12} /> : <EyeOff size={12} />}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* MAIN CANVAS AREA */}
            <div ref={containerRef} className={`flex-1 ${isDark ? 'bg-slate-950' : 'bg-slate-200/70'} p-6 flex flex-col items-center justify-center overflow-auto relative select-none`}>

              <div className={`absolute top-4 left-5 text-xs font-medium flex items-center gap-2 z-10 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                <Sparkles size={13} className="text-indigo-500" />
                <span>Prévia: <strong className={isDark ? 'text-slate-200' : 'text-slate-800'}>{activeMemberObj ? activeMemberObj.nome : 'Demonstração'}</strong></span>
              </div>

              {/* FLOATING QUICK EXPORT CONTROLS */}
              <div className={`absolute top-3.5 right-5 ${isDark ? 'bg-slate-900/95 border-slate-800' : 'bg-white/95 border-slate-200'} border p-1 rounded-xl flex items-center gap-1 shadow-md z-20`}>
                <button
                  type="button"
                  onClick={saveToLocalFiles}
                  className={`px-3 py-1.5 ${isDark ? 'hover:bg-slate-800 text-sky-400' : 'hover:bg-slate-100 text-sky-600'} rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap`}
                >
                  <Download size={14} /> Baixar PNG
                </button>
                <button
                  type="button"
                  onClick={handleWhatsApp}
                  className={`px-3 py-1.5 ${isDark ? 'hover:bg-slate-800 text-emerald-400' : 'hover:bg-slate-100 text-emerald-600'} rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap`}
                >
                  <Phone size={14} /> Enviar Whats
                </button>
                <button
                  type="button"
                  onClick={openEmailModal}
                  className={`px-3 py-1.5 ${isDark ? 'hover:bg-slate-800 text-pink-400' : 'hover:bg-slate-100 text-pink-600'} rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap`}
                >
                  <Mail size={14} /> Email
                </button>
                <button
                  type="button"
                  onClick={openPushModal}
                  className={`px-3 py-1.5 ${isDark ? 'hover:bg-slate-800 text-amber-400' : 'hover:bg-slate-100 text-amber-600'} rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap`}
                >
                  <Bell size={14} /> Push Portal
                </button>
              </div>

              {/* CANVAS GRAPHICS ENGINE (Preservado integralmente para fidelidade WYSIWYG e impressão) */}
              <div
                ref={canvasRef}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                className="shadow-[0_25px_60px_-15px_rgba(0,0,0,0.6)] relative overflow-hidden transition-shadow duration-300 ring-1 ring-slate-800"
                style={{
                  width: orientation === 'horizontal' ? '856px' : '540px',
                  height: orientation === 'horizontal' ? '540px' : '856px',
                  transform: `scale(${zoom})`,
                  transformOrigin: 'center center',
                  backgroundColor: layout.bg,
                  backgroundImage: layout.bgImage ? `url(${layout.bgImage})` : 'none',
                  backgroundSize: 'cover',
                  backgroundPosition: 'center center'
                }}
              >
                {layout.fields.map(f => {
                  if (!f.visible) return null;
                  const isSelected = selectedFieldId === f.id;

                  // Text layers
                  if (f.type === 'text') {
                    const textContent = renderDynamicText(f);
                    return (
                      <div
                        key={f.id}
                        onMouseDown={(e) => handleMouseDown(e, f.id)}
                        className={`absolute select-none whitespace-nowrap cursor-move ${isSelected ? 'ring-2 ring-indigo-500 bg-white/5 backdrop-blur-sm px-1 rounded' : ''}`}
                        style={{
                          left: `${f.x}%`,
                          top: `${f.y}%`,
                          color: f.color || '#ffffff',
                          fontSize: `${f.size ? f.size * 2 : 24}px`,
                          fontWeight: f.bold ? 'bold' : 'normal',
                          fontStyle: f.italic ? 'italic' : 'normal',
                          transform: f.alignment === 'center' ? 'translate(-50%, -50%)' : f.alignment === 'right' ? 'translate(-100%, -50%)' : 'translate(0, -50%)',
                          fontFamily: f.fontFamily || 'sans-serif'
                        }}
                      >
                        {textContent}
                      </div>
                    );
                  }

                  // Emblemas / Stickers
                  if (f.type === 'sticker') {
                    return (
                      <div
                        key={f.id}
                        onMouseDown={(e) => handleMouseDown(e, f.id)}
                        className={`absolute select-none cursor-move flex items-center justify-center ${isSelected ? 'ring-2 ring-indigo-500' : ''}`}
                        style={{
                          left: `${f.x}%`,
                          top: `${f.y}%`,
                          color: f.color,
                          fontSize: `${f.size ? f.size * 2 : 50}px`,
                          transform: 'translate(-50%, -50%)'
                        }}
                      >
                        {f.content}
                      </div>
                    );
                  }

                  // Shapes / Retas
                  if (f.type === 'shape') {
                    return (
                      <div
                        key={f.id}
                        onMouseDown={(e) => handleMouseDown(e, f.id)}
                        className={`absolute cursor-move ${isSelected ? 'ring-2 ring-indigo-500' : ''}`}
                        style={{
                          left: `${f.x}%`,
                          top: `${f.y}%`,
                          width: `${f.w ? f.w * 10 : 100}px`,
                          height: `${f.h ? f.h * 10 : 40}px`,
                          backgroundColor: f.color,
                          borderRadius: f.content === 'circle' ? '50%' : '8px',
                          transform: 'translate(-50%, -50%)'
                        }}
                      />
                    );
                  }

                  // Profile Picture
                  if (f.type === 'image') {
                    return (
                      <div
                        key={f.id}
                        onMouseDown={(e) => handleMouseDown(e, f.id)}
                        className={`absolute bg-slate-800 border-4 border-slate-700 overflow-hidden flex flex-col items-center justify-center cursor-move shadow-md ${isSelected ? 'ring-4 ring-indigo-500' : ''}`}
                        style={{
                          left: `${f.x}%`,
                          top: `${f.y}%`,
                          width: `${f.w ? f.w * 10 : 150}px`,
                          height: `${f.h ? f.h * 10 : 190}px`,
                          transform: 'translate(-50%, -50%)'
                        }}
                      >
                        {activeMemberObj?.foto || activeMemberObj?.foto_url ? (
                          <img src={activeMemberObj.foto || activeMemberObj.foto_url} alt="Foto" className="w-full h-full object-cover" />
                        ) : (
                          <div className="flex flex-col items-center text-slate-500">
                            <User size={36} />
                            <span className="text-[9px] font-black tracking-widest mt-1">FOTO</span>
                          </div>
                        )}
                      </div>
                    );
                  }

                  // Secure QRCode
                  if (f.type === 'qr') {
                    return (
                      <div
                        key={f.id}
                        onMouseDown={(e) => handleMouseDown(e, f.id)}
                        className={`absolute bg-white p-2 rounded-xl flex items-center justify-center cursor-move shadow-lg border border-slate-100 ${isSelected ? 'ring-4 ring-indigo-500' : ''}`}
                        style={{
                          left: `${f.x}%`,
                          top: `${f.y}%`,
                          width: `${f.w ? f.w * 10 : 100}px`,
                          height: `${f.h ? f.h * 10 : 100}px`,
                          transform: 'translate(-50%, -50%)'
                        }}
                      >
                        <QrCode size={52} className="text-slate-900" />
                      </div>
                    );
                  }

                  return null;
                })}
              </div>

              {/* FLOATING ELEMENT PROPERTIES EDITOR */}
              {activeField && (
                <div className={`absolute bottom-4 left-4 right-4 border p-3.5 rounded-2xl flex flex-wrap items-center justify-between gap-3 shadow-xl z-20 ${
                  isDark ? 'bg-slate-950/95 border-slate-800 text-slate-200' : 'bg-white/95 border-slate-200 text-slate-800'
                }`}>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-bold text-indigo-600 dark:text-indigo-400">{activeField.label}</span>
                    <span aria-hidden="true" className="text-slate-400">·</span>
                    <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>Mover ou formatar</span>
                  </div>

                  <div className="flex items-center gap-2.5 flex-wrap">
                    {activeField.type === 'text' && (
                      <>
                        {/* Font family */}
                        <select
                          value={activeField.fontFamily || 'Outfit'}
                          onChange={(e) => updateFieldProperty(activeField.id, 'fontFamily', e.target.value)}
                          className={`border rounded-lg text-xs font-medium py-1.5 px-2.5 focus:outline-none cursor-pointer ${
                            isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'
                          }`}
                        >
                          <option value="Inter">Inter</option>
                          <option value="Outfit">Outfit Sharp</option>
                          <option value="Plus Jakarta Sans">Jakarta Tech</option>
                          <option value="Cinzel">Cinzel Regal</option>
                          <option value="JetBrains Mono">JetBrains Mono</option>
                        </select>

                        {/* Font Size slider */}
                        <div className={`flex items-center gap-2 border rounded-lg py-1 px-2.5 ${
                          isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'
                        }`}>
                          <span className="text-[11px] font-medium text-slate-500">Tam:</span>
                          <input
                            type="range" min="8" max="44"
                            value={activeField.size || 14}
                            onChange={(e) => updateFieldProperty(activeField.id, 'size', parseInt(e.target.value))}
                            className="w-20 accent-indigo-600 cursor-pointer"
                          />
                          <span className="text-[11px] font-mono tabular-nums text-slate-500 w-5">{activeField.size || 14}</span>
                        </div>

                        {/* Bold / Italic triggers */}
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => updateFieldProperty(activeField.id, 'bold', !activeField.bold)}
                            className={`px-2.5 py-1.5 rounded-lg font-bold text-xs border cursor-pointer transition-colors ${
                              activeField.bold
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'
                            }`}
                          >
                            B
                          </button>
                          <button
                            type="button"
                            onClick={() => updateFieldProperty(activeField.id, 'italic', !activeField.italic)}
                            className={`px-2.5 py-1.5 rounded-lg italic text-xs border cursor-pointer transition-colors ${
                              activeField.italic
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'
                            }`}
                          >
                            I
                          </button>
                        </div>

                        {/* Alignments */}
                        <div className={`flex p-0.5 rounded-lg border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                          <button type="button" onClick={() => updateFieldProperty(activeField.id, 'alignment', 'left')} className={`p-1.5 rounded-md cursor-pointer ${activeField.alignment === 'left' ? 'bg-indigo-600 text-white' : 'text-slate-500'}`}><AlignLeft size={14} /></button>
                          <button type="button" onClick={() => updateFieldProperty(activeField.id, 'alignment', 'center')} className={`p-1.5 rounded-md cursor-pointer ${activeField.alignment === 'center' ? 'bg-indigo-600 text-white' : 'text-slate-500'}`}><AlignCenter size={14} /></button>
                          <button type="button" onClick={() => updateFieldProperty(activeField.id, 'alignment', 'right')} className={`p-1.5 rounded-md cursor-pointer ${activeField.alignment === 'right' ? 'bg-indigo-600 text-white' : 'text-slate-500'}`}><AlignRight size={14} /></button>
                        </div>
                      </>
                    )}

                    {/* Width & Height for shapes & qr & images */}
                    {['shape', 'image', 'qr'].includes(activeField.type) && (
                      <div className={`flex items-center gap-2.5 border rounded-lg py-1 px-2.5 ${
                        isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'
                      }`}>
                        <span className="text-[11px] font-medium text-slate-500">Dimensões:</span>
                        <input
                          type="range" min="4" max="50"
                          value={activeField.w || 15}
                          onChange={(e) => {
                            const val = parseInt(e.target.value);
                            updateFieldProperty(activeField.id, 'w', val);
                            if (activeField.type === 'qr') updateFieldProperty(activeField.id, 'h', val);
                          }}
                          className="w-28 accent-indigo-600 cursor-pointer"
                        />
                      </div>
                    )}

                    {/* Shapes toggle circle vs rect */}
                    {activeField.type === 'shape' && (
                      <select
                        value={activeField.content || 'rect'}
                        onChange={(e) => updateFieldProperty(activeField.id, 'content', e.target.value)}
                        className={`border rounded-lg text-xs py-1.5 px-2.5 focus:outline-none cursor-pointer ${
                          isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'
                        }`}
                      >
                        <option value="rect">Formato Retângulo</option>
                        <option value="circle">Formato Círculo</option>
                      </select>
                    )}

                    {/* Element fill Color Picker */}
                    {['text', 'shape', 'sticker'].includes(activeField.type) && (
                      <div className={`flex items-center gap-1.5 border rounded-lg py-1 px-2 ${
                        isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'
                      }`}>
                        <span className="text-[11px] font-medium text-slate-500">Cor:</span>
                        <input
                          type="color"
                          value={activeField.color || '#ffffff'}
                          onChange={(e) => updateFieldProperty(activeField.id, 'color', e.target.value)}
                          className="h-6 w-8 rounded cursor-pointer border-0 bg-transparent p-0"
                        />
                      </div>
                    )}

                    {/* Operations duplicate, delete */}
                    <div className={`flex items-center gap-0.5 p-0.5 rounded-lg border ${
                      isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'
                    }`}>
                      <button type="button" onClick={() => reorderField(activeField.id, 'up')} className={`p-1.5 rounded-md cursor-pointer ${isDark ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200'}`} title="Subir camada"><ArrowUp size={14} /></button>
                      <button type="button" onClick={() => reorderField(activeField.id, 'down')} className={`p-1.5 rounded-md cursor-pointer ${isDark ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200'}`} title="Descer camada"><ArrowDown size={14} /></button>
                      <button type="button" onClick={() => duplicateField(activeField.id)} className={`p-1.5 rounded-md cursor-pointer ${isDark ? 'text-slate-400 hover:bg-slate-800 hover:text-emerald-400' : 'text-slate-500 hover:bg-emerald-50 hover:text-emerald-600'}`} title="Duplicar"><Copy size={14} /></button>
                      <button type="button" onClick={() => deleteField(activeField.id)} className={`p-1.5 rounded-md cursor-pointer ${isDark ? 'text-slate-400 hover:bg-slate-800 hover:text-rose-400' : 'text-slate-500 hover:bg-rose-50 hover:text-rose-600'}`} title="Excluir"><Trash size={14} /></button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* TAB 2: BATCH PRINT MANAGER */}
        {activeTab === 'batch_print' && (
          <div className={`flex-1 p-5 flex flex-col md:flex-row gap-5 overflow-hidden ${isDark ? 'bg-slate-950 text-slate-200' : 'bg-slate-50 text-slate-800'}`}>
            {/* Control Sidebar for Print Queue */}
            <div className={`w-full md:w-80 border rounded-2xl p-5 flex flex-col gap-5 shrink-0 ${
              isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
            }`}>
              <div>
                <h3 className={`font-bold text-base mb-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  Painel de Impressão
                </h3>
                <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Gerencie a fila de impressão e emita múltiplas credenciais simultaneamente pelo Motor de Impressão do GIPP.
                </p>
              </div>

              <div className={`p-4 border rounded-xl flex flex-col gap-3 ${
                isDark ? 'bg-slate-950 border-emerald-900/50' : 'bg-emerald-50/50 border-emerald-200/80'
              }`}>
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Membros selecionados</span>
                  <span className={`text-sm font-bold tabular-nums ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>
                    {printQueue.length} membros
                  </span>
                </div>
                <Button
                  onClick={triggerBatchPrint}
                  variant="success"
                  disabled={printQueue.length === 0}
                  className="w-full py-3 shadow-xs flex items-center justify-center gap-2 font-semibold text-xs cursor-pointer"
                >
                  <Printer size={16} /> Imprimir Fila Comercial
                </Button>
              </div>

              {/* Info text */}
              <div className={`text-xs space-y-2.5 border-t pt-4 leading-relaxed ${
                isDark ? 'text-slate-400 border-slate-800' : 'text-slate-500 border-slate-200'
              }`}>
                <p><strong>Dica de impressão GIPP:</strong> Configure o papel como A4, defina margens como Nenhuma ou Mínima e desative cabeçalho e rodapé do navegador.</p>
                <p>O layout atual gera 4 credenciais padrão por folha sulfite ou papel fotográfico de alta densidade.</p>
              </div>
            </div>

            {/* Members Selector list */}
            <div className={`flex-1 border rounded-2xl p-5 flex flex-col overflow-hidden ${
              isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
            }`}>
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mb-4">
                <div className="relative w-full sm:w-72">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400"><Search size={14} /></span>
                  <input
                    type="text"
                    placeholder="Filtrar por nome, cargo ou CPF..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className={`w-full border rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-indigo-500 ${
                      isDark
                        ? 'bg-slate-950 border-slate-800 text-white placeholder:text-slate-500'
                        : 'bg-slate-50 border-slate-200 text-slate-800 placeholder:text-slate-400'
                    }`}
                  />
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleSelectAll(true)}
                    className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                      isDark
                        ? 'text-indigo-300 bg-indigo-950/50 hover:bg-indigo-950/80 border-indigo-800/60'
                        : 'text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border-indigo-200'
                    }`}
                  >
                    Selecionar todos ({db.membros?.length || 0})
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectAll(false)}
                    className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                      isDark
                        ? 'text-slate-300 bg-slate-950 hover:bg-slate-800 border-slate-800'
                        : 'text-slate-600 bg-slate-50 hover:bg-slate-100 border-slate-200'
                    }`}
                  >
                    Limpar fila
                  </button>
                </div>
              </div>

              {/* Members Grid/List */}
              <div className={`flex-1 overflow-y-auto custom-scrollbar border rounded-xl p-2 space-y-1 ${
                isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50/70'
              }`}>
                {filteredMembersList.map((m: any) => {
                  const isQueued = printQueue.includes(m.id);
                  return (
                    <div
                      key={m.id}
                      onClick={() => handleToggleQueue(m.id)}
                      className={`flex items-center justify-between p-2.5 rounded-xl border transition-colors cursor-pointer ${
                        isQueued
                          ? isDark
                            ? 'bg-indigo-950/50 border-indigo-500 text-indigo-200'
                            : 'bg-indigo-50 border-indigo-400 text-indigo-900'
                          : isDark
                            ? 'bg-slate-900 border-transparent hover:bg-slate-800 text-slate-300'
                            : 'bg-white border-transparent hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                          isQueued
                            ? 'bg-indigo-600 border-indigo-600 text-white'
                            : isDark ? 'border-slate-700 bg-slate-950' : 'border-slate-300 bg-white'
                        }`}>
                          {isQueued && <Check size={10} className="stroke-[3]" />}
                        </div>
                        <div className={`w-8 h-8 rounded-full overflow-hidden border shrink-0 flex items-center justify-center ${
                          isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-100 border-slate-200'
                        }`}>
                          {m.foto || m.foto_url ? (
                            <img src={m.foto || m.foto_url} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <User size={15} className="text-slate-400" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <span className={`block font-semibold text-xs truncate ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                            {m.nome}
                          </span>
                          <span className={`block text-[11px] truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                            {m.cargo || 'Membro'}
                          </span>
                        </div>
                      </div>

                      <div className={`text-right text-[11px] font-mono tabular-nums shrink-0 pl-3 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        <span>CPF: {m.cpf || 'Não cadastrado'}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* --- MODAIS DE COMPARTILHAMENTO --- */}
      {isSendEmailOpen && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-entrance">
          <form onSubmit={sendEmailReal} className={`border rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl ${
            isDark ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-slate-200 text-slate-800'
          }`}>
            <div className={`px-5 py-4 border-b flex items-center justify-between ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
              <span className={`text-sm font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                Disparar Email com Credencial
              </span>
              <button
                type="button"
                onClick={() => setIsSendEmailOpen(false)}
                className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold cursor-pointer ${
                  isDark ? 'text-slate-400 hover:bg-slate-800 hover:text-white' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                ✕
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <FormInput id="em_to" label="Destinatário" type="email" value={emailTo} onChange={(val: any) => setEmailTo(typeof val === 'string' ? val : (val?.target?.value ?? ''))} required />
              </div>
              <div>
                <FormInput id="em_sub" label="Assunto do Email" type="text" value={emailSubject} onChange={(val: any) => setEmailSubject(typeof val === 'string' ? val : (val?.target?.value ?? ''))} required />
              </div>
              <div>
                <label className={`text-xs font-semibold block mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  Mensagem do corpo
                </label>
                <textarea
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  className={`w-full border rounded-xl p-3 text-xs focus:outline-none focus:border-indigo-500 h-24 ${
                    isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'
                  }`}
                />
              </div>

              {sharingBase64 && (
                <div className={`p-3 border rounded-xl flex items-center gap-3 ${
                  isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}>
                  <div className="w-12 h-14 bg-slate-800 rounded border border-slate-700 overflow-hidden shrink-0">
                    <img src={sharingBase64} alt="" className="w-full h-full object-cover" />
                  </div>
                  <div>
                    <span className={`block text-xs font-semibold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                      credencial_digital.png
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Arquivo de imagem em alta resolução
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className={`px-5 py-4 border-t flex justify-end gap-2 ${
              isDark ? 'bg-slate-950/40 border-slate-800' : 'bg-slate-50 border-slate-200'
            }`}>
              <button
                type="button"
                onClick={() => setIsSendEmailOpen(false)}
                className={`px-4 py-2 text-xs font-semibold rounded-xl cursor-pointer transition-colors ${
                  isDark ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-200 text-slate-600'
                }`}
              >
                Cancelar
              </button>
              <Button type="submit" variant="primary" disabled={sendingEmail}>
                {sendingEmail ? 'Disparando...' : 'Confirmar e Enviar'}
              </Button>
            </div>
          </form>
        </div>
      )}

      {isSendPushOpen && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-entrance">
          <form onSubmit={sendPushReal} className={`border rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl ${
            isDark ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-slate-200 text-slate-800'
          }`}>
            <div className={`px-5 py-4 border-b flex items-center justify-between ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
              <span className={`text-sm font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                Lançar Aviso Push no Portal
              </span>
              <button
                type="button"
                onClick={() => setIsSendPushOpen(false)}
                className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold cursor-pointer ${
                  isDark ? 'text-slate-400 hover:bg-slate-800 hover:text-white' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                ✕
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <FormInput id="ps_title" label="Título de Destaque" type="text" value={pushTitle} onChange={(val: any) => setPushTitle(typeof val === 'string' ? val : (val?.target?.value ?? ''))} required />
              </div>
              <div>
                <label className={`text-xs font-semibold block mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  Conteúdo do Aviso
                </label>
                <textarea
                  value={pushBody}
                  onChange={(e) => setPushBody(e.target.value)}
                  className={`w-full border rounded-xl p-3 text-xs focus:outline-none focus:border-indigo-500 h-24 ${
                    isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'
                  }`}
                  required
                />
              </div>
              <div className={`p-3 border rounded-xl flex items-center gap-2.5 ${
                isDark ? 'bg-indigo-950/30 border-indigo-900/50 text-slate-300' : 'bg-indigo-50 border-indigo-200 text-slate-700'
              }`}>
                <Users size={16} className="text-indigo-500 shrink-0" />
                <div className="text-xs leading-relaxed">
                  <span>Destinatário: <strong>{activeMemberObj?.nome || 'Multicanal'}</strong>. O aviso será anexado na timeline principal do portal deste integrante.</span>
                </div>
              </div>
            </div>

            <div className={`px-5 py-4 border-t flex justify-end gap-2 ${
              isDark ? 'bg-slate-950/40 border-slate-800' : 'bg-slate-50 border-slate-200'
            }`}>
              <button
                type="button"
                onClick={() => setIsSendPushOpen(false)}
                className={`px-4 py-2 text-xs font-semibold rounded-xl cursor-pointer transition-colors ${
                  isDark ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-200 text-slate-600'
                }`}
              >
                Cancelar
              </button>
              <Button type="submit" variant="primary" disabled={sendingPush}>
                {sendingPush ? 'Enviando...' : 'Lançar Aviso'}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default ModuleCarteirinha;
