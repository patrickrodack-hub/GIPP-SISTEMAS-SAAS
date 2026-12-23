import { callGeminiAI } from "../services/geminiService";
import { CURSOS_DISPONIVEIS as IMPORTED_CURSOS_DISPONIVEIS, getCourseCoverImage } from "./ModuleCoursesData";
import React, { useState, useEffect, useContext, useMemo, useRef } from "react";
import { appAlert } from "../utils/appDialogs";
import { motion, AnimatePresence } from "motion/react";
import { 
  Activity, ArrowRight, Award, Bell, BookOpen, BookOpenText, Bot, Calendar, Camera, 
  CheckCircle, CheckCircle2, CheckSquare, Copy, DollarSign, GraduationCap, 
  HeartHandshake, History, Loader2, Lock, MapPin, Maximize, Minimize, Minus, 
  Music, QrCode, RefreshCw, ShoppingBag, SlidersHorizontal, Sparkles, Star, 
  Trash2, User, Video, Zap, Heart, MessageCircle, Send, PlayCircle, Clock, 
  List, ChevronRight, ChevronLeft, Plus, Edit, Download, ExternalLink, Sliders,
  HelpCircle, Eye, EyeOff, Globe, ShieldCheck, X, Watch
} from "lucide-react";
import { ChurchContext } from "../context/ChurchContext";
import { 
  Button, FormInput, FormSelect, formatDateLocal, getTodayDate, 
  isValidCPF, formatCPF, copyToClipboard, resizeImageAndCompress, 
  playMenuSound, playNotificationSound 
} from "../utils/sharedHelpers";
import { getMemberFuncoesAdm, getMemberPortalAllowedModules } from "../constants/portalPermissions";
import { checkIsMusicoOuLouvor } from "../data/repertorioData";
import { isProdutoExemplo, EXEMPLO_PRODUTO_IDS } from "../data/lojaVirtualData";
import { CachedImage } from "./CachedImage";
import { runMemberSmartwatchPassiveCheck } from "../services/smartwatchService";
import { getMemberPortalPhoto, getMemberPortalPhotoCacheKey } from "../utils/memberPortalPhoto";

const PortalHome = ({ user, db, setView }) => {
    const { notifications, clearAllNotifications, appId } = useContext(ChurchContext);
    const hojeObj = new Date();
    const hoje = hojeObj.toISOString().split('T')[0];
    const currentMonthStr = hojeObj.toISOString().slice(0, 7);
    const currentUser = db.membros.find((m: any) => m.id === user.id) || user;

    const userRolesHome = getMemberFuncoesAdm(currentUser);
    const portalAcessosFuncaoHome = db.igreja?.portal_acessos_funcao || {};
    const defaultModulesHome = getMemberPortalAllowedModules(currentUser, portalAcessosFuncaoHome);
    const allowedModulesHome = currentUser?.portal_permissoes_personalizadas 
        ? defaultModulesHome.filter((mId: string) => currentUser.portal_permissoes_personalizadas.includes(mId))
        : defaultModulesHome;

    const isProfessor = (currentUser.cargo || '').toLowerCase().includes('professor') || 
                        (currentUser.funcao || '').toLowerCase().includes('professor') || 
                        userRolesHome.some(r => r.includes('PROFESSOR')) || 
                        currentUser.nivel === 'master' ||
                        (db.ebd?.turmas || []).some((t: any) => t.prof1_id === currentUser.id || t.prof2_id === currentUser.id || t.prof3_id === currentUser.id);

    const isPastorHome = (currentUser.cargo || '').toLowerCase().includes('pastor') || 
                         (currentUser.cargo || '').toLowerCase().includes('evangelista') || 
                         (currentUser.funcao || '').toLowerCase().includes('pastor') || 
                         userRolesHome.some(r => r === 'PASTOR PRESIDENTE' || r === 'PASTOR AUXILIAR') || 
                         currentUser.nivel === 'master';

    const isPresbiteroHome = (currentUser.cargo || '').toLowerCase().includes('presb') || 
                            (currentUser.cargo || '').toLowerCase().includes('pb.') || 
                            (currentUser.funcao || '').toLowerCase().includes('presb') || 
                            userRolesHome.some(r => r.includes('PRESBITERO'));

    const isAlunoOuCandidatoHome = Boolean(
        currentUser.is_candidato_obreiro || 
        currentUser.aluno_formacao || 
        (currentUser.cargo || '').toLowerCase().includes('candidat') || 
        (currentUser.cargo || '').toLowerCase().includes('aluno form') || 
        (currentUser.funcao || '').toLowerCase().includes('candidat') || 
        (db.candidatos_obreiros || []).some((c: any) => 
            (c.id && (c.id === currentUser.id || c.membroId === currentUser.id || c.membro_id === currentUser.id)) ||
            (c.cpf && currentUser.cpf && c.cpf === currentUser.cpf) ||
            (c.email && currentUser.email && c.email.toLowerCase() === currentUser.email.toLowerCase()) ||
            (c.nome && currentUser.nome && c.nome.toLowerCase().trim() === currentUser.nome.toLowerCase().trim())
        ) ||
        (db.formacao_candidatos || []).some((c: any) => 
            (c.id && (c.id === currentUser.id || c.membroId === currentUser.id || c.membro_id === currentUser.id)) ||
            (c.cpf && currentUser.cpf && c.cpf === currentUser.cpf) ||
            (c.email && currentUser.email && c.email.toLowerCase() === currentUser.email.toLowerCase()) ||
            (c.nome && currentUser.nome && c.nome.toLowerCase().trim() === currentUser.nome.toLowerCase().trim())
        )
    );

    const canAccessFormacaoHome = isAlunoOuCandidatoHome || isPastorHome || isPresbiteroHome || isProfessor || currentUser.nivel === 'master' || userRolesHome.some(r => ['ADMINISTRADOR', 'SUPERINTENDENTE', 'COORDENADOR'].includes(r));
    const isMusicoHome = checkIsMusicoOuLouvor(currentUser, db);
    
    // Espelhamento passivo (zero polling) de novos avisos e compromissos próximos para o Smartwatch do membro
    useEffect(() => {
        if (!appId || !currentUser?.id) return;
        const timer = setTimeout(() => {
            runMemberSmartwatchPassiveCheck({ appId, member: currentUser, db });
        }, 1200);
        return () => clearTimeout(timer);
    }, [appId, currentUser?.id, db?.agenda?.length, db?.tarefas?.length, db?.mural?.length]);

    const [devocional, setDevocional] = useState('');
    const [loadingDev, setLoadingDev] = useState(false);
    const [homeViewTab, setHomeViewTab] = useState<'cockpit' | 'conquistas' | 'linha_tempo' | 'devocional' | 'tudo'>('cockpit');

    // --- ESTADOS E AUXILIARES DO HISTÓRICO DE MEDALHAS ---
    const [isMedalHistoryOpen, setIsMedalHistoryOpen] = useState(false);
    const [isMedalHistoryFullscreen, setIsMedalHistoryFullscreen] = useState(true);
    const [selectedHistoryFilter, setSelectedHistoryFilter] = useState<'all' | 'with_medals'>('with_medals');
    const [medalViewMode, setMedalViewMode] = useState<'timeline' | 'categories'>('timeline');

    const past12MonthsList = useMemo(() => {
        const list: string[] = [];
        const d = new Date();
        for (let i = 0; i < 12; i++) {
            const m = new Date(d.getFullYear(), d.getMonth() - i, 1);
            list.push(m.toISOString().slice(0, 7)); // "YYYY-MM"
        }
        return list;
    }, []);

    const getPast12MonthsList = () => past12MonthsList;

    // Pré-calcula todas as conquistas dos últimos 12 meses em uma única passagem memoizada
    // para evitar 36 varreduras completas em financeiro, tarefas, carnês e mural a cada renderização no celular.
    const achievementsByMonthMap = useMemo(() => {
        const map: Record<string, { monthStr: string; badges: string[]; cursos: any[] }> = {};
        const userId = currentUser.id;
        const userName = currentUser.nome;

        const userFinPagos = (db.financeiro || []).filter((f: any) => f.membro_id === userId && f.status === 'pago');
        const userTarefasConcluidas = (db.tarefas || []).filter(
            (t: any) => t.status === 'Concluido' && (t.equipe || []).some((m: any) => m.id === userId || m.nome === userName)
        );
        const userCarnesMissao = (db.carnes || []).filter(
            (c: any) => c.membro_id === userId && (c.titulo || '').toLowerCase().includes('miss')
        );
        const userMuralPosts = (db.mural || []).filter((m: any) => m.autor_id === userId);
        const userEstudosEbd = currentUser.estudos_ebd_concluidos || [];
        const userCursos = currentUser.cursos_concluidos || [];

        for (const monthStr of past12MonthsList) {
            const unlocked: string[] = [];

            if (userFinPagos.some((f: any) => (f.data_competencia || f.data_pagamento || '').startsWith(monthStr))) {
                unlocked.push('dizimista');
            }
            if (userTarefasConcluidas.some((t: any) => (t.data || '').startsWith(monthStr))) {
                unlocked.push('servo');
            }
            if (userEstudosEbd.some((e: any) => e.mes === monthStr)) {
                unlocked.push('ebd');
            }
            const hasCarneMissao = userCarnesMissao.some((c: any) =>
                (c.parcelas || []).some((p: any) => p.status === 'pago' && (p.data_pagamento || '').startsWith(monthStr))
            );
            const hasFinMissao = userFinPagos.some(
                (f: any) => f.categoria === 'Missões' && (f.data_competencia || f.data_pagamento || '').startsWith(monthStr)
            );
            if (hasCarneMissao || hasFinMissao) {
                unlocked.push('missao');
            }
            if (userMuralPosts.some((m: any) => (m.data || '').startsWith(monthStr))) {
                unlocked.push('comunhao');
            }

            map[monthStr] = {
                monthStr,
                badges: unlocked,
                cursos: userCursos.filter((c: any) => c.mes === monthStr),
            };
        }

        return map;
    }, [
        db.financeiro,
        db.tarefas,
        db.carnes,
        db.mural,
        currentUser.id,
        currentUser.nome,
        currentUser.estudos_ebd_concluidos,
        currentUser.cursos_concluidos,
        past12MonthsList,
    ]);

    const getMonthAchievements = (monthStr: string) => {
        if (achievementsByMonthMap[monthStr]) {
            return achievementsByMonthMap[monthStr];
        }
        return {
            monthStr,
            badges: [] as string[],
            cursos: [] as any[],
        };
    };

    const formatMonthLabel = (monthStr: string) => {
        const [year, month] = monthStr.split('-');
        const meses = [
            'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
            'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
        ];
        const monthIndex = parseInt(month, 10) - 1;
        return `${meses[monthIndex]} de ${year}`;
    };

    const totalHistoricalBadgesCount = useMemo(() => {
        let total = 0;
        past12MonthsList.forEach(m => {
            total += (achievementsByMonthMap[m]?.badges.length || 0);
        });
        return total;
    }, [achievementsByMonthMap, past12MonthsList]);

    const totalHistoricalCoursesCount = (currentUser.cursos_concluidos || []).length;

    const totalActiveMonthsCount = useMemo(() => {
        let count = 0;
        past12MonthsList.forEach(m => {
            const ach = achievementsByMonthMap[m];
            if (ach && (ach.badges.length > 0 || ach.cursos.length > 0)) {
                count++;
            }
        });
        return count;
    }, [achievementsByMonthMap, past12MonthsList]);

    const medalsByCategoryMemo = useMemo(() => {
        const results = {
            'Financeiro': [
                {
                    id: 'dizimista',
                    title: 'Semeador',
                    desc: 'Fidelidade de Dízimos e Ofertas no mês',
                    icon: Award,
                    textColor: 'text-amber-700',
                    grad: 'from-amber-300 via-yellow-500 to-orange-600',
                    glow: 'bg-amber-400',
                    monthsWon: [] as string[]
                },
                {
                    id: 'missao',
                    title: 'Missionário',
                    desc: 'Contribuição e Apoio Missionário no mês',
                    icon: Globe,
                    textColor: 'text-rose-700',
                    grad: 'from-rose-400 via-rose-500 to-rose-700',
                    glow: 'bg-rose-400',
                    monthsWon: [] as string[]
                }
            ],
            'EBD': [
                {
                    id: 'ebd',
                    title: 'Estudo EBD',
                    desc: 'Conclusão de Lição da Escola Bíblica Dominical no mês',
                    icon: BookOpenText,
                    textColor: 'text-blue-700',
                    grad: 'from-blue-400 via-blue-500 to-blue-700',
                    glow: 'bg-blue-400',
                    monthsWon: [] as string[]
                }
            ],
            'Social': [
                {
                    id: 'servo',
                    title: 'Servo Ativo',
                    desc: 'Conclusão de escalas e tarefas ministeriais no mês',
                    icon: ShieldCheck,
                    textColor: 'text-emerald-700',
                    grad: 'from-emerald-400 via-emerald-500 to-emerald-700',
                    glow: 'bg-emerald-400',
                    monthsWon: [] as string[]
                },
                {
                    id: 'comunhao',
                    title: 'Comunhão',
                    desc: 'Interação e partilha no mural da igreja no mês',
                    icon: HeartHandshake,
                    textColor: 'text-fuchsia-700',
                    grad: 'from-fuchsia-400 via-fuchsia-500 to-purple-700',
                    glow: 'bg-fuchsia-400',
                    monthsWon: [] as string[]
                }
            ]
        };

        past12MonthsList.forEach(m => {
            const ach = achievementsByMonthMap[m];
            if (!ach) return;
            ach.badges.forEach(bid => {
                if (bid === 'dizimista') results['Financeiro'][0].monthsWon.push(m);
                if (bid === 'missao') results['Financeiro'][1].monthsWon.push(m);
                if (bid === 'ebd') results['EBD'][0].monthsWon.push(m);
                if (bid === 'servo') results['Social'][0].monthsWon.push(m);
                if (bid === 'comunhao') results['Social'][1].monthsWon.push(m);
            });
        });

        return results;
    }, [achievementsByMonthMap, past12MonthsList]);

    const getMedalsByCategory = () => medalsByCategoryMemo;

    const horaAtual = hojeObj.getHours();
    let saudacaoTempo = "Boa noite";
    if (horaAtual >= 5 && horaAtual < 12) saudacaoTempo = "Bom dia";
    else if (horaAtual >= 12 && horaAtual < 18) saudacaoTempo = "Boa tarde";

    const gerarDevocional = async () => {
        setLoadingDev(true);
        const prompt = `Escreva um devocional cristão curto, inspirador e edificante (máximo 2 parágrafos pequenos) focado em encorajamento e fé. Comece por saudar a pessoa pelo nome: ${currentUser.nome.split(' ')[0]}. Inclua apenas 1 versículo bíblico no texto. Não use introduções, vá direto à mensagem. Retorne bem formatado.`;
        const result = await callGeminiAI(prompt);
        setDevocional(result);
        setLoadingDev(false);
    };

    const inboxItems = [];

    const minhasTarefas = (db.tarefas || []).filter(t => 
        t.status !== 'Concluido' && (t.equipe || []).some(m => m.id === currentUser.id || m.nome === currentUser.nome)
    );
    minhasTarefas.forEach(t => {
        inboxItems.push({
            id: `task_${t.id}`,
            sender: 'Departamento de Escalas',
            subject: `Convocação: ${t.descricao}`,
            date: t.data || hoje,
            icon: CheckSquare,
            bg: 'bg-indigo-100',
            text: 'text-indigo-600',
            isNew: true,
            action: () => setView('portal_tarefas')
        });
    });

    const limiteAgenda = new Date();
    limiteAgenda.setDate(limiteAgenda.getDate() + 7);
    const limiteStr = limiteAgenda.toISOString().split('T')[0];
    
    const proximosEventos = (db.agenda || []).filter(e => e.data >= hoje && e.data <= limiteStr).sort((a,b) => new Date(a.data).getTime() - new Date(b.data).getTime());
    proximosEventos.forEach(e => {
         inboxItems.push({
            id: `evt_${e.id}`,
            sender: 'Comunicação Geral',
            subject: `Agenda: ${e.titulo} em breve!`,
            date: e.data,
            icon: Calendar,
            bg: 'bg-emerald-100',
            text: 'text-emerald-600',
            isNew: e.data === hoje, 
            action: () => setView('portal_agenda')
         });
    });

    const minhaMatricula = db.ebd?.alunos?.find(a => a.membro_id === currentUser.id || a.nome === currentUser.nome);
    if (minhaMatricula) {
        const turma = db.ebd?.turmas?.find(t => t.id === minhaMatricula.turma_id);
        inboxItems.push({
            id: 'ebd_notice',
            sender: 'Escola Dominical (EBD)',
            subject: `Lembrete de aula: Turma ${turma ? turma.nome : 'Ativa'}`,
            date: hoje,
            icon: BookOpen,
            bg: 'bg-blue-100',
            text: 'text-blue-600',
            isNew: false,
            action: () => setView('portal_ebd')
        });
    }

    if (notifications && notifications.length > 0) {
        notifications.forEach((notif: any) => {
            const alreadyExists = inboxItems.some(item => item.id === notif.id);
            if (!alreadyExists) {
                inboxItems.push({
                    id: notif.id,
                    sender: 'Notificação do Sistema',
                    subject: `${notif.title}: ${notif.desc}`,
                    date: hoje,
                    icon: notif.icon || Bell,
                    bg: notif.color === 'rose' ? 'bg-rose-100' : notif.color === 'amber' ? 'bg-amber-100' : 'bg-indigo-100',
                    text: notif.color === 'rose' ? 'text-rose-600' : notif.color === 'amber' ? 'text-amber-600' : 'text-indigo-600',
                    isNew: true,
                    action: () => {
                        if (notif.id.startsWith('tar_')) {
                            setView('portal_tarefas');
                        } else if (notif.id.startsWith('aniv_')) {
                            setView('portal_mural');
                        }
                    }
                });
            }
        });
    }

    inboxItems.sort((a, b) => {
        if (a.isNew && !b.isNew) return -1;
        if (!a.isNew && b.isNew) return 1;
        return new Date(a.date).getTime() - new Date(b.date).getTime();
    });

    // --- LÓGICA DE GAMIFICAÇÃO (MEDALHAS E CONQUISTAS) ---
    // Agora avaliada MENSALMENTE
    const badges = useMemo(() => {
        const unlocked = [];

        // 1. Semeador (Dízimos e Ofertas) - Mensal
        const dizimos = (db.financeiro || []).filter(f => f.membro_id === currentUser.id && f.status === 'pago' && (f.data_competencia || f.data_pagamento || '').startsWith(currentMonthStr));
        if (dizimos.length > 0) unlocked.push('dizimista');

        // 2. Servo Ativo (Tarefas Concluídas) - Mensal
        const tarefasConcluidas = (db.tarefas || []).filter(t => t.status === 'Concluido' && (t.data || '').startsWith(currentMonthStr) && (t.equipe || []).some(m => m.id === currentUser.id || m.nome === currentUser.nome));
        if (tarefasConcluidas.length > 0) unlocked.push('servo');

        // 3. Estudo da EBD - Mensal
        const isEbd = (currentUser.estudos_ebd_concluidos || []).some(e => e.mes === currentMonthStr);
        if (isEbd) unlocked.push('ebd');

        // 4. Coração Missionário - Mensal
        const isMissao = (db.carnes || []).some(c => c.membro_id === currentUser.id && c.titulo.toLowerCase().includes('miss') && (c.parcelas || []).some(p => p.status === 'pago' && (p.data_pagamento || '').startsWith(currentMonthStr))) || 
                         (db.financeiro || []).some(f => f.membro_id === currentUser.id && f.categoria === 'Missões' && f.status === 'pago' && (f.data_competencia || f.data_pagamento || '').startsWith(currentMonthStr));
        if (isMissao) unlocked.push('missao');
        
        // 5. Comunhão Ativa - Mensal
        const isMural = (db.mural || []).some(m => m.autor_id === currentUser.id && (m.data || '').startsWith(currentMonthStr));
        if (isMural) unlocked.push('comunhao');

        return unlocked;
    }, [db, currentUser, currentMonthStr]);

    const BADGE_DEFS = [
        { id: 'ebd', title: 'Estudo EBD', desc: 'Concluiu lição no mês', icon: BookOpenText, textColor: 'text-blue-700', grad: 'from-blue-400 via-blue-500 to-blue-700', glow: 'bg-blue-400' },
        { id: 'servo', title: 'Servo Ativo', desc: 'Escalas do mês', icon: ShieldCheck, textColor: 'text-emerald-700', grad: 'from-emerald-400 via-emerald-500 to-emerald-700', glow: 'bg-emerald-400' },
        { id: 'dizimista', title: 'Semeador', desc: 'Fidelidade do mês', icon: Award, textColor: 'text-amber-700', grad: 'from-amber-300 via-yellow-500 to-orange-600', glow: 'bg-amber-400' },
        { id: 'missao', title: 'Missionário', desc: 'Apoio neste mês', icon: Globe, textColor: 'text-rose-700', grad: 'from-rose-400 via-rose-500 to-rose-700', glow: 'bg-rose-400' },
        { id: 'comunhao', title: 'Comunhão', desc: 'Mural do mês', icon: HeartHandshake, textColor: 'text-fuchsia-700', grad: 'from-fuchsia-400 via-fuchsia-500 to-purple-700', glow: 'bg-fuchsia-400' }
    ];

    const CURSOS_DISPONIVEIS = IMPORTED_CURSOS_DISPONIVEIS;

    const getCourseProgress = (cursoId, modulosConcluidos) => {
        if (!modulosConcluidos || !modulosConcluidos.length) return 0;
        let pfx = '';
        if (cursoId === 'fundamentos_pentecostais') pfx = 'm';
        else if (cursoId === 'teologia_avancada') pfx = 'adv_m';
        else if (cursoId === 'obreiro_de_valor') pfx = 'obr_m';
        else if (cursoId === 'historia_igreja') pfx = 'hist_m';
        else if (cursoId === 'conhecendo_doutrinas') pfx = 'dout_m';
        else if (cursoId === 'jesus_cristo') pfx = 'jc_m';
        else if (cursoId === 'manual_biblico_macarthur') pfx = 'mb_m';
        else if (cursoId === 'licoes_biblicas_defesa_fe') pfx = 'df_m';

        let completed = 0;
        for (let i = 1; i <= 10; i++) {
            if (modulosConcluidos.includes(`${pfx}${i}`)) {
                completed++;
            }
        }
        return Math.round((completed / 10) * 100);
    };

    const unlockedCount = badges.length;
    const cursosConcluidosMes = (currentUser.cursos_concluidos || []).filter(c => c.mes === currentMonthStr);
    const unlockedCursosCount = cursosConcluidosMes.length;
    const totalBadgesCount = BADGE_DEFS.length + CURSOS_DISPONIVEIS.length;

    const totalCursosModules = CURSOS_DISPONIVEIS.reduce((sum, curso: any) => sum + (curso.modulesCount || 10), 0); // Assuming 10 modules per course if not specified
    const modulosConcluidosSoma = (currentUser.modulos_concluidos || []).length;
    
    // Atualização da lógica de nível espiritual incluindo andamento dos cursos
    const nivelSpiritual = totalBadgesCount > 0 
        ? Math.round((((unlockedCount / totalBadgesCount) * 100) + ((modulosConcluidosSoma / totalCursosModules) * 100)) / 2) || Math.round((unlockedCount / totalBadgesCount) * 100) 
        : 0;
        
    const nivelRotulo = (unlockedCount + unlockedCursosCount) === totalBadgesCount + 5 ? "Obreiro Aprovado" : (unlockedCount + unlockedCursosCount) >= 4 ? "Servo Dedicado" : (unlockedCount + unlockedCursosCount) >= 1 ? "Membro Ativo" : "Novo Integrante";

    return (
        <div className="space-y-3 sm:space-y-4 animate-entrance pb-1">
            
            {/* HERO COM STATUS DO PERFIL (RESPONSIVO E COM ESPAÇO OTIMIZADO) */}
            <div className="rounded-2xl bg-slate-900 dark:bg-slate-950 text-white shadow-sm relative overflow-hidden border border-slate-800 p-3.5 sm:p-5 md:p-6 flex items-center justify-between gap-3 sm:gap-5 md:gap-6 group">
                <div className="absolute top-0 right-0 w-72 h-72 bg-gradient-to-br from-emerald-500/30 to-teal-600/20 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none transition-opacity duration-700 group-hover:opacity-90"></div>
                <div className="absolute bottom-0 left-0 w-full h-1/2 bg-gradient-to-t from-slate-950/70 to-transparent pointer-events-none"></div>
                
                {/* FOTO DO USUÁRIO AMPLIADA À ESQUERDA PARA MELHOR EXPOSIÇÃO */}
                <div className="relative z-10 shrink-0 flex items-center justify-center p-0.5">
                    <div className="w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 rounded-full border-2 border-emerald-400/80 overflow-hidden bg-slate-800 flex items-center justify-center shadow-lg relative group/foto shrink-0 ring-4 ring-emerald-500/15">
                        <CachedImage
                            src={getMemberPortalPhoto(currentUser)}
                            cacheKey={getMemberPortalPhotoCacheKey(currentUser)}
                            mediaType="avatar"
                            priority
                            alt={currentUser.nome || 'Membro'}
                            className="w-full h-full object-cover"
                            fallback={<User size={48} className="text-slate-400"/>}
                        />
                        <button
                            type="button"
                            onClick={() => setView('portal_perfil')}
                            title="Alterar foto do perfil no portal"
                            className="absolute inset-0 bg-slate-950/65 flex flex-col items-center justify-center opacity-0 group-hover/foto:opacity-100 transition-opacity cursor-pointer"
                        >
                            <Camera size={20} className="text-white mb-0.5"/>
                            <span className="text-[9px] font-bold uppercase tracking-wider text-white">Alterar foto</span>
                        </button>
                    </div>
                    <button
                        type="button"
                        onClick={() => setView('portal_perfil')}
                        title="Alterar foto do perfil no Portal de Membros"
                        aria-label="Alterar foto do perfil"
                        className="absolute bottom-0.5 right-0.5 w-8 h-8 rounded-full bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white border-2 border-slate-900 shadow-md flex items-center justify-center transition-all cursor-pointer"
                    >
                        <Camera size={14} />
                    </button>
                </div>
                
                {/* INFORMAÇÕES ALINHADAS À DIREITA (FLUXO DIREITA PARA ESQUERDA) */}
                <div className="relative z-10 flex-1 min-w-0 flex flex-col items-end text-right justify-center gap-1 sm:gap-1.5">
                    {/* BADGES */}
                    <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 justify-end w-full">
                        <span className="bg-emerald-500/15 text-emerald-300 px-2.5 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider inline-block border border-emerald-500/30 shrink-0">
                            {currentUser.cargo || 'Membro Ativo'}
                        </span>
                        {userRolesHome.map((fn: string) => (
                            <span key={fn} className="bg-indigo-500/15 text-indigo-300 px-2.5 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider inline-block border border-indigo-500/30 shrink-0">
                                {fn === 'MUSICO' || fn === 'MÚSICO' ? '🎵 ' : 'ADM: '}{fn}
                            </span>
                        ))}
                    </div>

                    {/* NOME COMPLETO DA IGREJA (CLICÁVEL PARA ABRIR O MAPA DE IGREJAS E ROTAS) */}
                    <button
                        type="button"
                        onClick={() => setView('portal_mapa')}
                        className="flex items-center justify-end gap-1.5 text-slate-300 hover:text-emerald-300 text-[11px] sm:text-xs font-medium leading-tight w-full text-right transition-colors cursor-pointer"
                        title="Abrir mapa da Igreja Sede e Congregações"
                    >
                        <span className="break-words max-w-full text-right">{db.igreja.nome}</span>
                        <MapPin size={12} className="shrink-0 text-emerald-400"/>
                    </button>
                    
                    {/* SAUDAÇÃO COM NOME */}
                    <h2 className="text-lg sm:text-xl md:text-2xl font-extrabold tracking-tight leading-tight text-white">
                        {saudacaoTempo}, {currentUser.nome.split(' ')[0]}!
                    </h2>

                    {/* JORNADA DE FÉ (BOX REDUZIDO E COMPACTO) */}
                    <div className="w-full max-w-[180px] sm:max-w-[220px] bg-slate-800/70 px-2.5 py-1.5 rounded-xl border border-slate-700/70 mt-0.5">
                        <div className="flex justify-between items-center mb-1">
                            <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                                <Activity size={10} className="text-emerald-400 shrink-0"/> Jornada
                            </span>
                            <span className="text-[10px] font-bold text-emerald-400 tabular-nums">{nivelSpiritual}%</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden flex border border-slate-700/60 mb-1">
                            <div className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-700 relative" style={{width: `${nivelSpiritual}%`}}></div>
                        </div>
                        <div className="flex justify-between items-center text-[9px] text-slate-400 font-semibold">
                            <span className="text-slate-300 truncate max-w-[115px]">{nivelRotulo}</span>
                            <span className="tabular-nums">{unlockedCount + unlockedCursosCount} Conq.</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* SELETOR DE ABAS / FLUIDEZ OPERACIONAL (SEM BARRA DE ROLAGEM) */}
            <div className="flex items-center justify-between gap-2 overflow-x-auto no-scrollbar pb-1.5 border-b border-slate-200/80 dark:border-slate-800">
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200/80 dark:border-slate-700 shrink-0">
                    {/* 1. PAINEL RÁPIDO */}
                    <button
                        onClick={() => { setHomeViewTab('cockpit'); playMenuSound(); }}
                        className={`h-8 px-3 rounded-lg text-[11px] font-bold tracking-wide transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0 ${
                            homeViewTab === 'cockpit'
                                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs border border-slate-200/80 dark:border-slate-700'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                    >
                        <Zap size={13} className="text-amber-500" />
                        <span className="whitespace-nowrap">Painel Rápido</span>
                    </button>

                    {/* 2. CONQUISTAS */}
                    <button
                        onClick={() => { setHomeViewTab('conquistas'); playMenuSound(); }}
                        className={`h-8 px-3 rounded-lg text-[11px] font-bold tracking-wide transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0 ${
                            homeViewTab === 'conquistas'
                                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs border border-slate-200/80 dark:border-slate-700'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                    >
                        <Award size={13} className="text-amber-500" />
                        <span className="whitespace-nowrap">Conquistas</span>
                        <span className="inline-flex items-center justify-center min-w-[18px] h-4 px-1.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold leading-none tabular-nums">
                            {unlockedCount + unlockedCursosCount}
                        </span>
                    </button>

                    {/* 3. LINHA DO TEMPO */}
                    <button
                        onClick={() => { setHomeViewTab('linha_tempo'); playMenuSound(); }}
                        className={`h-8 px-3 rounded-lg text-[11px] font-bold tracking-wide transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0 ${
                            homeViewTab === 'linha_tempo'
                                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs border border-slate-200/80 dark:border-slate-700'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                    >
                        <Activity size={13} className="text-indigo-500" />
                        <span className="whitespace-nowrap">Linha do Tempo</span>
                        {notifications && notifications.length > 0 && (
                            <span className="inline-flex items-center justify-center min-w-[18px] h-4 px-1.5 rounded-md bg-rose-500 text-white text-[10px] font-bold leading-none tabular-nums">
                                {notifications.length}
                            </span>
                        )}
                    </button>

                    {/* 4. DEVOCIONAL IA */}
                    <button
                        onClick={() => { setHomeViewTab('devocional'); playMenuSound(); }}
                        className={`h-8 px-3 rounded-lg text-[11px] font-bold tracking-wide transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0 ${
                            homeViewTab === 'devocional'
                                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs border border-slate-200/80 dark:border-slate-700'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                    >
                        <Sparkles size={13} className="text-indigo-500" />
                        <span className="whitespace-nowrap">Devocional IA</span>
                    </button>
                </div>

                {/* 5. VISÃO COMPLETA */}
                <button
                    onClick={() => { 
                        setHomeViewTab(homeViewTab === 'tudo' ? 'cockpit' : 'tudo'); 
                        playMenuSound(); 
                    }}
                    className={`h-9 px-3 rounded-xl text-[11px] font-bold tracking-wide transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0 border ${
                        homeViewTab === 'tudo'
                            ? 'bg-slate-900 dark:bg-indigo-600 text-white border-slate-900 dark:border-indigo-500 shadow-xs'
                            : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 border-slate-200/80 dark:border-slate-800 shadow-xs'
                    }`}
                    title={homeViewTab === 'tudo' ? 'Voltar ao modo Painel Rápido sem rolagem' : 'Exibir todas as seções continuamente'}
                >
                    <SlidersHorizontal size={13} className={homeViewTab === 'tudo' ? 'text-amber-300' : 'text-slate-400'} />
                    <span className="whitespace-nowrap">{homeViewTab === 'tudo' ? 'Modo Painel' : 'Visão Completa'}</span>
                </button>
            </div>

            {/* AÇÕES RÁPIDAS (RENDERIZADO NO PAINEL RÁPIDO E NA VISÃO COMPLETA) */}
            {(homeViewTab === 'cockpit' || homeViewTab === 'tudo') && (
            <div className={`grid grid-cols-3 sm:grid-cols-4 ${isProfessor ? 'md:grid-cols-8' : 'md:grid-cols-7'} gap-2 sm:gap-2.5`}>
                {(!currentUser?.portal_permissoes_personalizadas || allowedModulesHome.includes('portal_mapa')) && (
                    <button onClick={() => setView('portal_mapa')} className="bg-white dark:bg-slate-900 p-2.5 sm:p-3 rounded-2xl border border-emerald-200/80 dark:border-emerald-900/60 shadow-xs hover:shadow-sm hover:border-emerald-400 dark:hover:border-emerald-700 transition-all flex flex-col items-center text-center group cursor-pointer">
                        <div className="w-8 h-8 sm:w-9 sm:h-9 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center mb-1.5 group-hover:bg-emerald-600 group-hover:text-white transition-colors"><MapPin size={17} className="sm:w-5 sm:h-5"/></div>
                        <span className="font-bold text-slate-800 dark:text-slate-100 text-[11px] sm:text-xs truncate max-w-full leading-tight">Igrejas</span>
                        <span className="text-[9px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-tight truncate max-w-full">Mapa &amp; Rotas</span>
                    </button>
                )}
                {(!currentUser?.portal_permissoes_personalizadas || allowedModulesHome.includes('portal_gipp_ia')) && (
                    <button onClick={() => setView('portal_gipp_ia')} className="bg-white dark:bg-slate-900 p-2.5 sm:p-3 rounded-2xl border border-indigo-200/80 dark:border-indigo-900/60 shadow-xs hover:shadow-sm hover:border-indigo-400 dark:hover:border-indigo-700 transition-all flex flex-col items-center text-center group cursor-pointer">
                        <div className="w-8 h-8 sm:w-9 sm:h-9 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 rounded-xl flex items-center justify-center mb-1.5 group-hover:bg-indigo-600 group-hover:text-white transition-colors"><Bot size={17} className="sm:w-5 sm:h-5"/></div>
                        <span className="font-bold text-slate-800 dark:text-slate-100 text-[11px] sm:text-xs truncate max-w-full leading-tight">GIPP IA</span>
                        <span className="text-[9px] font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-tight truncate max-w-full">Assistente</span>
                    </button>
                )}
                {allowedModulesHome.includes('portal_financas') && (
                    <button onClick={() => setView('portal_financas')} className="bg-white dark:bg-slate-900 p-2.5 sm:p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs hover:shadow-sm hover:border-emerald-300 dark:hover:border-emerald-700 transition-all flex flex-col items-center text-center group cursor-pointer">
                        <div className="w-8 h-8 sm:w-9 sm:h-9 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center mb-1.5 group-hover:bg-emerald-600 group-hover:text-white transition-colors"><DollarSign size={17} className="sm:w-5 sm:h-5"/></div>
                        <span className="font-bold text-slate-800 dark:text-slate-100 text-[11px] sm:text-xs truncate max-w-full leading-tight">Dízimos</span>
                        <span className="text-[9px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-tight truncate max-w-full">Ofertar</span>
                    </button>
                )}
                {allowedModulesHome.includes('portal_carteirinha') && (
                    <button onClick={() => setView('portal_carteirinha')} className="bg-white dark:bg-slate-900 p-2.5 sm:p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs hover:shadow-sm hover:border-indigo-300 dark:hover:border-indigo-700 transition-all flex flex-col items-center text-center group cursor-pointer">
                        <div className="w-8 h-8 sm:w-9 sm:h-9 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-xl flex items-center justify-center mb-1.5 group-hover:bg-indigo-600 group-hover:text-white transition-colors"><QrCode size={17} className="sm:w-5 sm:h-5"/></div>
                        <span className="font-bold text-slate-800 dark:text-slate-100 text-[11px] sm:text-xs truncate max-w-full leading-tight">Credencial</span>
                        <span className="text-[9px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-tight truncate max-w-full">Cartão</span>
                    </button>
                )}
                {canAccessFormacaoHome && allowedModulesHome.includes('portal_candidato') && (
                    <button onClick={() => setView('portal_candidato')} className="bg-white dark:bg-slate-900 p-2.5 sm:p-3 rounded-2xl border border-emerald-200/80 dark:border-emerald-900/60 shadow-xs hover:shadow-sm hover:border-emerald-400 dark:hover:border-emerald-700 transition-all flex flex-col items-center text-center group cursor-pointer relative overflow-hidden">
                        <div className="w-8 h-8 sm:w-9 sm:h-9 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center mb-1.5 group-hover:bg-emerald-600 group-hover:text-white transition-colors"><GraduationCap size={17} className="sm:w-5 sm:h-5"/></div>
                        <span className="font-bold text-slate-800 dark:text-slate-100 text-[11px] sm:text-xs truncate max-w-full leading-tight">Formação</span>
                        <span className="text-[9px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-tight truncate max-w-full">CGADB</span>
                    </button>
                )}
                {allowedModulesHome.includes('portal_tarefas') && (
                    <button onClick={() => setView('portal_tarefas')} className="bg-white dark:bg-slate-900 p-2.5 sm:p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs hover:shadow-sm hover:border-amber-300 dark:hover:border-amber-700 transition-all flex flex-col items-center text-center group cursor-pointer">
                        <div className="w-8 h-8 sm:w-9 sm:h-9 bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 rounded-xl flex items-center justify-center mb-1.5 group-hover:bg-amber-500 group-hover:text-white transition-colors"><CheckSquare size={17} className="sm:w-5 sm:h-5"/></div>
                        <span className="font-bold text-slate-800 dark:text-slate-100 text-[11px] sm:text-xs truncate max-w-full leading-tight">Escalas</span>
                        <span className="text-[9px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-tight truncate max-w-full">Tarefas</span>
                    </button>
                )}
                {allowedModulesHome.includes('portal_ebd') && (
                    <button onClick={() => setView('portal_ebd')} className="bg-white dark:bg-slate-900 p-2.5 sm:p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs hover:shadow-sm hover:border-blue-300 dark:hover:border-blue-700 transition-all flex flex-col items-center text-center group cursor-pointer">
                        <div className="w-8 h-8 sm:w-9 sm:h-9 bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 rounded-xl flex items-center justify-center mb-1.5 group-hover:bg-blue-600 group-hover:text-white transition-colors"><BookOpenText size={17} className="sm:w-5 sm:h-5"/></div>
                        <span className="font-bold text-slate-800 dark:text-slate-100 text-[11px] sm:text-xs truncate max-w-full leading-tight">Estudo EBD</span>
                        <span className="text-[9px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-tight truncate max-w-full">Lições</span>
                    </button>
                )}
                <button onClick={() => setView('portal_cursos')} className="bg-white dark:bg-slate-900 p-2.5 sm:p-3 rounded-2xl border border-indigo-200/80 dark:border-indigo-900/60 shadow-xs hover:shadow-sm hover:border-indigo-400 dark:hover:border-indigo-700 transition-all flex flex-col items-center text-center group cursor-pointer">
                    <div className="w-8 h-8 sm:w-9 sm:h-9 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-xl flex items-center justify-center mb-1.5 group-hover:bg-indigo-600 group-hover:text-white transition-colors"><BookOpen size={17} className="sm:w-5 sm:h-5"/></div>
                    <span className="font-bold text-slate-800 dark:text-slate-100 text-[11px] sm:text-xs truncate max-w-full leading-tight">Cursos</span>
                    <span className="text-[9px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-tight truncate max-w-full">Capacitação</span>
                </button>
                <button onClick={() => setView('portal_meet')} className="bg-white dark:bg-slate-900 p-2.5 sm:p-3 rounded-2xl border border-emerald-200/80 dark:border-emerald-900/60 shadow-xs hover:shadow-sm hover:border-emerald-400 dark:hover:border-emerald-700 transition-all flex flex-col items-center text-center group cursor-pointer relative overflow-hidden">
                    <div className="w-8 h-8 sm:w-9 sm:h-9 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center mb-1.5 group-hover:bg-emerald-600 group-hover:text-white transition-colors"><Video size={17} className="sm:w-5 sm:h-5"/></div>
                    <span className="font-bold text-slate-800 dark:text-slate-100 text-[11px] sm:text-xs truncate max-w-full leading-tight">Meet</span>
                    <span className="text-[9px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-tight truncate max-w-full">Vídeo</span>
                </button>
                <button onClick={() => setView('portal_loja')} className="bg-white dark:bg-slate-900 p-2.5 sm:p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs hover:shadow-sm hover:border-amber-300 dark:hover:border-amber-700 transition-all flex flex-col items-center text-center group cursor-pointer">
                    <div className="w-8 h-8 sm:w-9 sm:h-9 bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 rounded-xl flex items-center justify-center mb-1.5 group-hover:bg-amber-500 group-hover:text-white transition-colors"><ShoppingBag size={17} className="sm:w-5 sm:h-5"/></div>
                    <span className="font-bold text-slate-800 dark:text-slate-100 text-[11px] sm:text-xs truncate max-w-full leading-tight">Loja</span>
                    <span className="text-[9px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-tight truncate max-w-full">Produtos</span>
                </button>
                <button onClick={() => setView('portal_smartwatch')} className="bg-white dark:bg-slate-900 p-2.5 sm:p-3 rounded-2xl border border-cyan-200/80 dark:border-cyan-900/60 shadow-xs hover:shadow-sm hover:border-cyan-400 dark:hover:border-cyan-700 transition-all flex flex-col items-center text-center group cursor-pointer">
                    <div className="w-8 h-8 sm:w-9 sm:h-9 bg-cyan-50 dark:bg-cyan-950/50 text-cyan-600 dark:text-cyan-400 rounded-xl flex items-center justify-center mb-1.5 group-hover:bg-cyan-600 group-hover:text-white transition-colors"><Watch size={17} className="sm:w-5 sm:h-5"/></div>
                    <span className="font-bold text-slate-800 dark:text-slate-100 text-[11px] sm:text-xs truncate max-w-full leading-tight">Smartwatch</span>
                    <span className="text-[9px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-tight truncate max-w-full">Relógio</span>
                </button>
                {isMusicoHome && (
                    <button onClick={() => setView('portal_repertorio')} className="bg-white dark:bg-slate-900 p-2.5 sm:p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs hover:shadow-sm hover:border-violet-300 dark:hover:border-violet-700 transition-all flex flex-col items-center text-center group cursor-pointer">
                        <div className="w-8 h-8 sm:w-9 sm:h-9 bg-violet-50 dark:bg-violet-950/50 text-violet-600 dark:text-violet-400 rounded-xl flex items-center justify-center mb-1.5 group-hover:bg-violet-600 group-hover:text-white transition-colors"><Music size={17} className="sm:w-5 sm:h-5"/></div>
                        <span className="font-bold text-slate-800 dark:text-slate-100 text-[11px] sm:text-xs truncate max-w-full leading-tight">Repertório</span>
                        <span className="text-[9px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-tight truncate max-w-full">Cifras</span>
                    </button>
                )}
                {isProfessor && (
                    <button onClick={() => setView('portal_professor_ebd')} className="bg-white dark:bg-slate-900 p-2.5 sm:p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs hover:shadow-sm hover:border-violet-300 dark:hover:border-violet-700 transition-all flex flex-col items-center text-center group cursor-pointer">
                        <div className="w-8 h-8 sm:w-9 sm:h-9 bg-violet-50 dark:bg-violet-950/50 text-violet-600 dark:text-violet-400 rounded-xl flex items-center justify-center mb-1.5 group-hover:bg-violet-600 group-hover:text-white transition-colors"><GraduationCap size={17} className="sm:w-5 sm:h-5"/></div>
                        <span className="font-bold text-slate-800 dark:text-slate-100 text-[11px] sm:text-xs truncate max-w-full leading-tight">Professor</span>
                        <span className="text-[9px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-tight truncate max-w-full">EBD</span>
                    </button>
                )}
            </div>
            )}

            {/* PAINEL RÁPIDO: WIDGETS COMPACTOS DE ALTA FLUIDEZ (ZERO SCROLL) */}
            {homeViewTab === 'cockpit' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 animate-entrance">
                    {/* WIDGET 1: RESUMO DE CONQUISTAS */}
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs transition-all flex flex-col justify-between">
                        <div>
                            <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 dark:border-slate-800">
                                <div className="flex items-center gap-2.5">
                                    <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                                        <Award size={16} />
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm leading-tight">Conquistas & Distintivos</h4>
                                        <p className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wider">Engajamento Mensal</p>
                                    </div>
                                </div>
                                <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/60 dark:border-emerald-800/60 px-2.5 py-0.5 rounded-lg tabular-nums">
                                    {unlockedCount + unlockedCursosCount} desbloqueadas
                                </span>
                            </div>

                            {/* Mini visualizador de distintivos */}
                            <div className="grid grid-cols-5 gap-1.5 py-3">
                                {BADGE_DEFS.map((b) => {
                                    const isUnlocked = badges.includes(b.id);
                                    const IconComp = b.icon;
                                    return (
                                        <div 
                                            key={b.id} 
                                            title={`${b.title}: ${isUnlocked ? 'Desbloqueado!' : 'Pendente'}`}
                                            className={`flex flex-col items-center justify-center p-2 rounded-xl text-center border transition-all ${
                                                isUnlocked 
                                                    ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200/80 dark:border-amber-800/60 text-amber-700 dark:text-amber-300' 
                                                    : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200/60 dark:border-slate-800 text-slate-400 dark:text-slate-500 opacity-65'
                                            }`}
                                        >
                                            <IconComp size={15} className={isUnlocked ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400 dark:text-slate-500'} />
                                            <span className="text-[9px] font-bold mt-1 truncate max-w-full leading-tight">{b.title}</span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Nível: <strong className="text-slate-700 dark:text-slate-200">{nivelRotulo}</strong></span>
                            <button
                                onClick={() => { setHomeViewTab('conquistas'); playMenuSound(); }}
                                className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 flex items-center gap-1 cursor-pointer"
                            >
                                <span>Ver Galeria</span>
                                <ArrowRight size={13} />
                            </button>
                        </div>
                    </div>

                    {/* WIDGET 2: AVISOS & DEVOCIONAL RÁPIDO */}
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs transition-all flex flex-col justify-between">
                        <div>
                            <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 dark:border-slate-800">
                                <div className="flex items-center gap-2.5">
                                    <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                                        <Sparkles size={16} />
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm leading-tight">Palavra & Avisos</h4>
                                        <p className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wider">Comunicação Pastoral</p>
                                    </div>
                                </div>
                                {notifications && notifications.length > 0 ? (
                                    <span className="text-[11px] font-bold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 border border-rose-200/70 dark:border-rose-800/60 px-2.5 py-0.5 rounded-lg tabular-nums">
                                        {notifications.length} avisos
                                    </span>
                                ) : (
                                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 rounded-lg">
                                        Em dia
                                    </span>
                                )}
                            </div>

                            {/* Conteúdo rápido */}
                            <div className="py-3">
                                {inboxItems.length > 0 ? (
                                    <div 
                                        onClick={inboxItems[0].action}
                                        className="p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/50 hover:bg-indigo-50/60 dark:hover:bg-indigo-950/40 border border-slate-200/70 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 transition-all cursor-pointer flex items-center justify-between gap-2"
                                    >
                                        <div className="min-w-0">
                                            <span className="text-[9px] font-bold uppercase text-indigo-600 dark:text-indigo-400 tracking-wider block leading-none mb-1">{inboxItems[0].sender}</span>
                                            <p className="font-bold text-slate-800 dark:text-slate-100 text-xs truncate">{inboxItems[0].subject}</p>
                                        </div>
                                        <span className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold shrink-0 tabular-nums">{inboxItems[0].date === hoje ? 'Hoje' : formatDateLocal(inboxItems[0].date)}</span>
                                    </div>
                                ) : (
                                    <div className="p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-800/50 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
                                        <CheckCircle2 size={15} className="text-emerald-600 dark:text-emerald-400 shrink-0"/>
                                        <span>Sem pendências ou escalas conflitantes no momento!</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                            <button
                                onClick={() => { setHomeViewTab('linha_tempo'); playMenuSound(); }}
                                className="text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center gap-1.5 cursor-pointer"
                            >
                                <Activity size={13} className="text-indigo-500" />
                                <span>Linha do Tempo</span>
                            </button>
                            <button
                                onClick={() => { setHomeViewTab('devocional'); playMenuSound(); }}
                                className="text-xs font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                            >
                                <Sparkles size={13} />
                                <span>Devocional IA</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* --- SECÇÃO DE GAMIFICAÇÃO (CONQUISTAS 3D) --- */}
            {(homeViewTab === 'conquistas' || homeViewTab === 'tudo') && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xs border border-slate-200/80 dark:border-slate-800 overflow-hidden p-4 sm:p-6 md:p-7 relative animate-entrance">
                <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-3 sm:gap-4 mb-6 relative z-10">
                    <div>
                        <h3 className="font-extrabold text-slate-900 dark:text-white text-lg sm:text-xl flex items-center gap-2 tracking-tight">
                            <Award size={22} className="text-amber-500 shrink-0"/> Galeria de Conquistas do Mês
                        </h3>
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">O seu envolvimento ministerial e acadêmico é reconhecido mensalmente.</p>
                    </div>
                    <div className="flex gap-2 flex-wrap items-center">
                        <span className="text-[11px] font-bold bg-slate-900 dark:bg-slate-800 text-emerald-400 px-3 py-1.5 rounded-xl tracking-wide uppercase tabular-nums">
                            {unlockedCount} / {BADGE_DEFS.length} Atividades
                        </span>
                        <span className="text-[11px] font-bold bg-slate-900 dark:bg-slate-800 text-amber-400 px-3 py-1.5 rounded-xl tracking-wide uppercase tabular-nums">
                            {unlockedCursosCount} / {CURSOS_DISPONIVEIS.length} Cursos
                        </span>
                        <button
                            onClick={() => {
                                setIsMedalHistoryOpen(true);
                                playMenuSound();
                            }}
                            className="text-[11px] font-bold bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white px-3.5 py-1.5 rounded-xl tracking-wide uppercase shadow-xs flex items-center gap-1.5 transition-all cursor-pointer"
                        >
                            <History size={13} /> Histórico Completo
                        </button>
                    </div>
                </div>
                
                {/* SESSÃO 1: ATIVIDADES MINISTERIAIS */}
                <h4 className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3 border-b border-slate-100 dark:border-slate-800 pb-2 relative z-10">1. Atividades Ministeriais</h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 sm:gap-4 relative z-10 mb-7">
                    {BADGE_DEFS.map(b => {
                        const isUnlocked = badges.includes(b.id);
                        return (
                            <div key={b.id} className="relative group cursor-default">
                                <div className={`relative flex flex-col items-center justify-center p-4 rounded-2xl border transition-all duration-300 ${isUnlocked ? 'bg-white dark:bg-slate-800/70 border-slate-200/80 dark:border-slate-700 shadow-xs hover:shadow-md hover:-translate-y-0.5' : 'bg-slate-50/70 dark:bg-slate-800/30 border-slate-200/60 dark:border-slate-800 opacity-75 grayscale'}`}>
                                    <div className={`w-12 h-12 sm:w-16 sm:h-16 rounded-full flex items-center justify-center mb-3 relative transition-transform duration-300 ${isUnlocked ? `bg-gradient-to-br ${b.grad} shadow-md group-hover:scale-105` : 'bg-gradient-to-br from-slate-200 to-slate-300 dark:from-slate-700 dark:to-slate-800'}`}>
                                        <div className={`absolute inset-[2px] rounded-full border-2 ${isUnlocked ? 'border-white/30' : 'border-white/40 dark:border-slate-600'}`}></div>
                                        <b.icon className={`w-6 h-6 sm:w-8 sm:h-8 ${isUnlocked ? 'text-white' : 'text-slate-500 dark:text-slate-400'}`} strokeWidth={2.2}/>
                                    </div>
                                    <h4 className={`text-[11px] font-bold uppercase tracking-wide mb-1 text-center truncate w-full ${isUnlocked ? b.textColor : 'text-slate-600 dark:text-slate-400'}`}>{b.title}</h4>
                                    <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 text-center leading-tight line-clamp-2">{b.desc}</p>
                                    {!isUnlocked && (
                                        <div className="absolute inset-0 bg-slate-900/5 dark:bg-slate-950/35 backdrop-blur-[1px] rounded-2xl flex items-center justify-center flex-col gap-1.5 z-10">
                                            <div className="w-8 h-8 bg-white/95 dark:bg-slate-900/95 rounded-full flex items-center justify-center shadow-xs border border-slate-200/70 dark:border-slate-700"><Lock size={13} className="text-slate-500 dark:text-slate-400"/></div>
                                            <span className="text-[9px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 bg-white/95 dark:bg-slate-900/95 px-2.5 py-0.5 rounded-md border border-slate-200/70 dark:border-slate-700">Pendente</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* SESSÃO 2: TROFÉUS ACADÊMICOS */}
                <h4 className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-3 border-b border-slate-100 dark:border-slate-800 pb-2 relative z-10 flex items-center gap-2">
                    <GraduationCap size={15}/> 2. Troféus Acadêmicos (Cursos Concluídos)
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 relative z-10">
                    {CURSOS_DISPONIVEIS.map(curso => {
                        const isUnlocked = cursosConcluidosMes.some(c => c.id === curso.id);
                        const CIcon = curso.icon || GraduationCap;
                        const courseCover = (curso as any).image || getCourseCoverImage(curso.id);
                        const progress = getCourseProgress(curso.id, currentUser.modulos_concluidos);
                        return (
                            <div key={curso.id} onClick={() => setView('portal_cursos')} className="relative group cursor-pointer">
                                <div className={`relative flex flex-col rounded-2xl border overflow-hidden transition-all duration-300 ${isUnlocked ? 'bg-indigo-50/40 dark:bg-indigo-950/25 border-indigo-300 dark:border-indigo-700 shadow-xs hover:shadow-md hover:-translate-y-0.5' : 'bg-white dark:bg-slate-800/40 border-slate-200/80 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-sm'}`}>
                                    {/* Capa Ilustrada do Curso */}
                                    <div className="h-24 sm:h-28 w-full relative overflow-hidden bg-slate-900">
                                        <CachedImage
                                            src={courseCover}
                                            cacheKey={`curso_cap_${curso.id}`}
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                            alt={curso.title}
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                                        <div className={`absolute top-2 left-2 w-7 h-7 rounded-lg flex items-center justify-center shadow-sm ${isUnlocked ? 'bg-gradient-to-br from-amber-400 via-yellow-400 to-orange-500 text-white' : 'bg-white/90 dark:bg-slate-900/90 text-indigo-600 dark:text-indigo-400'}`}>
                                            <CIcon className="w-4 h-4" strokeWidth={2.2}/>
                                        </div>
                                        {isUnlocked ? (
                                            <span className="absolute top-2 right-2 bg-amber-400 text-slate-950 text-[9px] font-black uppercase px-2 py-0.5 rounded-md shadow-xs flex items-center gap-1">
                                                <Star className="w-2.5 h-2.5 fill-slate-950"/> Concluído
                                            </span>
                                        ) : (
                                            <span className="absolute top-2 right-2 bg-indigo-600/90 backdrop-blur-xs text-white text-[9px] font-bold uppercase px-2 py-0.5 rounded-md">
                                                Acessar
                                            </span>
                                        )}
                                    </div>

                                    <div className="p-3 flex flex-col items-center justify-center flex-1">
                                        <h4 className={`text-[11px] font-bold uppercase tracking-wide mb-1 text-center truncate w-full ${isUnlocked ? 'text-indigo-800 dark:text-indigo-300' : 'text-slate-800 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400'}`}>{curso.title}</h4>
                                        
                                        {/* Progress Bar para cursos não concluídos mas iniciados */}
                                        {(!isUnlocked && progress > 0) ? (
                                            <div className="w-full mt-1 px-1 z-20">
                                                <div className="flex justify-between text-[9px] font-bold text-slate-500 dark:text-slate-400 mb-1 tabular-nums">
                                                    <span>Progresso</span>
                                                    <span>{progress}%</span>
                                                </div>
                                                <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                                                    <div className="h-full bg-indigo-500 rounded-full" style={{width: `${progress}%`}}></div>
                                                </div>
                                            </div>
                                        ) : (
                                            <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 text-center leading-tight line-clamp-2 z-20">{isUnlocked ? 'Concluído no mês' : curso.desc}</p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

            </div>
            )}

            {/* TIMELINE DE ATIVIDADES E AVISOS (ABAS LINHA DE TEMPO OU TUDO) */}
            {(homeViewTab === 'linha_tempo' || homeViewTab === 'tudo') && (
                <div className={homeViewTab === 'tudo' ? "grid grid-cols-1 lg:grid-cols-3 gap-5 animate-entrance" : "w-full animate-entrance"}>
                    <div className={`${homeViewTab === 'tudo' ? 'lg:col-span-2' : 'w-full'} bg-white dark:bg-slate-900 rounded-2xl shadow-xs border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6`}>
                        <div className="flex justify-between items-center mb-5 border-b border-slate-100 dark:border-slate-800 pb-3.5">
                            <h3 className="font-extrabold text-slate-900 dark:text-white text-base sm:text-lg flex items-center gap-2 tracking-tight">
                                <Activity size={19} className="text-indigo-500"/> Linha do Tempo
                            </h3>
                            <span className="text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-2.5 py-1 rounded-lg uppercase tracking-wider">Atividades</span>
                        </div>

                        {notifications && notifications.length > 0 && (
                            <div className="mb-5 bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-800/60 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-entrance">
                                <div className="flex items-center gap-3">
                                    <div className="p-2.5 bg-indigo-100 dark:bg-indigo-900/60 text-indigo-600 dark:text-indigo-400 rounded-xl shrink-0">
                                        <Bell size={18} />
                                    </div>
                                    <div className="min-w-0">
                                        <h4 className="text-xs font-bold text-indigo-950 dark:text-indigo-200 uppercase tracking-wide">Alertas do Sistema</h4>
                                        <p className="text-slate-600 dark:text-slate-400 font-medium text-xs leading-tight mt-0.5 tabular-nums">Você possui {notifications.length} notificações que demandam atenção.</p>
                                    </div>
                                </div>
                                <button 
                                    type="button"
                                    onClick={() => {
                                        clearAllNotifications(notifications.map((n: any) => n.id));
                                        playMenuSound();
                                    }}
                                    className="text-[11px] font-bold tracking-wide uppercase text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 bg-white dark:bg-slate-900 hover:bg-rose-50 dark:hover:bg-rose-950/40 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-rose-200 dark:hover:border-rose-800 transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
                                >
                                    <Trash2 size={12} /> Dispensar Alertas
                                </button>
                            </div>
                        )}

                        <div className="relative border-l-2 border-slate-200 dark:border-slate-800 ml-4 space-y-5 pb-2">
                            {inboxItems.length > 0 ? inboxItems.map((msg, i) => (
                                <div key={i} onClick={msg.action} className="relative pl-6 cursor-pointer group">
                                    <div className={`absolute -left-[17px] top-0 w-8 h-8 rounded-full border-4 border-white dark:border-slate-900 flex items-center justify-center shadow-xs transition-transform group-hover:scale-105 ${msg.isNew ? 'bg-indigo-600 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'}`}>
                                        <msg.icon size={12}/>
                                    </div>
                                    <div className={`p-4 rounded-xl border transition-all ${msg.isNew ? 'bg-white dark:bg-slate-800/80 border-indigo-200 dark:border-indigo-800/70 shadow-xs' : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200/70 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-white dark:hover:bg-slate-800/70'}`}>
                                        <div className="flex justify-between items-start mb-1 gap-2">
                                            <span className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider">{msg.sender}</span>
                                            <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 tabular-nums shrink-0">{msg.date === hoje ? 'Hoje' : formatDateLocal(msg.date)}</span>
                                        </div>
                                        <h4 className="font-bold text-slate-800 dark:text-slate-100 text-sm leading-snug">{msg.subject}</h4>
                                    </div>
                                </div>
                            )) : (
                                <div className="pl-6">
                                    <div className="p-8 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50/40 dark:bg-slate-800/20">
                                        <CheckCircle size={32} className="mx-auto text-emerald-500 mb-2"/>
                                        <p className="font-bold text-slate-700 dark:text-slate-200 text-sm">Tudo tranquilo!</p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Nenhum aviso ou convocatória pendente no momento.</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* DEVOCIONAL NO MODO TUDO */}
                    {homeViewTab === 'tudo' && (
                        <div className="space-y-6 flex flex-col">
                            <div className="bg-indigo-50/60 dark:bg-slate-900 rounded-2xl shadow-xs border border-indigo-200/70 dark:border-indigo-900/60 p-6 relative overflow-hidden flex-1 flex flex-col">
                                <div className="relative z-10 flex-1 flex flex-col">
                                    <h3 className="font-extrabold text-indigo-950 dark:text-indigo-200 text-lg flex items-center gap-2 mb-1 tracking-tight"><BookOpen size={20} className="text-indigo-600 dark:text-indigo-400"/> Palavra Diária</h3>
                                    <p className="text-[10px] text-indigo-700/80 dark:text-indigo-400/80 font-bold uppercase tracking-wider mb-5 border-b border-indigo-200/60 dark:border-slate-800 pb-3.5">Gerada pela IA com base no seu perfil</p>
                                    
                                    {!devocional && (
                                        <div className="flex-1 flex flex-col justify-center items-center text-center">
                                            <div className="w-14 h-14 bg-white dark:bg-slate-800 rounded-2xl flex items-center justify-center mb-4 shadow-xs border border-indigo-100 dark:border-slate-700 text-indigo-600 dark:text-indigo-400"><Sparkles size={26}/></div>
                                            <p className="text-sm font-semibold text-indigo-900 dark:text-slate-200 mb-5">Precisa de uma palavra de encorajamento para iniciar o seu dia?</p>
                                            <Button onClick={gerarDevocional} disabled={loadingDev} variant="primary" className="w-full py-3.5 text-sm">
                                                {loadingDev ? <Loader2 size={18} className="animate-spin"/> : <Sparkles size={18}/>} ✨ Gerar Devocional
                                            </Button>
                                        </div>
                                    )}
                                    
                                    {loadingDev && (
                                        <div className="py-10 flex flex-col items-center justify-center text-indigo-600 dark:text-indigo-400 flex-1">
                                            <Loader2 size={36} className="animate-spin mb-3"/>
                                            <p className="font-bold text-sm">Buscando inspiração divina...</p>
                                        </div>
                                    )}
                                    
                                    {devocional && (
                                        <div className="animate-entrance flex-1 flex flex-col">
                                            <div className="prose prose-sm dark:prose-invert text-slate-700 dark:text-slate-200 font-medium leading-relaxed whitespace-pre-wrap flex-1">
                                                {devocional}
                                            </div>
                                            <div className="mt-5 flex gap-2 pt-3.5 border-t border-indigo-200/60 dark:border-slate-800">
                                                <button onClick={() => { copyToClipboard(devocional); appAlert('Copiado para a área de transferência!', 'success'); }} className="flex-1 text-xs font-bold text-indigo-700 dark:text-indigo-300 bg-white dark:bg-slate-800 border border-indigo-200 dark:border-slate-700 px-3 py-2.5 rounded-xl hover:bg-indigo-50 dark:hover:bg-slate-700 transition-colors flex justify-center items-center gap-1.5 cursor-pointer"><Copy size={15}/> Copiar</button>
                                                <button onClick={gerarDevocional} disabled={loadingDev} className="text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors px-3 py-2.5 flex items-center gap-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-indigo-50 dark:hover:bg-slate-700 rounded-xl cursor-pointer"><RefreshCw size={15}/></button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* DEVOCIONAL NO MODO ABA EXCLUSIVA */}
            {homeViewTab === 'devocional' && (
                <div className="w-full animate-entrance">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xs border border-slate-200/80 dark:border-slate-800 p-6 md:p-8 relative overflow-hidden flex flex-col min-h-[400px]">
                        <div className="relative z-10 flex-1 flex flex-col max-w-3xl mx-auto w-full">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4 mb-6">
                                <div>
                                    <h3 className="font-extrabold text-slate-900 dark:text-white text-xl sm:text-2xl flex items-center gap-2 mb-1 tracking-tight">
                                        <BookOpen size={22} className="text-indigo-600 dark:text-indigo-400"/> Devocional e Palavra Diária
                                    </h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Inspirado e personalizado pelo assistente teológico para a sua edificação</p>
                                </div>
                                <button
                                    onClick={gerarDevocional}
                                    disabled={loadingDev}
                                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer shrink-0"
                                >
                                    {loadingDev ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                                    <span>Renovar Palavra</span>
                                </button>
                            </div>
                            
                            {!devocional && !loadingDev && (
                                <div className="flex-1 flex flex-col justify-center items-center text-center py-10">
                                    <div className="w-16 h-16 bg-indigo-50 dark:bg-indigo-950/50 rounded-2xl flex items-center justify-center mb-5 border border-indigo-100 dark:border-indigo-900 text-indigo-600 dark:text-indigo-400">
                                        <Sparkles size={32}/>
                                    </div>
                                    <h4 className="text-lg font-extrabold text-slate-900 dark:text-white mb-2">Mensagem Personalizada do Dia</h4>
                                    <p className="text-sm font-medium text-slate-600 dark:text-slate-400 mb-6 max-w-md">Reflita nas Escrituras e receba uma orientação pastoral adaptada ao seu momento e função na igreja.</p>
                                    <Button onClick={gerarDevocional} disabled={loadingDev} variant="primary" className="py-3 px-7 text-sm">
                                        ✨ Gerar Devocional Agora
                                    </Button>
                                </div>
                            )}
                            
                            {loadingDev && (
                                <div className="py-16 flex flex-col items-center justify-center text-indigo-600 dark:text-indigo-400 flex-1">
                                    <Loader2 size={44} className="animate-spin mb-4"/>
                                    <p className="font-bold text-base">Consultando as Sagradas Escrituras...</p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Gerando reflexão personalizada</p>
                                </div>
                            )}
                            
                            {devocional && (
                                <div className="animate-entrance flex-1 flex flex-col">
                                    <div className="prose prose-slate dark:prose-invert max-w-none text-slate-800 dark:text-slate-200 font-medium leading-relaxed whitespace-pre-wrap flex-1 bg-slate-50/70 dark:bg-slate-800/40 p-6 rounded-2xl border border-slate-200/70 dark:border-slate-800">
                                        {devocional}
                                    </div>
                                    <div className="mt-5 flex flex-wrap gap-2.5 pt-4 border-t border-slate-100 dark:border-slate-800 justify-end">
                                        <button onClick={() => { copyToClipboard(devocional); appAlert('Copiado para a área de transferência!', 'success'); }} className="text-xs font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 px-4 py-2.5 rounded-xl hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors flex items-center gap-1.5 cursor-pointer">
                                            <Copy size={15}/> Copiar Mensagem
                                        </button>
                                        <button onClick={gerarDevocional} disabled={loadingDev} className="text-xs font-bold text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-4 py-2.5 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer">
                                            <RefreshCw size={15}/> Gerar Outra Palavra
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL DETALHADO DO HISTÓRICO DE MEDALHAS */}
            <AnimatePresence>
            {isMedalHistoryOpen && (
                <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    className={`fixed inset-0 z-50 overflow-y-auto bg-slate-950/75 backdrop-blur-sm flex items-center justify-center ${isMedalHistoryFullscreen ? 'p-0' : 'p-4 md:p-6'}`}
                >
                    <motion.div 
                        initial={{ opacity: 0, scale: 0.96, y: 12 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: 12 }}
                        transition={{ type: "spring", stiffness: 260, damping: 24 }}
                        className={`bg-white dark:bg-slate-900 overflow-hidden shadow-2xl border border-slate-200/80 dark:border-slate-800 flex flex-col text-left transition-all duration-300 ${isMedalHistoryFullscreen ? 'w-full h-full min-h-screen max-w-none rounded-none' : 'max-w-6xl w-full max-h-[90vh] rounded-2xl'}`}
                    >
                        
                        {/* Header do Modal */}
                        <div className="bg-slate-900 dark:bg-slate-950 text-white p-5 md:p-6 shrink-0 relative border-b border-slate-800">
                            <div className="absolute top-0 right-0 w-48 h-48 bg-amber-400/20 rounded-full blur-3xl -mr-12 -mt-12 pointer-events-none"></div>
                            <div className="flex justify-between items-center relative z-10 gap-3">
                                <div className="flex items-center gap-3">
                                    <div className="p-2.5 bg-white/10 rounded-xl border border-white/15 text-amber-400 shrink-0">
                                        <History size={22} />
                                    </div>
                                    <div>
                                        <h3 className="text-lg md:text-xl font-extrabold tracking-tight">Histórico de Medalhas e Conquistas</h3>
                                        <p className="text-xs text-slate-300 font-medium">Linha do tempo e conquistas consolidadas de todos os meses anteriores.</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                    <button 
                                        onClick={() => {
                                            setIsMedalHistoryOpen(false);
                                            playMenuSound();
                                        }}
                                        className="p-2 hover:bg-white/10 rounded-xl transition-colors text-slate-300 hover:text-white cursor-pointer"
                                        title="Minimizar"
                                    >
                                        <Minus size={18} />
                                    </button>
                                    <button 
                                        onClick={() => {
                                            setIsMedalHistoryFullscreen(!isMedalHistoryFullscreen);
                                            playMenuSound();
                                        }}
                                        className="p-2 hover:bg-white/10 rounded-xl transition-colors text-slate-300 hover:text-white cursor-pointer"
                                        title={isMedalHistoryFullscreen ? "Restaurar Tamanho" : "Tela Cheia"}
                                    >
                                        {isMedalHistoryFullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
                                    </button>
                                    <button 
                                        onClick={() => {
                                            setIsMedalHistoryOpen(false);
                                            playMenuSound();
                                        }}
                                        className="p-2 hover:bg-rose-500/80 rounded-xl transition-colors text-slate-300 hover:text-white cursor-pointer"
                                        title="Fechar"
                                    >
                                        <X size={18} />
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Placar / Stats Consolidados */}
                        <div className="bg-slate-50/80 dark:bg-slate-900/80 border-b border-slate-200/80 dark:border-slate-800 p-4 md:px-6 grid grid-cols-2 md:grid-cols-4 gap-3 shrink-0">
                            <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 flex items-center gap-3 shadow-xs">
                                <div className="p-2.5 bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 rounded-xl shrink-0">
                                    <Award size={19} />
                                </div>
                                <div>
                                    <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 block leading-none mb-1">Total de Medalhas</span>
                                    <span className="text-base font-extrabold text-slate-900 dark:text-white tabular-nums">{totalHistoricalBadgesCount}</span>
                                </div>
                            </div>

                            <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 flex items-center gap-3 shadow-xs">
                                <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-xl shrink-0">
                                    <GraduationCap size={19} />
                                </div>
                                <div>
                                    <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 block leading-none mb-1">Cursos Concluídos</span>
                                    <span className="text-base font-extrabold text-slate-900 dark:text-white tabular-nums">{totalHistoricalCoursesCount}</span>
                                </div>
                            </div>

                            <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 flex items-center gap-3 shadow-xs">
                                <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 rounded-xl shrink-0">
                                    <Calendar size={19} />
                                </div>
                                <div>
                                    <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 block leading-none mb-1">Meses Ativos</span>
                                    <span className="text-base font-extrabold text-slate-900 dark:text-white tabular-nums">{totalActiveMonthsCount} / 12</span>
                                </div>
                            </div>

                            <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 flex items-center gap-3 shadow-xs">
                                <div className="p-2.5 bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 rounded-xl shrink-0">
                                    <Star size={19} />
                                </div>
                                <div className="min-w-0">
                                    <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 block leading-none mb-1">Perfil Eclesiástico</span>
                                    <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate block max-w-[130px]">{currentUser.cargo || 'Membro'}</span>
                                </div>
                            </div>
                        </div>

                        {/* Filtros e Controle */}
                        <div className="px-5 md:px-6 py-3.5 border-b border-slate-200/80 dark:border-slate-800 flex flex-col md:flex-row justify-between items-center gap-3 shrink-0 bg-white dark:bg-slate-900">
                            {/* Seletor de Modo de Visualização */}
                            <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full md:w-auto">
                                <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200/80 dark:border-slate-700 w-full sm:w-auto">
                                    <button
                                        onClick={() => {
                                            setMedalViewMode('timeline');
                                            playMenuSound();
                                        }}
                                        className={`flex-1 sm:flex-initial px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${medalViewMode === 'timeline' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'}`}
                                    >
                                        <Calendar size={12} /> Linha do Tempo
                                    </button>
                                    <button
                                        onClick={() => {
                                            setMedalViewMode('categories');
                                            playMenuSound();
                                        }}
                                        className={`flex-1 sm:flex-initial px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${medalViewMode === 'categories' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'}`}
                                    >
                                        <Award size={12} /> Por Categoria
                                    </button>
                                </div>

                                {/* Filtro por mês - Apenas exibido em Linha do Tempo */}
                                {medalViewMode === 'timeline' && (
                                    <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200/80 dark:border-slate-700 w-full sm:w-auto">
                                        <button
                                            onClick={() => {
                                                setSelectedHistoryFilter('with_medals');
                                                playMenuSound();
                                            }}
                                            className={`flex-1 sm:flex-initial px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer ${selectedHistoryFilter === 'with_medals' ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
                                        >
                                            Conquistas
                                        </button>
                                        <button
                                            onClick={() => {
                                                setSelectedHistoryFilter('all');
                                                playMenuSound();
                                            }}
                                            className={`flex-1 sm:flex-initial px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer ${selectedHistoryFilter === 'all' ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
                                        >
                                            Todos 12 Meses
                                        </button>
                                    </div>
                                )}
                            </div>
                            
                            <button
                                onClick={() => {
                                    let relatorio = `RELATÓRIO CONSOLIDADO DE MEDALHAS - ${currentUser.nome.toUpperCase()}\n`;
                                    relatorio += `Gerado em ${new Date().toLocaleDateString('pt-BR')}\n`;
                                    relatorio += `===============================================\n\n`;
                                    relatorio += `• Total de Medalhas de Atividades: ${totalHistoricalBadgesCount}\n`;
                                    relatorio += `• Total de Cursos Concluídos: ${totalHistoricalCoursesCount}\n`;
                                    relatorio += `• Meses de Engajamento Ativo: ${totalActiveMonthsCount} de 12 meses analisados\n\n`;
                                    relatorio += `DETALHAMENTO MÊS A MÊS:\n`;
                                    
                                    getPast12MonthsList().forEach(m => {
                                        const res = getMonthAchievements(m);
                                        if (res.badges.length > 0 || res.cursos.length > 0) {
                                            relatorio += `\n[${formatMonthLabel(m).toUpperCase()}]\n`;
                                            if (res.badges.length > 0) {
                                                relatorio += `  - Medalhas de Atividade: ${res.badges.map(bid => BADGE_DEFS.find(b => b.id === bid)?.title || bid).join(', ')}\n`;
                                            }
                                            if (res.cursos.length > 0) {
                                                relatorio += `  - Cursos Concluídos (Troféus): ${res.cursos.map(c => c.title).join(', ')}\n`;
                                            }
                                        }
                                    });
                                    navigator.clipboard.writeText(relatorio);
                                    appAlert('Relatório consolidado de conquistas copiado para a área de transferência!', 'success');
                                }}
                                className="w-full sm:w-auto px-4 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                            >
                                <Copy size={13} /> Copiar Relatório Completo
                            </button>
                        </div>

                        {/* Lista Principal de Conquistas */}
                        <div key={isMedalHistoryFullscreen ? 'full' : 'window'} className="flex-1 overflow-y-auto p-5 md:p-6 bg-slate-50/60 dark:bg-slate-950/40 portal-membro-historico-leitura">
                            
                            {/* VISUALIZAÇÃO POR CATEGORIA */}
                            {medalViewMode === 'categories' ? (
                                <div className="space-y-5">
                                    {/* Categoria Financeiro */}
                                    <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-xs text-slate-800 dark:text-slate-100">
                                        <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
                                            <div className="p-2.5 bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 rounded-xl">
                                                <Award size={18} />
                                            </div>
                                            <div>
                                                <h4 className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider">🏦 Categoria Financeiro</h4>
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Reconhecimento pela fidelidade em dízimos, ofertas e suporte missionário voluntário.</p>
                                            </div>
                                        </div>
                                        
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                            {getMedalsByCategory()['Financeiro'].map((m, idx) => {
                                                const totalTimesWon = m.monthsWon.length;
                                                const isUnlocked = totalTimesWon > 0;
                                                return (
                                                    <div 
                                                        key={m.id} 
                                                        className={`flex gap-3.5 p-4 rounded-xl border transition-all ${
                                                            isUnlocked 
                                                                ? 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-700' 
                                                                : 'bg-slate-50/40 dark:bg-slate-800/20 border-slate-200/50 dark:border-slate-800 opacity-50 grayscale'
                                                        }`}
                                                    >
                                                        <motion.div
                                                            initial={{ opacity: 0, scale: 0.7 }}
                                                            animate={{ opacity: 1, scale: 1 }}
                                                            transition={{ type: 'spring', stiffness: 240, damping: 18, delay: idx * 0.06 }}
                                                            whileHover={isUnlocked ? { scale: 1.08 } : {}}
                                                            className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 shadow-sm ${
                                                                isUnlocked ? `bg-gradient-to-br ${m.grad} text-white` : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                                                            }`}
                                                        >
                                                            <m.icon size={19} strokeWidth={2.3} />
                                                        </motion.div>
                                                        
                                                        <div className="flex-1 min-w-0">
                                                            <div className="flex items-center gap-2 flex-wrap">
                                                                <h5 className={`text-xs font-bold uppercase tracking-wide ${isUnlocked ? m.textColor : 'text-slate-500 dark:text-slate-400'}`}>{m.title}</h5>
                                                                {isUnlocked && (
                                                                    <span className="bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md tabular-nums">
                                                                        Conquistada {totalTimesWon}x
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">{m.desc}</p>
                                                            
                                                            <div className="mt-2.5">
                                                                <p className="text-[9px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider mb-1">Meses de Conquista</p>
                                                                {isUnlocked ? (
                                                                    <div className="flex flex-wrap gap-1">
                                                                        {m.monthsWon.map((mStr) => (
                                                                            <span key={mStr} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-[9px] font-bold px-2 py-0.5 rounded-md uppercase">
                                                                                {formatMonthLabel(mStr).split(' de ')[0]}
                                                                            </span>
                                                                        ))}
                                                                    </div>
                                                                ) : (
                                                                    <p className="text-[10px] font-medium text-slate-400 dark:text-slate-500 italic">Sem registros nos últimos 12 meses.</p>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* Categoria EBD */}
                                    <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-xs text-slate-800 dark:text-slate-100">
                                        <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
                                            <div className="p-2.5 bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 rounded-xl">
                                                <BookOpenText size={18} />
                                            </div>
                                            <div>
                                                <h4 className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider">📚 Categoria Escola Dominical (EBD)</h4>
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Reconhecimento pelo empenho de estudo bíblico e conclusão de lições da Escola Dominical.</p>
                                            </div>
                                        </div>
                                        
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                            {getMedalsByCategory()['EBD'].map((m, idx) => {
                                                const totalTimesWon = m.monthsWon.length;
                                                const isUnlocked = totalTimesWon > 0;
                                                return (
                                                    <div 
                                                        key={m.id} 
                                                        className={`flex gap-3.5 p-4 rounded-xl border transition-all ${
                                                            isUnlocked 
                                                                ? 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-700' 
                                                                : 'bg-slate-50/40 dark:bg-slate-800/20 border-slate-200/50 dark:border-slate-800 opacity-50 grayscale'
                                                        }`}
                                                    >
                                                        <motion.div
                                                            initial={{ opacity: 0, scale: 0.7 }}
                                                            animate={{ opacity: 1, scale: 1 }}
                                                            transition={{ type: 'spring', stiffness: 240, damping: 18, delay: idx * 0.06 }}
                                                            whileHover={isUnlocked ? { scale: 1.08 } : {}}
                                                            className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 shadow-sm ${
                                                                isUnlocked ? `bg-gradient-to-br ${m.grad} text-white` : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                                                            }`}
                                                        >
                                                            <m.icon size={19} strokeWidth={2.3} />
                                                        </motion.div>
                                                        
                                                        <div className="flex-1 min-w-0">
                                                            <div className="flex items-center gap-2 flex-wrap">
                                                                <h5 className={`text-xs font-bold uppercase tracking-wide ${isUnlocked ? m.textColor : 'text-slate-500 dark:text-slate-400'}`}>{m.title}</h5>
                                                                {isUnlocked && (
                                                                    <span className="bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md tabular-nums">
                                                                        Conquistada {totalTimesWon}x
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">{m.desc}</p>
                                                            
                                                            <div className="mt-2.5">
                                                                <p className="text-[9px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider mb-1">Meses de Conquista</p>
                                                                {isUnlocked ? (
                                                                    <div className="flex flex-wrap gap-1">
                                                                        {m.monthsWon.map((mStr) => (
                                                                            <span key={mStr} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-[9px] font-bold px-2 py-0.5 rounded-md uppercase">
                                                                                {formatMonthLabel(mStr).split(' de ')[0]}
                                                                            </span>
                                                                        ))}
                                                                    </div>
                                                                ) : (
                                                                    <p className="text-[10px] font-medium text-slate-400 dark:text-slate-500 italic">Sem lições concluídas nos últimos 12 meses.</p>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* Categoria Social & Comunhão */}
                                    <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-xs text-slate-800 dark:text-slate-100">
                                        <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
                                            <div className="p-2.5 bg-fuchsia-50 dark:bg-fuchsia-950/50 text-fuchsia-700 dark:text-fuchsia-400 rounded-xl">
                                                <HeartHandshake size={18} />
                                            </div>
                                            <div>
                                                <h4 className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider">🤝 Categoria Social & Comunhão</h4>
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Reconhecimento pela dedicação no cumprimento de escalas, tarefas e na fraternidade ativa no mural.</p>
                                            </div>
                                        </div>
                                        
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                            {getMedalsByCategory()['Social'].map((m, idx) => {
                                                const totalTimesWon = m.monthsWon.length;
                                                const isUnlocked = totalTimesWon > 0;
                                                return (
                                                    <div 
                                                        key={m.id} 
                                                        className={`flex gap-3.5 p-4 rounded-xl border transition-all ${
                                                            isUnlocked 
                                                                ? 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-700' 
                                                                : 'bg-slate-50/40 dark:bg-slate-800/20 border-slate-200/50 dark:border-slate-800 opacity-50 grayscale'
                                                        }`}
                                                    >
                                                        <motion.div
                                                            initial={{ opacity: 0, scale: 0.7 }}
                                                            animate={{ opacity: 1, scale: 1 }}
                                                            transition={{ type: 'spring', stiffness: 240, damping: 18, delay: idx * 0.06 }}
                                                            whileHover={isUnlocked ? { scale: 1.08 } : {}}
                                                            className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 shadow-sm ${
                                                                isUnlocked ? `bg-gradient-to-br ${m.grad} text-white` : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                                                            }`}
                                                        >
                                                            <m.icon size={19} strokeWidth={2.3} />
                                                        </motion.div>
                                                        
                                                        <div className="flex-1 min-w-0">
                                                            <div className="flex items-center gap-2 flex-wrap">
                                                                <h5 className={`text-xs font-bold uppercase tracking-wide ${isUnlocked ? m.textColor : 'text-slate-500 dark:text-slate-400'}`}>{m.title}</h5>
                                                                {isUnlocked && (
                                                                    <span className="bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md tabular-nums">
                                                                        Conquistada {totalTimesWon}x
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">{m.desc}</p>
                                                            
                                                            <div className="mt-2.5">
                                                                <p className="text-[9px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider mb-1">Meses de Conquista</p>
                                                                {isUnlocked ? (
                                                                    <div className="flex flex-wrap gap-1">
                                                                        {m.monthsWon.map((mStr) => (
                                                                            <span key={mStr} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-[9px] font-bold px-2 py-0.5 rounded-md uppercase">
                                                                                {formatMonthLabel(mStr).split(' de ')[0]}
                                                                            </span>
                                                                        ))}
                                                                    </div>
                                                                ) : (
                                                                    <p className="text-[10px] font-medium text-slate-400 dark:text-slate-500 italic">Sem registros eclesiais ativos nos últimos 12 meses.</p>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* Categoria Cursos & Teologia */}
                                    <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-xs text-slate-800 dark:text-slate-100">
                                        <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
                                            <div className="p-2.5 bg-violet-50 dark:bg-violet-950/50 text-violet-700 dark:text-violet-400 rounded-xl">
                                                <GraduationCap size={18} />
                                            </div>
                                            <div>
                                                <h4 className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider">🎓 Categoria Acadêmica & Teologia</h4>
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Troféus e títulos de excelência teológica outorgados por conclusão de questionários na Universidade.</p>
                                            </div>
                                        </div>
                                        
                                        {totalHistoricalCoursesCount > 0 ? (
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                                {(currentUser.cursos_concluidos || []).map((c: any, idx: number) => {
                                                    const cursoOriginal = CURSOS_DISPONIVEIS.find(cur => cur.id === c.id);
                                                    const courseCover = (cursoOriginal as any)?.image || getCourseCoverImage(c.id);
                                                    return (
                                                        <div key={c.id || idx} className="flex items-center gap-3.5 bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700 p-3.5 rounded-xl">
                                                            <motion.div
                                                                initial={{ opacity: 0, scale: 0.7 }}
                                                                animate={{ opacity: 1, scale: 1 }}
                                                                transition={{ type: 'spring', stiffness: 240, damping: 18, delay: idx * 0.06 }}
                                                                whileHover={{ scale: 1.08 }}
                                                                className="w-12 h-12 rounded-xl overflow-hidden shrink-0 shadow-xs border border-slate-200 dark:border-slate-700 relative bg-slate-900"
                                                            >
                                                                <CachedImage
                                                                    src={courseCover}
                                                                    cacheKey={`curso_cap_${c.id}`}
                                                                    className="w-full h-full object-cover"
                                                                    alt={c.title || cursoOriginal?.title || 'Curso'}
                                                                />
                                                            </motion.div>
                                                            <div className="min-w-0">
                                                                <h5 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wide truncate">{c.title || cursoOriginal?.title}</h5>
                                                                <p className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mt-0.5">Outorgado em {formatMonthLabel(c.mes)}</p>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        ) : (
                                            <div className="text-center py-8 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50/50 dark:bg-slate-800/20">
                                                <GraduationCap size={32} className="mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                                                <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Nenhum Título Concedido</p>
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">Explore e conclua as lições oficiais na Universidade Teológica para obter seus troféus.</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {getPast12MonthsList()
                                        .map(m => {
                                            const ach = getMonthAchievements(m);
                                            return {
                                                monthStr: m,
                                                ...ach
                                            };
                                        })
                                        .filter(item => {
                                            if (selectedHistoryFilter === 'with_medals') {
                                                return item.badges.length > 0 || item.cursos.length > 0;
                                            }
                                            return true;
                                        })
                                        .map((item) => {
                                            const label = formatMonthLabel(item.monthStr);
                                            const isCurrent = item.monthStr === currentMonthStr;
                                            const totalBadgesThisMonth = item.badges.length;
                                            const totalCursosThisMonth = item.cursos.length;

                                            return (
                                                <div key={item.monthStr} className={`border rounded-2xl p-5 transition-all ${isCurrent ? 'bg-indigo-50/30 dark:bg-indigo-950/20 border-indigo-200 dark:border-indigo-800 ring-1 ring-indigo-500/20' : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'}`}>
                                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
                                                        <div>
                                                            <span className="flex items-center gap-2">
                                                                <h4 className="text-base font-extrabold text-slate-900 dark:text-white">{label}</h4>
                                                                {isCurrent && (
                                                                    <span className="bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md">
                                                                        Mês Atual
                                                                    </span>
                                                                )}
                                                            </span>
                                                            <p className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 mt-0.5 font-mono uppercase tabular-nums">Ref: {item.monthStr}</p>
                                                        </div>
                                                        
                                                        <div className="flex gap-1.5 tabular-nums">
                                                            <span className={`text-[10px] font-bold uppercase px-2.5 py-1 rounded-lg ${totalBadgesThisMonth > 0 ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'}`}>
                                                                {totalBadgesThisMonth} / 5 Atividades
                                                            </span>
                                                            {totalCursosThisMonth > 0 && (
                                                                <span className="text-[10px] font-bold uppercase bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800/60 px-2.5 py-1 rounded-lg flex items-center gap-1">
                                                                    <Star size={10} className="fill-amber-500 text-amber-500" />
                                                                    {totalCursosThisMonth} {totalCursosThisMonth === 1 ? 'Curso' : 'Cursos'}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>

                                                    <div className="space-y-4">
                                                        <div>
                                                            <p className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider mb-2">Medalhas Atribuídas</p>
                                                            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                                                                {BADGE_DEFS.map((b, bIdx) => {
                                                                    const isUnlocked = item.badges.includes(b.id);
                                                                    return (
                                                                        <motion.div 
                                                                            key={b.id} 
                                                                            initial={{ opacity: 0, scale: 0.8 }}
                                                                            animate={{ opacity: 1, scale: 1 }}
                                                                            transition={{ type: 'spring', stiffness: 260, damping: 18, delay: bIdx * 0.03 }}
                                                                            whileHover={isUnlocked ? { scale: 1.04 } : {}}
                                                                            className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all ${
                                                                                isUnlocked 
                                                                                    ? 'bg-white dark:bg-slate-800/70 border-slate-200/80 dark:border-slate-700 shadow-2xs' 
                                                                                    : 'bg-slate-50/50 dark:bg-slate-800/20 border-slate-200/50 dark:border-slate-800 opacity-45 grayscale'
                                                                            }`}
                                                                        >
                                                                            <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                                                                                isUnlocked 
                                                                                    ? `bg-gradient-to-br ${b.grad} text-white` 
                                                                                    : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                                                                            }`}>
                                                                                <b.icon size={14} strokeWidth={2.3} />
                                                                            </div>
                                                                            <div className="min-w-0">
                                                                                <h5 className={`text-[10px] font-bold uppercase tracking-wide truncate ${isUnlocked ? b.textColor : 'text-slate-500 dark:text-slate-400'}`}>{b.title}</h5>
                                                                                <p className="text-[9px] font-semibold text-slate-400 dark:text-slate-500 truncate leading-none mt-0.5">{isUnlocked ? 'Conquistado' : 'Bloqueado'}</p>
                                                                            </div>
                                                                        </motion.div>
                                                                    );
                                                                })}
                                                            </div>
                                                        </div>

                                                        {totalCursosThisMonth > 0 && (
                                                            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                                                                <p className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider mb-2">Cursos Concluídos (Títulos)</p>
                                                                <div className="flex flex-wrap gap-2">
                                                                    {item.cursos.map((c: any, cIdx: number) => {
                                                                        const cursoOriginal = CURSOS_DISPONIVEIS.find(cur => cur.id === c.id);
                                                                        const CIcon = cursoOriginal?.icon || GraduationCap;
                                                                        return (
                                                                            <motion.div 
                                                                                key={c.id || cIdx} 
                                                                                initial={{ opacity: 0, scale: 0.85 }}
                                                                                animate={{ opacity: 1, scale: 1 }}
                                                                                transition={{ type: 'spring', stiffness: 240, damping: 18, delay: cIdx * 0.04 }}
                                                                                whileHover={{ scale: 1.04 }}
                                                                                className="inline-flex items-center gap-2 bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/60 p-2 px-3 rounded-xl cursor-pointer"
                                                                            >
                                                                                <div className="w-6 h-6 bg-amber-400 text-slate-950 rounded-lg flex items-center justify-center shrink-0">
                                                                                    <CIcon size={12} />
                                                                                </div>
                                                                                <span className="text-[10px] font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wide">{c.title || cursoOriginal?.title}</span>
                                                                            </motion.div>
                                                                        );
                                                                    })}
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>

                                                </div>
                                            );
                                        })}

                                    {getPast12MonthsList()
                                        .map(m => getMonthAchievements(m))
                                        .filter(item => {
                                            if (selectedHistoryFilter === 'with_medals') {
                                                return item.badges.length > 0 || item.cursos.length > 0;
                                            }
                                            return true;
                                        }).length === 0 && (
                                            <div className="text-center py-12 text-slate-400">
                                                <Award size={44} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
                                                <p className="font-bold text-sm text-slate-700 dark:text-slate-200">Nenhum Registro de Medalhas nos Últimos 12 Meses</p>
                                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Realize contribuições, participe da EBD, interaja no mural e cumpra escalas para desbloquear medalhas!</p>
                                            </div>
                                        )}
                                </div>
                            )}
                        </div>

                        {/* Footer do Modal */}
                        <div className="bg-slate-50/80 dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-800 p-4 shrink-0 flex justify-end">
                            <button
                                onClick={() => {
                                    setIsMedalHistoryOpen(false);
                                    playMenuSound();
                                }}
                                className="bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-700 text-white font-bold text-xs py-2.5 px-6 rounded-xl shadow-xs cursor-pointer transition-all active:scale-95"
                            >
                                Fechar Histórico
                            </button>
                        </div>

                    </motion.div>
                </motion.div>
            )}
            </AnimatePresence>
        </div>
    );
};

export default PortalHome;
export { PortalHome };
