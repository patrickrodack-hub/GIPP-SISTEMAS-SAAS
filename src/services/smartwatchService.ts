import { doc, setDoc } from 'firebase/firestore';
import {
  syncChurchNotificationLogo,
  ensureSystemNotificationBadge,
  SYSTEM_BADGE_URL,
  CHURCH_NOTIF_LOGO_URL,
} from '../utils/systemBranding';

export type WatchBrand = 'apple' | 'galaxy_wearos' | 'xiaomi_amazfit' | 'garmin' | 'outro';
export type WatchCategory = 'aviso' | 'agenda' | 'escala' | 'departamento' | 'mural' | 'teste';

export interface WatchPreferences {
  enabled: boolean;
  watchBrand: WatchBrand;
  categories: {
    avisos: boolean;
    agenda: boolean;
    escalas: boolean;
    departamento: boolean;
    mural: boolean;
  };
  quietHoursEnabled: boolean;
  quietStart: string; // HH:MM
  quietEnd: string;   // HH:MM
  reminderMinutesBefore: number;
}

export interface WatchDispatchLog {
  id: string;
  title: string;
  body: string;
  category: WatchCategory;
  channel: 'service_worker' | 'server_push' | 'browser';
  sentAt: string;
}

export interface MemberScheduleItem {
  id: string;
  kind: 'evento' | 'escala' | 'ebd' | 'celula';
  title: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  location: string;
  details: string;
  confirmed: boolean;
  sourceEventId?: string;
  sourceTaskId?: string;
}

const PREFS_STORAGE_PREFIX = 'gipp_watch_prefs_v1_';
const HISTORY_STORAGE_PREFIX = 'gipp_watch_history_v1_';
const SEEN_STORAGE_PREFIX = 'gipp_watch_seen_v1_';
const MAX_HISTORY_ITEMS = 30;
const MAX_SEEN_IDS = 120;

export const getDefaultWatchPreferences = (): WatchPreferences => ({
  enabled: true,
  watchBrand: 'apple',
  categories: {
    avisos: true,
    agenda: true,
    escalas: true,
    departamento: true,
    mural: true,
  },
  quietHoursEnabled: true,
  quietStart: '22:00',
  quietEnd: '07:00',
  reminderMinutesBefore: 60,
});

const safeKey = (prefix: string, appId: string, memberId: string) =>
  `${prefix}${String(appId || 'default').replace(/[^a-zA-Z0-9_-]/g, '_')}_${String(memberId || 'anon').replace(/[^a-zA-Z0-9_-]/g, '_')}`;

export const loadWatchPreferences = (appId: string, memberId: string): WatchPreferences => {
  const defaults = getDefaultWatchPreferences();
  try {
    const raw = localStorage.getItem(safeKey(PREFS_STORAGE_PREFIX, appId, memberId));
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      ...defaults,
      ...parsed,
      categories: {
        ...defaults.categories,
        ...(parsed?.categories || {}),
      },
    };
  } catch {
    return defaults;
  }
};

export const saveWatchPreferences = async (
  appId: string,
  memberId: string,
  prefs: WatchPreferences,
  syncContext?: { dbFirestore?: any; user?: any }
): Promise<void> => {
  try {
    localStorage.setItem(safeKey(PREFS_STORAGE_PREFIX, appId, memberId), JSON.stringify(prefs));
  } catch {}

  if (syncContext?.dbFirestore && appId && memberId) {
    try {
      const subRef = doc(
        syncContext.dbFirestore,
        'artifacts',
        appId,
        'public',
        'data',
        'push_subscriptions',
        memberId
      );
      await setDoc(
        subRef,
        {
          id: memberId,
          userId: memberId,
          userNome: syncContext.user?.nome || syncContext.user?.usuario || 'Membro',
          userTipo: syncContext.user?.tipo || 'membro',
          userDepartamento: syncContext.user?.departamento || syncContext.user?.ministerio || '',
          congregacaoId: syncContext.user?.congregacao_id || 'sede',
          watchBrand: prefs.watchBrand,
          watchPrefs: prefs,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
    } catch (err) {
      console.warn('[Smartwatch] Preferências salvas localmente; sincronização Firestore pendente:', err);
    }
  }
};

export const isCurrentlyInQuietHours = (prefs: WatchPreferences): boolean => {
  if (!prefs?.quietHoursEnabled) return false;
  const parseMin = (hhmm: string) => {
    const parts = String(hhmm || '').split(':');
    if (parts.length !== 2) return -1;
    const h = Number(parts[0]);
    const m = Number(parts[1]);
    if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 23 || m < 0 || m > 59) return -1;
    return h * 60 + m;
  };
  const start = parseMin(prefs.quietStart);
  const end = parseMin(prefs.quietEnd);
  if (start < 0 || end < 0 || start === end) return false;
  const now = new Date();
  const cur = now.getHours() * 60 + now.getMinutes();
  return start < end ? cur >= start && cur < end : cur >= start || cur < end;
};

export const getWatchDispatchHistory = (appId: string, memberId: string): WatchDispatchLog[] => {
  try {
    const raw = localStorage.getItem(safeKey(HISTORY_STORAGE_PREFIX, appId, memberId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_HISTORY_ITEMS) : [];
  } catch {
    return [];
  }
};

export const recordWatchDispatch = (
  appId: string,
  memberId: string,
  entry: Omit<WatchDispatchLog, 'id' | 'sentAt'>
): WatchDispatchLog => {
  const full: WatchDispatchLog = {
    ...entry,
    id: `wlog_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    sentAt: new Date().toISOString(),
  };
  try {
    const current = getWatchDispatchHistory(appId, memberId);
    const next = [full, ...current].slice(0, MAX_HISTORY_ITEMS);
    localStorage.setItem(safeKey(HISTORY_STORAGE_PREFIX, appId, memberId), JSON.stringify(next));
  } catch {}
  return full;
};

export const clearWatchDispatchHistory = (appId: string, memberId: string) => {
  try {
    localStorage.removeItem(safeKey(HISTORY_STORAGE_PREFIX, appId, memberId));
  } catch {}
};

export const formatWatchNotification = (params: {
  title: string;
  body: string;
  category: WatchCategory;
  tag?: string;
  url?: string;
  eventId?: string;
  taskId?: string;
  watchActionView?: string;
}) => {
  const prefixMap: Record<WatchCategory, string> = {
    agenda: '📅',
    escala: '⚡',
    aviso: '🔔',
    departamento: '👥',
    mural: '💬',
    teste: '⌚',
  };
  const vibrateMap: Record<WatchCategory, number[]> = {
    agenda: [160, 70, 160],
    escala: [240, 80, 240, 80, 240],
    aviso: [140, 60, 140],
    departamento: [180, 70, 180],
    mural: [120, 60, 120],
    teste: [150, 70, 150, 70, 250],
  };

  const prefix = prefixMap[params.category] || '🔔';
  const cleanTitle = String(params.title || 'Alerta GIPP').trim();
  const wristTitle = (cleanTitle.startsWith(prefix) ? cleanTitle : `${prefix} ${cleanTitle}`).slice(0, 64);
  const wristBody = String(params.body || 'Nova atualização no Portal do Membro.')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 180);

  const actions =
    params.category === 'agenda' || params.category === 'escala'
      ? [
          { action: 'confirmar_presenca', title: 'Confirmar' },
          { action: 'abrir_portal', title: 'Abrir Portal' },
        ]
      : [{ action: 'abrir_portal', title: 'Abrir Portal' }];

  return {
    title: wristTitle,
    body: wristBody,
    category: params.category,
    tag: params.tag || `gipp-${params.category}-${Date.now().toString(36)}`,
    vibrate: vibrateMap[params.category] || [140, 60, 140],
    actions,
    url: params.url || '/#portal_home',
    eventId: params.eventId || '',
    taskId: params.taskId || '',
    watchActionView:
      params.watchActionView ||
      (params.category === 'agenda'
        ? 'portal_agenda'
        : params.category === 'escala'
          ? 'portal_tarefas'
          : params.category === 'mural'
            ? 'portal_mural'
            : 'portal_home'),
  };
};

/**
 * Dispara uma notificação nativa otimizada para espelhamento em Smartwatch
 * (Apple Watch, Galaxy Watch, Wear OS, Amazfit/Xiaomi, Garmin) via Service Worker ou Server Web Push.
 */
export const sendWatchNotificationToSelf = async (params: {
  appId: string;
  memberId: string;
  title: string;
  body: string;
  category: WatchCategory;
  tag?: string;
  url?: string;
  eventId?: string;
  taskId?: string;
  watchActionView?: string;
  churchLogo?: string | null;
  systemIcon?: string | null;
  systemName?: string | null;
  subscription?: any;
  preferServerRoundTrip?: boolean;
}): Promise<{ ok: boolean; channel?: 'service_worker' | 'server_push' | 'browser'; error?: string }> => {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return { ok: false, error: 'Este navegador não suporta notificações nativas.' };
  }

  let permission = Notification.permission;
  if (permission === 'default') {
    try {
      permission = await Notification.requestPermission();
    } catch {}
  }
  if (permission !== 'granted') {
    return {
      ok: false,
      error: 'Permissão de notificação não concedida. Ative nas configurações do navegador ou celular.',
    };
  }

  await Promise.all([
    ensureSystemNotificationBadge(params.systemIcon, params.systemName).catch(() => ''),
    params.churchLogo ? syncChurchNotificationLogo(params.churchLogo).catch(() => false) : Promise.resolve(false),
  ]);

  const formatted = formatWatchNotification(params);

  // 1. Se solicitado round-trip real pelo servidor Web Push (testa entrega com app em background)
  if (params.preferServerRoundTrip && params.subscription?.endpoint) {
    try {
      const resp = await fetch('/api/push/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formatted.title,
          body: formatted.body,
          category: formatted.category,
          tag: formatted.tag,
          url: formatted.url,
          eventId: formatted.eventId,
          taskId: formatted.taskId,
          watchActionView: formatted.watchActionView,
          actions: formatted.actions,
          vibrate: formatted.vibrate,
          subscriptions: [params.subscription],
          respectQuietHours: false,
        }),
      });
      if (resp.ok) {
        const json = await resp.json();
        if (json?.sent > 0) {
          recordWatchDispatch(params.appId, params.memberId, {
            title: formatted.title,
            body: formatted.body,
            category: formatted.category,
            channel: 'server_push',
          });
          return { ok: true, channel: 'server_push' };
        }
      }
    } catch {
      // Continua para envio direto pelo Service Worker local
    }
  }

  // 2. Envio via Service Worker (obrigatório para espelhamento nativo no iOS/Android -> Smartwatch)
  if ('serviceWorker' in navigator) {
    try {
      const reg = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 2500)),
      ]);
      if (reg && typeof reg.showNotification === 'function') {
        const swOptions: any = {
          body: formatted.body,
          // Direita (Android icon): Logo da Igreja | Esquerda (Android badge): Logo do Sistema monocromática transparente
          icon: CHURCH_NOTIF_LOGO_URL,
          badge: SYSTEM_BADGE_URL,
          vibrate: formatted.vibrate,
          tag: formatted.tag,
          renotify: true,
          actions: formatted.actions,
          data: {
            url: formatted.url,
            category: formatted.category,
            eventId: formatted.eventId,
            taskId: formatted.taskId,
            watchActionView: formatted.watchActionView,
          },
        };
        await reg.showNotification(formatted.title, swOptions);
        recordWatchDispatch(params.appId, params.memberId, {
          title: formatted.title,
          body: formatted.body,
          category: formatted.category,
          channel: 'service_worker',
        });
        return { ok: true, channel: 'service_worker' };
      }
    } catch (err) {
      console.warn('[Smartwatch] Fallback para Notification API direta:', err);
    }
  }

  // 3. Fallback Notification API padrão
  try {
    new Notification(formatted.title, {
      body: formatted.body,
      icon: CHURCH_NOTIF_LOGO_URL,
      badge: SYSTEM_BADGE_URL,
      tag: formatted.tag,
    });
    recordWatchDispatch(params.appId, params.memberId, {
      title: formatted.title,
      body: formatted.body,
      category: formatted.category,
      channel: 'browser',
    });
    return { ok: true, channel: 'browser' };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Não foi possível disparar a notificação.' };
  }
};

/**
 * Dispara notificações Web Push otimizadas para Smartwatch para todos os membros inscritos
 * (respeitando preferências por categoria e horário silencioso de cada membro).
 */
export const dispatchWatchPushToMembers = async (params: {
  pushSubscriptions: any[];
  title: string;
  body: string;
  category: WatchCategory;
  targetAudience?: 'todos' | 'membros' | 'obreiros' | 'jovens' | 'admins' | 'custom';
  memberIds?: string[];
  congregacaoId?: string;
  url?: string;
  eventId?: string;
  taskId?: string;
  watchActionView?: string;
}): Promise<{ sent: number; skippedQuiet: number; totalTargeted: number }> => {
  const subs = Array.isArray(params.pushSubscriptions) ? params.pushSubscriptions : [];
  const categoryKeyMap: Record<WatchCategory, keyof WatchPreferences['categories'] | null> = {
    aviso: 'avisos',
    agenda: 'agenda',
    escala: 'escalas',
    departamento: 'departamento',
    mural: 'mural',
    teste: null,
  };
  const prefKey = categoryKeyMap[params.category];

  const validTargets = subs.filter((subDoc: any) => {
    if (!subDoc || subDoc.deleted || !subDoc.subscription?.endpoint) return false;

    // Filtro por preferência do membro (Smartwatch Hub)
    const wp: WatchPreferences | undefined = subDoc.watchPrefs;
    if (wp) {
      if (wp.enabled === false) return false;
      if (prefKey && wp.categories && wp.categories[prefKey] === false) return false;
    }

    // Filtro por IDs específicos
    if (params.targetAudience === 'custom' && Array.isArray(params.memberIds)) {
      return params.memberIds.includes(subDoc.userId) || params.memberIds.includes(subDoc.id);
    }

    // Filtro por congregação quando especificado
    if (
      params.congregacaoId &&
      params.congregacaoId !== 'todas' &&
      subDoc.congregacaoId &&
      subDoc.congregacaoId !== params.congregacaoId
    ) {
      return false;
    }

    const userTipo = String(subDoc.userTipo || 'membro').toLowerCase();
    if (params.targetAudience === 'admins') {
      return userTipo !== 'membro';
    }
    if (params.targetAudience === 'obreiros') {
      const dept = String(subDoc.userDepartamento || '').toLowerCase();
      return userTipo !== 'membro' || dept.includes('obreiro') || dept.includes('diac') || dept.includes('presb');
    }
    if (params.targetAudience === 'jovens') {
      const dept = String(subDoc.userDepartamento || '').toLowerCase();
      return dept.includes('jov') || dept.includes('umad') || dept.includes('adolesc') || userTipo === 'membro';
    }
    return true;
  });

  if (validTargets.length === 0) {
    return { sent: 0, skippedQuiet: 0, totalTargeted: 0 };
  }

  const formatted = formatWatchNotification({
    title: params.title,
    body: params.body,
    category: params.category,
    url: params.url,
    eventId: params.eventId,
    taskId: params.taskId,
    watchActionView: params.watchActionView,
  });

  const resp = await fetch('/api/push/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: formatted.title,
      body: formatted.body,
      category: formatted.category,
      tag: formatted.tag,
      url: formatted.url,
      eventId: formatted.eventId,
      taskId: formatted.taskId,
      watchActionView: formatted.watchActionView,
      actions: formatted.actions,
      vibrate: formatted.vibrate,
      respectQuietHours: true,
      subscriptions: validTargets.map((t: any) => ({
        subscription: t.subscription,
        watchPrefs: t.watchPrefs,
      })),
    }),
  });

  if (!resp.ok) {
    throw new Error('Falha ao acionar o servidor de Web Push.');
  }

  const data = await resp.json();
  return {
    sent: Number(data?.sent || 0),
    skippedQuiet: Number(data?.skippedQuiet || 0),
    totalTargeted: validTargets.length,
  };
};

/**
 * Consolida todos os compromissos futuros relevantes ao membro logado
 * (Eventos da Agenda + Escalas/Tarefas atribuídas + Célula/EBD).
 */
export const getMemberWatchSchedule = (db: any, member: any): MemberScheduleItem[] => {
  if (!db || !member) return [];
  const today = new Date().toISOString().split('T')[0];
  const memberId = String(member.id || '');
  const memberNameLower = String(member.nome || '').trim().toLowerCase();
  const memberCong = String(member.congregacao_id || 'sede');
  const items: MemberScheduleItem[] = [];

  // 1. Eventos da Agenda da Igreja
  const agendaList: any[] = Array.isArray(db.agenda) ? db.agenda : [];
  agendaList.forEach((evt) => {
    if (!evt || evt.deleted || !evt.data || evt.data < today) return;
    if (evt.congregacao_id && evt.congregacao_id !== 'todas' && evt.congregacao_id !== memberCong && memberCong !== 'sede') {
      return;
    }
    const confirmed = evt.presencas?.[memberId] === 'confirmado';
    items.push({
      id: `evt_${evt.id}`,
      kind: 'evento',
      title: evt.titulo || 'Programação da Igreja',
      date: evt.data,
      time: evt.hora || '19:00',
      location: evt.local || 'Templo Sede',
      details: evt.descricao || evt.tipo || 'Evento da Agenda Oficial da Igreja',
      confirmed,
      sourceEventId: evt.id,
    });
  });

  // 2. Minhas Escalas / Tarefas atribuídas ao membro
  const tarefasList: any[] = Array.isArray(db.tarefas) ? db.tarefas : [];
  tarefasList.forEach((task) => {
    if (!task || task.deleted) return;
    const taskDate = task.data || task.prazo || '';
    if (!taskDate || taskDate < today) return;
    const equipe: any[] = Array.isArray(task.equipe) ? task.equipe : [];
    const matchEntry = equipe.find(
      (m: any) =>
        (memberId && m?.id === memberId) ||
        (memberNameLower && String(m?.nome || '').trim().toLowerCase() === memberNameLower)
    );
    const isResponsible =
      (memberId && task.responsavel_id === memberId) ||
      (memberNameLower && String(task.responsavel || '').trim().toLowerCase() === memberNameLower);

    if (!matchEntry && !isResponsible) return;
    items.push({
      id: `task_${task.id}`,
      kind: 'escala',
      title: `Escala: ${task.titulo || task.nome || 'Serviço Ministerial'}`,
      date: taskDate,
      time: task.hora || '18:30',
      location: task.local || 'Templo Sede',
      details: `${matchEntry?.funcao ? `Função: ${matchEntry.funcao}. ` : ''}${task.descricao || 'Compromisso de escala ministerial.'}`,
      confirmed: matchEntry?.status_presenca === 'confirmado',
      sourceTaskId: task.id,
    });
  });

  // 3. Escalas EBD onde o membro é professor/auxiliar
  const ebdEscalas: any[] = Array.isArray(db.ebd_escalas) ? db.ebd_escalas : [];
  ebdEscalas.forEach((esc) => {
    if (!esc || esc.deleted || !esc.data || esc.data < today) return;
    const matches =
      (memberId && (esc.professor_id === memberId || esc.auxiliar_id === memberId)) ||
      (memberNameLower && String(esc.professor_nome || '').toLowerCase().includes(memberNameLower));
    if (!matches) return;
    items.push({
      id: `ebd_${esc.id}`,
      kind: 'ebd',
      title: `Aula EBD: ${esc.turma_nome || esc.licao || 'Escola Bíblica'}`,
      date: esc.data,
      time: esc.hora || '09:00',
      location: esc.sala || 'Salas EBD',
      details: esc.licao ? `Lição: ${esc.licao}` : 'Escala de ensino da Escola Bíblica Dominical.',
      confirmed: true,
    });
  });

  items.sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`));
  return items;
};

const escapeIcsText = (raw: string): string =>
  String(raw || '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');

const formatIcsDateTime = (dateStr: string, timeStr: string, addHours = 0): string => {
  const cleanDate = String(dateStr || '').replace(/[^0-9]/g, '').slice(0, 8);
  const [hRaw, mRaw] = String(timeStr || '19:00').split(':');
  const h = Math.min(23, Math.max(0, (parseInt(hRaw || '19', 10) || 19) + addHours));
  const m = Math.min(59, Math.max(0, parseInt(mRaw || '0', 10) || 0));
  return `${cleanDate}T${String(h).padStart(2, '0')}${String(m).padStart(2, '0')}00`;
};

/**
 * Gera um calendário .ICS completo (RFC 5545) com alarmes duplos (24h e 1h antes)
 * para sincronização nativa no Apple Watch (Apple Calendar) e Galaxy Watch / Wear OS / Garmin (Google Calendar).
 */
export const generateMemberScheduleICS = (
  items: MemberScheduleItem[],
  churchName: string,
  memberName: string
): string => {
  const dtStamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const calName = escapeIcsText(`Agenda ${churchName || 'Igreja'} - ${memberName || 'Membro'}`);

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//GIPP//Smartwatch Calendar Sync//PT',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${calName}`,
    'X-WR-TIMEZONE:America/Sao_Paulo',
  ];

  items.forEach((item) => {
    const start = formatIcsDateTime(item.date, item.time, 0);
    const end = formatIcsDateTime(item.date, item.time, 2);
    const summary = escapeIcsText(item.title);
    const desc = escapeIcsText(`${item.details} | Igreja: ${churchName || 'GIPP'}`);
    const loc = escapeIcsText(item.location || 'Templo Sede');

    lines.push(
      'BEGIN:VEVENT',
      `UID:gipp_${item.id}@gipp.app`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART:${start}`,
      `DTEND:${end}`,
      `SUMMARY:${summary}`,
      `DESCRIPTION:${desc}`,
      `LOCATION:${loc}`,
      'STATUS:CONFIRMED',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:Lembrete 24h: ${summary}`,
      'TRIGGER:-P1D',
      'END:VALARM',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:Começa em 1 hora: ${summary}`,
      'TRIGGER:-PT1H',
      'END:VALARM',
      'END:VEVENT'
    );
  });

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
};

export const downloadMemberScheduleICS = (
  items: MemberScheduleItem[],
  churchName: string,
  memberName: string,
  filename?: string
): boolean => {
  if (!items.length) return false;
  const content = generateMemberScheduleICS(items, churchName, memberName);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute(
    'download',
    filename || `agenda_relogio_${(memberName || 'membro').toLowerCase().replace(/[^a-z0-9]+/g, '_')}.ics`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return true;
};

export const buildGoogleCalendarUrl = (item: MemberScheduleItem, churchName: string): string => {
  const start = formatIcsDateTime(item.date, item.time, 0);
  const end = formatIcsDateTime(item.date, item.time, 2);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: item.title,
    dates: `${start}/${end}`,
    details: `${item.details}\nIgreja: ${churchName || 'GIPP'}`,
    location: item.location || 'Templo Sede',
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
};

const getSeenWatchAlertIds = (appId: string, memberId: string): Set<string> => {
  try {
    const raw = localStorage.getItem(safeKey(SEEN_STORAGE_PREFIX, appId, memberId));
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr) : new Set();
  } catch {
    return new Set();
  }
};

const saveSeenWatchAlertIds = (appId: string, memberId: string, seen: Set<string>) => {
  try {
    const arr = Array.from(seen).slice(-MAX_SEEN_IDS);
    localStorage.setItem(safeKey(SEEN_STORAGE_PREFIX, appId, memberId), JSON.stringify(arr));
  } catch {}
};

/**
 * Verificação passiva e deduplicada para espelhar no Smartwatch novos avisos do mural,
 * mensagens destinadas ao membro e eventos/escalas próximos da hora configurada.
 */
export const runMemberSmartwatchPassiveCheck = async (params: {
  appId: string;
  member: any;
  db: any;
}) => {
  const { appId, member, db } = params;
  if (!appId || !member?.id || !db) return;
  if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') {
    return;
  }

  const prefs = loadWatchPreferences(appId, member.id);
  if (!prefs.enabled || isCurrentlyInQuietHours(prefs)) return;

  const seen = getSeenWatchAlertIds(appId, member.id);
  let dirty = false;
  const nowMs = Date.now();
  const todayStr = new Date().toISOString().split('T')[0];

  // 1. Lembrete próximo (dentro da janela configurada, ex: 60 min antes) para Agenda e Minhas Escalas
  const schedule = getMemberWatchSchedule(db, member);
  const windowMs = Math.max(15, prefs.reminderMinutesBefore || 60) * 60 * 1000;

  for (const item of schedule) {
    if (item.date !== todayStr) continue;
    if (item.kind === 'evento' && !prefs.categories.agenda) continue;
    if ((item.kind === 'escala' || item.kind === 'ebd') && !prefs.categories.escalas) continue;

    const itemDt = new Date(`${item.date}T${item.time || '19:00'}:00`);
    const diff = itemDt.getTime() - nowMs;
    const alertKey = `soon_${item.id}_${item.date}`;
    if (diff > 0 && diff <= windowMs && !seen.has(alertKey)) {
      const minsLeft = Math.max(1, Math.round(diff / 60000));
      seen.add(alertKey);
      dirty = true;
      await sendWatchNotificationToSelf({
        appId,
        memberId: member.id,
        title: `${item.title}`,
        body: `Em ${minsLeft} min (${item.time}) · ${item.location}`,
        category: item.kind === 'evento' ? 'agenda' : 'escala',
        tag: alertKey,
        eventId: item.sourceEventId,
        taskId: item.sourceTaskId,
        churchLogo: db?.igreja?.logo,
        systemIcon: db?.igreja?.icone_sistema,
        systemName: db?.igreja?.saas_nome_sistema,
        watchActionView: item.kind === 'evento' ? 'portal_agenda' : 'portal_tarefas',
      });
      break; // Evita múltiplos disparos simultâneos no pulso
    }
  }

  // 2. Novos avisos no Mural publicados hoje
  if (!dirty && prefs.categories.mural && Array.isArray(db.mural)) {
    const recentPost = db.mural.find((p: any) => {
      if (!p || p.deleted || !p.id) return false;
      const pDate = String(p.data || p.createdAt || '').slice(0, 10);
      if (pDate !== todayStr) return false;
      return !seen.has(`mural_${p.id}`);
    });
    if (recentPost) {
      seen.add(`mural_${recentPost.id}`);
      dirty = true;
      await sendWatchNotificationToSelf({
        appId,
        memberId: member.id,
        title: recentPost.titulo || 'Novo Aviso no Mural',
        body: String(recentPost.mensagem || recentPost.conteudo || 'Confira o novo comunicado da igreja.').slice(0, 140),
        category: 'mural',
        tag: `mural_${recentPost.id}`,
        churchLogo: db?.igreja?.logo,
        systemIcon: db?.igreja?.icone_sistema,
        systemName: db?.igreja?.saas_nome_sistema,
        watchActionView: 'portal_mural',
      });
    }
  }

  if (dirty) {
    saveSeenWatchAlertIds(appId, member.id, seen);
  }
};
