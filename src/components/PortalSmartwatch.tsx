import React, { useState, useEffect, useContext, useMemo } from 'react';
import {
  Watch,
  Bell,
  BellOff,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  History,
  Loader2,
  MapPin,
  Moon,
  Send,
  ShieldCheck,
  Smartphone,
  Sliders,
  Trash2,
  Zap,
  BookOpen,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { ChurchContext } from '../context/ChurchContext';
import {
  WatchBrand,
  WatchCategory,
  WatchPreferences,
  WatchDispatchLog,
  loadWatchPreferences,
  saveWatchPreferences,
  isCurrentlyInQuietHours,
  getWatchDispatchHistory,
  clearWatchDispatchHistory,
  sendWatchNotificationToSelf,
  getMemberWatchSchedule,
  downloadMemberScheduleICS,
  buildGoogleCalendarUrl,
} from '../services/smartwatchService';
import {
  syncChurchNotificationLogo,
  ensureSystemNotificationBadge,
  resolveOfficialSystemIcon,
} from '../utils/systemBranding';

interface PortalSmartwatchProps {
  user: any;
  db: any;
  setView?: (v: string) => void;
}

type WatchSubTab = 'preferencias' | 'agenda' | 'guia' | 'historico';

const WATCH_BRANDS: Array<{
  id: WatchBrand;
  name: string;
  ecosystem: string;
  companionApp: string;
  steps: string[];
}> = [
  {
    id: 'apple',
    name: 'Apple Watch',
    ecosystem: 'iPhone (iOS 16.4+)',
    companionApp: 'App Watch no iPhone',
    steps: [
      'No iPhone, abra o Portal no Safari, toque em Compartilhar e escolha "Adicionar à Tela de Início".',
      'Abra o ícone do Portal pela Tela de Início e toque em "Ativar Push & Relógio" aqui nesta tela.',
      'No app Watch do iPhone > Notificações > Espelhar alertas do iPhone: deixe o app do Portal ativado.',
    ],
  },
  {
    id: 'galaxy_wearos',
    name: 'Galaxy Watch / Wear OS',
    ecosystem: 'Android (Samsung / Pixel / TicWatch)',
    companionApp: 'Galaxy Wearable ou Wear OS',
    steps: [
      'No Android (Chrome), instale o Portal como App (menu "Instalar aplicativo") e ative o Push abaixo.',
      'Abra o app Galaxy Wearable > Configurações do relógio > Notificações > Notificações de aplicativos.',
      'Ative o aplicativo do Portal (ou Chrome) para espelhar vibração e botões rápidos no pulso.',
    ],
  },
  {
    id: 'xiaomi_amazfit',
    name: 'Xiaomi / Amazfit',
    ecosystem: 'Mi Band / Redmi Watch / GTR / GTS',
    companionApp: 'Zepp, Zepp Life ou Mi Fitness',
    steps: [
      'Instale o Portal no celular e clique em "Ativar Push & Relógio" nesta página.',
      'Abra o app Zepp / Mi Fitness > Perfil > Seu Relógio > Alertas de aplicativos.',
      'Marque o ícone do Portal (ou navegador Chrome) na lista de apps autorizados a vibrar no pulso.',
    ],
  },
  {
    id: 'garmin',
    name: 'Garmin',
    ecosystem: 'Forerunner / Venu / Fenix / Instinct',
    companionApp: 'Garmin Connect',
    steps: [
      'Instale o Portal no celular e conceda permissão de notificações aqui no painel.',
      'No Garmin Connect > Configurações > Notificações > Notificações de aplicativos, ative o Portal.',
      'Dica extra: na aba "Agenda no Relógio", baixe o calendário (.ics) para ver os cultos no widget de Agenda Garmin.',
    ],
  },
  {
    id: 'outro',
    name: 'Outro Smartwatch',
    ecosystem: 'Huawei / Haylou / Colmi / Genérico',
    companionApp: 'App do fabricante no celular',
    steps: [
      'Instale o Portal na Tela Inicial do celular e ative as notificações nesta tela.',
      'Abra o aplicativo do seu relógio no celular e acesse "Notificações de Apps" ou "Alertas".',
      'Ative o espelhamento para o app do Portal (ou navegador) e clique em "Enviar Teste" para validar.',
    ],
  },
];

const formatBrDate = (isoDate: string): string => {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : isoDate;
};

export const PortalSmartwatch: React.FC<PortalSmartwatchProps> = ({ user, db, setView }) => {
  const {
    appId,
    dbFirestore,
    addToast,
    fcmStatus,
    fcmPermission,
    requestFcmPermission,
    openInstallGuide,
    installPrompt,
  } = useContext(ChurchContext);

  const member = useMemo(
    () => (db?.membros || []).find((m: any) => m.id === user?.id) || user || {},
    [db?.membros, user]
  );
  const memberId = String(member?.id || user?.id || 'membro');
  const churchName = db?.igreja?.nome || 'Minha Igreja';

  const [subTab, setSubTab] = useState<WatchSubTab>('preferencias');
  const [prefs, setPrefs] = useState<WatchPreferences>(() =>
    loadWatchPreferences(appId || 'default', memberId)
  );
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [testingCategory, setTestingCategory] = useState<WatchCategory | null>(null);
  const [dispatchHistory, setDispatchHistory] = useState<WatchDispatchLog[]>(() =>
    getWatchDispatchHistory(appId || 'default', memberId)
  );
  const [isStandalonePwa, setIsStandalonePwa] = useState(false);
  const [notifPermission, setNotifPermission] = useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );

  // Detecta se está instalado como PWA standalone
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const standalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as any)?.standalone === true;
    setIsStandalonePwa(Boolean(standalone));
    if ('Notification' in window) {
      setNotifPermission(Notification.permission);
    }
  }, [fcmPermission, fcmStatus]);

  useEffect(() => {
    setPrefs(loadWatchPreferences(appId || 'default', memberId));
    setDispatchHistory(getWatchDispatchHistory(appId || 'default', memberId));
  }, [appId, memberId]);

  useEffect(() => {
    if (db?.igreja?.logo) {
      syncChurchNotificationLogo(db.igreja.logo);
    }
    ensureSystemNotificationBadge(db?.igreja?.icone_sistema, db?.igreja?.saas_nome_sistema).catch(() => {});
  }, [db?.igreja?.logo, db?.igreja?.icone_sistema, db?.igreja?.saas_nome_sistema]);

  const systemIconSrc = resolveOfficialSystemIcon(db?.igreja?.icone_sistema);
  const churchLogoSrc = db?.igreja?.logo || '';

  const memberSubscriptionDoc = useMemo(() => {
    const list: any[] = Array.isArray(db?.push_subscriptions) ? db.push_subscriptions : [];
    return list.find(
      (s: any) => !s?.deleted && s?.subscription?.endpoint && (s.userId === memberId || s.id === memberId)
    );
  }, [db?.push_subscriptions, memberId]);

  const memberSchedule = useMemo(() => getMemberWatchSchedule(db, member), [db, member]);
  const nextEvent = memberSchedule[0] || null;
  const inQuietHours = isCurrentlyInQuietHours(prefs);
  const selectedBrandInfo =
    WATCH_BRANDS.find((b) => b.id === prefs.watchBrand) || WATCH_BRANDS[0];

  const handleUpdatePrefs = async (next: WatchPreferences, silent = false) => {
    setPrefs(next);
    setSavingPrefs(true);
    try {
      await saveWatchPreferences(appId || 'default', memberId, next, {
        dbFirestore,
        user: member,
      });
      if (!silent) {
        addToast('Preferências do Smartwatch salvas e sincronizadas.', 'success');
      }
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleActivatePush = async () => {
    try {
      if (typeof requestFcmPermission === 'function') {
        await requestFcmPermission();
      } else if ('Notification' in window) {
        await Notification.requestPermission();
      }
      if ('Notification' in window) {
        setNotifPermission(Notification.permission);
      }
      // Garante que as preferências do relógio também fiquem salvas no documento de push
      await saveWatchPreferences(appId || 'default', memberId, prefs, {
        dbFirestore,
        user: member,
      });
    } catch (err: any) {
      addToast(err?.message || 'Não foi possível ativar as notificações agora.', 'error');
    }
  };

  const handleInstallPwa = async () => {
    if (installPrompt && typeof installPrompt.prompt === 'function') {
      try {
        await installPrompt.prompt();
        return;
      } catch {}
    }
    if (typeof openInstallGuide === 'function') {
      openInstallGuide('smartphone');
    }
  };

  const handleSendWatchTest = async (
    category: WatchCategory = 'teste',
    preferServer = false
  ) => {
    setTestingCategory(category);
    try {
      const sampleMap: Record<WatchCategory, { title: string; body: string; view: string }> = {
        teste: {
          title: 'Smartwatch Conectado',
          body: `${churchName} · Alerta de teste recebido com sucesso no seu pulso!`,
          view: 'portal_smartwatch',
        },
        aviso: {
          title: 'Aviso da Secretaria',
          body: `${churchName} · Confira o comunicado urgente publicado no Portal do Membro.`,
          view: 'portal_mural',
        },
        agenda: {
          title: nextEvent ? nextEvent.title : 'Culto de Celebração',
          body: nextEvent
            ? `${formatBrDate(nextEvent.date)} às ${nextEvent.time} · ${nextEvent.location}`
            : 'Hoje às 19:00 · Templo Sede — Esperamos por você!',
          view: 'portal_agenda',
        },
        escala: {
          title: 'Lembrete de Escala',
          body: 'Você está escalado(a) para servir em breve. Toque em Confirmar no relógio.',
          view: 'portal_tarefas',
        },
        departamento: {
          title: 'Aviso do Departamento',
          body: 'Nova mensagem do líder do seu ministério disponível no portal.',
          view: 'portal_home',
        },
        mural: {
          title: 'Novo Post no Mural',
          body: 'Uma nova publicação da igreja acabou de ir ao ar.',
          view: 'portal_mural',
        },
      };

      const sample = sampleMap[category] || sampleMap.teste;
      const result = await sendWatchNotificationToSelf({
        appId: appId || 'default',
        memberId,
        title: sample.title,
        body: sample.body,
        category,
        watchActionView: sample.view,
        eventId: nextEvent?.sourceEventId,
        taskId: nextEvent?.sourceTaskId,
        churchLogo: db?.igreja?.logo,
        systemIcon: db?.igreja?.icone_sistema,
        systemName: db?.igreja?.saas_nome_sistema,
        subscription: memberSubscriptionDoc?.subscription,
        preferServerRoundTrip: preferServer,
      });

      if ('Notification' in window) {
        setNotifPermission(Notification.permission);
      }

      if (result.ok) {
        setDispatchHistory(getWatchDispatchHistory(appId || 'default', memberId));
        addToast(
          result.channel === 'server_push'
            ? 'Alerta enviado pelo servidor Web Push! Confira seu celular e smartwatch.'
            : 'Alerta disparado para espelhamento no seu smartwatch! Confira o pulso.',
          'success'
        );
      } else {
        addToast(result.error || 'Ative a permissão de notificações para testar.', 'warning');
      }
    } finally {
      setTestingCategory(null);
    }
  };

  const handleSyncFullCalendar = () => {
    if (!memberSchedule.length) {
      addToast('Você ainda não possui eventos ou escalas futuras cadastradas.', 'info');
      return;
    }
    const ok = downloadMemberScheduleICS(
      memberSchedule,
      churchName,
      member?.nome || 'Membro'
    );
    if (ok) {
      addToast(
        `Agenda exportada (${memberSchedule.length} compromissos com alarmes de 24h e 1h)! Abra o arquivo .ics no celular para sincronizar no relógio.`,
        'success'
      );
    }
  };

  const pushReady = notifPermission === 'granted';

  return (
    <div className="space-y-5 pb-16 animate-fadeIn">
      {/* CABEÇALHO + PREVIEW REALISTA DO SMARTWATCH */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-slate-900 dark:bg-indigo-600 text-white flex items-center justify-center shrink-0">
                <Watch size={22} />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
                    Central Smartwatch & Multi-Plataforma
                  </h2>
                  <span
                    className={`text-xs font-bold ${
                      pushReady
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    · {pushReady ? 'Espelhamento pronto' : 'Ativação pendente'}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  Receba avisos da igreja, cultos, programações e suas escalas direto no pulso (Apple Watch, Galaxy Watch, Wear OS, Xiaomi/Amazfit e Garmin), inclusive com sincronização de agenda offline.
                </p>
              </div>
            </div>

            {/* Ações Principais */}
            <div className="flex flex-wrap items-center gap-2.5">
              {!pushReady ? (
                <button
                  onClick={handleActivatePush}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <Bell size={14} />
                  Ativar Push & Smartwatch
                </button>
              ) : (
                <button
                  onClick={() => handleSendWatchTest('teste', Boolean(memberSubscriptionDoc))}
                  disabled={testingCategory !== null}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-500 text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  {testingCategory === 'teste' ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Send size={14} />
                  )}
                  Enviar Teste para Meu Relógio Agora
                </button>
              )}

              <button
                onClick={handleSyncFullCalendar}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <CalendarPlus size={14} className="text-indigo-500" />
                Sincronizar Agenda no Relógio (.ics)
              </button>

              {!isStandalonePwa && (
                <button
                  onClick={handleInstallPwa}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <Smartphone size={14} />
                  Instalar App no Celular
                </button>
              )}
            </div>
          </div>

          {/* Preview Realista de Notificação no Pulso */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <div className="w-full max-w-[270px] rounded-[28px] bg-slate-950 p-3.5 border-[3px] border-slate-700 shadow-lg text-white">
              <div className="flex items-center justify-between text-[11px] text-slate-400 mb-2.5">
                <span className="font-semibold text-cyan-400 truncate max-w-[140px]">
                  {churchName}
                </span>
                <span className="font-mono font-bold text-white tabular-nums">
                  {new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>

              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-3 space-y-2">
                <div className="flex items-start gap-2.5">
                  {/* Esquerda: Logo do Sistema */}
                  <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center overflow-hidden shrink-0 mt-0.5">
                    <img
                      src={systemIconSrc}
                      alt="Logo do Sistema"
                      className="w-5 h-5 object-contain"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-white leading-snug truncate">
                      {nextEvent ? `📅 ${nextEvent.title}` : '📅 Culto de Celebração'}
                    </p>
                    <p className="text-[11px] text-slate-300 leading-relaxed line-clamp-2 mt-0.5">
                      {nextEvent
                        ? `${formatBrDate(nextEvent.date)} às ${nextEvent.time} · ${nextEvent.location}`
                        : 'Hoje às 19:00 · Templo Sede — Esperamos por você!'}
                    </p>
                  </div>
                  {/* Direita: Logo da Igreja */}
                  <div className="w-9 h-9 rounded-xl bg-white border border-slate-700/60 flex items-center justify-center overflow-hidden shrink-0 p-1">
                    <img
                      src={churchLogoSrc || systemIconSrc}
                      alt="Logo da Igreja"
                      className="w-full h-full object-contain"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  <button
                    onClick={() => handleSendWatchTest('agenda', false)}
                    className="py-1.5 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-[10px] font-bold text-white text-center cursor-pointer"
                  >
                    Confirmar
                  </button>
                  <button
                    onClick={() => setView?.('portal_agenda')}
                    className="py-1.5 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-slate-200 text-center cursor-pointer"
                  >
                    Abrir Portal
                  </button>
                </div>
              </div>

              <p className="text-[10px] text-slate-500 text-center mt-2">
                Prévia de exibição · {selectedBrandInfo.name}
              </p>
            </div>
          </div>
        </div>

        {/* FAIXA DE STATUS DE PRONTIDÃO (4 METRICAS) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5 pt-5 border-t border-slate-100 dark:border-slate-800">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800">
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Permissão Push
            </p>
            <p
              className={`text-sm font-black mt-0.5 ${
                pushReady
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : notifPermission === 'denied'
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {pushReady
                ? 'Ativa no Dispositivo'
                : notifPermission === 'denied'
                  ? 'Bloqueada no Browser'
                  : 'Aguardando Ativação'}
            </p>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800">
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              App Instalado (PWA)
            </p>
            <p className="text-sm font-black mt-0.5 text-slate-900 dark:text-white">
              {isStandalonePwa ? 'Instalado (Tela Inicial)' : 'Modo Navegador'}
            </p>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800">
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Horário Silencioso
            </p>
            <p className="text-sm font-black mt-0.5 text-slate-900 dark:text-white tabular-nums">
              {prefs.quietHoursEnabled
                ? inQuietHours
                  ? `Silencioso até ${prefs.quietEnd}`
                  : `${prefs.quietStart} às ${prefs.quietEnd}`
                : 'Desativado'}
            </p>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800">
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Sua Agenda Futura
            </p>
            <p className="text-sm font-black mt-0.5 text-slate-900 dark:text-white tabular-nums">
              {memberSchedule.length} compromisso(s)
            </p>
          </div>
        </div>

        {/* SUB-ABAS DE NAVEGAÇÃO */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-4 mt-4 border-t border-slate-100 dark:border-slate-800">
          {[
            { id: 'preferencias' as WatchSubTab, label: 'Relógio & Preferências', icon: Sliders },
            {
              id: 'agenda' as WatchSubTab,
              label: `Agenda no Relógio (${memberSchedule.length})`,
              icon: Calendar,
            },
            { id: 'guia' as WatchSubTab, label: 'Guia por Smartwatch', icon: BookOpen },
            {
              id: 'historico' as WatchSubTab,
              label: `Testes & Histórico (${dispatchHistory.length})`,
              icon: History,
            },
          ].map((item) => {
            const Icon = item.icon;
            const active = subTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setSubTab(item.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 dark:bg-indigo-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon size={14} />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* =================================================================== */}
      {/* SUB-ABA 1: RELÓGIO & PREFERÊNCIAS DO MEMBRO                         */}
      {/* =================================================================== */}
      {subTab === 'preferencias' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Coluna Esquerda: Marca do Relógio + Categorias */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Espelhamento de Alertas no Pulso
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Escolha quais categorias referentes ao seu perfil devem vibrar no relógio.
                </p>
              </div>
              <button
                onClick={() => handleUpdatePrefs({ ...prefs, enabled: !prefs.enabled })}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  prefs.enabled
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                {prefs.enabled ? <Bell size={14} /> : <BellOff size={14} />}
                {prefs.enabled ? 'Ativado' : 'Pausado'}
              </button>
            </div>

            {/* Seleção do Modelo / Ecossistema */}
            <div className="space-y-2.5">
              <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Qual smartwatch você utiliza?
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {WATCH_BRANDS.map((brand) => {
                  const selected = prefs.watchBrand === brand.id;
                  return (
                    <button
                      key={brand.id}
                      onClick={() => handleUpdatePrefs({ ...prefs, watchBrand: brand.id }, true)}
                      className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                        selected
                          ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {brand.name}
                        </span>
                        {selected && <CheckCircle2 size={15} className="text-indigo-600 shrink-0" />}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {brand.ecosystem}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Toggles por Categoria */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  O que enviar para o seu relógio
                </p>
                {savingPrefs && (
                  <span className="text-[11px] text-indigo-600 flex items-center gap-1">
                    <Loader2 size={12} className="animate-spin" /> Salvando...
                  </span>
                )}
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                {[
                  {
                    key: 'avisos' as const,
                    title: 'Avisos & Comunicados Oficiais',
                    desc: 'Boletins, comunicados pastorais e recados urgentes da secretaria.',
                  },
                  {
                    key: 'agenda' as const,
                    title: 'Agenda, Cultos & Programações',
                    desc: 'Lembretes de eventos confirmados e programações da sua congregação.',
                  },
                  {
                    key: 'escalas' as const,
                    title: 'Minhas Escalas & Tarefas',
                    desc: 'Alertas prioritários com botão "Confirmar" quando você estiver escalado.',
                  },
                  {
                    key: 'departamento' as const,
                    title: 'Meu Departamento / Ministério',
                    desc: 'Recados direcionados ao seu grupo (Louvor, Jovens, Obreiros, EBD).',
                  },
                  {
                    key: 'mural' as const,
                    title: 'Publicações do Mural',
                    desc: 'Novas postagens e atualizações no mural da igreja.',
                  },
                ].map((cat) => {
                  const checked = prefs.categories[cat.key];
                  return (
                    <label
                      key={cat.key}
                      className="flex items-center justify-between gap-4 p-3.5 bg-white dark:bg-slate-900 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-white">
                          {cat.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {cat.desc}
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={!prefs.enabled}
                        onChange={(e) =>
                          handleUpdatePrefs({
                            ...prefs,
                            categories: { ...prefs.categories, [cat.key]: e.target.checked },
                          })
                        }
                        className="w-4 h-4 accent-indigo-600 rounded cursor-pointer shrink-0"
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Coluna Direita: Modo Silencioso + Antecedência + Inscrição Background */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Moon size={16} className="text-indigo-500" />
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Modo Silencioso (Não Perturbe)
                  </h4>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.quietHoursEnabled}
                  onChange={(e) =>
                    handleUpdatePrefs({ ...prefs, quietHoursEnabled: e.target.checked })
                  }
                  className="w-4 h-4 accent-indigo-600 cursor-pointer"
                />
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Evita que o relógio vibre durante a madrugada ou no horário que você definir. Os avisos continuam disponíveis no portal quando você abrir.
              </p>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Início do silêncio
                  </label>
                  <input
                    type="time"
                    value={prefs.quietStart}
                    disabled={!prefs.quietHoursEnabled}
                    onChange={(e) =>
                      handleUpdatePrefs({ ...prefs, quietStart: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Fim do silêncio
                  </label>
                  <input
                    type="time"
                    value={prefs.quietEnd}
                    disabled={!prefs.quietHoursEnabled}
                    onChange={(e) =>
                      handleUpdatePrefs({ ...prefs, quietEnd: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                  Lembrete automático antes de cultos e escalas
                </label>
                <select
                  value={prefs.reminderMinutesBefore}
                  onChange={(e) =>
                    handleUpdatePrefs({
                      ...prefs,
                      reminderMinutesBefore: Number(e.target.value) || 60,
                    })
                  }
                  className="w-full px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white cursor-pointer"
                >
                  <option value={30}>30 minutos antes</option>
                  <option value={60}>1 hora antes (Recomendado)</option>
                  <option value={120}>2 horas antes</option>
                </select>
              </div>
            </div>

            {/* Cartão de Conexão em Segundo Plano (Web Push Real) */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2">
                <ShieldCheck size={16} className="text-emerald-500" />
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  Entrega em Segundo Plano (Celular Bloqueado)
                </h4>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {memberSubscriptionDoc
                  ? 'Seu aparelho está registrado no servidor Web Push. Avisos e lembretes de 24h chegam no seu celular e relógio mesmo com o app fechado.'
                  : 'Registre este aparelho no servidor Web Push para receber alertas da igreja no smartwatch mesmo com a tela do celular bloqueada.'}
              </p>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  onClick={handleActivatePush}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
                >
                  <RefreshCw size={13} />
                  {memberSubscriptionDoc ? 'Revalidar Dispositivo Push' : 'Registrar Dispositivo Agora'}
                </button>
                {memberSubscriptionDoc && (
                  <button
                    onClick={() => handleSendWatchTest('teste', true)}
                    disabled={testingCategory !== null}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold whitespace-nowrap cursor-pointer"
                  >
                    <Zap size={13} className="text-amber-500" />
                    Testar via Servidor
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* SUB-ABA 2: AGENDA NO RELÓGIO (CALENDÁRIO NATIVO .ICS + GOOGLE)      */}
      {/* =================================================================== */}
      {subTab === 'agenda' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Calendar size={17} className="text-indigo-500" />
                Minha Agenda & Escalas para o Smartwatch
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Ao sincronizar o arquivo .ics no iPhone ou Android, todos os compromissos aparecem nativamente no calendário e no mostrador do seu relógio com alarmes de 24h e 1h antes (funciona offline).
              </p>
            </div>
            <button
              onClick={handleSyncFullCalendar}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-500 text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download size={14} />
              Baixar Toda Minha Agenda (.ics)
            </button>
          </div>

          {memberSchedule.length === 0 ? (
            <div className="py-12 text-center">
              <Calendar size={32} className="mx-auto text-slate-300 dark:text-slate-600 mb-2.5" />
              <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                Nenhuma programação futura encontrada
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Assim que novos cultos, eventos ou escalas forem lançados para você, eles aparecerão aqui prontos para sincronizar no relógio.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {memberSchedule.map((item) => {
                const kindLabel =
                  item.kind === 'escala'
                    ? 'Minha Escala'
                    : item.kind === 'ebd'
                      ? 'Escala EBD'
                      : 'Programação da Igreja';
                const kindColor =
                  item.kind === 'escala'
                    ? 'text-rose-600 dark:text-rose-400'
                    : item.kind === 'ebd'
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-indigo-600 dark:text-indigo-400';

                return (
                  <div
                    key={item.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 text-[11px] font-bold">
                        <span className={kindColor}>{kindLabel}</span>
                        <span className="text-slate-300 dark:text-slate-600">·</span>
                        <span className="text-slate-600 dark:text-slate-300 tabular-nums">
                          {formatBrDate(item.date)} às {item.time}
                        </span>
                        {item.confirmed && (
                          <>
                            <span className="text-slate-300 dark:text-slate-600">·</span>
                            <span className="text-emerald-600 dark:text-emerald-400">
                              Presença confirmada
                            </span>
                          </>
                        )}
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {item.title}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <MapPin size={12} className="shrink-0" />
                        <span className="truncate">{item.location}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => {
                          downloadMemberScheduleICS(
                            [item],
                            churchName,
                            member?.nome || 'Membro',
                            `${item.id}.ics`
                          );
                          addToast(`"${item.title}" exportado com lembretes para seu relógio!`, 'success');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold whitespace-nowrap cursor-pointer"
                      >
                        <Watch size={13} className="text-indigo-500" />
                        + Relógio (.ics)
                      </button>

                      <a
                        href={buildGoogleCalendarUrl(item, churchName)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold whitespace-nowrap"
                      >
                        Google Agenda
                        <ExternalLink size={12} />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* SUB-ABA 3: GUIA PASSO A PASSO POR MARCA DE SMARTWATCH               */}
      {/* =================================================================== */}
      {subTab === 'guia' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {WATCH_BRANDS.map((brand) => {
            const isMine = prefs.watchBrand === brand.id;
            return (
              <div
                key={brand.id}
                className={`bg-white dark:bg-slate-900 rounded-2xl p-5 border space-y-3 ${
                  isMine
                    ? 'border-indigo-500 dark:border-indigo-500'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Watch size={15} className="text-indigo-500" />
                      {brand.name}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {brand.ecosystem} · App: {brand.companionApp}
                    </p>
                  </div>
                  {isMine && (
                    <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 shrink-0">
                      Selecionado
                    </span>
                  )}
                </div>

                <ol className="space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {brand.steps.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                        {idx + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            );
          })}
        </div>
      )}

      {/* =================================================================== */}
      {/* SUB-ABA 4: TESTES RÁPIDOS & HISTÓRICO DE DISPAROS                   */}
      {/* =================================================================== */}
      {subTab === 'historico' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Simulador de Vibração & Histórico de Disparos
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Teste os diferentes padrões de vibração e botões rápidos diretamente no seu relógio.
              </p>
            </div>
            {dispatchHistory.length > 0 && (
              <button
                onClick={() => {
                  clearWatchDispatchHistory(appId || 'default', memberId);
                  setDispatchHistory([]);
                  addToast('Histórico de disparos limpo.', 'info');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Trash2 size={13} />
                Limpar Histórico
              </button>
            )}
          </div>

          {!pushReady && (
            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs text-amber-800 dark:text-amber-200">
                <AlertTriangle size={16} className="shrink-0" />
                <span>Ative a permissão de notificações para testar o disparo no seu relógio.</span>
              </div>
              <button
                onClick={handleActivatePush}
                className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
              >
                Ativar Agora
              </button>
            </div>
          )}

          {/* Botões de Teste por Tipo de Vibração */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              {
                category: 'aviso' as WatchCategory,
                label: 'Testar Aviso Geral',
                sub: 'Vibração suave (2 pulsos)',
              },
              {
                category: 'agenda' as WatchCategory,
                label: 'Testar Lembrete de Culto',
                sub: 'Com botão "Confirmar" no relógio',
              },
              {
                category: 'escala' as WatchCategory,
                label: 'Testar Escala Ministerial',
                sub: 'Vibração forte (3 pulsos) + Confirmar',
              },
            ].map((btn) => (
              <button
                key={btn.category}
                onClick={() => handleSendWatchTest(btn.category, false)}
                disabled={testingCategory !== null}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    {btn.label}
                  </span>
                  {testingCategory === btn.category ? (
                    <Loader2 size={14} className="animate-spin text-indigo-500" />
                  ) : (
                    <Send size={13} className="text-indigo-500" />
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">{btn.sub}</p>
              </button>
            ))}
          </div>

          {/* Lista de Histórico */}
          {dispatchHistory.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              Nenhum alerta enviado ainda neste dispositivo. Clique em um dos testes acima para validar a chegada no seu smartwatch.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              {dispatchHistory.map((log) => (
                <div
                  key={log.id}
                  className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white dark:bg-slate-900"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {log.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                      {log.body}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-slate-400 shrink-0 tabular-nums">
                    <Clock size={12} />
                    <span>{new Date(log.sentAt).toLocaleString('pt-BR')}</span>
                    <span>·</span>
                    <span className="font-semibold text-slate-600 dark:text-slate-300">
                      {log.channel === 'server_push'
                        ? 'Push Servidor'
                        : log.channel === 'service_worker'
                          ? 'Service Worker'
                          : 'Navegador'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PortalSmartwatch;
