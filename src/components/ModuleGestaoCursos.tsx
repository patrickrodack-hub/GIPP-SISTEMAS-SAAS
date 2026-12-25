import React, { useState, useEffect, useContext, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { 
  GraduationCap, Users, Clock, Flame, BookOpenText, Shield, 
  ScrollText, BookOpen, Sparkles, ArrowUpCircle, MessageSquare, 
  Award, Send, Search, Filter, ShieldAlert, BadgeInfo, CheckCircle, 
  AlertCircle, Phone, Mail, Calendar, HelpCircle, FileText, Download, Printer, X, Edit
} from 'lucide-react';
import { doc, setDoc, addDoc, collection } from 'firebase/firestore';
import { jsPDF } from 'jspdf';

// Accessing main App's contexts and styling helpers
import { 
  ChurchContext, Button, FormInput, FormSelect, 
  playMenuSound, playNotificationSound, formatDateLocal, safeText 
} from '../App';

import { COURSES_METADATA } from './ModuleCoursesData';
import { SeloOficialGipp } from './print/SeloOficialGipp';
import { CertificateLayoutSelectorBar } from './CertificateLayoutPicker';
import {
  CertificateLayoutId,
  canManageCertificateLayouts,
  getChurchCertificateConfig,
  getCertificateLayoutMeta,
  resolveCertificateLayoutId,
  saveChurchCertificateConfig,
} from '../utils/certificateLayouts';

export default function ModuleGestaoCursos() {
  const { db, setDbState, user, dbFirestore, appId, addToast, setPrintMode, setPrintData, setPreviewOpen } = useContext(ChurchContext);
  const canEditLayouts = useMemo(() => canManageCertificateLayouts(user), [user]);
  
  const [search, setSearch] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('todos');
  const [selectedStatus, setSelectedStatus] = useState('todos'); // todos, ativos, pausados, concluidos
  const [incluirSeloCertEad, setIncluirSeloCertEad] = useState<boolean>(true);
  const [eadCertLayout, setEadCertLayout] = useState<CertificateLayoutId>(() =>
    resolveCertificateLayoutId(db.igreja, 'mod_ead_cursos', null, 'cert_curso')
  );
  const [isSavingEadLayout, setIsSavingEadLayout] = useState(false);

  useEffect(() => {
    setEadCertLayout(resolveCertificateLayoutId(db.igreja, 'mod_ead_cursos', null, 'cert_curso'));
  }, [db.igreja]);
  
  // Modals management
  const [incentiveModal, setIncentiveModal] = useState<any>(null); // student data
  const [certificateModal, setCertificateModal] = useState<any>(null); // certificate data
  
  // Form for incentive emails
  const [messageSubject, setMessageSubject] = useState('');
  const [messageBody, setMessageBody] = useState('');
  const [isSendingMessage, setIsSendingMessage] = useState(false);

  // Load students based on members who registered course progress or completed courses
  const students = useMemo(() => {
    const list = db.membros || [];
    return list.map((m: any) => {
      const modulos_concluidos = m.modulos_concluidos || [];
      const cursos_concluidos = m.cursos_concluidos || [];
      
      // Calculate progress of each course for this student
      const coursesProgress = COURSES_METADATA.map(c => {
        let completed = 0;
        for (let i = 1; i <= c.modulesCount; i++) {
          if (modulos_concluidos.includes(`${c.pfx}${i}`)) {
            completed++;
          }
        }
        const percentage = Math.round((completed / c.modulesCount) * 100);
        const isCompleted = cursos_concluidos.some((cc: any) => cc.id === c.id) || percentage === 100;
        
        return {
          id: c.id,
          title: c.title,
          icon: c.icon,
          percentage,
          completedCount: completed,
          totalCount: c.modulesCount,
          isCompleted
        };
      });

      // Filter to courses that are active/started or completed
      const activeCoursesProgress = coursesProgress.filter(c => c.percentage > 0 || c.isCompleted);
      
      // Calculate inactivity days if they have any progress
      let daysInactive = 0;
      let formattedLastActivity = 'Sem dados';
      if (m.data_ultima_atividade_curso) {
        const lastActDate = new Date(m.data_ultima_atividade_curso);
        const diffTime = Math.abs(Date.now() - lastActDate.getTime());
        daysInactive = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        formattedLastActivity = formatDateLocal(m.data_ultima_atividade_curso);
      } else if (activeCoursesProgress.length > 0) {
        // Fallback for students with progress but no precise timestamp
        daysInactive = 15; // Set an default inactive flag
        formattedLastActivity = 'Sem registro';
      }

      return {
        ...m,
        coursesProgress,
        activeCoursesProgress,
        daysInactive,
        formattedLastActivity,
        hasStarted: activeCoursesProgress.length > 0
      };
    }).filter((m: any) => m.hasStarted);
  }, [db.membros]);

  // General counts
  const stats = useMemo(() => {
    let totalActives = 0;
    let totalPaused = 0;
    let totalCompleted = 0;

    students.forEach((s: any) => {
      const hasAnyIncomplete = s.activeCoursesProgress.some((c: any) => !c.isCompleted);
      const allCompleted = s.activeCoursesProgress.length > 0 && s.activeCoursesProgress.every((c: any) => c.isCompleted);
      
      if (allCompleted) {
        totalCompleted++;
      } else if (s.daysInactive <= 7) {
        totalActives++;
      } else {
        totalPaused++;
      }
    });

    return {
      totalStudents: students.length,
      ativos: totalActives,
      pausados: totalPaused,
      concluidos: totalCompleted
    };
  }, [students]);

  // Filtering students
  const filteredStudents = useMemo(() => {
    return students.filter((s: any) => {
      // Search term filter
      const matchesSearch = safeText(s.nome).toLowerCase().includes(search.toLowerCase()) || 
                            safeText(s.cargo).toLowerCase().includes(search.toLowerCase());
      
      // Course filter
      const matchesCourse = selectedCourse === 'todos' || 
                            s.activeCoursesProgress.some((c: any) => c.id === selectedCourse);
      
      // Status filter
      let matchesStatus = true;
      const allCompleted = s.activeCoursesProgress.length > 0 && s.activeCoursesProgress.every((c: any) => c.isCompleted);
      
      if (selectedStatus === 'ativos') {
        matchesStatus = s.daysInactive <= 7 && !allCompleted;
      } else if (selectedStatus === 'pausados') {
        matchesStatus = s.daysInactive > 7 && !allCompleted;
      } else if (selectedStatus === 'concluidos') {
        matchesStatus = allCompleted;
      }

      return matchesSearch && matchesCourse && matchesStatus;
    });
  }, [students, search, selectedCourse, selectedStatus]);

  // Motivational preset options for incentivizing users
  const templates = [
    {
      label: "🚀 Incentivo Semanal (Dica Prática)",
      subject: "Dica de Estudos: Continue Avançando nos Seus Cursos! 📚📖",
      body: (nome: string, cursoName: string) => `Olá, ${nome}! \n\nQue a graça e a paz de nosso Senhor Jesus Cristo estejam com você!\n\nPassando aqui para incentivar você em sua jornada de crescimento teológico na nossa Academia com o curso "${cursoName}". \n\nO conhecimento da Palavra de Deus santifica a alma e nos prepara para toda boa obra. Separar apenas 10 minutos por dia pode fazer uma grande diferença em sua compreensão espiritual. 😊✨\n\nNão deixe os afazeres do dia a dia esfriarem sua paixão pelo aprendizado. Volte a estudar hoje de onde parou e avance para o próximo módulo! \n\nEstamos torcendo por você e em oração pelos seus estudos! 🙏🔥\n\nFraternalmente,\nCoordenação de Ensino Eclesiástico`
    },
    {
      label: "📚 Foco no Manual Bíblico MacArthur",
      subject: "Estudo Profundo: Conhecendo a Bíblia Livro por Livro! 🛡️📖",
      body: (nome: string) => `Olá, irmão(ã) ${nome}! \n\nO Manual Bíblico do Pr. John MacArthur é um verdadeiro tesouro exegético que nos ajuda a compreender a fundo cada detalhe, contexto histórico, autoria e os grandes temas redentivos de cada livro da Bíblia, da Editora Thomas Nelson Brasil. \n\nPercebemos que você iniciou essa caminhada. Queremos encorajar você a persistir! Estudar o Pentateuco, os Livros Históricos e as belas profecias messiânicas é um privilégio enriquecedor. \n\nFaça um plano simples semanal e avance módulo por módulo! A Palavra de Deus molda nosso caráter e nossa liderança. 🚀\n\nCaso tenha dúvidas acadêmicas, conte com a Mary e seus mentores.\n\nUm forte abraço no amor de Cristo!`
    },
    {
      label: "🔥 Alerta de Pausa nos Estudos (Não Desista!)",
      subject: "Importante: Não pare no meio do caminho! Deus tem o melhor para você! 🙌🌻",
      body: (nome: string, cursoName: string) => `Querido(a) aluno(a) ${nome},\n\nNotamos que já se passaram alguns dias desde a sua última atividade no curso "${cursoName}". Sabemos que o cotidiano pode ser corrido, cheio de pressões e compromissos, mas o tempo dedicado a Deus e ao entendimento de Sua teologia é um investimento eterno. ⏱️💎\n\nEm Lucas 9:62, Jesus nos ensina sobre a perseverança no arado. Queremos que você conclua o que iniciou de forma brilhante e receba o selo e o certificado merecido sob aplauso da igreja.\n\nQue tal acessar agora mesmo a aba "Portal de Cursos" da sua área de membro e fazer ao menos uma lição ou quiz hoje? Vamos juntos nessa jornada! 🌟💪\n\n"Antes, crescei na graça e no conhecimento de nosso Senhor e Salvador Jesus Cristo." - 2 Pedro 3:18\n\nCom carinho,\nSeu Pastor e Equipe Pedagógica`
    },
    {
      label: "🎈 Reta Final (Quase Concluído!)",
      subject: "Quase Lá! Falta muito pouco para sua Formatura e Certificado! 🎓🏆🌟",
      body: (nome: string, cursoName: string) => `Parabéns, ${nome}! \n\nVocê está muito perto de concluir com 100% de aproveitamento o curso "${cursoName}"! 👏👏\n\nA sua constância e determinação são inspiradoras. Falta pouquíssimo para terminarmos todos os módulos e emitirmos o seu Diploma de Conclusão oficial com o selo dourado da igreja.\n\nEscrevo para parabenizar o seu progresso incrível e motivar você a fazer o último esforço nestas últimas lições. Faça o quiz final e comemore conosco essa grande conquista espiritual e cultural. 🏆🎉\n\n"Combati o bom combate, acabei a carreira, guardei a fé..." - 2 Timóteo 4:7\n\nDeus abençoe ricamente!`
    }
  ];

  const handleSelectTemplate = (tpl: any, student: any) => {
    // Determine which course is active to insert in the email template
    const activeCourse = student.activeCoursesProgress[0]?.title || "Curso de Capacitação";
    setMessageSubject(tpl.subject);
    setMessageBody(tpl.body(student.nome, activeCourse));
  };

  const handleSendIncentive = async () => {
    if (!messageSubject.trim() || !messageBody.trim() || !incentiveModal) {
      addToast("Por favor, preencha o assunto e o corpo da mensagem.", "warning");
      return;
    }

    setIsSendingMessage(true);
    playMenuSound();

    try {
      // Standard email structure compatible with SharedEmailModule in App.tsx
      const emailDoc = {
        senderId: user.id,
        senderName: user.nome,
        senderType: 'usuario',
        recipientId: incentiveModal.id,
        recipientName: incentiveModal.nome,
        recipientType: 'membro',
        subject: messageSubject,
        body: messageBody,
        timestamp: new Date().toISOString(),
        readByRecipient: false,
        deletedBySender: false,
        deletedByRecipient: false,
        attachments: []
      };

      await addDoc(collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'emails'), emailDoc);
      addToast(`Mensagem de incentivo enviada com sucesso para ${incentiveModal.nome}! 📨✨`, "success");
      setIncentiveModal(null);
      setMessageSubject('');
      setMessageBody('');
    } catch (err) {
      console.error("Erro ao enviar mensagem de incentivo: ", err);
      addToast("Erro ao enviar mensagem de incentivo.", "error");
    } finally {
      setIsSendingMessage(false);
    }
  };

  const handleSendCertificateEmail = async (student: any, course: any) => {
    try {
      // Generate a high-resolution, professional PDF certificate using jsPDF
      const docPdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4'
      });

      const width = docPdf.internal.pageSize.getWidth();
      const height = docPdf.internal.pageSize.getHeight();

      // Draw a classic double gold border
      docPdf.setDrawColor(180, 140, 60); // Gold
      docPdf.setLineWidth(1.5);
      docPdf.rect(10, 10, width - 20, height - 20);
      
      docPdf.setDrawColor(120, 90, 40); // Darker Gold
      docPdf.setLineWidth(0.5);
      docPdf.rect(12, 12, width - 24, height - 24);

      // Certificate Title Header
      docPdf.setTextColor(120, 90, 40);
      docPdf.setFont('Helvetica', 'bold');
      docPdf.setFontSize(26);
      docPdf.text('CERTIFICADO DE CONCLUSAO', width / 2, 35, { align: 'center' });

      docPdf.setFontSize(10);
      docPdf.setFont('Helvetica', 'normal');
      docPdf.setTextColor(100, 100, 100);
      const churchName = (db.igreja?.nome || 'MINISTERIO LOCAL').toUpperCase();
      docPdf.text(churchName, width / 2, 44, { align: 'center' });

      // Gold Separator line
      docPdf.setDrawColor(180, 140, 60);
      docPdf.setLineWidth(0.5);
      docPdf.line(width / 2 - 30, 49, width / 2 + 30, 49);

      // Middle certificate speech
      docPdf.setTextColor(80, 80, 80);
      docPdf.setFontSize(14);
      docPdf.text('Certificamos para os devidos fins que o(a) aluno(a)', width / 2, 65, { align: 'center' });

      docPdf.setTextColor(20, 20, 20);
      docPdf.setFontSize(20);
      docPdf.setFont('Helvetica', 'bold');
      docPdf.text(student.nome.toUpperCase(), width / 2, 78, { align: 'center' });

      docPdf.setTextColor(80, 80, 80);
      docPdf.setFontSize(13);
      docPdf.setFont('Helvetica', 'normal');
      docPdf.text('concluiu com exito e eminente aproveitamento o Curso de Ensino a Distancia (EAD):', width / 2, 92, { align: 'center' });

      docPdf.setTextColor(180, 120, 40);
      docPdf.setFontSize(18);
      docPdf.setFont('Helvetica', 'bold');
      docPdf.text(course.title.toUpperCase(), width / 2, 106, { align: 'center' });

      docPdf.setTextColor(100, 100, 100);
      docPdf.setFontSize(11);
      docPdf.setFont('Helvetica', 'normal');
      docPdf.text('Cumprindo integralmente a carga horaria e as diretrizes programáticas do curso desenvolvidas nas dependencias do GIPP EAD.', width / 2, 118, { align: 'center' });

      // Issuing Date
      const todayString = new Date().toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric'
      });
      docPdf.text(`Emitido aos ${todayString}`, width / 2, 132, { align: 'center' });

      // Signature line Design
      docPdf.setDrawColor(180, 180, 180);
      docPdf.setLineWidth(0.3);
      docPdf.line(width / 2 - 40, 160, width / 2 + 40, 160);

      docPdf.setFontSize(10);
      docPdf.setFont('Helvetica', 'bold');
      docPdf.setTextColor(40, 40, 40);
      const pastorName = db.igreja?.pastor || 'Pastor Presidente';
      docPdf.text(pastorName, width / 2, 166, { align: 'center' });
      docPdf.setFontSize(8);
      docPdf.setTextColor(120, 120, 120);
      docPdf.text('DIRECAO DA IGREJA EM PARCEIRA ADMINISTRATIVA COM CONSELHO DE ENSINO', width / 2, 172, { align: 'center' });

      // Generate base64 data URI string
      const dataUriString = docPdf.output('datauristring');

      const emailDoc = {
        senderId: user.id,
        senderName: user.nome,
        senderType: 'usuario',
        recipientId: student.id,
        recipientName: student.nome,
        recipientType: 'membro',
        subject: `🏆 Seu Certificado de Conclusão de Curso: ${course.title}!`,
        body: `Parabéns, querido(a) irmão(ã) ${student.nome}!\n\nÉ com enorme alegria que enviamos em anexo o seu Certificado de Conclusão do curso "${course.title}".\n\nVocê concluiu com sucesso todos os módulos do curso EAD com excelente mérito. Seu esforço é motivo de honra e celebração para todos nós!\n\nO certificado digital oficial em alta definição segue em anexo para impressão.\n\nContinue estudando e crescendo na graça e conhecimento!\n\nFraternalmente,\nPastor e Conselho de Ensino`,
        timestamp: new Date().toISOString(),
        readByRecipient: false,
        deletedBySender: false,
        deletedByRecipient: false,
        attachments: [
          {
            name: `CERTIFICADO_${course.title.toUpperCase().replace(/\s+/g, '_')}_${student.nome.toUpperCase().replace(/\s+/g, '_')}.pdf`,
            data: dataUriString
          }
        ]
      };

      await addDoc(collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'emails'), emailDoc);
      addToast(`Mensagem de parabéns e Certificado enviado com anexo para ${student.nome}! 📑🎉`, "success");
    } catch (err) {
      console.error(err);
      addToast("Erro ao processar envio do certificado.", "error");
    }
  };

  const handleSaveEadDefaultLayout = async (layoutId: CertificateLayoutId) => {
    if (!canEditLayouts) {
      addToast('Você não tem permissão para alterar o layout padrão de certificados.', 'warning');
      return;
    }
    setIsSavingEadLayout(true);
    const current = getChurchCertificateConfig(db.igreja);
    const ok = await saveChurchCertificateConfig(
      {
        ...current,
        moduleLayouts: { ...(current.moduleLayouts || {}), mod_ead_cursos: layoutId },
      },
      { dbFirestore, appId, setDbState }
    );
    setIsSavingEadLayout(false);
    const meta = getCertificateLayoutMeta(layoutId);
    addToast(
      ok
        ? `Layout "${meta.nome}" fixado como padrão para Cursos EAD!`
        : `Preferência salva localmente para Cursos EAD.`,
      ok ? 'success' : 'warning'
    );
  };

  const handlePrintCertificate = () => {
    playMenuSound();
    
    // Mount the precise format utilized in ModuleCertificados.tsx for print templates
    const finalData = { 
      igreja: db.igreja, 
      membro: certificateModal.student, 
      incluirSelo: incluirSeloCertEad,
      layoutId: eadCertLayout,
      moduleKey: 'mod_ead_cursos',
      extra: {
        curso: certificateModal.course.title,
        nome_curso: certificateModal.course.title,
        carga_horaria: '40 horas',
        cargo: certificateModal.student.cargo || 'Membro Ativo',
        layoutId: eadCertLayout,
        moduleKey: 'mod_ead_cursos',
      } 
    }; 
    
    setPrintData(finalData); 
    setPrintMode('cert_curso'); 
    setPreviewOpen(true); 
    setCertificateModal(null); // Close preview modal
  };

  return (
    <div className="space-y-6 animate-entrance pb-12 print:p-0 print:border-none">
      
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs p-5 sm:p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 print:hidden">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/70 dark:border-indigo-800/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <GraduationCap size={24} />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              EAD Cursos de Capacitação
            </h2>
            <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm mt-0.5">
              Estatísticas, controle de progresso e incentivos pastorais para estudantes de e-learning.
            </p>
          </div>
        </div>
      </div>

      {/* Stats Cards Dashboard */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 print:hidden">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="w-11 h-11 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/60 dark:border-indigo-800/50 text-indigo-600 dark:text-indigo-400 rounded-xl flex items-center justify-center shrink-0">
            <Users size={20} />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Total de Alunos</p>
            <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-0.5 tabular-nums">{stats.totalStudents}</h3>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="w-11 h-11 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/60 dark:border-emerald-800/50 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center shrink-0">
            <Flame size={20} />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Ativos (Últ. 7 dias)</p>
            <h3 className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5 tabular-nums">{stats.ativos}</h3>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="w-11 h-11 bg-rose-50 dark:bg-rose-950/60 border border-rose-200/60 dark:border-rose-800/50 text-rose-600 dark:text-rose-400 rounded-xl flex items-center justify-center shrink-0">
            <Clock size={20} />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Inativos (Pausados)</p>
            <h3 className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-0.5 tabular-nums">{stats.pausados}</h3>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="w-11 h-11 bg-amber-50 dark:bg-amber-950/60 border border-amber-200/60 dark:border-amber-800/50 text-amber-600 dark:text-amber-400 rounded-xl flex items-center justify-center shrink-0">
            <Award size={20} />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Completados</p>
            <h3 className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-0.5 tabular-nums">{stats.concluidos}</h3>
          </div>
        </div>
      </div>

      {/* Filters and List */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden print:hidden">
        
        {/* Filters Header */}
        <div className="p-5 border-b border-slate-200/80 dark:border-slate-800 flex flex-col md:flex-row gap-3 justify-between items-center bg-slate-50/70 dark:bg-slate-900/60">
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 z-10 pointer-events-none" size={16} />
            <FormInput
              label=""
              type="text"
              placeholder="Buscar aluno ou cargo..."
              value={search}
              onChange={(v) => setSearch(v)}
              className="pl-10 pb-0"
              preserveCase={true}
            />
          </div>

          <div className="flex flex-wrap w-full md:w-auto items-center gap-3">
            <div className="flex-1 md:flex-none md:w-52">
              <FormSelect
                label=""
                value={selectedCourse}
                onChange={(v) => setSelectedCourse(v)}
                options={[
                  { value: 'todos', label: 'Todos os Cursos' },
                  ...COURSES_METADATA.map(c => ({ value: c.id, label: c.title }))
                ]}
              />
            </div>
            <div className="flex-1 md:flex-none md:w-40">
              <FormSelect
                label=""
                value={selectedStatus}
                onChange={(v) => setSelectedStatus(v)}
                options={[
                  { value: 'todos', label: 'Todos os Estados' },
                  { value: 'ativos', label: 'Ativos' },
                  { value: 'pausados', label: 'Pausados' },
                  { value: 'concluidos', label: 'Concluídos' },
                ]}
              />
            </div>
          </div>
        </div>

        {/* Table Content */}
        {filteredStudents.length === 0 ? (
          <div className="p-12 text-center text-slate-500 dark:text-slate-400 flex flex-col items-center justify-center">
            <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-3 text-slate-400">
              <BadgeInfo size={24} />
            </div>
            <p className="font-bold text-slate-700 dark:text-slate-200">Nenhum aluno encontrado.</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mt-1">Nenhum membro iniciou ou concluiu os cursos que correspondem aos filtros especificados.</p>
          </div>
        ) : (
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50 text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider">
                  <th className="py-3.5 px-6">Aluno</th>
                  <th className="py-3.5 px-4">Cursos em Andamento</th>
                  <th className="py-3.5 px-4">Última Atividade</th>
                  <th className="py-3.5 px-4">Inatividade</th>
                  <th className="py-3.5 px-6 text-right">Ações pedagógicas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredStudents.map((student: any) => {
                  const isFullyCompleted = student.activeCoursesProgress.length > 0 && student.activeCoursesProgress.every((c: any) => c.isCompleted);
                  const isInactive = student.daysInactive > 7;

                  return (
                    <tr key={student.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-indigo-600 dark:bg-indigo-500 flex items-center justify-center text-white font-bold shadow-xs shrink-0">
                            {safeText(student.nome).charAt(0)}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 dark:text-slate-100 text-sm">{student.nome}</p>
                            <p className="text-[10px] leading-3 uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider mt-0.5">{student.cargo || 'Membro'}</p>
                            <div className="flex flex-wrap items-center gap-2.5 mt-1">
                              {student.whatsapp && (
                                <a 
                                  href={`https://wa.me/55${student.whatsapp.replace(/\D/g, '')}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[11px] text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 font-medium"
                                >
                                  <Phone size={11} /> WhatsApp
                                </a>
                              )}
                              {student.email && (
                                <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                  <Mail size={11} /> {student.email}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 max-w-[300px]">
                        <div className="space-y-3">
                          {student.activeCoursesProgress.map((course: any) => {
                            const isFinished = course.isCompleted;
                            return (
                              <div key={course.id} className="space-y-1">
                                <div className="flex justify-between items-center gap-2 text-xs">
                                  <span className="font-semibold text-slate-700 dark:text-slate-200 truncate max-w-[200px]" title={course.title}>
                                    {course.title}
                                  </span>
                                  <span className={`font-bold tabular-nums ${isFinished ? 'text-emerald-600 dark:text-emerald-400' : 'text-indigo-600 dark:text-indigo-400'}`}>
                                    {course.percentage}%
                                  </span>
                                </div>
                                <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden flex">
                                  <div 
                                    className={`h-full rounded-full transition-all duration-500 ${isFinished ? 'bg-emerald-500' : 'bg-indigo-500'}`}
                                    style={{ width: `${course.percentage}%` }}
                                  />
                                </div>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                                  Módulos concluídos: {course.completedCount} de {course.totalCount}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                          <Calendar size={14} className="text-slate-400 shrink-0" />
                          <span className="text-xs font-semibold tabular-nums">{student.formattedLastActivity}</span>
                        </div>
                      </td>
                      <td className="p-4">
                        {isFullyCompleted ? (
                          <span className="bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70 text-[10px] font-bold uppercase px-2.5 py-1 rounded-md inline-flex items-center gap-1">
                            <CheckCircle size={11} /> Concluiu Tudo
                          </span>
                        ) : isInactive ? (
                          <div className="space-y-1">
                            <span className="bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/70 text-[10px] font-bold uppercase px-2.5 py-1 rounded-md inline-flex items-center gap-1">
                              <AlertCircle size={11} /> Pausado
                            </span>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium tabular-nums">{student.daysInactive} dias sem progresso</p>
                          </div>
                        ) : (
                          <div className="space-y-1">
                            <span className="bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70 text-[10px] font-bold uppercase px-2.5 py-1 rounded-md inline-flex items-center gap-1">
                              <Flame size={11} /> Ativo
                            </span>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium tabular-nums">Ativo há {student.daysInactive === 0 ? 'poucas horas' : `${student.daysInactive} dias`}</p>
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-6 text-right whitespace-nowrap">
                        <div className="flex justify-end gap-2">
                          <Button 
                            variant="secondary" 
                            className="py-1.5 px-3 text-xs font-bold gap-1.5 border border-slate-200 dark:border-slate-700 shadow-xs hover:border-indigo-300 dark:hover:border-indigo-600 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer"
                            onClick={() => {
                              playMenuSound();
                              setIncentiveModal(student);
                              setMessageSubject('');
                              setMessageBody('');
                            }}
                          >
                            <MessageSquare size={13} /> Incentivar
                          </Button>

                          {student.activeCoursesProgress.map((course: any) => {
                            if (course.isCompleted) {
                              return (
                                <Button 
                                  key={course.id}
                                  variant="primary" 
                                  className="py-1.5 px-3 text-xs font-bold gap-1.5 bg-amber-600 hover:bg-amber-700 shadow-xs cursor-pointer text-white"
                                  onClick={() => {
                                    playNotificationSound();
                                    setCertificateModal({ student, course });
                                  }}
                                >
                                  <Award size={13} /> Certificado
                                </Button>
                              );
                            }
                            return null;
                          })}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL 1: MANDAR MENSAGENS E EMOTICONS DE INCENTIVAR ALUNO */}
      {incentiveModal && createPortal(
        <div className="fixed inset-0 z-[11000] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-entrance print:hidden">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden flex flex-col max-h-[90vh] border border-slate-200/80 dark:border-slate-800">
            
            {/* Modal Header */}
            <div className="px-6 py-5 flex justify-between items-center relative overflow-hidden shrink-0 bg-gradient-to-r from-indigo-600 to-indigo-800 text-white">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 bg-white/15 rounded-xl border border-white/20 flex items-center justify-center text-white shrink-0">
                  <MessageSquare size={22} />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-indigo-200 uppercase tracking-widest mb-0.5">
                    Incentivar Estudante • E-learning EAD
                  </p>
                  <h3 className="font-black text-lg sm:text-xl tracking-tight leading-tight font-['Outfit'] text-white truncate">
                    Mensagem para {incentiveModal.nome}
                  </h3>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setIncentiveModal(null)} 
                className="bg-white/10 hover:bg-rose-500 p-2 rounded-xl text-white/85 hover:text-white transition-all border border-white/15 shrink-0 ml-3 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Scroll Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-slate-50/50 dark:bg-slate-950/40 custom-scrollbar">
              
              {/* Profile Card Summary */}
              <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                <h4 className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <GraduationCap size={15} className="text-indigo-500" /> Resumo de Cursos & Progresso
                </h4>
                <div className="space-y-2 mt-2">
                  {incentiveModal.activeCoursesProgress.map((cp: any) => (
                    <div key={cp.id} className="flex justify-between items-center text-xs bg-slate-50 dark:bg-slate-800/70 p-3 rounded-xl border border-slate-200/70 dark:border-slate-700/70">
                      <span className="font-semibold text-slate-800 dark:text-slate-100">{cp.title}</span>
                      <span className="bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/60 px-2.5 py-0.5 rounded-md font-bold tabular-nums">{cp.percentage}% ({cp.completedCount}/{cp.totalCount})</span>
                    </div>
                  ))}
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold mt-1.5 uppercase tracking-wider pl-1 font-mono tabular-nums">Inativo há {incentiveModal.daysInactive} dias (Última atividade: {incentiveModal.formattedLastActivity})</p>
                </div>
              </div>

              {/* Templates Selector */}
              <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                <h4 className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <MessageSquare size={15} className="text-indigo-500" /> Escolha um Modelo Pastoral de Incentivo
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 mt-2">
                  {templates.map((tpl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectTemplate(tpl, incentiveModal)}
                      className="p-3 text-left bg-slate-50/70 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl hover:border-indigo-400 dark:hover:border-indigo-500 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/30 transition-all cursor-pointer group"
                    >
                      <h4 className="font-bold text-xs text-slate-800 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 flex items-center gap-1.5">
                        {tpl.label}
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-1">Assunto: {tpl.subject}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Form Fields */}
              <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
                <h4 className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                  <Edit size={15} className="text-indigo-500" /> Detalhes Práticos do E-mail
                </h4>
                
                <FormInput
                  label="Assunto do E-mail"
                  type="text"
                  required
                  placeholder="E.g., Continue Avançando nos Seus Estudos! 📚⚡"
                  value={messageSubject}
                  onChange={(v) => setMessageSubject(v)}
                  preserveCase={true}
                  className="!mb-4"
                />

                <div>
                  <div className="flex flex-wrap justify-between items-center gap-2 mb-2 px-0.5">
                    <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Mensagem (Com emoticons pastorais)</label>
                    <div className="flex flex-wrap gap-1">
                      {['😊', '✨', '🙏', '📚', '🚀', '🔥', '🏆', '👏', '🌟', '💪', '📖'].map(emo => (
                        <button
                          key={emo}
                          type="button"
                          onClick={() => setMessageBody(p => p + emo)}
                          className="px-2 py-0.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 hover:border-indigo-300 dark:hover:border-indigo-700 text-xs transition-colors cursor-pointer"
                        >
                          {emo}
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    rows={8}
                    required
                    placeholder="Escreva a mensagem personalizada com consolo e incentivos..."
                    value={messageBody}
                    onChange={(e) => setMessageBody(e.target.value)}
                    className="w-full text-sm border border-slate-200 dark:border-slate-700 rounded-xl p-3.5 bg-slate-50/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all resize-none font-medium text-slate-800 dark:text-slate-100"
                  />
                </div>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 flex justify-end gap-3 shrink-0">
              <Button onClick={() => setIncentiveModal(null)} variant="ghost" className="border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer">Cancelar</Button>
              <Button 
                onClick={handleSendIncentive} 
                variant="primary" 
                className="gap-2 bg-indigo-600 hover:bg-indigo-700 shadow-xs cursor-pointer"
                disabled={isSendingMessage}
              >
                {isSendingMessage ? (
                  <span>Enviando...</span>
                ) : (
                  <>
                    <Send size={14} /> Enviar Mensagem
                  </>
                )}
              </Button>
            </div>

          </div>
        </div>,
        document.body
      )}

      {/* MODAL 2: CERTIFICADO DE CONCLUSÃO OFICIAL EM ALTA RESOLUÇÃO */}
      {certificateModal && createPortal(
        <div className="fixed inset-0 z-[11000] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-entrance select-none overflow-y-auto no-print">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xl max-w-4xl w-full flex flex-col max-h-[95vh] overflow-hidden relative print:p-0 print:m-0 print:bg-white print:shadow-none print:max-h-none print:border-0 print:rounded-none">
            
            {/* Modal Header */}
            <div className="px-6 py-5 flex justify-between items-center relative overflow-hidden shrink-0 bg-gradient-to-r from-amber-600 via-amber-500 to-orange-600 text-white print:hidden">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 bg-white/15 rounded-xl border border-white/25 flex items-center justify-center text-white shrink-0">
                  <Award size={22} />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-amber-100 uppercase tracking-widest mb-0.5">
                    Homologar Formatura • Emissão de Certificados
                  </p>
                  <h3 className="font-black text-lg sm:text-xl tracking-tight leading-tight font-['Outfit'] text-white">
                    Certificado de Conclusão EAD
                  </h3>
                </div>
              </div>
              
              <button 
                type="button"
                onClick={() => setCertificateModal(null)} 
                className="bg-white/15 hover:bg-rose-500 p-2 rounded-xl text-white/90 hover:text-white transition-all border border-white/20 shrink-0 ml-3 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
 
            {/* Seletor de Layout para Certificados EAD (restrito ao Master ou usuários liberados) */}
            {canEditLayouts && (
              <div className="px-6 pt-4 pb-2 bg-slate-100/90 dark:bg-slate-950/80 border-b border-slate-200/70 dark:border-slate-800 print:hidden">
                <CertificateLayoutSelectorBar
                  compact
                  value={eadCertLayout}
                  onChange={setEadCertLayout}
                  moduleLabel="EAD Cursos"
                  onSaveAsModuleDefault={handleSaveEadDefaultLayout}
                  isSavingDefault={isSavingEadLayout}
                  churchName={db.igreja?.nome}
                />
              </div>
            )}

            {/* Scrollable workspace for certificate template page */}
            <div className="p-6 sm:p-8 overflow-y-auto custom-scrollbar flex-1 bg-slate-100/90 dark:bg-slate-950/80 print:p-0 print:bg-white print:overflow-visible text-center">
              
              {/* Print Area - Diploma Layout */}
              <div className="bg-white p-12 py-16 border-12 border-double border-amber-600 rounded-2xl flex flex-col items-center justify-between shadow-2xl relative select-none w-full max-w-[800px] mx-auto min-h-[560px] text-slate-900 border-spacing-4 print:shadow-none print:border-amber-600 text-left">
                
                {/* Border Background Overlays */}
                <div className="absolute inset-4 border border-amber-600/20 rounded pointer-events-none" />
                
                {/* Header */}
                <div className="text-center flex flex-col items-center gap-2 w-full">
                  {db.igreja?.logo ? (
                    <img src={db.igreja.logo} className="w-16 h-16 object-contain mb-2 p-1 bg-white rounded-full border border-amber-500/35 shadow-sm" />
                  ) : (
                    <div className="w-16 h-16 bg-amber-50 rounded-full border border-amber-500/35 flex items-center justify-center text-amber-600 mb-2">
                       <GraduationCap size={36} />
                    </div>
                  )}
                  <h4 className="font-serif tracking-widest text-xs font-black uppercase text-amber-700">{db.igreja?.nome || 'ASSEMBLEIA DE DEUS'} - SISTEMA GIPP</h4>
                  <div className="w-16 h-0.5 bg-amber-500/55 my-1" />
                </div>

                {/* Title Corp */}
                <div className="text-center my-6 space-y-3 w-full">
                  <h1 className="font-serif text-3xl font-black text-amber-800 uppercase tracking-wide">Certificado de Conclusão</h1>
                  <p className="text-sm font-serif italic text-slate-500 text-center px-4">
                    Certificamos para os devidos fins que o(a) estudante e colaborador(a) eclesiástico(a)
                  </p>
                  <div className="py-2">
                    <h2 className="text-2xl font-black text-slate-800 border-b-2 border-dashed border-slate-300 w-fit mx-auto px-6 italic font-serif">
                      {certificateModal.student.nome}
                    </h2>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1.5">Membro Ativo da Congregação / Corpo Docente</p>
                  </div>
                </div>

                {/* Dedication Text */}
                <div className="text-center max-w-lg space-y-4 mx-auto">
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Concluiu com êxito acadêmico extraordinário todas as exigências curriculares, questionários e lições do curso de capacitação de nível avançado
                  </p>
                  <h3 className="text-base font-black text-amber-700 uppercase tracking-widest">
                    {certificateModal.course.title}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Carga Horária de 40 Horas de Estudo Teológico Integrado. Certificação homologada através de dotação de mérito e gremiação na data de {new Date().toLocaleDateString('pt-BR')}.
                  </p>
                </div>

                {/* Signatures + Selo Oficial GIPP */}
                <div className="flex flex-wrap justify-between items-end w-full mt-8 text-center gap-4">
                  <div className="flex-1 grid grid-cols-2 gap-6 pb-2">
                    <div className="flex flex-col items-center">
                      <div className="w-full max-w-[140px] h-[1px] bg-slate-400 mb-1" />
                      <p className="text-[10px] font-black text-slate-800">Direção Acadêmica</p>
                      <p className="text-[8px] text-slate-400 uppercase">Coord. Geral EBD</p>
                    </div>

                    <div className="flex flex-col items-center">
                      <div className="w-full max-w-[140px] h-[1px] bg-slate-400 mb-1" />
                      <p className="text-[10px] font-black text-slate-800">{db.igreja?.pastor || "Pastor Presidente"}</p>
                      <p className="text-[8px] text-slate-400 uppercase">Pastor Presidente</p>
                    </div>
                  </div>

                  {incluirSeloCertEad && (
                    <div className="shrink-0">
                      <SeloOficialGipp
                        igreja={db.igreja}
                        tipoDocumento="Certificado EAD"
                        codigoSelo={`SYS-${certificateModal.student.id.substring(0, 6).toUpperCase()}-${certificateModal.course.id.substring(0, 4).toUpperCase()}`}
                        titular={certificateModal.student.nome}
                        responsavel={db.igreja?.pastor || 'Direção Acadêmica'}
                        cargoResponsavel="Coord. Geral EBD"
                        size="compact"
                        forceVisible
                      />
                    </div>
                  )}
                </div>

              </div>

              {/* Disclaimer when viewing on screen */}
              <p className="text-slate-500 dark:text-slate-400 text-[11px] text-center mt-4 print:hidden">
                Dica: A impressão do certificado em folhas do tipo couchê ou vergê destaca o padrão estético dourado de formatura.
              </p>
            </div>

            {/* Modal Actions Footer */}
            <div className="px-6 py-4 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 flex flex-wrap justify-between items-center gap-3 print:hidden shrink-0">
              <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-0.5">
                <button
                  type="button"
                  onClick={() => setIncluirSeloCertEad(true)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                    incluirSeloCertEad
                      ? 'bg-sky-600 text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  <Shield size={13} /> Com Selo
                </button>
                <button
                  type="button"
                  onClick={() => setIncluirSeloCertEad(false)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    !incluirSeloCertEad
                      ? 'bg-slate-700 text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  Sem Selo
                </button>
              </div>
              <div className="flex flex-wrap justify-end gap-3">
                <Button onClick={() => setCertificateModal(null)} variant="ghost" className="border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer px-5">Fechar</Button>
                <Button 
                  onClick={handlePrintCertificate}
                  variant="secondary"
                  className="gap-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 px-5"
                >
                  <Printer size={15} /> Imprimir A4
                </Button>
                <Button 
                  onClick={async () => {
                    playMenuSound();
                    await handleSendCertificateEmail(certificateModal.student, certificateModal.course);
                  }}
                  variant="success"
                  className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 shadow-xs cursor-pointer text-white px-5"
                >
                  <Send size={15} /> Enviar p/ Webmail
                </Button>
              </div>
            </div>

          </div>
        </div>,
        document.body
      )}

    </div>
  );
}
