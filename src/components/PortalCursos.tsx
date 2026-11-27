import React, { useState, useEffect, useContext } from "react";
import { 
  GraduationCap, Award, BookOpen, CheckCircle, Clock, ArrowRight, 
  Printer, Download, Sparkles, Star, ChevronRight, ChevronLeft, 
  Check, X, RotateCcw, AlertCircle, FileCheck,
  Layers, Activity, List, CheckSquare, Info
} from "lucide-react";
import { ChurchContext } from "../context/ChurchContext";
import { Button, formatDateLocal } from "../utils/sharedHelpers";
import { COURSES as IMPORTED_COURSES, CURSOS_DISPONIVEIS as IMPORTED_CURSOS_DISPONIVEIS } from "./ModuleCoursesData";

const PortalCursos = ({ user }) => {
    const { db, setPrintMode, setPrintData, setPreviewOpen, setDoc, doc, dbFirestore, appId, addToast } = useContext(ChurchContext); // Adicionado para impressão e salvamento
    const [selectedCourse, setSelectedCourse] = useState(null);
    const [selectedModule, setSelectedModule] = useState(null);
    const [quizMode, setQuizMode] = useState(false);
    const [quizAnswers, setQuizAnswers] = useState({});
    const [quizResult, setQuizResult] = useState(null);
    const [completedModules, setCompletedModules] = useState([]); // NOVO: Rastreio de progresso

    useEffect(() => {
        const currentUserProfile = db.membros.find(m => m.id === user.id) || user;
        if (currentUserProfile && currentUserProfile.modulos_concluidos) {
            setCompletedModules(currentUserProfile.modulos_concluidos);
        }
    }, [db.membros, user]);

    // Banco de Dados Local dos Cursos de Capacitação
    const COURSES = IMPORTED_COURSES;

    const resetModule = () => {
        setQuizMode(false);
        setQuizAnswers({});
        setQuizResult(null);
    };

    // NOVO: Função para abrir o módulo e embaralhar o quiz automaticamente
    const handleSelectModule = (mod) => {
        // 1. Criar cópia profunda para não alterar a constante original do curso
        const modCopy = JSON.parse(JSON.stringify(mod));

        // 2. Algoritmo de embaralhamento rápido e eficiente (Fisher-Yates)
        const shuffle = (arr) => {
            let m = arr.length, t, i;
            while (m) {
                i = Math.floor(Math.random() * m--);
                t = arr[m];
                arr[m] = arr[i];
                arr[i] = t;
            }
            return arr;
        };

        // 3. Embaralhar a ordem das perguntas do módulo
        modCopy.questions = shuffle(modCopy.questions);

        // 4. Embaralhar a ordem das opções de resposta dentro de cada pergunta
        modCopy.questions.forEach(q => {
            const correctAnswerText = q.options[q.answer]; // Guardar o texto da resposta correta original
            q.options = shuffle([...q.options]); // Embaralhar as opções
            q.answer = q.options.indexOf(correctAnswerText); // Atualizar o sistema com o novo índice da resposta correta
        });

        setSelectedModule(modCopy);
    };

    const handleAnswer = (questionIdx, optionIdx) => {
        setQuizAnswers(prev => ({ ...prev, [questionIdx]: optionIdx }));
    };

    const submitQuiz = async () => {
        let score = 0;
        selectedModule.questions.forEach((q, idx) => {
            if (quizAnswers[idx] === q.answer) score++;
        });
        const percentage = Math.round((score / selectedModule.questions.length) * 100);
        setQuizResult({ score, total: selectedModule.questions.length, percentage });

        // NOVO: Adiciona o módulo aos concluídos se o membro atingir 70% ou mais
        if (percentage >= 70) {
            const newCompletedModules = [...completedModules, selectedModule.id];
            if (!completedModules.includes(selectedModule.id)) {
                setCompletedModules(newCompletedModules);
                try {
                    await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'membros', user.id), { modulos_concluidos: newCompletedModules }, { merge: true });
                } catch(e) {
                    console.error("Erro ao salvar progresso do módulo", e);
                }
            }

            // Verifica se o curso foi totalmente concluído
            const allModulesIds = selectedCourse.modules.map(m => m.id);
            const isCourseFullyCompleted = allModulesIds.every(id => newCompletedModules.includes(id));

            if (isCourseFullyCompleted) {
                try {
                    const currentUserProfile = db.membros.find(m => m.id === user.id) || user;
                    const currentCursos = currentUserProfile.cursos_concluidos || [];
                    const currentMonthStr = new Date().toISOString().slice(0, 7);
                    
                    const alreadySaved = currentCursos.find(c => c.id === selectedCourse.id && c.mes === currentMonthStr);
                    
                    if (!alreadySaved) {
                        const updatedCursos = [...currentCursos, { id: selectedCourse.id, title: selectedCourse.title, mes: currentMonthStr }];
                        await setDoc(doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'membros', user.id), { cursos_concluidos: updatedCursos }, { merge: true });
                        addToast(`Conquista Desbloqueada: Troféu de ${selectedCourse.title} adicionado!`, "success");
                    }
                } catch (err) {
                    console.error("Erro ao salvar curso", err);
                }
            }
        }
    };

    return (
        <div className="space-y-6 animate-entrance">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200/70 dark:border-indigo-500/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                        <GraduationCap size={22}/>
                    </div>
                    <div>
                        <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                            Academia de Crescimento
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">Capacitação ministerial, discipulado e emissão de certificados.</p>
                    </div>
                </div>
                {(selectedCourse || selectedModule) && (
                    <button 
                        onClick={() => {
                            if (quizResult || quizMode) { resetModule(); setSelectedModule(null); }
                            else if (selectedModule) { setSelectedModule(null); }
                            else { setSelectedCourse(null); }
                        }}
                        className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                    >
                        <ChevronLeft size={16}/> Voltar
                    </button>
                )}
            </div>

            {/* VISTA 1: LISTA DE CURSOS */}
            {!selectedCourse && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {COURSES.map(course => (
                        <div key={course.id} className="bg-white dark:bg-slate-900 rounded-2xl shadow-xs border border-slate-200/80 dark:border-slate-800 p-6 flex flex-col hover:border-indigo-300 dark:hover:border-indigo-500/50 transition-colors group">
                            <div className="flex justify-between items-start mb-4">
                                <div className="p-3 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-500/30 rounded-xl">
                                    <course.icon size={24}/>
                                </div>
                                <span className="bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-500/30 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md">{course.badge}</span>
                            </div>
                            <h3 className="font-extrabold text-lg text-slate-900 dark:text-white mb-2 tracking-tight">{course.title}</h3>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 flex-1 leading-relaxed">{course.description}</p>
                            <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-4">
                                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1.5 tabular-nums"><Layers size={14}/> {course.modules.length} Módulos</span>
                                <Button onClick={() => setSelectedCourse(course)} variant="primary" className="py-2 px-4 text-xs">Acessar Curso</Button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* VISTA 2: LISTA DE MÓDULOS DO CURSO */}
            {selectedCourse && !selectedModule && (() => {
                const completedCount = selectedCourse.modules.filter(m => completedModules.includes(m.id)).length;
                const progressPerc = Math.round((completedCount / selectedCourse.modules.length) * 100);

                return (
                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xs border border-slate-200/80 dark:border-slate-800 overflow-hidden">
                    <div className="bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 p-6 sm:p-8 text-white relative overflow-hidden">
                        <div className="relative z-10">
                            <h2 className="text-2xl sm:text-3xl font-black mb-2 tracking-tight">{selectedCourse.title}</h2>
                            <p className="text-indigo-100/90 text-sm font-medium max-w-2xl leading-relaxed">{selectedCourse.description}</p>
                            
                            {/* NOVO: BARRA DE PROGRESSO DO CURSO */}
                            <div className="mt-6">
                                <div className="flex justify-between text-xs font-bold text-indigo-100 mb-1.5 tabular-nums">
                                    <span className="uppercase tracking-wider flex items-center gap-1.5"><Activity size={14}/> Progresso do Curso</span>
                                    <span>{progressPerc}% ({completedCount}/{selectedCourse.modules.length})</span>
                                </div>
                                <div className="w-full h-2.5 bg-white/15 rounded-full overflow-hidden border border-white/15">
                                    <div className="h-full bg-emerald-400 transition-all duration-700 rounded-full" style={{width: `${progressPerc}%`}}></div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* NOVO: BANNER DE EMISSÃO DE CERTIFICADO */}
                    {progressPerc === 100 && (
                        <div className="p-5 sm:p-6 bg-emerald-50/70 dark:bg-emerald-500/10 border-b border-emerald-200/70 dark:border-emerald-500/20 flex flex-col md:flex-row items-center gap-5 justify-between animate-entrance">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 bg-emerald-600 rounded-xl flex items-center justify-center text-white shrink-0">
                                    <Award size={24}/>
                                </div>
                                <div>
                                    <h4 className="font-extrabold text-lg text-emerald-900 dark:text-emerald-300 tracking-tight">Curso Concluído com Sucesso!</h4>
                                    <p className="text-xs sm:text-sm text-emerald-700 dark:text-emerald-400/90 font-medium mt-0.5">Parabéns! Você finalizou todos os módulos e foi aprovado(a).</p>
                                </div>
                            </div>
                            <Button onClick={() => {
                                setPrintData({ igreja: db.igreja, membro: user, extra: { nome_curso: selectedCourse.title, curso: selectedCourse.title } });
                                setPrintMode('cert_curso');
                                setPreviewOpen(true);
                            }} variant="success" className="w-full md:w-auto px-5 py-3">
                                <Printer size={18}/> Emitir Certificado Oficial
                            </Button>
                        </div>
                    )}

                    <div className="p-5 sm:p-6">
                        <h4 className="font-extrabold text-slate-900 dark:text-white mb-4 flex items-center gap-2 text-base"><List size={17} className="text-indigo-500"/> Conteúdo do Curso</h4>
                        <div className="space-y-3">
                            {selectedCourse.modules.map((mod, idx) => {
                                const isCompleted = completedModules.includes(mod.id);
                                return (
                                <button 
                                    key={mod.id} 
                                    onClick={() => handleSelectModule(mod)} 
                                    className={`w-full text-left p-4 sm:p-5 rounded-xl border transition-colors flex items-center justify-between group cursor-pointer ${isCompleted ? 'bg-emerald-50/50 dark:bg-emerald-500/10 border-emerald-200/80 dark:border-emerald-500/30 hover:border-emerald-400' : 'bg-slate-50/50 dark:bg-slate-800/40 border-slate-200/80 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500/50 hover:bg-indigo-50/40 dark:hover:bg-indigo-500/10'}`}
                                >
                                    <div className="flex items-center gap-4 min-w-0">
                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black transition-colors shrink-0 tabular-nums ${isCompleted ? 'bg-emerald-600 text-white' : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 group-hover:bg-indigo-600 group-hover:text-white group-hover:border-indigo-600'}`}>
                                            {isCompleted ? <Check size={18} strokeWidth={3}/> : idx + 1}
                                        </div>
                                        <div className="min-w-0">
                                            <h5 className={`font-bold text-base transition-colors truncate ${isCompleted ? 'text-emerald-900 dark:text-emerald-300' : 'text-slate-900 dark:text-white group-hover:text-indigo-700 dark:group-hover:text-indigo-300'}`}>{mod.title}</h5>
                                            <p className={`text-xs flex items-center gap-2 mt-1 tabular-nums ${isCompleted ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-slate-500 dark:text-slate-400'}`}>
                                                <BookOpen size={12}/> Material · <CheckSquare size={12}/> {mod.questions.length} Questões {isCompleted && '· Aprovado'}
                                            </p>
                                        </div>
                                    </div>
                                    <ChevronRight className={`shrink-0 ${isCompleted ? 'text-emerald-500 dark:text-emerald-400' : 'text-slate-400 group-hover:text-indigo-500 transition-colors'}`}/>
                                </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
                );
            })()}

            {/* VISTA 3 e 4: ESTUDO E QUIZ */}
            {selectedModule && (
                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xs border border-slate-200/80 dark:border-slate-800 overflow-hidden">
                    <div className="bg-slate-50/70 dark:bg-slate-800/50 border-b border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 flex flex-wrap justify-between items-center gap-3">
                        <h3 className="font-extrabold text-lg sm:text-xl text-slate-900 dark:text-white">{selectedModule.title}</h3>
                        <span className={`text-[11px] font-bold px-3 py-1 rounded-md uppercase tracking-wider border ${quizMode ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-200/70 dark:border-amber-500/30' : 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-400 border-indigo-200/70 dark:border-indigo-500/30'}`}>
                            {quizMode ? 'Questionário (Quiz)' : 'Material de Estudo'}
                        </span>
                    </div>

                    {!quizMode ? (
                        /* VISTA 3: TEXTO DE ESTUDO */
                        <div className="p-6 md:p-8">
                            <div className="prose prose-slate dark:prose-invert max-w-none text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap mb-8 prose-headings:text-slate-900 dark:prose-headings:text-white prose-headings:font-black prose-strong:text-indigo-700 dark:prose-strong:text-indigo-300">
                                {selectedModule.content}
                            </div>
                            <div className="flex justify-end pt-6 border-t border-slate-100 dark:border-slate-800">
                                <Button onClick={() => setQuizMode(true)} variant="primary" className="py-3.5 px-7 text-sm w-full sm:w-auto flex items-center justify-center gap-2">
                                    <CheckSquare size={18}/> Fazer o Teste de Conhecimento
                                </Button>
                            </div>
                        </div>
                    ) : !quizResult ? (
                        /* VISTA 4: MODO QUIZ (PERGUNTAS) */
                        <div className="p-5 md:p-8 space-y-6 bg-slate-50/40 dark:bg-slate-950/30">
                            <div className="bg-amber-50/80 dark:bg-amber-500/10 p-4 rounded-xl border border-amber-200/80 dark:border-amber-500/30 flex items-start gap-3">
                                <Info size={18} className="text-amber-600 dark:text-amber-400 mt-0.5 shrink-0"/>
                                <p className="text-sm text-amber-900 dark:text-amber-200 font-medium leading-relaxed">Responda às questões abaixo com base no estudo que acabou de ler. É necessário acertar para fixar o aprendizado.</p>
                            </div>
                            
                            {selectedModule.questions.map((q, qIdx) => (
                                <div key={qIdx} className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                                    <h4 className="font-bold text-slate-900 dark:text-white text-base mb-4">
                                        <span className="text-indigo-600 dark:text-indigo-400 mr-2 tabular-nums">{qIdx + 1}.</span> {q.q}
                                    </h4>
                                    <div className="space-y-2.5">
                                        {q.options.map((opt, oIdx) => {
                                            const isSelected = quizAnswers[qIdx] === oIdx;
                                            return (
                                                <label 
                                                    key={oIdx} 
                                                    className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${isSelected ? 'bg-indigo-50/80 dark:bg-indigo-500/15 border-indigo-500 dark:border-indigo-400' : 'bg-slate-50/50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-500/50'}`}
                                                >
                                                    <div className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${isSelected ? 'border-indigo-600 bg-indigo-600' : 'border-slate-300 dark:border-slate-600'}`}>
                                                        {isSelected && <div className="w-2 h-2 bg-white rounded-full"></div>}
                                                    </div>
                                                    <input 
                                                        type="radio" 
                                                        name={`q_${qIdx}`} 
                                                        className="hidden" 
                                                        checked={isSelected} 
                                                        onChange={() => handleAnswer(qIdx, oIdx)}
                                                    />
                                                    <span className={`text-sm font-medium ${isSelected ? 'text-indigo-950 dark:text-indigo-200 font-semibold' : 'text-slate-700 dark:text-slate-300'}`}>{opt}</span>
                                                </label>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                            <div className="pt-2">
                                <Button 
                                    onClick={submitQuiz} 
                                    disabled={Object.keys(quizAnswers).length !== selectedModule.questions.length} 
                                    variant="success" 
                                    className="w-full py-3.5 text-sm"
                                >
                                    Enviar Respostas e Ver Resultado
                                </Button>
                            </div>
                        </div>
                    ) : (
                        /* VISTA 5: RESULTADO DO QUIZ */
                        <div className="p-8 sm:p-10 flex flex-col items-center justify-center text-center">
                            {quizResult.percentage >= 70 ? (
                                <>
                                    <div className="w-20 h-20 bg-emerald-50 dark:bg-emerald-500/15 rounded-2xl flex items-center justify-center mb-5 border border-emerald-200 dark:border-emerald-500/30">
                                        <Award size={40} className="text-emerald-600 dark:text-emerald-400"/>
                                    </div>
                                    <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mb-2">Parabéns!</h3>
                                    <p className="text-base text-slate-600 dark:text-slate-400 font-medium mb-6">Você concluiu o módulo com excelência.</p>
                                </>
                            ) : (
                                <>
                                    <div className="w-20 h-20 bg-amber-50 dark:bg-amber-500/15 rounded-2xl flex items-center justify-center mb-5 border border-amber-200 dark:border-amber-500/30">
                                        <Activity size={40} className="text-amber-600 dark:text-amber-400"/>
                                    </div>
                                    <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mb-2">Quase lá!</h3>
                                    <p className="text-base text-slate-600 dark:text-slate-400 font-medium mb-6">Recomendamos ler o material novamente para fixar melhor a doutrina.</p>
                                </>
                            )}
                            
                            <div className="flex gap-8 mb-8 tabular-nums">
                                <div className="text-center">
                                    <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">Acertos</p>
                                    <p className="text-3xl sm:text-4xl font-black text-indigo-600 dark:text-indigo-400">{quizResult.score} <span className="text-lg text-slate-400 dark:text-slate-500">/ {quizResult.total}</span></p>
                                </div>
                                <div className="text-center">
                                    <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">Aproveitamento</p>
                                    <p className={`text-3xl sm:text-4xl font-black ${quizResult.percentage >= 70 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>{quizResult.percentage}%</p>
                                </div>
                            </div>

                            <div className="flex flex-wrap justify-center gap-3">
                                {quizResult.percentage < 100 && (
                                    <Button onClick={() => { setQuizMode(false); setQuizAnswers({}); setQuizResult(null); }} variant="ghost" className="border border-slate-200 dark:border-slate-700">
                                        <RotateCcw size={16}/> Refazer Módulo
                                    </Button>
                                )}
                                <Button onClick={() => { resetModule(); setSelectedModule(null); }} variant="primary">
                                    <List size={16}/> Voltar aos Módulos
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default PortalCursos;
export { PortalCursos };
