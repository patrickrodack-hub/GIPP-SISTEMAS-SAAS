import React, { useState, useEffect, useContext, useRef } from 'react';
import { 
  BookOpenText, Newspaper, Sparkles, Heart, MessageCircle, 
  Calendar, Activity, Loader2, Copy, Trash2, X, Send
} from 'lucide-react';
import { doc, setDoc } from 'firebase/firestore';
import { ChurchContext } from '../context/ChurchContext';
import { Button, copyToClipboard } from '../utils/sharedHelpers';
import { callGeminiAI } from '../services/geminiService';
import { appAlert } from '../utils/appDialogs';

// Exporting component
const ModuleAssistenteAI = () => {
    const context = useContext(ChurchContext);
    const addToast = context ? context.addToast : (msg: string, type?: any) => appAlert(msg, type || 'info');
    const [mode, setMode] = useState('sermon');
    const [input, setInput] = useState('');
    const [tone, setTone] = useState('inspirador');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState('');

    const aiTools = [
        {
            id: 'sermon',
            label: 'Esboços de Sermões',
            desc: 'Gere esboços estruturados de pregações para cultos e conferências.',
            icon: BookOpenText,
            placeholder: 'Ex: O poder da fé e da oração perseverante em momentos de tormenta (Salmo 46:1-3)...',
            color: 'text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-950/50 border border-violet-200/70 dark:border-violet-800/50'
        },
        {
            id: 'text',
            label: 'Redator de Comunicados',
            desc: 'Mensagens cativantes para WhatsApp, circulares e comunicados gerais.',
            icon: Newspaper,
            placeholder: 'Ex: Convite especial para o Culto da Família deste domingo às 19h com foco no fortalecimento do lar...',
            color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/70 dark:border-emerald-800/50'
        },
        {
            id: 'ideas',
            label: 'Ideias & Eventos',
            desc: 'Temas, dinâmicas, gincanas e roteiros criativos de eventos.',
            icon: Sparkles,
            placeholder: 'Ex: Ideias criativas e temas inspiradores para o congresso geral de jovens de 3 dias no fim do ano...',
            color: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 border border-amber-200/70 dark:border-amber-800/50'
        },
        {
            id: 'devotional',
            label: 'Devocionais & Células',
            desc: 'Estudos detalhados com quebra-gelo, leitura bíblica e perguntas reflexivas.',
            icon: Heart,
            placeholder: 'Ex: Estudo de célula focado em viver com integridade baseando na passagem de Josué 24:14-15...',
            color: 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 border border-rose-200/70 dark:border-rose-800/50'
        },
        {
            id: 'counseling',
            label: 'Apoio ao Aconselhamento',
            desc: 'Roteiros de apoio espiritual e passagens bíblicas de refrigério.',
            icon: MessageCircle,
            placeholder: 'Ex: Um roteiro de consolo e encorajamento para um membro querido lidando com luto recente...',
            color: 'text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/50 border border-sky-200/70 dark:border-sky-800/50'
        },
        {
            id: 'bulletin',
            label: 'Boletim & Informativo',
            desc: 'Planeje avisos litúrgicos da semana, motivos de oração e calendário.',
            icon: Calendar,
            placeholder: 'Ex: Avisos sobre a consagração de sábado de manhã, ofertas de missões e conserto do telhado...',
            color: 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200/70 dark:border-indigo-800/50'
        },
        {
            id: 'financial',
            label: 'Gestão & Finanças IA',
            desc: 'Planos e campanhas de dízimos/ofertas com sensibilidade bíblica.',
            icon: Activity,
            placeholder: 'Ex: Criar uma campanha bíblica de dízimos e ofertas para a compra dos novos bancos da igreja...',
            color: 'text-fuchsia-600 dark:text-fuchsia-400 bg-fuchsia-50 dark:bg-fuchsia-950/50 border border-fuchsia-200/70 dark:border-fuchsia-800/50'
        }
    ];

    const currentTool = aiTools.find(t => t.id === mode) || aiTools[0];

    const handleGenerate = async () => {
        if (!input.trim()) return;
        setLoading(true);
        let prompt = "";
        if (mode === 'sermon') {
            prompt = `Atue como um teólogo experiente e pastor pentecostal de profunda sabedoria bíblica. Crie um esboço de sermão altamente detalhado, inspirador e estruturado sobre o tema/versículo: "${input}". Tom: ${tone}. 

Estrutura obrigatória:
1. TÍTULO CRIATIVO (impactante)
2. INTRODUÇÃO (com gancho de atenção e relevância atual)
3. VERSÍCULO BASE (leitura principal)
4. TÓPICO 1 (Título, referências de suporte e aplicação)
5. TÓPICO 2 (Título, referências de suporte e aplicação)
6. TÓPICO 3 (Título, referências de suporte e aplicação)
7. APLICAÇÃO PRÁTICA NA VIDA DO CRENTE (exemplos claros do quotidiano)
8. CONCLUSÃO & APELO DE FÉ (chamada de decisão ou reflexão profunda)

Retorne tudo em formatação Markdown elegante e fluida.`;
        } else if (mode === 'text') {
            prompt = `Atue como secretário de igreja profissional e redator de alta performance de canais digitais. Escreva um informativo primoroso para: "${input}". Contexto/Tom: ${tone}. 
Prepara para canais de WhatsApp, Boletim e Redes Sociais. Adicione emojis adequados se o tom permitir, separe em parágrafos de fácil leitura, inclua uma chamada à ação (CTA) e organize tudo em formato de mensagem muito acolhedora e clara.`;
        } else if (mode === 'ideas') {
            prompt = `Atue como um consultor e estrategista criativo para o ministério eclesiástico. Gere 5 ideias inovadoras, práticas e impactantes para: "${input}". 
Para cada ideia proposta, inclua obrigatoriamente:
- Nome Criativo da Ação
- Versículo bíblico de inspiração
- Método de Execução passo a passo
- Resultado Esperado / Impacto Espiritual no ministério.

Organize de forma legível e atraente usando formatação e espaçamento.`;
        } else if (mode === 'devotional') {
            prompt = `Atue como um líder de pequeno grupo, ministério de células ou professor da EBD. Crie um guia de estudo devocional rico para células baseado em: "${input}". Estilo/Tom teológico: ${tone}. 

Estrutura obrigatória:
- Quebra-Gelo (pergunta de introdução envolvendo e descontraída para iniciar a reunião)
- Leitura Bíblica Base (capítulo ou versículos sugeridos)
- Breve Explicação Teológica & Contexto do texto
- 3 Perguntas de Aplicação Prática para discussão em grupo (focando em vivência diária)
- Conclusão & Desafio Prático para a semana do participante
- Motivos de Oração da semana.

Use formatação Markdown elegante.`;
        } else if (mode === 'counseling') {
            prompt = `Atue como um conselheiro cristão e pastor acolhedor. Prepare um guia de aconselhamento espiritual personalizado para ajudar a lidar com a seguinte situação delicada de cuidado pastoral: "${input}". Estilo/Tom: ${tone}.

Inclua no planejamento:
- Palavra de Empatia & Acolhimento inicial
- 3 Passagens e Promessas Bíblicas explicadas sob a ótica do amor divino
- Conselhos práticos de ação pastoral para acompanhar o aconselhado
- Uma oração modelo curta e tocante para trazer refrigério ao coração.

Escreva com imensa delicadeza, sensibilidade e acolhimento em Markdown.`;
        } else if (mode === 'bulletin') {
            prompt = `Atue como design de assessoria de comunicação e liturgia da igreja. Elabore um boletim informativo completo e dinâmico com base nos seguintes dados e avisos informados: "${input}". Estilo/Tom: ${tone}.

Inclua no boletim:
- Versículo Temático do Boletim para meditação conjunta
- Agenda principal em formato visual claro (Cultos, Consagração e Células)
- Resumo dinâmico dos avisos oficiais da igreja de forma muito engajadora
- Oração intercessora da semana (motivos para orar em família)
- Palavra pastoral ou pensamento de inspiração curto.

Use formatação Markdown limpa e dividida para fácil divisão na arte visual.`;
        } else if (mode === 'financial') {
            prompt = `Atue como administrador e consultor especializado em captação ética de recursos e finanças eclesiásticas saudáveis. Planeje uma campanha, orçamento ou orientação estruturada com base em: "${input}". Estilo/Tom: ${tone}.

Forneça:
- Título Motivacional da Campanha / Ação Administrativa
- Justificativa e Fundamentação Bíblica de generosidade e mordomia
- Cronograma Prático de Execução com a liderança e membros (passos práticos)
- Sugestão de Comunicação Pública com transparência e clareza.

Retorne em formato Markdown estimulante, profissional e focado em excelência.`;
        }
        
        const response = await callGeminiAI(prompt);
        setResult(response);
        setLoading(false);
    };

    return (
        <div className="h-full flex flex-col space-y-6 animate-entrance pb-8">
            {/* Cabeçalho */}
            <div className="bg-white dark:bg-slate-900 p-5 md:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-xs shrink-0">
                        <Sparkles size={24} />
                    </div>
                    <div>
                        <h2 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                            Pastoral & Gestão IA
                        </h2>
                        <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                            Inteligência artificial aplicada ao preparo ministerial, comunicação e organização eclesiástica.
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-medium tabular-nums shrink-0">
                    <span>{aiTools.length} ferramentas especializadas</span>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Lateral: Seletor de Recursos */}
                <div className="lg:col-span-4 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col gap-3 max-h-[75vh] overflow-y-auto custom-scrollbar">
                    <div className="px-1.5 pb-1 border-b border-slate-100 dark:border-slate-800">
                        <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                            Selecione o Recurso de IA
                        </h3>
                    </div>

                    <div className="flex flex-col gap-2">
                        {aiTools.map((tool) => {
                            const ToolIcon = tool.icon;
                            const isActive = mode === tool.id;
                            return (
                                <button
                                    key={tool.id}
                                    type="button"
                                    onClick={() => {
                                        setMode(tool.id);
                                        setInput('');
                                        setResult('');
                                    }}
                                    className={`flex items-start text-left p-3 rounded-xl border transition-all duration-150 cursor-pointer ${
                                        isActive
                                            ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-400 dark:border-indigo-500/70 shadow-xs'
                                            : 'bg-white dark:bg-slate-900 border-slate-200/70 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:border-slate-300 dark:hover:border-slate-700'
                                    }`}
                                >
                                    <div className={`p-2 rounded-lg mr-3 shrink-0 ${tool.color}`}>
                                        <ToolIcon size={18} />
                                    </div>
                                    <div className="min-w-0">
                                        <h4 className={`text-xs font-semibold ${isActive ? 'text-indigo-900 dark:text-indigo-200' : 'text-slate-800 dark:text-slate-100'}`}>
                                            {tool.label}
                                        </h4>
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2 leading-relaxed">
                                            {tool.desc}
                                        </p>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Central: Painel de Trabalho e Resultado */}
                <div className="lg:col-span-8 flex flex-col gap-6">
                    {/* Painel de Entrada */}
                    <div className="bg-white dark:bg-slate-900 p-5 md:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col gap-4">
                        <div className="flex flex-wrap justify-between items-center gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                            <div className="flex items-center gap-2.5">
                                <div className={`p-2 rounded-lg ${currentTool.color}`}>
                                    {React.createElement(currentTool.icon, { size: 16 })}
                                </div>
                                <div>
                                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                                        Configurar {currentTool.label}
                                    </h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        {currentTool.desc}
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => setInput(currentTool.placeholder.replace('Ex: ', ''))}
                                className="px-3 py-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-800/60 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                                <Sparkles size={13} />
                                Usar exemplo
                            </button>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5 block">
                                    Tema, passagem ou contexto
                                </label>
                                <textarea
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 dark:focus:border-indigo-400 rounded-xl p-3.5 text-sm text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500/20 outline-none resize-none h-32 transition-colors placeholder:text-slate-400 dark:placeholder:text-slate-500 leading-relaxed"
                                    placeholder={currentTool.placeholder}
                                ></textarea>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                                <div className="flex flex-col">
                                    <label className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5 block">
                                        Tom e perspectiva
                                    </label>
                                    <select
                                        value={tone}
                                        onChange={(e) => setTone(e.target.value)}
                                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 dark:focus:border-indigo-400 rounded-xl px-3.5 py-2.5 h-[42px] text-xs font-medium text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500/20 outline-none cursor-pointer transition-colors"
                                    >
                                        <option value="inspirador">Inspirador & Acolhedor</option>
                                        <option value="teologico">Teológico & Reformado</option>
                                        <option value="evangelistico">Evangelístico (Apelo Direto)</option>
                                        <option value="formal">Formal & Administrativo</option>
                                        <option value="jovem">Dinâmico & Descontraído</option>
                                        <option value="infantil">Linguagem Simplificada (EBD Infantil)</option>
                                    </select>
                                </div>

                                <div>
                                    <Button
                                        onClick={handleGenerate}
                                        disabled={loading || !input.trim()}
                                        variant="primary"
                                        className="w-full h-[42px] px-4 font-semibold text-xs bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-xs flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-50"
                                    >
                                        {loading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                                        {loading ? 'Gerando conteúdo...' : 'Gerar com Inteligência Artificial'}
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Resultado */}
                    <div className="bg-white dark:bg-slate-900 p-5 md:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col min-h-[300px] justify-center relative overflow-hidden">
                        {!result && !loading && (
                            <div className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 p-10 text-center">
                                <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mb-3">
                                    <Sparkles size={24} />
                                </div>
                                <h4 className="font-semibold text-slate-800 dark:text-slate-100 text-sm">
                                    Pronto para gerar
                                </h4>
                                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mt-1 leading-relaxed">
                                    Descreva o tema acima ou selecione o exemplo prático para receber o conteúdo estruturado pela IA.
                                </p>
                            </div>
                        )}

                        {loading && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/85 dark:bg-slate-900/85 backdrop-blur-xs z-10 p-6 text-center">
                                <Loader2 size={32} className="text-indigo-600 dark:text-indigo-400 animate-spin mb-3" />
                                <h4 className="font-semibold text-slate-900 dark:text-white text-sm">
                                    Processando recursos teológicos
                                </h4>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                    Aguarde alguns segundos enquanto estruturamos a resposta.
                                </p>
                            </div>
                        )}

                        {result && (
                            <div className="flex flex-col h-full animate-entrance">
                                <div className="flex flex-wrap justify-between items-center gap-3 mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
                                    <div>
                                        <h3 className="font-semibold text-sm text-slate-900 dark:text-white">
                                            Resultado gerado
                                        </h3>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            {currentTool.label} · Tom {tone}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => { copyToClipboard(result); addToast("Copiado!", "success"); }}
                                            className="px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer whitespace-nowrap"
                                            title="Copiar texto"
                                        >
                                            <Copy size={13} />
                                            Copiar
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setResult('')}
                                            className="px-3 py-1.5 hover:bg-rose-50 dark:hover:bg-rose-950/50 text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer whitespace-nowrap"
                                            title="Limpar resultado"
                                        >
                                            <Trash2 size={13} />
                                            Limpar
                                        </button>
                                    </div>
                                </div>

                                <div className="flex-1 overflow-y-auto max-h-[500px] custom-scrollbar bg-slate-50 dark:bg-slate-950/70 p-5 rounded-xl border border-slate-200/80 dark:border-slate-800 select-text">
                                    <div className="prose prose-sm dark:prose-invert max-w-none text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed font-sans">
                                        {result}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export { FloatingChatWidget } from './FloatingChatWidget';
export default ModuleAssistenteAI;
