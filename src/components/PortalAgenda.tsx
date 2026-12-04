import React, { useState, useContext, useMemo } from "react";
import { 
  Calendar, Clock, MapPin, ChevronLeft, ChevronRight, User, 
  CheckCircle2, AlertCircle, Sparkles, Users, Info, Bell, Filter, 
  List, CalendarDays, CalendarClock, ExternalLink, Check,
  Download, Briefcase, CheckCircle, Ban, Watch
} from "lucide-react";
import { ChurchContext } from "../context/ChurchContext";
import { Button, formatDateLocal, getTodayDate } from "../utils/sharedHelpers";
import { getMemberWatchSchedule, downloadMemberScheduleICS } from "../services/smartwatchService";

const PortalAgenda = ({ user, db }) => {
    const { setDoc, doc, dbFirestore, appId, addToast } = useContext(ChurchContext);
    const hoje = new Date().toISOString().split('T')[0];
    const [activeTab, setActiveTab] = useState<'calendario' | 'lista'>('calendario');
    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState<string>(hoje);

    const eventos = (db.agenda || []).sort((a, b) => new Date(a.data).getTime() - new Date(b.data).getTime());
    const futurasEventos = eventos.filter(e => e.data >= hoje);

    const minhasTarefas = (db.tarefas || []).filter((t: any) => 
        (t.equipe || []).some((m: any) => m.id === user.id || m.nome === user.nome)
    );

    const handleRSVP = async (evtId, status) => {
        const evt = db.agenda.find(e => e.id === evtId);
        if (!evt) return;
        const novasPresencas = { ...(evt.presencas || {}), [user.id]: status };
        try {
            await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'agenda', evtId), { presencas: novasPresencas }, { merge: true });
            addToast(status === 'confirmado' ? "Presença confirmada!" : "Ausência informada.", "success");
        } catch (e) {
            addToast("Erro ao atualizar presença.", "error");
        }
    };

    const handleScaleRSVP = async (taskId, status) => {
        const task = db.tarefas.find(t => t.id === taskId);
        if (!task) return;
        const novaEquipe = task.equipe.map((m: any) => 
            (m.id === user.id || m.nome === user.nome) ? { ...m, status_presenca: status } : m
        );
        try {
            await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'tarefas', taskId), { equipe: novaEquipe }, { merge: true });
            addToast(status === 'confirmado' ? "Escala confirmada com sucesso!" : "Ausência informada na escala.", "success");
        } catch (e) {
            addToast("Erro ao atualizar presença na escala.", "error");
        }
    };

    const handleCreateEventICS = (evt: any) => {
        try {
            const ok = downloadMemberScheduleICS(
                [
                    {
                        id: `evt_${evt.id}`,
                        kind: 'evento',
                        title: evt.titulo || 'Evento da Igreja',
                        date: evt.data || hoje,
                        time: evt.hora || '19:00',
                        location: evt.local || 'Templo Sede',
                        details: evt.descricao || `Tipo: ${evt.tipo || 'Programação Oficial'}`,
                        confirmed: evt.presencas?.[user.id] === 'confirmado',
                        sourceEventId: evt.id,
                    },
                ],
                db?.igreja?.nome || 'Igreja',
                user?.nome || 'Membro',
                `evento_${String(evt.titulo || 'gipp').toLowerCase().replace(/[^a-z0-9]+/g, '_')}.ics`
            );
            if (ok) {
                addToast("Exportado com alarmes de 24h e 1h para o calendário do celular e Smartwatch!", "success");
            }
        } catch (e) {
            addToast("Erro ao gerar arquivo de calendário.", "error");
        }
    };

    const handleSyncAllToSmartwatch = () => {
        const items = getMemberWatchSchedule(db, user);
        if (!items.length) {
            addToast("Não há eventos ou escalas futuras para sincronizar no relógio.", "info");
            return;
        }
        downloadMemberScheduleICS(items, db?.igreja?.nome || 'Igreja', user?.nome || 'Membro');
        addToast(`Agenda completa (${items.length} compromissos com alertas) exportada para o seu Smartwatch!`, "success");
    };

    // --- CALENDAR GRID GENERATOR ---
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayOfMonth = new Date(year, month, 1).getDay();

    const calendarDays: any[] = [];
    
    // Fill previous month padding
    for (let i = firstDayOfMonth - 1; i >= 0; i--) {
        const prevDate = new Date(year, month, -i);
        const dStr = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}-${String(prevDate.getDate()).padStart(2, '0')}`;
        calendarDays.push({
            date: prevDate,
            day: prevDate.getDate(),
            dateString: dStr,
            isCurrentMonth: false
        });
    }

    // Fill current month days
    for (let i = 1; i <= daysInMonth; i++) {
        const currDate = new Date(year, month, i);
        const dStr = `${currDate.getFullYear()}-${String(currDate.getMonth() + 1).padStart(2, '0')}-${String(currDate.getDate()).padStart(2, '0')}`;
        calendarDays.push({
            date: currDate,
            day: i,
            dateString: dStr,
            isCurrentMonth: true
        });
    }

    // Fill next month padding
    while (calendarDays.length % 7 !== 0) {
        const nextDate = new Date(year, month + 1, calendarDays.length - firstDayOfMonth - daysInMonth + 1);
        const dStr = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}-${String(nextDate.getDate()).padStart(2, '0')}`;
        calendarDays.push({
            date: nextDate,
            day: nextDate.getDate(),
            dateString: dStr,
            isCurrentMonth: false
        });
    }

    const meses = [
        'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
        'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
    ];

    const handlePrevMonth = () => {
        setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
    };

    const handleNextMonth = () => {
        setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
    };

    const handleSetToday = () => {
        setCurrentDate(new Date());
        setSelectedDate(hoje);
    };

    // Filtered selected day list
    const selectedEvents = eventos.filter(e => e.data === selectedDate);
    const selectedTasks = minhasTarefas.filter(t => t.data === selectedDate);

    return (
        <div className="space-y-6 animate-entrance">
            {/* Header & View Switcher */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200/70 dark:border-amber-500/30 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                        <Calendar size={22}/>
                    </div>
                    <div>
                        <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                            Agenda da Igreja
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                            Visualize eventos, escalas e atividades no calendário ou em lista organizada.
                        </p>
                    </div>
                </div>
                
                <div className="flex flex-wrap items-center gap-2 shrink-0 w-full sm:w-auto">
                    <button
                        onClick={handleSyncAllToSmartwatch}
                        className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
                    >
                        <Watch size={15} className="text-cyan-600 dark:text-cyan-400" />
                        Sincronizar Relógio (.ics)
                    </button>
                    <div className="flex bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200/80 dark:border-slate-700 flex-1 sm:flex-none">
                        <button
                            onClick={() => setActiveTab('calendario')}
                            className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer ${activeTab === 'calendario' ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs border border-slate-200/80 dark:border-slate-700' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-transparent'}`}
                        >
                            <CalendarClock size={15}/> Calendário Mensal
                        </button>
                        <button
                            onClick={() => setActiveTab('lista')}
                            className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer ${activeTab === 'lista' ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs border border-slate-200/80 dark:border-slate-700' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-transparent'}`}
                        >
                            <List size={15}/> Próximos Eventos
                        </button>
                    </div>
                </div>
            </div>

            {activeTab === 'calendario' ? (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Month Grid Card */}
                    <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-5 md:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col">
                        {/* Calendar Controls */}
                        <div className="flex justify-between items-center mb-5 pb-4 border-b border-slate-100 dark:border-slate-800">
                            <h3 className="font-extrabold text-slate-900 dark:text-white text-lg tracking-tight tabular-nums">
                                {meses[month]} de {year}
                            </h3>
                            <div className="flex gap-1.5">
                                <button
                                    onClick={handleSetToday}
                                    className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors border border-slate-200/80 dark:border-slate-700 cursor-pointer"
                                >
                                    Hoje
                                </button>
                                <button
                                    onClick={handlePrevMonth}
                                    className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors border border-slate-200/80 dark:border-slate-700 cursor-pointer"
                                    title="Mês Anterior"
                                >
                                    <ChevronLeft size={16}/>
                                </button>
                                <button
                                    onClick={handleNextMonth}
                                    className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors border border-slate-200/80 dark:border-slate-700 cursor-pointer"
                                    title="Próximo Mês"
                                >
                                    <ChevronRight size={16}/>
                                </button>
                            </div>
                        </div>

                        {/* Weekday Labels */}
                        <div className="grid grid-cols-7 gap-1 md:gap-2 mb-2">
                            {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((d, i) => (
                                <div key={i} className="text-center font-bold text-[10px] md:text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wider py-1">
                                    {d}
                                </div>
                            ))}
                        </div>

                        {/* Days Grid */}
                        <div className="grid grid-cols-7 gap-1.5 md:gap-2">
                            {calendarDays.map((day, idx) => {
                                const dayEvts = eventos.filter(e => e.data === day.dateString);
                                const dayTasks = minhasTarefas.filter(t => t.data === day.dateString);
                                const isSelected = selectedDate === day.dateString;
                                const isTodayDay = day.dateString === hoje;

                                return (
                                    <button
                                        key={idx}
                                        onClick={() => setSelectedDate(day.dateString)}
                                        className={`relative w-full aspect-square flex flex-col items-center justify-between p-1.5 md:p-2 rounded-xl transition-all cursor-pointer ${
                                            isSelected 
                                                ? 'bg-indigo-600 text-white shadow-sm z-10 font-bold border border-indigo-600' 
                                                : day.isCurrentMonth
                                                    ? 'bg-slate-50/70 dark:bg-slate-800/50 hover:bg-indigo-50/70 dark:hover:bg-slate-800 border border-slate-200/70 dark:border-slate-800 text-slate-800 dark:text-slate-100'
                                                    : 'bg-transparent hover:bg-slate-50 dark:hover:bg-slate-800/30 border border-transparent text-slate-300 dark:text-slate-600'
                                        } ${
                                            isTodayDay && !isSelected ? 'ring-2 ring-amber-400 dark:ring-amber-500/80 ring-offset-1 ring-offset-white dark:ring-offset-slate-900' : ''
                                        }`}
                                    >
                                        <span className={`text-xs md:text-sm font-extrabold self-start tabular-nums ${
                                            isSelected 
                                                ? 'text-white' 
                                                : day.isCurrentMonth 
                                                    ? 'text-slate-800 dark:text-slate-100' 
                                                    : 'text-slate-300 dark:text-slate-600'
                                        }`}>
                                            {day.day}
                                        </span>

                                        {/* Grid Indicators */}
                                        <div className="flex gap-1 justify-center items-center w-full mt-auto">
                                            {dayEvts.length > 0 && (
                                                <span 
                                                    className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-amber-300' : 'bg-amber-500'}`} 
                                                    title={`${dayEvts.length} Evento(s)`}
                                                />
                                            )}
                                            {dayTasks.length > 0 && (
                                                <span 
                                                    className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-emerald-300' : 'bg-emerald-500'}`} 
                                                    title={`${dayTasks.length} Escala(s)`}
                                                />
                                            )}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>

                        {/* Legend */}
                        <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-4 text-xs font-semibold">
                            <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Eventos da Igreja
                            </span>
                            <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Suas Escalas / Tarefas
                            </span>
                            <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                                <span className="w-2.5 h-2.5 rounded-full border-2 border-amber-400" /> Hoje
                            </span>
                        </div>
                    </div>

                    {/* Selected Day Details Side Card */}
                    <div className="bg-white dark:bg-slate-900 p-5 md:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col space-y-4">
                        <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                            <span className="text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400 tracking-wider block mb-1">
                                Compromissos do Dia
                            </span>
                            <h4 className="font-extrabold text-slate-900 dark:text-white text-base leading-tight capitalize tabular-nums">
                                {new Date(selectedDate + 'T00:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })}
                            </h4>
                        </div>

                        <div className="flex-1 overflow-y-auto space-y-4 max-h-[350px] lg:max-h-[480px] custom-scrollbar pr-1">
                            {selectedEvents.length === 0 && selectedTasks.length === 0 ? (
                                <div className="text-center py-12 text-slate-400 dark:text-slate-500 flex flex-col items-center justify-center">
                                    <Calendar size={36} className="text-slate-300 dark:text-slate-700 mb-3" />
                                    <p className="text-sm font-bold text-slate-500 dark:text-slate-400">Nenhum compromisso ou escala para este dia.</p>
                                </div>
                            ) : (
                                <>
                                    {/* Selected Day Events */}
                                    {selectedEvents.length > 0 && (
                                        <div className="space-y-3">
                                            <h5 className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-2 flex items-center gap-1.5">
                                                <Calendar size={13}/> Eventos Gerais ({selectedEvents.length})
                                            </h5>
                                            {selectedEvents.map((evt, idx) => {
                                                const rsvpStatus = evt.presencas?.[user.id];
                                                return (
                                                    <div key={evt.id || idx} className="bg-slate-50/70 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200/70 dark:border-slate-800 hover:border-amber-300 dark:hover:border-amber-500/40 transition-colors space-y-3">
                                                        <div className="flex justify-between items-start gap-2">
                                                            <div className="min-w-0">
                                                                <h6 className="font-bold text-slate-900 dark:text-white text-sm truncate">{evt.titulo}</h6>
                                                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap gap-x-2.5 gap-y-1 tabular-nums">
                                                                    <span className="flex items-center gap-1"><Clock size={12}/> {evt.hora}</span>
                                                                    <span className="flex items-center gap-1"><MapPin size={12}/> {evt.local || 'Sede'}</span>
                                                                </p>
                                                            </div>
                                                            <button 
                                                                onClick={() => handleCreateEventICS(evt)}
                                                                className="p-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 border border-slate-200/80 dark:border-slate-700 transition-colors cursor-pointer"
                                                                title="Adicionar ao Calendário (.ics)"
                                                            >
                                                                <Download size={14}/>
                                                            </button>
                                                        </div>

                                                        {/* RSVP Block */}
                                                        <div className="pt-2.5 border-t border-slate-200/70 dark:border-slate-700/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                                            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Você vai participar?</span>
                                                            <div className="flex gap-1.5 self-end">
                                                                <button
                                                                    onClick={() => handleRSVP(evt.id, 'confirmado')}
                                                                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-colors border cursor-pointer ${rsvpStatus === 'confirmado' ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-500/40' : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-emerald-400 hover:text-emerald-600'}`}
                                                                >
                                                                    Vou
                                                                </button>
                                                                <button
                                                                    onClick={() => handleRSVP(evt.id, 'recusado')}
                                                                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-colors border cursor-pointer ${rsvpStatus === 'recusado' ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-300 dark:border-rose-500/40' : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-rose-400 hover:text-rose-600'}`}
                                                                >
                                                                    Não Vou
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}

                                    {/* Selected Day Scales / Tasks */}
                                    {selectedTasks.length > 0 && (
                                        <div className="space-y-3 pt-2">
                                            <h5 className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-2 flex items-center gap-1.5">
                                                <Briefcase size={13}/> Suas Escalas ({selectedTasks.length})
                                            </h5>
                                            {selectedTasks.map((task, idx) => {
                                                const meuStatus = task.equipe?.find((m: any) => m.id === user.id || m.nome === user.nome)?.status_presenca;
                                                return (
                                                    <div key={task.id || idx} className="bg-slate-50/70 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200/70 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-500/40 transition-colors space-y-3">
                                                        <div>
                                                            <h6 className="font-bold text-slate-900 dark:text-white text-sm">{task.descricao}</h6>
                                                            <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 uppercase tracking-wider">{task.categoria}</p>
                                                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1 tabular-nums">
                                                                <Clock size={12}/> {task.hora_inicio || '09:00'} - {task.hora_fim || '11:00'}
                                                            </p>
                                                        </div>

                                                        {/* RSVP Block */}
                                                        <div className="pt-2.5 border-t border-slate-200/70 dark:border-slate-700/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                                            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Confirmar escala?</span>
                                                            <div className="flex gap-1.5 self-end">
                                                                <button
                                                                    onClick={() => handleScaleRSVP(task.id, 'confirmado')}
                                                                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-colors border cursor-pointer ${meuStatus === 'confirmado' ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-500/40' : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-emerald-400 hover:text-emerald-600'}`}
                                                                >
                                                                    Confirmar
                                                                </button>
                                                                <button
                                                                    onClick={() => handleScaleRSVP(task.id, 'recusado')}
                                                                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-colors border cursor-pointer ${meuStatus === 'recusado' ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-300 dark:border-rose-500/40' : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-rose-400 hover:text-rose-600'}`}
                                                                >
                                                                    Declinar
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                </div>
            ) : (
                /* List View Fallback */
                <div className="grid gap-4">
                    {futurasEventos.length > 0 ? futurasEventos.map((evt, i) => {
                        const rsvpStatus = evt.presencas?.[user.id];
                        return (
                            <div key={i} className="bg-white dark:bg-slate-900 p-5 md:p-6 rounded-2xl shadow-xs border border-slate-200/80 dark:border-slate-800 flex flex-col gap-4 hover:border-indigo-300 dark:hover:border-indigo-500/40 transition-colors group animate-entrance">
                                <div className="flex items-center gap-4 sm:gap-5">
                                    <div className="bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-500/30 p-3 rounded-xl text-center min-w-[68px] group-hover:bg-indigo-600 group-hover:text-white group-hover:border-indigo-600 transition-colors tabular-nums">
                                        <div className="text-2xl font-black leading-none">{evt.data.split('-')[2]}</div>
                                        <div className="text-[10px] font-bold uppercase mt-1">{new Date(evt.data + 'T00:00:00').toLocaleString('pt-BR', {month: 'short'})}</div>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex justify-between items-start gap-2 mb-1">
                                            <h4 className="font-bold text-slate-900 dark:text-white text-base sm:text-lg truncate">{evt.titulo}</h4>
                                            <div className="hidden sm:flex items-center gap-2 shrink-0">
                                                <span className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/15 border border-amber-200/70 dark:border-amber-500/30 px-2.5 py-1 rounded-md">
                                                    {evt.tipo}
                                                </span>
                                                <button 
                                                    onClick={() => handleCreateEventICS(evt)}
                                                    className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 border border-slate-200/80 dark:border-slate-700 transition-colors cursor-pointer"
                                                    title="Adicionar ao Calendário (.ics)"
                                                >
                                                    <Download size={14}/>
                                                </button>
                                            </div>
                                        </div>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium flex flex-wrap gap-3 tabular-nums">
                                            <span className="flex items-center gap-1"><Clock size={14}/> {evt.hora}</span>
                                            <span className="flex items-center gap-1"><MapPin size={14}/> {evt.local || 'Templo Sede'}</span>
                                        </p>
                                        {evt.lembrete_push_ativo && (
                                            <div className="flex items-center gap-1.5 mt-2.5 bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200/70 dark:border-indigo-500/20 text-indigo-700 dark:text-indigo-300 rounded-lg px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider w-fit">
                                                <Bell size={11} className="text-indigo-500 dark:text-indigo-400" /> 
                                                Notificação Push 24h Disponível
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* RSVP Block (Agenda) */}
                                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                    <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                                        <CheckCircle size={14}/> Você irá participar?
                                    </p>
                                    <div className="flex gap-2 w-full sm:w-auto">
                                        <button 
                                            onClick={() => handleRSVP(evt.id, 'confirmado')}
                                            className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors border cursor-pointer ${rsvpStatus === 'confirmado' ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-500/40' : 'bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-400 hover:text-emerald-600'}`}
                                        >
                                            <CheckCircle size={14} /> Estarei Presente
                                        </button>
                                        <button 
                                            onClick={() => handleRSVP(evt.id, 'recusado')}
                                            className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors border cursor-pointer ${rsvpStatus === 'recusado' ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-300 dark:border-rose-500/40' : 'bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-rose-400 hover:text-rose-600'}`}
                                        >
                                            <Ban size={14} /> Não Estarei
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    }) : (
                        <div className="bg-white dark:bg-slate-900 p-10 rounded-2xl shadow-xs border border-slate-200/80 dark:border-slate-800 text-center">
                            <Calendar size={44} className="text-slate-300 dark:text-slate-700 mx-auto mb-3"/>
                            <p className="text-slate-500 dark:text-slate-400 font-bold text-sm">Nenhum evento futuro agendado.</p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default PortalAgenda;
export { PortalAgenda };
