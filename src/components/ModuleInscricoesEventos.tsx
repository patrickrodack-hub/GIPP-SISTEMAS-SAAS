import React, { useState, useContext, useEffect, useMemo } from 'react';
import { appConfirm } from '../utils/appDialogs';
import { 
  CalendarDays, Users, QrCode, MessageSquare, BarChart3, 
  Sparkles, Layers, ShieldCheck, UserCheck, ArrowRight, ArrowLeft,
  HelpCircle, Settings, CheckCircle2, ChevronRight, RefreshCw,
  Printer, Smartphone, Calendar, Eye, X, Clock, MapPin, Check,
  Camera, Flame, AlertCircle, FileCheck
} from 'lucide-react';
import { ChurchContext } from '../context/ChurchContext';
import { 
  EventoItem, InscricaoItem, StatusPagamento, EVENTOS_INICIAIS, INSCRICOES_INICIAIS,
  formatEventDates, TIPOS_EVENTO_CONFIG 
} from '../data/eventosInscricoesData';
import { EventosAdminArea } from './inscricoes/EventosAdminArea';
import { InscricoesAdminTable } from './inscricoes/InscricoesAdminTable';
import { ComunicacaoInscritos } from './inscricoes/ComunicacaoInscritos';
import { CheckinScannerModal } from './inscricoes/CheckinScannerModal';
import { PortalMembroInscricoes } from './inscricoes/PortalMembroInscricoes';

interface ModuleInscricoesEventosProps {
  initialMode?: 'admin' | 'portal';
  portalOnly?: boolean;
  onClose?: () => void;
}

export default function ModuleInscricoesEventos({
  initialMode = 'admin',
  portalOnly = false,
  onClose,
}: ModuleInscricoesEventosProps) {
  const { db, setDbState, addToast, user } = useContext(ChurchContext);

  // If portalOnly is true, never allow switching to admin
  const isPortalMode = portalOnly || initialMode === 'portal';

  // Admin sub-tabs: eventos, inscricoes, comunicacao, checkin
  const [adminTab, setAdminTab] = useState<'eventos' | 'inscricoes' | 'comunicacao' | 'checkin'>('eventos');

  // Selected event filter for registrations table
  const [selectedEventoFilter, setSelectedEventoFilter] = useState<string>('todos');

  // Active check-in modal event
  const [checkinModalEvento, setCheckinModalEvento] = useState<EventoItem | null>(null);

  // Admin preview modal to test how members see the portal
  const [showMemberPreviewModal, setShowMemberPreviewModal] = useState(false);

  // Events & Registrations state (synced with db or localStorage or initial)
  const eventos: EventoItem[] = useMemo(() => {
    if (Array.isArray(db?.eventos) && db.eventos.length > 0) {
      return db.eventos;
    }
    try {
      const cached = localStorage.getItem('gipp_eventos');
      if (cached) return JSON.parse(cached);
    } catch {}
    return EVENTOS_INICIAIS;
  }, [db?.eventos]);

  const inscricoes: InscricaoItem[] = useMemo(() => {
    if (Array.isArray(db?.inscricoes_eventos) && db.inscricoes_eventos.length > 0) {
      return db.inscricoes_eventos;
    }
    try {
      const cached = localStorage.getItem('gipp_inscricoes_eventos');
      if (cached) return JSON.parse(cached);
    } catch {}
    return INSCRICOES_INICIAIS;
  }, [db?.inscricoes_eventos]);

  const membros = useMemo(() => db?.membros || [], [db?.membros]);

  // Persist helper
  const saveEventos = (updated: EventoItem[]) => {
    if (setDbState) {
      setDbState((prev: any) => ({ ...prev, eventos: updated }));
    }
    try {
      localStorage.setItem('gipp_eventos', JSON.stringify(updated));
    } catch {}
  };

  const saveInscricoes = (updated: InscricaoItem[]) => {
    if (setDbState) {
      setDbState((prev: any) => ({ ...prev, inscricoes_eventos: updated }));
    }
    try {
      localStorage.setItem('gipp_inscricoes_eventos', JSON.stringify(updated));
    } catch {}
  };

  // Event handlers
  const handleSaveEvento = (evento: EventoItem) => {
    const exists = eventos.some((e) => e.id === evento.id);
    let updated: EventoItem[];
    if (exists) {
      updated = eventos.map((e) => (e.id === evento.id ? evento : e));
      addToast('Evento atualizado com sucesso!', 'success');
    } else {
      updated = [evento, ...eventos];
      addToast('Novo evento cadastrado com sucesso!', 'success');
    }
    saveEventos(updated);
  };

  const handleDeleteEvento = async (eventoId: string) => {
    if (await appConfirm({ title: 'Excluir Evento', message: 'Tem certeza que deseja excluir este evento e seus registros?', variant: 'danger' })) {
      const updatedEvts = eventos.filter((e) => e.id !== eventoId);
      const updatedIns = inscricoes.filter((i) => i.eventoId !== eventoId);
      saveEventos(updatedEvts);
      saveInscricoes(updatedIns);
      addToast('Evento excluído com sucesso.', 'info');
    }
  };

  const handleDuplicateEvento = (evento: EventoItem) => {
    const duplicated: EventoItem = {
      ...evento,
      id: `evt_${Date.now()}`,
      nome: `${evento.nome} (Cópia)`,
      criadoEm: new Date().toISOString(),
      atualizadoEm: new Date().toISOString(),
    };
    saveEventos([duplicated, ...eventos]);
    addToast('Evento duplicado com sucesso!', 'success');
  };

  // Registration handlers
  const handleSaveInscricao = (ins: InscricaoItem) => {
    const exists = inscricoes.some((i) => i.id === ins.id);
    let updated: InscricaoItem[];
    if (exists) {
      updated = inscricoes.map((i) => (i.id === ins.id ? ins : i));
      addToast('Inscrição atualizada com sucesso!', 'success');
    } else {
      updated = [ins, ...inscricoes];
      addToast('Inscrição adicionada com sucesso!', 'success');
    }
    saveInscricoes(updated);
  };

  const handleDeleteInscricao = async (insId: string) => {
    if (await appConfirm({ title: 'Remover Inscrição', message: 'Deseja realmente remover esta inscrição?', variant: 'danger' })) {
      const updated = inscricoes.filter((i) => i.id !== insId);
      saveInscricoes(updated);
      addToast('Inscrição removida.', 'info');
    }
  };

  const handleTogglePagamento = (insId: string) => {
    const updated = inscricoes.map((ins) => {
      if (ins.id === insId) {
        const next: StatusPagamento = ins.statusPagamento === 'pago' ? 'nao_pago' : 'pago';
        return { ...ins, statusPagamento: next, valorPago: next === 'pago' ? (ins.valorPago || 50) : 0 };
      }
      return ins;
    });
    saveInscricoes(updated);
    addToast('Status de pagamento atualizado!', 'success');
  };

  const handleTogglePresenca = (insId: string) => {
    const updated = inscricoes.map((ins) => {
      if (ins.id === insId) {
        const next = !ins.presente;
        return {
          ...ins,
          presente: next,
          checkInEm: next ? new Date().toISOString() : undefined,
        };
      }
      return ins;
    });
    saveInscricoes(updated);
    addToast('Presença atualizada com sucesso!', 'success');
  };

  // Fast Check-in confirmation from scanner
  const handleCheckinConfirm = (insId: string) => {
    const updated = inscricoes.map((ins) => {
      if (ins.id === insId) {
        return {
          ...ins,
          presente: true,
          checkInEm: new Date().toISOString(),
        };
      }
      return ins;
    });
    saveInscricoes(updated);
  };

  // =========================================================================
  // 1. MEMBER PORTAL VIEW (Used strictly inside Portal de Membros)
  // No administrative toggles, no leadership options, 100% member-centric.
  // =========================================================================
  if (isPortalMode) {
    return (
      <div className="min-h-full bg-slate-50/70 dark:bg-slate-950/60 p-4 md:p-6 font-sans space-y-5">
        {/* Portal de Membro Header */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-xs border border-slate-200/80 dark:border-slate-800 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-violet-50 dark:bg-violet-500/15 text-violet-600 dark:text-violet-400 border border-violet-100 dark:border-violet-500/20 flex items-center justify-center shrink-0">
              <CalendarDays size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-500/15 px-2.5 py-0.5 rounded-md border border-violet-200/80 dark:border-violet-500/25">
                  Portal do Membro
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">Cursos, Retiros &amp; Conferências</span>
              </div>
              <h1 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mt-0.5">
                Inscrições Online &amp; Eventos
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Consulte os eventos disponíveis, confirme sua inscrição com 1 clique e acesse seu voucher com QR Code.
              </p>
            </div>
          </div>

          {onClose && (
            <button
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors flex items-center gap-2 self-start md:self-auto cursor-pointer"
            >
              <ArrowLeft size={15} />
              <span>Voltar ao Início</span>
            </button>
          )}
        </div>

        {/* Member Component */}
        <PortalMembroInscricoes
          user={user}
          eventos={eventos}
          inscricoes={inscricoes}
          onNovaInscricaoMembro={handleSaveInscricao}
          onCancelarInscricao={handleDeleteInscricao}
          igrejaNome={db?.igreja?.nome}
          igrejaPix={db?.igreja?.chave_pix}
          addToast={addToast}
        />
      </div>
    );
  }

  // =========================================================================
  // 2. ÁREA ADMINISTRATIVA (Secretaria Eclesiástica / Gestão & Liderança)
  // Full leadership control: Eventos, Inscrições, Comunicação, Check-in
  // =========================================================================
  const totalInscritos = inscricoes.length;
  const totalPresentes = inscricoes.filter((i) => i.presente).length;
  const taxaPresenca = totalInscritos > 0 ? Math.round((totalPresentes / totalInscritos) * 100) : 0;

  return (
    <div className="min-h-full bg-slate-50/70 dark:bg-slate-950/60 p-3 md:p-6 font-sans space-y-5">
      {/* Top Header - Secretaria Eclesiástica */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-xs border border-slate-200/80 dark:border-slate-800 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-violet-50 dark:bg-violet-500/15 text-violet-600 dark:text-violet-400 border border-violet-100 dark:border-violet-500/20 flex items-center justify-center shrink-0">
            <CalendarDays size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/15 px-2.5 py-0.5 rounded-md border border-amber-200/80 dark:border-amber-500/25 flex items-center gap-1">
                <ShieldCheck size={12} />
                Secretaria Eclesiástica
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">Área Administrativa (Gestão e Liderança)</span>
            </div>
            <h1 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mt-0.5">
              Inscrições Online &amp; Gestão de Eventos
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Criação de eventos, gerenciamento de inscritos, disparo de comunicados e controle de check-in digital com QR Code.
            </p>
          </div>
        </div>

        {/* Leadership Actions */}
        <div className="flex items-center flex-wrap gap-2 self-start lg:self-auto shrink-0">
          {/* Quick Scanner Action */}
          <button
            onClick={() => {
              if (eventos.length > 0) {
                setCheckinModalEvento(eventos[0]);
              } else {
                addToast('Cadastre um evento primeiro para iniciar o check-in.', 'warning');
              }
            }}
            className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-violet-600 hover:bg-violet-700 text-white transition-colors shadow-xs flex items-center gap-2 cursor-pointer"
          >
            <Camera size={15} />
            <span>Scanner Check-in</span>
          </button>

          {/* Preview Member View Button */}
          <button
            onClick={() => setShowMemberPreviewModal(true)}
            className="px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-violet-700 dark:hover:text-violet-300 bg-slate-50 dark:bg-slate-800 hover:bg-violet-50 dark:hover:bg-violet-500/15 transition-colors border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 cursor-pointer"
            title="Visualizar exatamente como os membros visualizam o portal de inscrições"
          >
            <Eye size={15} />
            <span>Prévia do Membro</span>
          </button>

          {onClose && (
            <button
              onClick={onClose}
              className="p-2.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title="Fechar módulo"
            >
              <X size={18} />
            </button>
          )}
        </div>
      </div>

      {/* Admin Navigation Sub-Tabs */}
      <div className="bg-slate-100/90 dark:bg-slate-800/80 p-1.5 rounded-2xl flex overflow-x-auto custom-scrollbar gap-1.5 border border-slate-200/80 dark:border-slate-700/80">
        <button
          onClick={() => setAdminTab('eventos')}
          className={`px-4 py-2.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
            adminTab === 'eventos'
              ? 'bg-white dark:bg-slate-900 text-violet-700 dark:text-violet-300 shadow-xs border border-slate-200/80 dark:border-slate-700'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent'
          }`}
        >
          <CalendarDays size={15} />
          <span>Cadastro de Eventos ({eventos.length})</span>
        </button>

        <button
          onClick={() => setAdminTab('inscricoes')}
          className={`px-4 py-2.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
            adminTab === 'inscricoes'
              ? 'bg-white dark:bg-slate-900 text-violet-700 dark:text-violet-300 shadow-xs border border-slate-200/80 dark:border-slate-700'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent'
          }`}
        >
          <Users size={15} />
          <span>Gerenciamento de Inscrições ({inscricoes.length})</span>
        </button>

        <button
          onClick={() => setAdminTab('comunicacao')}
          className={`px-4 py-2.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
            adminTab === 'comunicacao'
              ? 'bg-white dark:bg-slate-900 text-violet-700 dark:text-violet-300 shadow-xs border border-slate-200/80 dark:border-slate-700'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent'
          }`}
        >
          <MessageSquare size={15} />
          <span>Comunicação &amp; WhatsApp</span>
        </button>

        <button
          onClick={() => setAdminTab('checkin')}
          className={`px-4 py-2.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
            adminTab === 'checkin'
              ? 'bg-white dark:bg-slate-900 text-violet-700 dark:text-violet-300 shadow-xs border border-slate-200/80 dark:border-slate-700'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent'
          }`}
        >
          <QrCode size={15} />
          <span>Controle de Check-in &amp; Frequência ({totalPresentes}/{totalInscritos})</span>
        </button>
      </div>

      {/* Admin Sub-Tab Contents */}
      {adminTab === 'eventos' && (
        <EventosAdminArea
          eventos={eventos}
          inscricoes={inscricoes}
          onSaveEvento={handleSaveEvento}
          onDeleteEvento={handleDeleteEvento}
          onDuplicateEvento={handleDuplicateEvento}
          onSelectEventoFilter={(evtId) => {
            setSelectedEventoFilter(evtId);
            setAdminTab('inscricoes');
          }}
          onOpenCheckin={(evtId) => {
            const ev = eventos.find((e) => e.id === evtId);
            if (ev) setCheckinModalEvento(ev);
          }}
          igrejaPix={db?.igreja?.chave_pix}
        />
      )}

      {adminTab === 'inscricoes' && (
        <InscricoesAdminTable
          inscricoes={inscricoes}
          eventos={eventos}
          membros={membros}
          selectedEventoFilter={selectedEventoFilter}
          onSelectEventoFilter={setSelectedEventoFilter}
          onSaveInscricao={handleSaveInscricao}
          onDeleteInscricao={handleDeleteInscricao}
          onTogglePagamento={handleTogglePagamento}
          onTogglePresenca={handleTogglePresenca}
          onOpenQrModal={(ins) => {
            const ev = eventos.find((e) => e.id === ins.eventoId);
            if (ev) setCheckinModalEvento(ev);
          }}
        />
      )}

      {adminTab === 'comunicacao' && (
        <ComunicacaoInscritos
          eventos={eventos}
          inscricoes={inscricoes}
          igrejaNome={db?.igreja?.nome}
          igrejaPix={db?.igreja?.chave_pix}
          addToast={addToast}
        />
      )}

      {adminTab === 'checkin' && (
        <div className="space-y-5">
          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">Total de Inscritos</span>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">{totalInscritos}</p>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Todos os eventos cadastrados</span>
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold uppercase tracking-wider">Presentes (Check-in)</span>
              <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">{totalPresentes}</p>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Validados na recepção</span>
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <span className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold uppercase tracking-wider">Ausentes / Pendentes</span>
              <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1 tabular-nums">{totalInscritos - totalPresentes}</p>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Aguardando confirmação</span>
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <span className="text-[11px] text-violet-600 dark:text-violet-400 font-semibold uppercase tracking-wider">Taxa de Presença</span>
              <p className="text-2xl font-bold text-violet-700 dark:text-violet-300 mt-1 tabular-nums">{taxaPresenca}%</p>
              <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 mt-2 overflow-hidden">
                <div 
                  className="bg-violet-600 h-full rounded-full transition-all duration-500" 
                  style={{ width: `${taxaPresenca}%` }}
                />
              </div>
            </div>
          </div>

          {/* Events Check-in Cards */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Controle de Presença por Evento
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Selecione o evento para abrir o scanner com leitura em tempo real e câmera de recepção.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {eventos.map((evt) => {
                const insEvt = inscricoes.filter((i) => i.eventoId === evt.id);
                const presEvt = insEvt.filter((i) => i.presente).length;
                const perc = insEvt.length > 0 ? Math.round((presEvt / insEvt.length) * 100) : 0;
                const config = TIPOS_EVENTO_CONFIG[evt.tipo] || TIPOS_EVENTO_CONFIG.curso;

                return (
                  <div
                    key={evt.id}
                    className="p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-violet-300 dark:hover:border-violet-500/50 transition-colors bg-slate-50/60 dark:bg-slate-800/40 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <span className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-md ${config.badgeColor}`}>
                          {config.label}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 tabular-nums font-medium">
                          <Users size={12} /> {insEvt.length}/{evt.capacidadeMaxima}
                        </span>
                      </div>

                      <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug line-clamp-1">
                        {evt.nome}
                      </h4>

                      <div className="mt-2.5 space-y-1 text-xs text-slate-600 dark:text-slate-400">
                        <p className="flex items-center gap-1.5 truncate">
                          <Calendar size={13} className="text-slate-400 dark:text-slate-500 shrink-0" />
                          {formatEventDates(evt.dataInicio, evt.dataFim)}
                        </p>
                        <p className="flex items-center gap-1.5 truncate tabular-nums">
                          <Clock size={13} className="text-slate-400 dark:text-slate-500 shrink-0" />
                          {evt.horario}
                        </p>
                        <p className="flex items-center gap-1.5 truncate">
                          <MapPin size={13} className="text-slate-400 dark:text-slate-500 shrink-0" />
                          {evt.local}
                        </p>
                      </div>

                      {/* Presence mini progress */}
                      <div className="mt-4 pt-3 border-t border-slate-200/70 dark:border-slate-700/70">
                        <div className="flex items-center justify-between text-xs mb-1.5 tabular-nums">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">Presença: {presEvt}/{insEvt.length}</span>
                          <span className="font-bold text-violet-700 dark:text-violet-300">{perc}%</span>
                        </div>
                        <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-1.5 overflow-hidden">
                          <div 
                            className="bg-emerald-500 h-full rounded-full transition-all" 
                            style={{ width: `${perc}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        onClick={() => setCheckinModalEvento(evt)}
                        className="flex-1 py-2 px-3 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-semibold text-xs transition-colors shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Camera size={14} />
                        <span>Abrir Scanner</span>
                      </button>

                      <button
                        onClick={() => {
                          setSelectedEventoFilter(evt.id);
                          setAdminTab('inscricoes');
                        }}
                        className="py-2 px-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs transition-colors flex items-center justify-center gap-1 cursor-pointer"
                        title="Ver lista de participantes"
                      >
                        <Users size={14} />
                        <span>Inscritos</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Live Check-in Camera / Manual Scanner Modal */}
      {checkinModalEvento && (
        <CheckinScannerModal
          evento={checkinModalEvento}
          inscricoes={inscricoes}
          onCheckinConfirm={handleCheckinConfirm}
          onClose={() => setCheckinModalEvento(null)}
        />
      )}

      {/* Leadership Preview Modal: Visualizar como Membro */}
      {showMemberPreviewModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex flex-col p-4 md:p-8 overflow-hidden animate-entrance">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex-1 flex flex-col overflow-hidden max-w-6xl mx-auto w-full">
            {/* Preview Banner */}
            <div className="bg-amber-50 dark:bg-amber-500/15 border-b border-amber-200 dark:border-amber-500/30 px-5 py-3 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                <span className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300 shrink-0">
                  Modo de Pré-visualização da Secretaria
                </span>
                <span className="text-xs text-amber-700 dark:text-amber-200/80 hidden sm:inline truncate">
                  — Esta é a visão exata que o membro terá no portal. Nenhuma ferramenta administrativa é exibida aqui.
                </span>
              </div>
              <button
                onClick={() => setShowMemberPreviewModal(false)}
                className="px-3.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-amber-100 dark:hover:bg-slate-700 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-500/40 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <X size={14} />
                <span>Fechar Prévia</span>
              </button>
            </div>

            {/* Member Portal Embedded View */}
            <div className="flex-1 overflow-y-auto p-4 md:p-6 custom-scrollbar bg-slate-50/70 dark:bg-slate-950/60">
              <PortalMembroInscricoes
                user={user}
                eventos={eventos}
                inscricoes={inscricoes}
                onNovaInscricaoMembro={handleSaveInscricao}
                onCancelarInscricao={handleDeleteInscricao}
                igrejaNome={db?.igreja?.nome}
                igrejaPix={db?.igreja?.chave_pix}
                addToast={addToast}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
