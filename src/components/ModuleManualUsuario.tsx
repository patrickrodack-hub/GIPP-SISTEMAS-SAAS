import React, { useState, useMemo, useContext } from 'react';
import { ChurchContext } from '../context/ChurchContext';
import { appAlert } from '../utils/appDialogs';
import { 
  BookOpen, Search, ChevronRight, HelpCircle, Users, Wallet, Calendar, 
  MapPin, Bell, Shield, Info, Download, Star, Settings, CheckCircle, 
  AlertTriangle, Lightbulb, Phone, Mail, FileText, FileBarChart, Award, 
  Sparkles, Layers, Cpu, CheckSquare, RefreshCw, Printer, Trash2, Heart,
  Briefcase, MessageSquare, Clipboard, Share2, Eye, Key, Sliders, Database,
  Plus, GraduationCap, Baby, ShieldAlert, X, Gamepad2, Table, Video, Globe,
  CreditCard, ShoppingBag, Music, Smartphone
} from 'lucide-react';
import { GoogleGLogo, GoogleAuthorizedBadge } from './GoogleIcons';
import { jsPDF } from 'jspdf';

export default function ModuleManualUsuario() {
  const context = useContext(ChurchContext);
  const db = context?.db || { igreja: {} };

  const [searchQuery, setSearchQuery] = useState('');
  const [activeSection, setActiveSection] = useState('introducao');
  const [directoryFilter, setDirectoryFilter] = useState('todos');
  const [directorySearch, setDirectorySearch] = useState('');
  const [isEbookMode, setIsEbookMode] = useState(false);
  const [isReadingMode, setIsReadingMode] = useState(false);
  const [readingFontSize, setReadingFontSize] = useState(18);
  const [readingContrast, setReadingContrast] = useState<'normal' | 'high' | 'sepia'>('normal');

  // AI manual module states
  const [selectedSubModule, setSelectedSubModule] = useState<any | null>(null);
  const [aiContent, setAiContent] = useState<any | null>(null);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiCache, setAiCache] = useState<Record<string, any>>(() => {
    try {
      const saved = localStorage.getItem('gipp_manual_ai_cache');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [activeFaqIndex, setActiveFaqIndex] = useState<number | null>(null);

  const getOfflineDetailedManualFor = (subMod: any) => {
    const cat = subMod.category || 'membros';
    const idStr = subMod.id.toUpperCase();
    const name = subMod.name;
    const desc = subMod.desc;

    let introTexts: string[] = [];
    let steps: string[] = [];
    let securityText = '';
    let securityLevel = '';
    let faqs: { q: string, a: string }[] = [];
    let tips: string[] = [];

    const code = subMod.id.toLowerCase();
    
    if (code.startsWith('ml')) {
      if (code === 'ml1') {
        introTexts = [
          `O Módulo de Repertório Musical & Pastas Litúrgicas (GIPP-ML1) centraliza o acervo completo de cânticos, hinos da Harpa Cristã e louvores congregacionais da igreja.`,
          `Permite catalogar músicas por tonalidade, andamento (BPM), autor e organizá-las em pastas litúrgicas personalizadas para cultos dominicais, vigílias, conferências e congressos.`
        ];
        steps = [
          `Acesse o Ministério de Louvor no menu lateral ou clique no Portal de Repertório.`,
          `Crie ou selecione uma Pasta Litúrgica (ex: "Culto da Família", "Vigília de Avivamento").`,
          `Adicione músicas à setlist litúrgica organizando a ordem sequencial dos cânticos.`,
          `Abra as cifras e visualize o tom de referência, compasso e arranjos combinados nos ensaios.`
        ];
        securityLevel = "Líder de Louvor / Músicos & Levitas Cadastrados";
        securityText = `O acesso ao repertório é irrestrito para consulta de levitas e cantores, resguardando a edição das pastas oficiais apenas aos líderes e coordenadores musicais.`;
        faqs = [
          { q: "Posso exportar a setlist completa para o grupo de louvor no WhatsApp?", a: "Sim, através do botão de compartilhamento rápido que gera o roteiro com títulos, tons e links de cifras." }
        ];
        tips = [
          "Defina as pastas de culto com antecedência para que a equipe estude as músicas antes do ensaio.",
          "Mantenha os campos de tom original e BPM preenchidos para orientar a banda."
        ];
      } else if (code === 'ml2') {
        introTexts = [
          `O Motor de Transposição Harmônica Dinâmica (GIPP-ML2) recalcula instantaneamente toda a estrutura tonal da música em semitons ascendentes e descendentes.`,
          `Suporta dissonâncias avançadas, acordes com baixo invertido (como D/F#, G/B, C/E) e armaduras com sustenidos (#) e bemóis (b) sem quebrar o layout da letra.`
        ];
        steps = [
          `Abra a cifra da música desejada no Repertório ou no Leitor de Culto.`,
          `Utilize os botões de Tom (+ / -) na barra superior ou no dock de controle.`,
          `Observe a cifra ser recalculada em 0ms com todas as notas e notas de baixo atualizadas.`,
          `Se desejar voltar ao tom original, utilize o botão de reset de tonalidade.`
        ];
        securityLevel = "Ministro de Louvor / Instrumentistas / Solistas";
        securityText = `A transposição harmônica ocorre em memória de forma não destrutiva, preservando a cifra matriz intacta no banco de dados enquanto permite a cada cantor ajustar o tom à sua extensão vocal.`;
        faqs = [
          { q: "A transposição altera notas com baixos invertidos?", a: "Sim, tanto a nota fundamental quanto o baixo depois da barra invertida (/) são transpostos com precisão matemática harmônica." }
        ];
        tips = [
          "Teste a extensão vocal do solista no ensaio e anote o semitom ideal nas observações da pasta litúrgica.",
          "Em caso de modulações no final da música, utilize o botão (+) para acompanhar a elevação de meio tom."
        ];
      } else if (code === 'ml3') {
        introTexts = [
          `O Módulo de Capotraste Inteligente & Digitação de Formas (GIPP-ML3) calcula a posição exata da braçadeira no braço do violão/guitarra (1ª à 7ª casa).`,
          `Calcula a transposição inversa automática, mostrando ao músico exatamente qual 'forma' de acorde simples ele deve tocar para soar na tonalidade real da banda.`
        ];
        steps = [
          `Ao abrir a cifra, localize o seletor 'Capotraste' na barra de ferramentas.`,
          `Escolha a casa desejada (ex: 1ª, 2ª ou 3ª casa).`,
          `O sistema exibe o tom real resultante e atualiza as formas dos acordes para dedilhado amigável.`,
          `Toque as formas exibidas com o capotraste encaixado na casa correspondente.`
        ];
        securityLevel = "Violonistas / Guitarristas / Equipe de Cordas";
        securityText = `O capotraste é processado localmente no leitor do músico, permitindo que o violonista use capotraste na 3ª casa enquanto o tecladista lê no tom real sem interferência mútua.`;
        faqs = [
          { q: "Qual a vantagem de usar o capotraste no louvor?", a: "Permite utilizar cordas soltas com sonoridade brilhante e aberta mesmo quando a congregação canta em tons com muitos sustenidos ou bemóis (ex: Eb, Ab, F#)." }
        ];
        tips = [
          "Para músicas em Mi bemol (Eb), experimente Capotraste na 1ª casa tocando as formas simples de Ré (D).",
          "Para músicas em Fá sustenido (F#), use Capotraste na 2ª casa tocando as formas de Mi (E)."
        ];
      } else if (code === 'ml4') {
        introTexts = [
          `O Auto-Scroll Contínuo & Controle de Velocidade (GIPP-ML4) automatiza a rolagem vertical suave da cifra durante a execução musical ao vivo.`,
          `Elimina a necessidade de tirar as mãos do instrumento para rolar a tela, oferecendo seletor de velocidade calibrado (0.5x a 3.0x), atalho ergonômico por teclado (Barra de Espaço) e parada no fim da música.`
        ];
        steps = [
          `Abra qualquer cifra no modo normal ou em tela cheia (Full Screen).`,
          `Pressione o botão 'Auto-Scroll' no dock inferior ou aperte a Barra de Espaço no teclado.`,
          `Ajuste a velocidade da rolagem conforme o andamento da música (0.5x para hinos lentos, até 3.0x para cânticos de celebração).`,
          `Pressione Espaço novamente a qualquer momento para pausar ou reiniciar a rolagem.`
        ];
        securityLevel = "Todos os Músicos e Cantores do Altar";
        securityText = `A engrenagem de animação utiliza requestAnimationFrame com cálculo delta de alta precisão (60fps), evitando travamentos ou saltos bruscos mesmo em dispositivos móveis.`;
        faqs = [
          { q: "Posso usar pedal Bluetooth para ligar o auto-scroll?", a: "Sim, pedais Bluetooth configurados para enviar comando de tecla de Espaço ou Page Down acionam o auto-scroll instantaneamente." }
        ];
        tips = [
          "Inicie a rolagem em 1.0x e aumente suavemente se a letra for longa.",
          "Use a visualização em 2 colunas para músicas curtas, dispensando qualquer rolagem."
        ];
      } else if (code === 'ml5') {
        introTexts = [
          `O Cursor Vertical de Foco & Realce da Linha Ativa (GIPP-ML5) projeta um guia visual dinâmico com barra vertical âmbar e realce de fundo na linha em execução.`,
          `Calcula a linha central posicionada a 30% da área útil da tela, permitindo que os olhos do músico foquem com facilidade no compasso certo sem se perder na leitura.`
        ];
        steps = [
          `Durante a rolagem da cifra, observe a barra vertical âmbar destacando a linha ativa atual.`,
          `Toque ou clique sobre qualquer verso para posicionar instantaneamente o foco naquela linha.`,
          `Utilize as setas verticais no dock de controle para subir ou descer linha por linha de forma precisa.`,
          `O contador exibe a linha atual e o total de linhas da folha musical.`
        ];
        securityLevel = "Músicos / Cantores do Altar / Operadores de Telão";
        securityText = `O realce de linha respeita contrastes WCAG AA, garantindo visualização perfeita sob holofotes de palco ou em ambientes escuros.`;
        faqs = [
          { q: "O clique na linha funciona com o auto-scroll ativado?", a: "Sim, ao clicar em uma estrofe, o leitor centraliza aquela linha imediatamente e continua a rolagem suave a partir dela." }
        ];
        tips = [
          "Durante pontes ou repetições de refrão, clique diretamente no refrão para saltar a leitura sem interrupções.",
          "Em tablets no púlpito, mantenha o modo escuro ativo para maior discrição litúrgica."
        ];
      } else if (code === 'ml6') {
        introTexts = [
          `O Leitor de Culto ao Vivo - Worship Live Reader (GIPP-ML6) é a estação de trabalho completa de palco para a equipe de louvor e obreiros do som.`,
          `Reúne em uma tela imersiva sem distrações a setlist do culto, atalhos de transição rápida entre canções (Setas Esquerda/Direita), modo palco escuro (Dark Stage) e divisão em colunas.`
        ];
        steps = [
          `Abra a pasta litúrgica do culto e clique em 'Iniciar Culto ao Vivo (Live Reader)'.`,
          `Navegue pelas músicas da setlist usando os botões 'Anterior' e 'Próxima' ou as teclas de seta do teclado.`,
          `Ative a visualização em Tela Cheia para ocultar menus do navegador e focar 100% na liturgia.`,
          `Alterne entre modo claro (para ensaios diurnos) e modo escuro (para o altar durante o culto).`
        ];
        securityLevel = "Líder de Louvor / Ministros / Operadores de Áudio e Mídia";
        securityText = `Projetado para missão crítica durante cultos ao vivo: previne bloqueio de tela do dispositivo e opera com armazenamento local para não falhar mesmo com quedas na conexão de internet.`;
        faqs = [
          { q: "Se a internet do templo cair durante o culto o leitor continua funcionando?", a: "Sim, todas as cifras e músicas da pasta ficam salvas no cache local do dispositivo e abrem normalmente sem internet." }
        ];
        tips = [
          "Conecte um tablet no pedestal do microfone e habilite a navegação por gestos de deslizar.",
          "Use a tecla F11 ou o botão de tela cheia para maximizar a área de leitura no palco."
        ];
      } else if (code === 'ml7') {
        introTexts = [
          `O Metrônomo Sonoro e Visual Integrado (GIPP-ML7) fornece sincronismo de tempo preciso para instrumentistas através de síntese de áudio Web Audio API.`,
          `Possui acentuação do primeiro tempo do compasso com tom diferenciado, suporte a compassos simples e compostos (2/4, 3/4, 4/4, 6/8), tap tempo e indicador visual pulsante.`
        ];
        steps = [
          `No dock de controle da cifra ou leitor, clique no ícone do metrônomo.`,
          `Defina o andamento em BPM ou dê toques repetidos no botão 'Tap Tempo' no ritmo da música.`,
          `Selecione a métrica do compasso (ex: 4/4 para hinos tradicionais ou 6/8 para baladas de louvor).`,
          `Inicie a contagem e acompanhe o clique sonoro nos fones (in-ear) e o pulso luminoso na tela.`
        ];
        securityLevel = "Bateristas / Baixistas / Regentes / Toda a Banda";
        securityText = `A sintetização por oscilador Web Audio API opera na thread de áudio do sistema com latência inferior a 5 milissegundos, garantindo rigor métrico de estúdio profissional.`;
        faqs = [
          { q: "Posso usar o metrônomo apenas no modo visual sem som?", a: "Sim, basta zerar o volume de saída do áudio e acompanhar a barra de pulso rítmico luminoso na tela." }
        ];
        tips = [
          "Para bateristas que usam fones de retorno (in-ear), o clique do metrônomo mantém a banda no andamento exato.",
          "Use o Tap Tempo durante o ensaio para descobrir com exatidão o andamento confortável para os cantores."
        ];
      }
    } else if (['k1', 'k2', 'k3', 'ebd1', 'ead1', 'lit1'].includes(code)) {
      if (code === 'k1') {
        introTexts = [
          `O Módulo de Check-in e Check-out Seguro da Salinha Kids (GIPP-K1) oferece proteção incondicional às crianças entregues aos cuidados da igreja durante as liturgias e cultos dominicais.`,
          `Este sistema assegura que apenas responsáveis autorizados e portadores do PIN ou crachá possam retirar os pequenos do recinto de convivência.`
        ];
        steps = [
          `Acesse o painel do líder da Salinha Kids e navegue até a aba Check-in/Out.`,
          `Localize a criança pelo nome ou utilize o crachá cadastral para acionar o check-in.`,
          `Digite o telefone ou PIN secreto do responsável e confirme o registro de entrada na salinha.`,
          `No momento da saída, exija o PIN ou o código numérico impresso para aprovar a conclusão do check-out.`
        ];
        securityLevel = "Líder Kids / Voluntário de Recepção Infantil";
        securityText = `Todos os registros de entrada e saída bloqueiam retiradas sem a apresentação formal do PIN secreto ou documento correspondente, gerando logs imediatos na trilha de auditoria para integridade total.`;
        faqs = [
          { q: "O que fazer se o responsável esqueceu o código PIN?", a: "O líder com permissão de coordenação poderá consultar e resetar o PIN do responsável na ficha de cadastro da criança de forma segura." }
        ];
        tips = [
          "Sempre confira visualmente a pulseira e o crachá antes da saída física.",
          "Auxilie os novos voluntários nas primeiras chamadas do painel."
        ];
      } else if (code === 'k2') {
        introTexts = [
          `O Painel de Relatório de Ocorrências da Salinha Kids (GIPP-K2) fornece para a coordenação ministerial um quadro consolidador analítico de todas as ocorrências e incidentes havidos na semana.`,
          `Desta forma, os pastores e diretores podem planejar treinamentos e adequações de espaço de forma estatisticamente embasada.`
        ];
        steps = [
          `Navegue até a aba Ocorrências no Módulo Salinha Kids.`,
          `Habilite o Painel de Coordenação para visualizar o consolidado estatístico de incidentes.`,
          `Selecione o filtro de período (Diário ou Semanais) para agrupar as ocorrências registradas pelas professoras.`,
          `Clique no botão "Exportar PDF" para emitir o documento timbrado oficial.`
        ];
        securityLevel = "Coordenador Geral Kids / Diretor do Departamento Infantil";
        securityText = `Informações e relatos de incidentes são de cunho confidencial, sendo protegidos por regras rígidas de acesso e sigilo.`;
        faqs = [
          { q: "Quais ocorrências entram no relatório exportado?", a: "Todas as ocorrências registradas na data/semana filtrada, incluindo pendentes, resolvidas e urgentes." }
        ];
        tips = [
          "Verifique se o relato possui descrição fidedigna antes de arquivar ou resolver.",
          "Use os PDFs exportados nas reuniões semanais da diretoria."
        ];
      } else if (code === 'k3') {
        introTexts = [
          `O Módulo de Notificações Ativas de Incidentes da Salinha Kids (GIPP-K3) automatiza a transparência imediata junto aos pais e responsáveis cadastrados.`,
          `Sempre que uma ocorrência grave ou urgente for registrada, o sistema gera disparos sonoros e alertas urgentes no Portal do Membro.`
        ];
        steps = [
          `A professora preenche o formulário de ocorrência infantil correspondente, marcando a gravidade como 'URGENTE'.`,
          `Ao salvar a ocorrência, a engrenagem do GIPP dispara nos canais locais e sonoros do dispositivo dos pais.`,
          `O responsável recebe no Portal do Membro o cabeçalho descritivo com o incidente, sabendo instantaneamente o que houve.`
        ];
        securityLevel = "Professor Kids / Coordenador Local";
        securityText = `Regras de disparos urgentes visam a tranquilidade da família, sendo monitorados por logs de rede para certificar a entrega do sinal de áudio e visual.`;
        faqs = [
          { q: "O som de alerta toca mesmo com o celular bloqueado?", a: "Sim, caso os pais tenham aceitado receber notas visuais e concedido a permissão física para canais de reprodução sonora." }
        ];
        tips = [
          "Evite criar ocorrências qualificadas como urgentes para fatos corriqueiros (ex: sonolência leve).",
          "Mantenha o telefone dos responsáveis sempre atualizado."
        ];
      } else if (code === 'ebd1') {
        introTexts = [
          `O Módulo de Chamada Interativa da EBD (GIPP-EBD1) moderniza o controle de faltas e presenças das classes dominicais da Escola Bíblica.`,
          `Integra em uma única planilha o acompanhamento de ofertas de classe, revistas de estudo estudadas e se o aluno trouxe sua Bíblia.`
        ];
        steps = [
          `Acesse a aba EBD no menu lateral e selecione a Sala e a Lição correspondente ao dia.`,
          `Marque a presença e assinale em 1 clique os itens de Bíblia, Revista e Oferta Voluntária.`,
          `Visualize em tempo real o gráfico demonstrando a oscilação de presença da classe dominical.`,
          `No encerramento das aulas, publique as medalhas aos alunos de destaque (Aluno Ouro/Prata/Bronze).`
        ];
        securityLevel = "Professor Titular EBD / Superintendente de Escola";
        securityText = `As planilhas de chamadas salvam históricos permanentes cruciais para a análise espiritual de dedicação bíblica local.`;
        faqs = [
          { q: "Como um aluno recebe a insígnia Aluno Ouro?", a: "Mantendo presença exemplar e trazendo Bíblia sagrada, revista de estudos de classe e ofertas ordinárias acumuladas." }
        ];
        tips = [
          "Utilize o lançamento rápido de chamada para evitar atrasos na programação.",
          "Incentive os pais a apoiarem as crianças no preenchimento de suas revistas."
        ];
      } else if (code === 'ead1') {
        introTexts = [
          `O Módulo de Cursos EAD e Teologia Acadêmica GIPP (GIPP-EAD1) democratiza o ensino sistemático aos voluntários locais.`,
          `Com trilhas integradas de apologética CPAD, quizes dinâmicos e emissão de certificados timbrados, o desenvolvimento teológico é impulsionado.`
        ];
        steps = [
          `O aluno acessa o ambiente EAD e escolhe o curso ativo de sua preferência.`,
          `Assiste ou lê o material de ementa contido em cada módulo dinâmico do curso e lição.`,
          `Responde ao quiz de fixação doutrinária demonstrando seus saberes teológicos acumulados.`,
          `Ao concluir com nota ideal, solicita e faz o download de seu certificado HD com bordaduras.`
        ];
        securityLevel = "Líder Pedagógico / Diretor de Capacitação e Ensino";
        securityText = `O controle de avaliações e nota de aproveitamento dos cursos impede a emissão inadequada de certificados eclesiásticos oficiais.`;
        faqs = [
          { q: "Quais tipos de cursos podem ser oferecidos no EAD?", a: "Cursos de Capacitação de Obreiros, Evangelismo Urbano, Defesa da Fé Cristã e Teologia Sistemática de Base." }
        ];
        tips = [
          "Recomende a leitura cuidadosa dos quizes e textos de apoio antes de responder.",
          "Imprima os certificados em papel fosco texturizado de alta qualidade."
        ];
      } else if (code === 'lit1') {
        introTexts = [
          `O Planeamento Litúrgico e Sermões Litúrgicos (GIPP-LIT1) unifica os rituais semanais dos templos dominicais.`,
          `Evita sobreposições ou redundâncias de playlists de cânticos ou de temas homiléticos, criando um arquivo contínuo de temas pregados.`
        ];
        steps = [
          `Acesse a aba de Planeamento Litúrgico no Portal do Pastor.`,
          `Insira o tema do culto, indique o orador oficial, o dirigente de louvor e a seleção de hinos sugeridos.`,
          `Anexe o resumo teológico ou roteiro da homilia que será partilhada com os irmãos.`,
          `Imprima ou envie o cronograma oficial em formato PDF por WhatsApp para o corpo de diaconato.`
        ];
        securityLevel = "Pastor Presidente / Ministro de Louvor / Diácono do Altar";
        securityText = `A visualização e agendamento de pregações resguarda a organização doutrinária do ministério, evitando repetições involuntárias.`;
        faqs = [
          { q: "Como integrar com a coordenação de louvor?", a: "O ministro de música pode ver pelo painel as canções agendadas para ensaiar com os instrumentistas previamente." }
        ];
        tips = [
          "Preencha o cronograma litúrgico com pelo menos 48h de antecedência.",
          "O roteiro do sermão pode ser consultado de forma responsiva no próprio smartphone durante a pregação."
        ];
      }
    } else if (cat === 'membros') {
      introTexts = [
        `O Módulo de Cadastro de Membros e CRM (GIPP-${idStr}) compreende um componente estratégico essencial para o amparo e governança das almas no corpo da congregação. A preservação de fichas atualizadas atua diretamente na unificação das ordens de batismo, filiações e históricos ministeriais sob preceitos rígidos de organização.`,
        `Através do recurso de "${name}", a igreja consegue executar as seguintes diretrizes: ${desc}. Este fluxo de trabalho foi calibrado de forma sistêmica para integrar todas as informações sem perda de dados históricos, promovendo a total fidelidade e cuidado pastoral no Rol de Membros.`,
        `O uso constante deste ambiente reduz falhas de duplicação, automatiza o cálculo de taxas e prazos de comunhão, e permite a emissão rápida de documentos timbrados. O GIPP sincroniza esses dados de membresia em tempo real, fornecendo aos pastores as métricas consolidadas necessárias para o bom andamento do ministério local.`
      ];
      steps = [
        `Acesse a seção de Rol de Membros e Membresia no menu administrativo principal do GIPP.`,
        `Abra o painel referente a "${name}" clicando em seu ícone ou atalho no diretório corporativo de ferramentas.`,
        `Digite as informações cadastrais requeridas com cuidado e perfeição, evitando abreviações informativas nas fichas.`,
        `Efetue o salvamento da alteração e aguarde a indicação visual de integridade síncrona gerada no banco de dados local.`
      ];
      securityLevel = "Secretaria Geral / Pastor de Congregação";
      securityText = `Todas as operações de membros e CRM (GIPP-${idStr}) registram instantaneamente seu operador na trilha de auditoria. O acesso exige permissão ativa de Secretaria para a gravação ou modificação de dados civis e familiares, respeitando de forma integral as resoluções vigentes da LGPD.`;
      faqs = [
        {
          q: `Como restabelecer um cadastro de membro modificado ou removido acidentalmente via "${name}"?`,
          a: `O sistema possui uma Lixeira Virtual ativa no sub-módulo GIPP-S_S5. Todos os membros editados ou suspensos temporariamente permanecem em quarentena de segurança por 90 dias, de onde podem ser prontamente restaurados em um único clique.`
        },
        {
          q: `Este sub-módulo de membresia funciona sem conexão de rede de Internet?`,
          a: `Sim. O GIPP possui arquitetura offline-first nativa com armazenamento espelhado em IndexedDB. Seus cadastros e alterações no recurso "${name}" continuam operando de forma perfeita e sincronizam com a nuvem assim que detectado sinal de rede.`
        }
      ];
      tips = [
        `Recomenda-se realizar uma auditoria trimestral nas fichas para garantir telefones e laços parentais atualizados.`,
        `Aproveite as escalas integradas do Rol com disparo via WhatsApp para manter obreiros sempre informados.`
      ];
    } else if (cat === 'financeiro') {
      introTexts = [
        `O Módulo de Tesouraria Integrada e Balancetes Oficiais (GIPP-${idStr}) consolida o mais alto padrão em conformidade contábil e mordomia eclesiástica do país. A administração do faturamento e saídas operacionais é pautada em responsabilidade fiscal absoluta e transparência junto aos órgãos de controle.`,
        `A aplicação prática do recurso de "${name}" atua sobre o cenário de: ${desc}. Com total fidelidade matemática, cada lançamento nominal de receita ou dedução flui diretamente para a consolidação de gráficos trimestrais do DRE e livro-caixa unificado da sede administrativa.`,
        `Ao digitalizar esses movimentos financeiros, o templo afasta erros operacionais comuns provocados por contabilidade em cadernos e planilhas desvinculadas. A rede GIPP assegura tráfego criptografado e validações de integridade que garantem a exatidão visual das movimentações prestadas.`
      ];
      steps = [
        `Localize o painel de Tesouraria e Finanças no diretório unificado e abra o assistente do recurso "${name}".`,
        `Verifique os comprovantes de depósitos, dízimos, ofertas pastorais ou faturas de despesa, digitando os deltas e valores correspondentes.`,
        `Utilize a conciliação automatizada de códigos se disponíveis ou anexe o comprovante físico digitalizado.`,
        `Clique no botão 'Gravar Registro Financeiro'. O sistema processará logs de caixa fechado e calculará o superávit síncrono.`
      ];
      securityLevel = "Tesoureiro Local / Administrador Master";
      securityText = `Regras estritas de conformidade administrativa limitam operações em GIPP-${idStr} aos cargos de tesouraria de Sede e permissão Master do pastor titular. Nenhuma alteração de valor de dízimo ou oferta prescinde do registro de auditoria permanente no ledger criptográfico do banco.`;
      faqs = [
        {
          q: `Como retificar ou efetuar o estorno de um lançamento ou valor que foi digitado de forma errônea neste menu?`,
          a: `Para preservar a autenticidade fiscal, o GIPP impossibilita exclusões diretas em livros. Recomenda-se abrir o menu, selecionar o registro e iniciar um 'Lançamento de Contrapartida/Estorno Autoritário' com justificativa detalhada para o conselho fiscal.`
        },
        {
          q: `Os gráficos visuais e demonstrativos contam com atualização imediata após salvar transações via "${name}"?`,
          a: `Sim. Toda a engrenagem de faturamento, pizza de despesas por centro de custos e curvas de sazonalidade sintonizam em frações de milissegundos no banco de dados, prontas para visualização instantânea de relatórios.`
        }
      ];
      tips = [
        `Lembre-se de anexar as fotos de recibos e boletos no sistema para agilizar as reuniões mensais do conselho de contas.`,
        `Utilize o painel de previsão orçamentária anual do GIPP para planejar aquisições físicas de forma segura.`
      ];
    } else if (cat === 'celulas') {
      introTexts = [
        `O Módulo de Supervisão de Pequenos Grupos e Redes Geográficas (GIPP-${idStr}) organiza a logística eclesiástica de crescimento descentralizado. O acompanhamento síncrono das congregações nos lares é peça-chave para a integração ativa de membros, visitantes e consolidação de obreiros locais.`,
        `O sub-módulo de "${name}" atua diretamente provendo: ${desc}. Este ambiente simplifica o recebimento de presenças, relatórios semanais de consolidados, pedidos de oração das reuniões e ofertas locais destinadas ao avanço da rede.`,
        `A total sintonia entre o Rol de Membros oficial e as redes de pequenos grupos dinamiza a velocidade de tomada de decisões da coordenação, impedindo o absenteísmo silencioso de frequentadores e facilitando a multiplicação sadia e ordenada.`
      ];
      steps = [
        `Abra o menu 'Células e Redes' ou selecione o atalho rápido do aplicativo em seu dispositivo de campo.`,
        `Clique sobre "${name}" para carregar as informações do distrito, anfitriões residenciais ou área sob sua coordenação.`,
        `Preencha o quorum nominal de participantes presentes, novos visitantes integrados e detalhes das ofertas colhidas.`,
        `Submeta o relatório semanal da célula. O supervisor de rede receberá o informativo consolidado automaticamente no celular.`
      ];
      securityLevel = "Líder de Célula / Supervisor de Área / Coordenador Regional";
      securityText = `O acesso operacional do GIPP-${idStr} é provido diretamente ao líder devidamente credenciado e supervisionado pela coordenação. Os dados geodemográficos e residências de anfitriões obedecem aos critérios internos de discrição e sigilo corporativo.`;
      faqs = [
        {
          q: `O que ocorre se o quorum de participantes de uma reunião de célula exceder o teto ideal?`,
          a: `O GIPP possui um algoritmo preventivo de multiplicação. Ao registrar mais de 15 pessoas frequentes por 3 semanas consecutivas em "${name}", o supervisor recebe um alerta instigando o planejamento de divisão saudável em duas frentes de atuação.`
        },
        {
          q: `Como associar novos visitantes cadastrados na reunião domiciliar diretamente ao Rol Oficial da Sede?`,
          a: `Basta converter o visitante para a ficha de membros clicando em 'Integrar ao Rol' dentro do cadastro de CRM. O histórico obtido no pequeno grupo flui integralmente para o prontuário pastoral permanente do indivíduo.`
        }
      ];
      tips = [
        `Mantenha os canais de intercessão e oração das reuniões de célula atualizados no cadastro para amparo ministerial rápido.`,
        `Crie dinâmicas e confraternizações frequentes utilizando o cronograma de lanches e eventos integrado do GIPP.`
      ];
    } else if (cat === 'secretaria') {
      introTexts = [
        `O Módulo de Secretaria Clerical, Métricas de EBD e Agendas Síncronas (GIPP-${idStr}) compreende a engrenagem burocrática integradora de escalas e ensino doutrinário eclesiástico. Ele garante de forma unificada que a liturgia, eventos, templos e assembleias operem em alta performance sem conflito de alocação de equipes.`,
        `Desta forma, o recurso de "${name}" é um utilitário destinado ao andamento da seguinte diretriz GIPP: ${desc}. Através dele, a secretaria centraliza informações, gera termos de membresia e gerencia o cronograma contínuo de aulas da Escola Bíblica.`,
        `Com foco em agilizar as tarefas cotidianas da igreja local, o ambiente é interligado com disparadores automatizados via canais WhatsApp, otimizando o aviso de voluntários nas escalas semanais de som, recepção e diaconato.`
      ];
      steps = [
        `Acesse os recursos de Secretaria e Escola Dominical através do menu dinâmico da aplicação.`,
        `Selecione o painel correspondente a "${name}" e confira as grades cronológicas ou formulários em exibição.`,
        `Efetue os agendamentos requeridos, matrículas de alunos dominicais ou escalas de diaconato, certificando-se de não sobrepor nomes.`,
        `Gere a publicação ou emita a via digital oficial (ex: cartões de membresia, relatórios ou certificados pdf timbrados).`
      ];
      securityLevel = "Secretária Administrativa / Professor Titular / Pastor Auxiliar";
      securityText = `As permissões de escrita em GIPP-${idStr} são liberadas mediante cadastro formal efetuado pela pastoria. Modificações em atas ordinárias ou agendação em lotes passam por controle de segurança para evitar cancelamentos acidentais de reuniões.`;
      faqs = [
        {
          q: `Como evitar problemas de duplicidade de voluntários nas escalas semanais usando o "${name}"?`,
          a: `O GIPP valida as escalas e agendas de forma síncrona. Caso tente alocar o mesmo músico para ensaios ou cultos conflitantes, o formulário gera um alerta em tempo real de indisponibilidade do operador, resguardando o andamento das reuniões.`
        },
        {
          q: `Como disparar notificações e agendas aos obreiros de forma automática via WhatsApp?`,
          a: `Clique no botão 'Disparar Lembretes' existente no cabeçalho das escalas. O sistema monta o texto estruturado e abre o link de disparo do mensageiro instantâneo com todos os dados preenchidos de forma expressa.`
        }
      ];
      tips = [
        `Configure as datas recorrentes de cultos ordinários na agenda no início do ano para reservar auditórios com antecedência.`,
        `Forneça relatórios do andamento pedagógico da EBD nas assembleias pastorais mensais para tomada de decisões doutrinárias.`
      ];
    } else if (cat === 'ai') {
      introTexts = [
        `O Módulo de Serviços Inteligentes e Elaboração de Esboços por IA (GIPP-${idStr}) traz o que há de mais moderno em processamento de linguagem natural (NLP) para agilizar as tarefas pastorais e intelectuais da igreja local. Trata-se de um assistente teológico de alta performance pautado sobre éticas doutrinárias sérias.`,
        `A finalidade central do sub-módulo de "${name}" consiste em apoiar a congregação no escopo de: ${desc}. O assistente gera subsídios textuais homiléticos, resumos de atas administrativas de conselhos de contas, devocionais estruturados de fé e auxílio nos boletins ministeriais.`,
        `É de extrema relevância frisar que a ferramenta atua de forma estritamente auxiliar ao pastor encarregado. O discernimento e direção espiritual nos aconselhamentos ou sermões residem no operador humano, cabendo ao GIPP fornecer a síntese e a aceleração criativa dos roteiros.`
      ];
      steps = [
        `Abra o centro de inteligência artificial ou painel homilético GIPP.`,
        `Selecione a ferramenta de "${name}" para carregar o console interativo de digitação e geração de prompts.`,
        `Digite o tema central, as passagens ou o áudio gravado necessário, determinando as diretrizes doutrinárias da pesquisa.`,
        `Clique no botão 'Processar com Gemini Inteligência Eclesiástica' e copie o esboço teológico ou boletim gerado para seu clipboard.`
      ];
      securityLevel = "Pastor Titular / Líder Ministério Jovem / Evangelista Autorizado";
      securityText = `Consultas efetuadas in GIPP-${idStr} são processadas em ambiente server-side com criptografia simétrica de ponta-a-ponta. Os inputs de aconselhamento pastoral pastoral são protegidos sob severo sigilo de dados de membresia de acordo com as leis LGPD vigentes.`;
      faqs = [
        {
          q: `Qual é o modelo e motor de inteligência artificial adotado para as gerações dinâmicas de "${name}"?`,
          a: `O GIPP incorpora a poderosa API integrada do Google Gemini 3.5, configurada especificamente com regras de teologia de alianças e semânticas eclesiásticas ordenadas para impedir termos inadequados.`
        },
        {
          q: `Por que as gerações de devocionais e esboços homiléticos são gratuitas aos pastores da suíte?`,
          a: `A infraestrutura do GIPP unifica os limites de quota do Google AI Studio de forma server-side oculta do navegador. Isso garante alta performance e gratuidade contínua para as congregações parceiras.`
        }
      ];
      tips = [
        `Combine o esboçador de sermões com o módulo de recomendação inteligente de louvores para uma liturgia totalmente integrada.`,
        `Use o conversor automático de atas por áudio do GIPP para registrar assembleias de obreiros sem cansar o secretário.`
      ];
    } else if (cat === 'google' || ['g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g8'].includes(code)) {
      introTexts = [
        `A Suíte Google Integração Eclesiástica (GIPP-${idStr}) integra os serviços oficiais da Google Cloud e Google Workspace com autorização nativa OAuth 2.0 e certificação criptográfica avançada.`,
        `Com o recurso "${name}", a igreja opera: ${desc}. Todas as sincronizações respeitam os padrões mundiais de segurança do Google e mantêm os dados administrativos e pastorais centralizados e seguros.`
      ];
      steps = [
        `Acesse a seção "Google Integração" no menu lateral principal ou no Portal do Membro.`,
        `Localize o aplicativo correspondente (${name}) com seu ícone oficial Google Workspace.`,
        `Conecte-se com sua conta Google com certificação segura OAuth 2.0 ou utilize os recursos integrados diretamente.`,
        `Execute a criação, edição ou gerenciamento dos registros com sincronização automática em nuvem.`
      ];
      securityLevel = "Liderança Ministerial / Secretaria / Administrador";
      securityText = `Todas as chamadas de API do Google utilizam tokens seguros OAuth 2.0 com criptografia TLS 1.3 de ponta a ponta. O selo de autorização ativo certifica a autenticidade da conexão e auditoria dos dados.`;
      faqs = [
        {
          q: `Como é garantida a segurança ao acessar ferramentas Google pelo GIPP?`,
          a: `O sistema opera em conformidade estrita com as políticas do Google Cloud, sem armazenar senhas do usuário e utilizando tokens transitórios protegidos por criptografia de nível bancário.`
        },
        {
          q: `Como excluir um formulário do Google Forms indesejado?`,
          a: `No módulo Google Forms Eclesiástico, utilize o botão com ícone de lixeira em cada cartão de formulário para excluí-lo permanentemente do Google Drive com confirmação de segurança.`
        }
      ];
      tips = [
        `Utilize contas Google institucionais (@suaigreja.com.br ou @gmail.com) para melhor organização dos arquivos.`,
        `Acompanhe o selo verde com pulso ativo na barra do sistema para certificar a conexão segura contínua.`
      ];
    } else {
      introTexts = [
        `O Módulo de Governança Administrativa, Logs de Auditoria e Backups Críticos (GIPP-${idStr}) consolida o painel de controle mestre da suíte eclesiástica GIPP. Ele funciona como o guardião de integridade lógica do sistema, mantendo a integridade das conexões e operabilidade offline.`,
        `A finalidade elementar de "${name}" é resguardar a congregação nos quesitos de: ${desc}. O utilitário disponibiliza configurações de temas do portal, permissões de operadores, trilhas síncronas antes/depois e chaves criptográficas de API de alta segurança bancária.`,
        `Através de manutenções preventivas, sincronizações de banco IndexedDB no navegador e criação automatizada de chaves ou restauradores, o ecossistema GIPP assegura resiliência total contra fraudes financeiras e acidentes com exclusões na nuvem.`
      ];
      steps = [
        `Acesse a central administrativa e configurações de segurança com senha Master autorizada.`,
        `Selecione o utilitário de "${name}" no diretório para carregar a tela de parametrização ou log de auditoria.`,
        `Efetue as modificações requeridas para o fuso horário, dados de servidores Firebase FCM ou triggers de backups offline em arquivos.`,
        `Save as preferências contidas no formulário. O sistema limpará os caches locais velhos e aplicará a nova diretriz de governança.`
      ];
      securityLevel = "Administrador Master / Desenvolvedor GIPP";
      securityText = `As ferramentas contidas em GIPP-${idStr} operam em zonas críticas de dados. O painel exige credenciais nível Master com ativação de verificação em duas etapas (2FA) para habilitar mudanças fundamentais da carteira contábil.`;
      faqs = [
        {
          q: `Como é obtida a Trilha de Auditoria detalhada do operador?`,
          a: `O banco armazena o estado anterior (Antes) e posterior (Depois) de todo dízimo, membro ou escala editada. Isso permite auditar e rever desvios com data, hora, IP da máquina e nome completo do operador.`
        },
        {
          q: `Em quais situações recomenda-se fazer o Backup completo em formato JSON via "${name}"?`,
          a: `É prudente efetuar downloads de backup do arquivo eclesiástico antes de iniciar grandes reformulações de cargo ou importações externas em lote, servindo de salvaguarda imediata livre offline.`
        }
      ];
      tips = [
        `Mantenha sua chave cadastral de API sob sigilo e nunca digite a credencial de segurança em chats ou telas compartilhadas.`,
        `Use a lixeira inteligente com quarentena de 90 dias antes de optar por exclusões permanentes da base de dados.`
      ];
    }

    return {
      module: `GIPP-${idStr}`,
      index: [
        { anchor: "introducao", title: "1. Introdução e Propósito Ministerial" },
        { anchor: "operacao", title: "2. Guia Passo a Passo de Operação" },
        { anchor: "seguranca", title: "3. Controle de Segurança e Governança" },
        { anchor: "faq", title: "4. Resolução de Dúvidas Práticas (FAQ)" },
        { anchor: "sugestoes", title: "5. Recomendações de Excelência Administrativa" }
      ],
      sections: [
        {
          anchor: "introducao",
          title: "1. Introdução e Propósito Ministerial",
          content: introTexts.join('\n\n')
        },
        {
          anchor: "operacao",
          title: "2. Guia Passo a Passo de Operação",
          steps: steps
        },
        {
          anchor: "seguranca",
          title: "3. Controle de Segurança e Governança",
          content: securityText,
          levelRequired: securityLevel
        },
        {
          anchor: "faq",
          title: "4. Resolução de Dúvidas Práticas (FAQ)",
          questions: faqs
        },
        {
          anchor: "sugestoes",
          title: "5. Recomendações de Excelência Administrativa",
          tips: tips
        }
      ]
    };
  };

  const generateAiContent = async (subMod: any, forceOnline: boolean = false) => {
    const cacheKey = subMod.id;

    if (!forceOnline) {
      if (aiCache[cacheKey]) {
        setAiContent(aiCache[cacheKey]);
        setAiError(null);
        return;
      }
      // Instant Offline Manual Generator
      const offlineManual = getOfflineDetailedManualFor(subMod);
      setAiContent(offlineManual);
      setAiError(null);
      return;
    }

    setAiLoading(true);
    setAiError(null);
    setAiContent(null);

    const promptText = `Gere um guia oficial de usuário completo e extremamente detalhado para o seguinte módulo do sistema GIPP (Gestão Integrada de Portais):
Módulo ID: GIPP-${subMod.id.toUpperCase()}
Nome do Recurso: ${subMod.name}
Categoria/Contexto: ${subMod.category}
Resumo do Recurso: ${subMod.desc}

O conteúdo deve ser retornado ESTREITAMENTE em formato JSON (sem blocos Markdown adicionais além do próprio texto, apenas responda com o objeto JSON puro). O esquema JSON obrigatório deve ser:
{
  "module": "GIPP-${subMod.id.toUpperCase()}",
  "index": [
    {"anchor": "introducao", "title": "1. Introdução e Propósito Ministerial"},
    {"anchor": "operacao", "title": "2. Guia Passo a Passo de Operação"},
    {"anchor": "seguranca", "title": "3. Controle de Segurança e Governança"},
    {"anchor": "faq", "title": "4. Resolução de Dúvidas Práticas (FAQ)"},
    {"anchor": "sugestoes", "title": "5. Recomendações de Excelência Administrativa"}
  ],
  "sections": [
    {
      "anchor": "introducao",
      "title": "1. Introdução e Propósito Ministerial",
      "content": "Escreva um texto aprofundado, pastoral e técnico (mínimo de 3 parágrafos robustos) descrevendo o objetivo eclesiológico e operacional deste recurso no cotidiano da igreja, os benefícios de sua aplicação e sua importância para a transparência do ministério no sistema GIPP."
    },
    {
      "anchor": "operacao",
      "title": "2. Guia Passo a Passo de Operação",
      "steps": [
        "Identifique a aba ou atalho no painel eclesiástico GIPP e clique para abrir o respectivo editor do módulo.",
        "Preencha todos os campos obrigatórios com atenção e capricho, evitando informações informais ou abreviações.",
        "Verifique a validação síncrona visual gerada pelo sistema (indicador verde de integridade de formulários).",
        "Clique em 'Salvar Transação' ou 'Efetuar Registro' e certifique-se de que o log de auditoria correspondente gravou as alterações."
      ]
    },
    {
      "anchor": "seguranca",
      "title": "3. Controle de Segurança e Governança",
      "content": "Para este módulo, de acordo com as regras de compliance GIPP, o privilégio limita-se ao papel eclesiástico atribuído de forma oficial. Logs detalhados registram ações fiscais e de membresia para salvaguardar o ministério sob os limites estritos da LGPD.",
      "levelRequired": "Nivel Administrativo Recomendado (Master, Tesoureiro ou Secretaria)"
    },
    {
      "anchor": "faq",
      "title": "4. Resolução de Dúvidas Práticas (FAQ)",
      "questions": [
        {
          "q": "O que fazer se o registro falhar por oscilações diárias ou sinal?",
          "a": "O GIPP possui arquitetura offline-first nativa com armazenamento em IndexedDB."
        }
      ]
    },
    {
      "anchor": "sugestoes",
      "title": "5. Recomendações de Excelência Administrativa",
      "tips": [
        "Lembre-se de realizar revisões regulares e auditorias com o Conselho Fiscal para garantir integridade."
      ]
    }
  ]
}

Responda pura e estritamente com o objeto JSON estruturado acima para que eu possa fazer JSON.parse() diretamente. Não inclua \`\`\`json no início ou fim da resposta.`;

    try {
      const response = await fetch('/api/gemini/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ prompt: promptText })
      });

      if (!response.ok) {
        throw new Error('Falha na resposta do servidor Gemini. Verifique a chave de API.');
      }

      const val = await response.json();
      if (val.error) {
        throw new Error(val.error);
      }

      let text = val.text || '';
      text = text.replace(/^\s*```json?/i, '').replace(/```\s*$/, '').trim();

      const parsed = JSON.parse(text);
      
      const updatedCache = { ...aiCache, [cacheKey]: parsed };
      setAiCache(updatedCache);
      try {
        localStorage.setItem('gipp_manual_ai_cache', JSON.stringify(updatedCache));
      } catch (e) {
        console.warn('LocalStorage limit exceeded:', e);
      }
      
      setAiContent(parsed);
    } catch (err: any) {
      console.error(err);
      setAiError(err.message || 'Erro inesperado na geração do manual de IA.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleExportPdf = (sections: any[], gModules: any[]) => {
    try {
      const doc = new jsPDF({ unit: 'pt', format: 'a4' });
      let currentPage = 1;

      // Cover Page Design
      doc.setFillColor(15, 23, 42); 
      doc.rect(0, 0, 595, 842, 'F');

      doc.setFillColor(99, 102, 241);
      doc.rect(40, 220, 8, 120, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(199, 210, 254);
      doc.text('SUITE CORPORATIVA GIPP • VERSÃO 15.0.0 ULTIMATE PLATINUM v20', 60, 240);

      doc.setFontSize(26);
      doc.setTextColor(255, 255, 255);
      doc.text('E-Book do Manual Oficial', 60, 275);
      doc.text('Consolidado de Governança', 60, 310);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.setTextColor(156, 163, 175);
      doc.text('Manual de Operação Expandido Unificado de 140+ Sub-módulos e Guias', 60, 345);
      doc.text('GIPP IA, Dashboards, Faturamento, Rol de Membros, EBD e Teologia CGADB', 60, 365);

      doc.setFillColor(30, 41, 59);
      doc.rect(40, 540, 515, 1, 'F');

      doc.setFontSize(9);
      doc.setTextColor(148, 163, 184);
      doc.text('Edição Oficial: GIPP v15.0.0 Ultimate Platinum v20', 60, 555);
      doc.text('Suporte Central GIPP: patrickrodack@gmail.com', 60, 570);
      doc.text('Gerações baseadas nas configurações padrão do sistema', 60, 585);
      doc.text(`Data de Geração: ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')}`, 60, 600);

      const addHeaderAndFooter = (pdfDoc: any, pageNum: number) => {
        pdfDoc.setFillColor(248, 250, 252);
        pdfDoc.rect(0, 0, 595, 45, 'F');
        
        pdfDoc.setTextColor(100, 116, 139);
        pdfDoc.setFont('helvetica', 'bold');
        pdfDoc.setFontSize(8);
        pdfDoc.text('REDE GIPP v15.0.0 - MANUAL DE GOVERNANÇA EXPANDIDO (E-BOOK)', 40, 26);
        pdfDoc.text(`PÁGINA ${pageNum}`, 520, 26);

        pdfDoc.setFillColor(241, 245, 249);
        pdfDoc.rect(0, 45, 595, 1, 'F');
      };

      sections.forEach((section) => {
        doc.addPage();
        currentPage++;
        addHeaderAndFooter(doc, currentPage);

        // Chapter Title
        doc.setTextColor(30, 41, 59);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(14);
        doc.text(`${section.title.toUpperCase()}`, 40, 85);

        // Underline divider
        doc.setFillColor(99, 102, 241);
        doc.rect(40, 95, 515, 2, 'F');

        let y = 120;

        // Structured text gathering
        let textLines: { text: string; style?: 'title' | 'bold' | 'normal' | 'bullet' }[] = [];

        if (section.id === 'introducao') {
          textLines.push({ text: "Visão Geral & Arquitetura de Redes GIPP", style: 'title' });
          textLines.push({ text: "Bem-vindo ao manual completo de operação do GIPP. Este é o e-book centralizado de governança ministerial desenvolvido para servir como o núcleo operacional e contábil de sua congregação, unindo de forma perfeita segurança de chaves, acessibilidade remota offline-first e total fidelidade pastorícia." });
          textLines.push({ text: "" });
          textLines.push({ text: "Diretrizes e Premissas Tecnológicas do Sistema:", style: 'bold' });
          textLines.push({ text: "- Banco de Dados Distribuído: Garante que as filiais operem de modo síncrono e integrado.", style: 'bullet' });
          textLines.push({ text: "- Tecnologia Offline-First Nativa: Permite operar cadastros, faturamento e agendas mesmo sem sinal de internet ativo.", style: 'bullet' });
          textLines.push({ text: "- Trilha de Auditoria com Deltas: Segurança robusta que logs todas as ações mantendo o antes e depois das transações no banco.", style: 'bullet' });
        } else if (section.id === 'diretorio') {
          textLines.push({ text: "Diretório Geral de Recursos (200+ Sub-módulos GIPP)", style: 'title' });
          textLines.push({ text: "O ecossistema GIPP possui uma arquitetura modular robusta projetada sob medida para atender 100% das necessidades eclesiásticas. Abaixo listamos as atribuições estáticas chaves de nossos sub-módulos corporativos estruturados por áreas administrativas:" });
          textLines.push({ text: "" });

          const sampledModules = gModules.slice(0, 35);
          sampledModules.forEach((m) => {
            textLines.push({ text: `[GIPP-${m.id.toUpperCase()}] ${m.name}: ${m.desc}`, style: 'bullet' });
          });
          textLines.push({ text: "... e dezenas de outros sub-módulos integrados diretamente ao sistema (detalhados nas seções correspondentes deste e-book)." });
        } else {
          // It's members, financial, cells, etc. We will print the intro, and then print EVERY SINGLE ONE of its submodules expanded!
          textLines.push({ text: `Detalhamento Geral da Área: ${section.title}`, style: 'title' });
          textLines.push({ text: "Este capítulo consolida todas as funções operacionais, boas práticas de segurança, perguntas frequentes e passos sequenciais ordenados para a total governança do departamento." });
          textLines.push({ text: "" });

          // get matching sub-modules
          let submods = [];
          if (section.id === 'credenciais') {
            submods = gModules.filter(m => 
              ['m18', 'm20', 'f21', 'c19', 's4', 's5', 's16', 's18', 's19', 's_s8'].includes(m.id) ||
              m.name.toLowerCase().includes('carteir') || 
              m.name.toLowerCase().includes('credenci') || 
              m.name.toLowerCase().includes('patrim')
            );
          } else if (section.id === 'novidades_v15') {
            submods = [];
            textLines.push({ text: "GIPP v15.0.0 Ultimate Platinum v20 — Módulo GIPP IA & Governança Analítica", style: 'title' });
            textLines.push({ text: "A versão 15.0.0 inaugura o assistente inteligente GIPP IA integrado aos 11 domínios autorizados da plataforma, permitindo perguntas em linguagem natural, dashboards dinâmicos, relatórios tabulares exportáveis e total transparência no consumo de tokens e custos." });
            textLines.push({ text: "" });
            textLines.push({ text: "Principais Recursos Incorporados nesta Versão:", style: 'bold' });
            textLines.push({ text: "- Chat Analítico Contextual: mantém histórico contínuo da conversa para aplicar novos filtros (período, região, visualização) sem repetir a consulta anterior.", style: 'bullet' });
            textLines.push({ text: "- Dashboards e Relatórios PDF/Excel: geração sob demanda de KPIs, gráficos interativos (barras, linhas, área e pizza) e tabelas pesquisáveis com exportação instantânea.", style: 'bullet' });
            textLines.push({ text: "- Consumo de Tokens e Valor por Resposta: exibição automática dos tokens de entrada, saída e total, valor estimado em Reais (R$) e Dólares (US$) e total acumulado da conversa.", style: 'bullet' });
            textLines.push({ text: "- Controle de Permissões e Chave API Dedicada: respeita integralmente as permissões do usuário e suporta chave exclusiva GIPP_IA_GEMINI_API_KEY isolada dos demais módulos.", style: 'bullet' });
            textLines.push({ text: "- Notificações Smartwatch e PWA: badge monocromática dedicada (/pwa-badge-v2.png) corrigida para relógios inteligentes, Android e desktop, com roteamento oficial na Vercel.", style: 'bullet' });
          } else if (section.id === 'faq' || section.id === 'faq_geral') {
            submods = [];
            textLines.push({ text: "Perguntas de Operação Geral:", style: 'bold' });
            textLines.push({ text: "P: Como habilitar os módulos no sistema da congregação?", style: 'bold' });
            textLines.push({ text: "R: No Painel Master SaaS desenvolvedor, o administrador pode mapear as permissões de cada plano de forma imediata (Básico, Standard, Avançado), atualizando as telas de forma síncrona." });
            textLines.push({ text: "" });
            textLines.push({ text: "P: A GIPP IA acessa dados que o usuário não tem permissão para ver?", style: 'bold' });
            textLines.push({ text: "R: Não. Antes de cada consulta, o sistema filtra rigorosamente o snapshot conforme as permissões do perfil autenticado e registra cada consulta na trilha de auditoria com consumo de tokens e custo." });
            textLines.push({ text: "" });
            textLines.push({ text: "P: Os backups são guardados de forma segura?", style: 'bold' });
            textLines.push({ text: "R: O GIPP criptografa todas as saídas de banco locais. Os arquivos JSON baixados podem ser arquivados em discos externos com garantia total." });
          } else {
            submods = gModules.filter(m => m.category === section.id);
          }

          if (submods.length > 0) {
            textLines.push({ text: `Abaixo segue o guia oficial completo dos ${submods.length} sub-módulos que integram esta divisão:`, style: 'bold' });
            textLines.push({ text: "" });

            submods.forEach((sm) => {
              const info = getOfflineDetailedManualFor(sm);
              textLines.push({ text: `SUB-MÓDULO GIPP-${sm.id.toUpperCase()}: ${sm.name}`, style: 'title' });
              textLines.push({ text: `Descrição Técnica: ${sm.desc}` });
              textLines.push({ text: "" });

              // Find step section
              const stepSec = info.sections.find((s: any) => s.anchor === 'operacao');
              if (stepSec && stepSec.steps) {
                textLines.push({ text: "Passo a Passo de Operação:", style: 'bold' });
                stepSec.steps.forEach((st: string, sidx: number) => {
                  textLines.push({ text: `${sidx + 1}. ${st}`, style: 'bullet' });
                });
              }

              // Find security section
              const secSec = info.sections.find((s: any) => s.anchor === 'seguranca');
              if (secSec) {
                textLines.push({ text: "Segurança e Governança:", style: 'bold' });
                textLines.push({ text: `Cargo Recomendado: ${secSec.levelRequired || 'Administração Geral'}` });
                textLines.push({ text: secSec.content });
              }

              // Find FAQ
              const faqSec = info.sections.find((s: any) => s.anchor === 'faq');
              if (faqSec && faqSec.questions) {
                textLines.push({ text: "Dúvidas Frequentes do Recurso:", style: 'bold' });
                faqSec.questions.forEach((q: any) => {
                  textLines.push({ text: `P: ${q.q}`, style: 'bold' });
                  textLines.push({ text: `R: ${q.a}` });
                });
              }

              // Find suggestions
              const sugSec = info.sections.find((s: any) => s.anchor === 'sugestoes');
              if (sugSec && sugSec.tips) {
                textLines.push({ text: "Conselho de Excelência:", style: 'bold' });
                sugSec.tips.forEach((tp: string) => {
                  textLines.push({ text: `* ${tp}`, style: 'bullet' });
                });
              }

              textLines.push({ text: "--------------------------------------------------------", style: 'normal' });
              textLines.push({ text: "" });
            });
          }
        }

        // Output lines to document
        textLines.forEach(item => {
          if (!item.text) {
            y += 10;
            return;
          }

          // Format fonts based on style
          if (item.style === 'title') {
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(11);
            doc.setTextColor(30, 41, 59);
          } else if (item.style === 'bold') {
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(9.5);
            doc.setTextColor(51, 65, 85);
          } else if (item.style === 'bullet') {
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(9);
            doc.setTextColor(71, 85, 105);
          } else {
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(9);
            doc.setTextColor(71, 85, 105);
          }

          const wrapped = doc.splitTextToSize(item.text, 515);
          if (y + (wrapped.length * 13) > 780) {
            doc.addPage();
            currentPage++;
            addHeaderAndFooter(doc, currentPage);
            y = 70;

            // Restore font weights for wrapped text on new page
            if (item.style === 'title') {
              doc.setFont('helvetica', 'bold');
              doc.setFontSize(11);
              doc.setTextColor(30, 41, 59);
            } else if (item.style === 'bold') {
              doc.setFont('helvetica', 'bold');
              doc.setFontSize(9.5);
              doc.setTextColor(51, 65, 85);
            } else {
              doc.setFont('helvetica', 'normal');
              doc.setFontSize(9);
              doc.setTextColor(71, 85, 105);
            }
          }

          doc.text(wrapped, 40, y);
          y += (wrapped.length * 13) + 5;
        });
      });

      doc.save('manual_ebook_completo_gipp.pdf');
    } catch (e) {
      console.error('PDF Conversion error:', e);
      appAlert('Erro ao exportar PDF. Por favor, utilize o botão "Imprimir via Navegador" para salvar como PDF corporativo.', 'error');
    }
  };


  const renderCategorySubModules = (chapterId: string) => {
    let modules = [];
    if (chapterId === 'credenciais') {
      modules = ALL_GIPP_MODULES.filter(m => 
        ['m18', 'm20', 'f21', 'c19', 's4', 's5', 's16', 's18', 's19', 's_s8'].includes(m.id) ||
        m.name.toLowerCase().includes('carteir') || 
        m.name.toLowerCase().includes('credenci') || 
        m.name.toLowerCase().includes('patrim') ||
        m.desc.toLowerCase().includes('carteir') ||
        m.desc.toLowerCase().includes('patrim')
      );
    } else if (chapterId === 'recursos_expandidos') {
      modules = ALL_GIPP_MODULES.filter(m => ['k1', 'k2', 'k3', 'ebd1', 'ead1', 'lit1'].includes(m.id));
    } else if (chapterId === 'google_integracao' || chapterId === 'google') {
      modules = ALL_GIPP_MODULES.filter(m => m.category === 'google');
    } else {
      modules = ALL_GIPP_MODULES.filter(m => m.category === chapterId);
    }

    if (modules.length === 0) return null;

    return (
      <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 space-y-4 no-print text-left">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles size={14} className="text-indigo-600 dark:text-indigo-400" />
            Explorar Guias Detalhados via IA ({modules.length} Módulos)
          </h4>
          <span className="text-[10px] text-slate-400 font-bold bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-800/70 py-0.5 px-2 rounded-md">Gemini 3.5-Flash</span>
        </div>
        
        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-bold leading-normal">
          Clique em qualquer recurso complementar abaixo para que a IA analise suas diretrizes e elabore um guia de operacao sob medida com indice próprio, passo a passo síncrono e perguntas frequentes.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[250px] overflow-y-auto custom-scrollbar pr-1">
          {modules.map(mod => (
            <div 
              key={mod.id} 
              onClick={() => {
                setSelectedSubModule(mod);
                generateAiContent(mod);
              }}
              className="p-3 bg-slate-50 dark:bg-slate-800/50 hover:bg-indigo-50/30 dark:hover:bg-indigo-950/60 border border-slate-200 dark:border-slate-800 hover:border-indigo-200 dark:hover:border-indigo-700 rounded-xl transition-all cursor-pointer flex justify-between items-start group text-left"
            >
              <div className="space-y-1 min-w-0 pr-2">
                <span className="text-[9px] font-black text-indigo-600 dark:text-indigo-400 block">GIPP-{mod.id.toUpperCase()}</span>
                <span className="text-xs font-black text-slate-800 dark:text-slate-100 group-hover:text-indigo-950 block transition-colors truncate">{mod.name}</span>
                <p className="text-[10px] text-slate-400 font-medium leading-snug line-clamp-2">{mod.desc}</p>
              </div>
              <div className="p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg group-hover:bg-indigo-600 group-hover:text-white transition-all text-slate-400 shrink-0 self-center">
                <ChevronRight size={14} />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderAiManualView = () => {
    if (!selectedSubModule) return null;

    const mod = selectedSubModule;

    return (
      <div className="space-y-6">
        {/* Breadcrumb / Nav */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-slate-800/50 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs no-print text-left">
          <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-bold">
            <BookOpen size={14} />
            <span>Manual GIPP</span>
            <ChevronRight size={10} />
            <span className="text-indigo-600 dark:text-indigo-400">Manual IA GIPP-{mod.id.toUpperCase()}</span>
          </div>
          <button 
            onClick={() => {
              setSelectedSubModule(null);
              setAiContent(null);
              setAiError(null);
            }}
            className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-300 font-extrabold rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer shadow-sm text-[11px]"
          >
            ← Voltar ao Capítulo
          </button>
        </div>

        {/* Title Block */}
        <div className="space-y-2 text-left">
          <span className="text-[9px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200/40 dark:border-indigo-800/70 py-1 px-2.5 rounded-md inline-block">
            MÓDULO DIGITAL GIPP-{mod.id.toUpperCase()}
          </span>
          <h2 className="text-2xl font-black text-slate-800 dark:text-slate-100 tracking-tight">{mod.name}</h2>
          <p className="text-xs text-slate-400 font-bold leading-relaxed">{mod.desc}</p>
        </div>

        {/* Dynamic Offline / Online Sync State Info Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-indigo-50/50 dark:bg-indigo-950/40 p-4.5 rounded-3xl border border-indigo-100 dark:border-indigo-800/70 text-left text-xs no-print">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 block shrink-0" />
              <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-300 bg-emerald-100/50 dark:bg-emerald-950/60 px-2 py-0.5 rounded">
                Manual Off-line Ativo
              </span>
            </div>
            <h4 className="text-indigo-950 font-black text-xs uppercase tracking-wide">Manual Integrado Oferece Consulta 100% Offline</h4>
            <p className="text-slate-500 dark:text-slate-400 font-medium text-[10px] leading-relaxed">
              Dispomos de guias completos, passos operacionais de segurança e FAQs para todos os 200+ submódulos salvos diretamente no código.
            </p>
          </div>
          <button
            onClick={() => generateAiContent(mod, true)}
            className="px-3.5 py-2 bg-indigo-600 text-white font-extrabold rounded-xl hover:bg-indigo-700 active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer shadow-lg shadow-indigo-600/15 text-[11px]"
          >
            <Sparkles size={12} className="text-white shrink-0" />
            <span>Consultar IA (Online)</span>
          </button>
        </div>

        {/* Dynamic Loading Selector */}
        {aiLoading && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-6 bg-slate-50/50">
            <RefreshCw className="mx-auto text-indigo-600 dark:text-indigo-400 animate-spin" size={40} />
            <div className="space-y-2">
              <h4 className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-widest">Sintetizando Manual de Instruções via IA...</h4>
              <p className="text-[10px] text-indigo-600 dark:text-indigo-400 font-black uppercase tracking-wider">Gemini está compilando o índice e seções explicativas</p>
            </div>
            
            <div className="max-w-xs mx-auto text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4.5 space-y-2.5 text-[10px] font-bold text-slate-500 dark:text-slate-400 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 block" />
                <span>Analisando parâmetros de GIPP-{mod.id.toUpperCase()}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-indigo-500 block" />
                <span>Interpretando fluxos de trabalho eclesiásticos</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-indigo-300 block" />
                <span>Formatando índice detalhado e seção de FAQ</span>
              </div>
            </div>
          </div>
        )}

        {/* Error Boundary Screen */}
        {aiError && (
          <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/70 rounded-3xl p-6 text-red-950 space-y-4 text-left">
            <div className="flex items-start gap-3">
              <AlertTriangle className="text-red-600 dark:text-red-400 shrink-0 mt-0.5" size={24} />
              <div>
                <h4 className="text-xs font-black uppercase tracking-wide">Interface de IA Temporariamente Indisponível</h4>
                <p className="text-xs text-red-800 dark:text-red-300 mt-1 leading-relaxed">
                  Ocorreu um erro ao consultar o servidor de inteligência artificial Gemini: <span className="font-mono">{aiError}</span>
                </p>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-red-100 dark:border-red-800/70 rounded-2xl p-4 space-y-2">
              <h5 className="text-[10px] font-black text-slate-800 dark:text-slate-100 uppercase tracking-wide">Manual Padrão Offline (Fallback)</h5>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed font-bold">
                Módulo GIPP-{mod.id.toUpperCase()} - {mod.name}: recurso projetado para gerenciar {mod.desc.toLowerCase()}. Use-o através do atalho correspondente para registrar ações, auditar logs e sincronizar alterações em tempo real de forma segura.
              </p>
            </div>

            <div className="flex gap-2">
              <button 
                onClick={() => generateAiContent(mod, true)}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 active:scale-95 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-sm"
              >
                Tentar Consultar IA Novamente
              </button>
              <button 
                onClick={() => generateAiContent(mod, false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-900 active:scale-95 text-slate-100 text-xs font-bold rounded-xl transition-all cursor-pointer shadow-sm"
              >
                Carregar Manual Estático Offline
              </button>
            </div>
          </div>
        )}

        {/* Content Render */}
        {aiContent && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start animate-entrance text-left">
            {/* Embedded index / sidebar */}
            <div className="md:col-span-4 bg-slate-50 dark:bg-slate-800/50 p-4.5 rounded-[1.5rem] border border-slate-200 dark:border-slate-800 space-y-3.5 sticky top-4 md:block hidden no-print pr-1">
              <h5 className="text-[10px] uppercase font-black tracking-widest text-slate-400">Sumário da Seção</h5>
              <div className="space-y-1">
                {aiContent.index.map((idxItem: any) => (
                  <a
                    key={idxItem.anchor}
                    href={`#ai-${idxItem.anchor}`}
                    className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-300 py-1.5 px-2 rounded-lg hover:bg-white dark:hover:bg-slate-800 transition-all transition-colors border border-transparent hover:border-slate-200 dark:hover:border-slate-600"
                  >
                    {idxItem.title}
                  </a>
                ))}
              </div>
            </div>

            {/* Main book content */}
            <div className="md:col-span-8 space-y-8">
              {aiContent.sections.map((sect: any) => {
                const isSteps = sect.anchor === 'operacao' && sect.steps;
                const isSafety = sect.anchor === 'seguranca' && sect.levelRequired;
                const isFaq = sect.anchor === 'faq' && sect.questions;
                const isTips = sect.anchor === 'sugestoes' && sect.tips;

                return (
                  <div key={sect.anchor} id={`ai-${sect.anchor}`} className="space-y-3 scroll-mt-6 text-left">
                    <h4 className="text-sm font-black text-slate-800 dark:text-slate-100 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 pb-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 block shrink-0" />
                      {sect.title}
                    </h4>

                    {/* Standard paragraphs */}
                    {sect.content && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-semibold whitespace-pre-line">
                        {sect.content}
                      </p>
                    )}

                    {/* Step by step */}
                    {isSteps && (
                      <div className="space-y-3 pt-1.5">
                        {sect.steps.map((st: string, sIdx: number) => (
                          <div key={sIdx} className="flex gap-3">
                            <div className="w-5.5 h-5.5 bg-slate-900 border border-slate-800 rounded-full flex items-center justify-center font-mono text-[10px] font-black text-white shrink-0 mt-0.5">
                              {sIdx + 1}
                            </div>
                            <p className="text-xs text-slate-600 dark:text-slate-300 leading-normal font-semibold">
                              {st}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Safety Levels and Governance */}
                    {isSafety && (
                      <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200/50 dark:border-amber-800/70 rounded-2xl p-4 flex gap-3 text-amber-950">
                        <Shield className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" size={18} />
                        <div>
                          <span className="text-[9px] font-black uppercase text-amber-600 dark:text-amber-400 bg-amber-100/50 dark:bg-amber-950/60 py-0.5 px-2 rounded-md inline-block mb-1">
                            Acesso Recomendado: {sect.levelRequired}
                          </span>
                          <p className="text-xs text-amber-800 dark:text-amber-300 leading-normal font-semibold">
                            {sect.content}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* FAQ Items */}
                    {isFaq && (
                      <div className="space-y-2 pt-1.5">
                        {sect.questions.map((qItem: any, qIdx: number) => {
                          const isOpen = activeFaqIndex === qIdx;
                          return (
                            <div key={qIdx} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
                              <button
                                onClick={() => setActiveFaqIndex(isOpen ? null : qIdx)}
                                className="w-full flex items-center justify-between text-left p-3.5 bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100/70 dark:hover:bg-slate-800 transition-colors font-bold text-[11px] text-slate-800 dark:text-slate-100 cursor-pointer"
                              >
                                <span className="flex items-center gap-2">
                                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 block" />
                                  {qItem.q}
                                </span>
                                <span className="text-slate-400 font-normal">{isOpen ? '▲' : '▼'}</span>
                              </button>
                              {isOpen && (
                                <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-semibold animate-entrance whitespace-pre-line">
                                  {qItem.a}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Bullet Tips */}
                    {isTips && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1.5">
                        {sect.tips.map((tp: string, tIdx: number) => (
                          <div key={tIdx} className="bg-indigo-50/50 dark:bg-indigo-950/40 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 border border-indigo-100 dark:border-indigo-800/70 rounded-2xl p-4 flex gap-3 text-indigo-950 transition-all">
                            <Lightbulb className="text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" size={16} />
                            <p className="text-xs text-indigo-900 dark:text-indigo-200 leading-normal font-semibold">
                              {tp}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  
  const ALL_GIPP_MODULES = useMemo(() => [
    // MEMBERS & VISITORS (membros)
    { id: 'm1', name: 'Cadastro de Membros Ativos', category: 'membros', desc: 'Ficha cadastral completa com endereço, foto, filiação e datas de batismo.' },
    { id: 'm2', name: 'Controle de Membros Inativos', category: 'membros', desc: 'Gerenciamento de membros licenciados, transferidos ou falecidos.' },
    { id: 'm3', name: 'Anexação de Foto via Câmera/Upload', category: 'membros', desc: 'Captura em tempo real para identificação visual e credenciamento.' },
    { id: 'm4', name: 'Histórico de Cargos Ministeriais', category: 'membros', desc: 'Registro temporal de promoções obreiras (Auxiliar, Diácono, Presbítero, Pastor).' },
    { id: 'm5', name: 'Status de Contribuição (Fiel/Irregular)', category: 'membros', desc: 'Indicador automático de dízimos correspondentes aos últimos 3 meses.' },
    { id: 'm6', name: 'Alertas de Aniversariantes do Mês', category: 'membros', desc: 'Filtro para envio de mensagens comemorativas automatizadas.' },
    { id: 'm7', name: 'Lembretes de Aniversário de Casamento', category: 'membros', desc: 'Aviso para comemorações pastorais e orações dedicadas aos casais.' },
    { id: 'm8', name: 'CRM de Visitantes e Consolidandos', category: 'membros', desc: 'Gestão de novos participantes com monitoramento de integração.' },
    { id: 'm9', name: 'Registro de Pedidos de Oração', category: 'membros', desc: 'Painel de petições urgentes de membros e visitantes para intercessão.' },
    { id: 'm10', name: 'Atribuição de Obreiro Consolidador', category: 'membros', desc: 'Logística de distribuição de novos contatos para acompanhamento espiritual.' },
    { id: 'm11', name: 'Ficha de Visita Telefônica / Doméstica', category: 'membros', desc: 'Registro de visitas efetuadas e observações de saúde pastoral.' },
    { id: 'm12', name: 'Relatórios Geodemográficos de Fiéis', category: 'membros', desc: 'Mapa de calor indicando regiões físicas com maior densidade de membros.' },
    { id: 'm13', name: 'Controle de Casamentos Eclesiásticos', category: 'membros', desc: 'Histórico de enlaces com certidões e pastores celebrantes.' },
    { id: 'm14', name: 'Histórico de Batismo nas Águas', category: 'membros', desc: 'Livro oficial de registros de batismos por lagos, mares ou tanques.' },
    { id: 'm15', name: 'Histórico de Profissão de Fé', category: 'membros', desc: 'Data e atos solenes de declaração de aliança pública.' },
    { id: 'm16', name: 'Histórico de Recepção por Carta', category: 'membros', desc: 'Registro de membros recebidos com carta de recomendação de filiais.' },
    { id: 'm17', name: 'Envio de Avisos via WhatsApp (Membros)', category: 'membros', desc: 'Disparo de chamados e escalas via link direto unificado.' },
    { id: 'm18', name: 'Controle de Filiação e Árvore Relacional', category: 'membros', desc: 'Identificação de laços conjugais e parentais no Rol.' },
    { id: 'm19', name: 'Anotações Confidenciais Pastorais', category: 'membros', desc: 'Anotações espirituais protegidas por níveis restritos de criptografia.' },
    { id: 'm20', name: 'Ficha de Habilidades & Voluntariado', category: 'membros', desc: 'Mapeamento de talentos (música, cozinha, design, ensino) no Rol.' },
    { id: 'm21', name: 'Exportação Completa em Excel (Rol)', category: 'membros', desc: 'Exportação instantânea de toda a base de membros em formato .csv.' },
    { id: 'm22', name: 'Filtros Dinâmicos Multi-Campos', category: 'membros', desc: 'Pesquisa avançada por cargo, idade, status, congregação e departamento.' },
    { id: 'm23', name: 'Ficha Médica de Segurança', category: 'membros', desc: 'Registro de alergias, tipagem sanguínea e contatos de emergência.' },
    { id: 'm24', name: 'Fichas de Crianças e Pré-Adolescentes', category: 'membros', desc: 'Controle de Rol Infantil vinculado aos dados dos responsáveis legais.' },
    { id: 'm25', name: 'Status de Comunhão Eclesiástica', category: 'membros', desc: 'Visualização de disciplina fraterna no cumprimento de normas estatais.' },

    // FINANCIALS & BALANCETES (financeiro)
    { id: 'f1', name: 'Lançamento de Dízimos por Membro', category: 'financeiro', desc: 'Registro nominal com associação direta à carteira de membros.' },
    { id: 'f2', name: 'Lançamento de Ofertas Gerais de Culto', category: 'financeiro', desc: 'Ofertas recolhidas voluntariamente em cultos presenciais.' },
    { id: 'f3', name: 'Doações Diretas e Ofertas Missionárias', category: 'financeiro', desc: 'Destinações específicas para o campo de missões nacionais ou estrangeiros.' },
    { id: 'f4', name: 'Lançamento de Despesas por Centro de Custo', category: 'financeiro', desc: 'Saídas categorizadas para monitoramento administrativo da sede.' },
    { id: 'f5', name: 'Demonstrativo de Resultados do Exercício (DRE)', category: 'financeiro', desc: 'Gráficos e tabelas financeiras indicando superávit ou déficit.' },
    { id: 'f6', name: 'Conciliação Bancária Avançada (OFX)', category: 'financeiro', desc: 'Upload de extratos eletrônicos e conciliação de transações automática.' },
    { id: 'f7', name: 'Gerenciamento de Carnês de Campanhas', category: 'financeiro', desc: 'Geração e controle de parcelamentos para obras e aquisições.' },
    { id: 'f8', name: 'Impressão de Recibos Avulsos', category: 'financeiro', desc: 'Emissor rápido de comprovante de dízimo ou oferta assinada.' },
    { id: 'f9', name: 'Calculadora de Dízimos Proporcional', category: 'financeiro', desc: 'Auxiliar para cálculo de dízimos voluntários com base em receitas.' },
    { id: 'f10', name: 'Controle de Saldo das Contas da Igreja', category: 'financeiro', desc: 'Monitor de saldos bancários, caixa físico e investimentos eclesiásticos.' },
    { id: 'f11', name: 'Relatório Consolidado de Filiais', category: 'financeiro', desc: 'Fechamento financeiro unificado integrando matriz e filiais regionais.' },
    { id: 'f12', name: 'Geração de Gráfico de Linha de Entradas', category: 'financeiro', desc: 'Análise de sazonalidade de captações financeiras mensais.' },
    { id: 'f13', name: 'Geração de Gráfico de Pizza de Despesas', category: 'financeiro', desc: 'Análise percentual de saídas de recursos (infraestrutura, missões).' },
    { id: 'f14', name: 'Duplicatas e Contas a Pagar', category: 'financeiro', desc: 'Lançamento futuro de contas fixas (Luz, Água, Internet, Aluguel).' },
    { id: 'f15', name: 'Relatório Multi-Moedas / Células', category: 'financeiro', desc: 'Rastreamento de moedas, dízimos e ofertas colhidos de forma descentralizada.' },
    { id: 'f16', name: 'Controle de Impostos e IPTU Imóveis', category: 'financeiro', desc: 'Registro de isenções tributárias e contribuições permitidas.' },
    { id: 'f17', name: 'Auditoria de Desvios Contábeis', category: 'financeiro', desc: 'Monitoramento de retificações e edições de tesouraria de cultos passados.' },
    { id: 'f18', name: 'Relação de Fornecedores Cadastrados', category: 'financeiro', desc: 'Cadastro de CNPJ de parceiros de construção e serviços.' },
    { id: 'f19', name: 'Painel de Metas de Arrecadação', category: 'financeiro', desc: 'Barra de progresso visual para arrecadação de novos bens (ex: som, ar).' },
    { id: 'f20', name: 'Geração de Balancete em Formato PDF', category: 'financeiro', desc: 'Layout formal de prestação de contas com assinaturas dos tesoureiros.' },
    { id: 'f21', name: 'Atribuição de Impressora de Termo-Fita', category: 'financeiro', desc: 'Conector para impressão física de dízimos em impressoras térmicas standard.' },
    { id: 'f22', name: 'Previsão Orçamentária Anualizada', category: 'financeiro', desc: 'Gestão preventiva de fluxo de caixa conforme padrão financeiro.' },
    { id: 'f23', name: 'Lançamentos de Caixa de Campanha', category: 'financeiro', desc: 'Segregação de lucros de cantinas, bazar ou jantares beneficentes.' },
    { id: 'f24', name: 'Estorno com Confirmação Master', category: 'financeiro', desc: 'Segurança absoluta em transações que impede estornos acidentais.' },
    { id: 'f25', name: 'Associação de Comprovantes Digitais', category: 'financeiro', desc: 'Armazenamento de fotos de recibos fiscais nas despesas do sistema.' },

    // CELLS & PILGRIMS (celulas)
    { id: 'c1', name: 'Cadastro de Células por Região', category: 'celulas', desc: 'Geolocalização de pontos de culto domésticos cadastrados.' },
    { id: 'c2', name: 'Atribuição de Líderes de Célula', category: 'celulas', desc: 'Nomeação de responsáveis pela condução semanal de novos discípulos.' },
    { id: 'c3', name: 'Histórico de Frequência de Membros', category: 'celulas', desc: 'Ata de presença nos lares de forma semanal digitalizada.' },
    { id: 'c4', name: 'Registro de Visitantes na Célula', category: 'celulas', desc: 'Rastreamento de novas pessoas trazidas aos encontros caseiros.' },
    { id: 'c5', name: 'Indicador de Conversão em Encontro', category: 'celulas', desc: 'Registro de decisões ao Senhor Jesus declaradas na reunião.' },
    { id: 'c6', name: 'Mapeamento de Supervisores de Distrito', category: 'celulas', desc: 'Organização em rede (Rede de Jovens, Adultos, Casais).' },
    { id: 'c7', name: 'Relatório Financeiro de Células', category: 'celulas', desc: 'Consolidação de dízimos e ofertas entregues nas reuniões domésticas.' },
    { id: 'c8', name: 'Controle de Hospedeiro / Anfitrião', category: 'celulas', desc: 'Cadastro da residência que provê o espaço físico de comunhão.' },
    { id: 'c9', name: 'Painel de Crescimento - Multiplicação', category: 'celulas', desc: 'Determinação de metas e datas de divisão de células maduras.' },
    { id: 'c10', name: 'Quadro de Testemunhos Semanais', category: 'celulas', desc: 'Histórias de cura e restaurações ministeriais ocorridas nos bairros.' },
    { id: 'c11', name: 'Roteiro de Estudos Integrado', category: 'celulas', desc: 'Disponibilidade de esboços ou folhas de estudo pastorais semanais.' },
    { id: 'c12', name: 'Controle de Lanches e Eventos da Célula', category: 'celulas', desc: 'Calendário de confraternizações e churrascos integradores.' },
    { id: 'c13', name: 'Gráfico Comparativo de Redes', category: 'celulas', desc: 'Visualização estatística de frequência global de cada distrito.' },
    { id: 'c14', name: 'Relatório de Reuniões Não Realizadas', category: 'celulas', desc: 'Justificativas de suspensões de cultos por feriados ou intempéries.' },
    { id: 'c15', name: 'Transferência de Membro entre Células', category: 'celulas', desc: 'Migração de registro cadastral sem perda do histórico de participação.' },
    { id: 'c16', name: 'Controle de Batizandos Gerados em Célula', category: 'celulas', desc: 'Vinculação dos novos cristãos da rede para o batistério principal.' },
    { id: 'c17', name: 'Filtro por Faixa Etária e Gênero', category: 'celulas', desc: 'Filtros para busca de dízimos/frequências em grupos específicos.' },
    { id: 'c18', name: 'Histórico de Liderança de Áreas', category: 'celulas', desc: 'Rastreamento temporal de líderes na gestão de pequenas redes.' },
    { id: 'c19', name: 'Geração de Crachás de Coordenadores', category: 'celulas', desc: 'Impressão de identificadores para congressos e reuniões de liderança.' },
    { id: 'c20', name: 'CRM de Acompanhamento Telefônico', category: 'celulas', desc: 'Função de disparo de chamadas para controle de absenteísmo na reunião.' },

    // SECRETARIAT & SUNDAY SCHOOL (secretaria)
    { id: 's1', name: 'Agenda Geral Multi-Eventos', category: 'secretaria', desc: 'Grade cronológica contendo ensaios, vigílias e congressos.' },
    { id: 's2', name: 'Atribuição de Escalas de Louvor/Som', category: 'secretaria', desc: 'Controle de músicos e técnicos escalados para operação de mesas.' },
    { id: 's3', name: 'Escala de Recepção / Diaconato', category: 'secretaria', desc: 'Logística de obreiros atuando em recepções e portas de templos.' },
    { id: 's4', name: 'Emissor de Carta de Recomendação', category: 'secretaria', desc: 'Documento contendo dados de filiação ativa para fins de viagem.' },
    { id: 's5', name: 'Emissor de Certificado de Batismo', category: 'secretaria', desc: 'Certidão formal e colorida contendo assinaturas dos pastores.' },
    { id: 's6', name: 'Emissor de Certificado de Apresentação', category: 'secretaria', desc: 'Documento impresso para registro de crianças apresentadas.' },
    { id: 's7', name: 'Registro de Ata de Assembleias', category: 'secretaria', desc: 'Espaço digital para arquivamento oficial de decisões tomadas em plenário.' },
    { id: 's8', name: 'Controle de Classes de Alunos EBD', category: 'secretaria', desc: 'Estruturação da Escola Bíblica Dominical (Infantil, Jovens, Adultos).' },
    { id: 's9', name: 'Chamada Eletrônica de Alunos', category: 'secretaria', desc: 'Presença e atrasos de alunos matriculados nas salas dominicais.' },
    { id: 's10', name: 'Desempenho por Lição e Revistas EBD', category: 'secretaria', desc: 'Acompanhamento pedagógico de leitura bíblica de cada classe.' },
    { id: 's11', name: 'Atribuição de Professores Graduados', category: 'secretaria', desc: 'Escala de lecionários e docentes ativos da igreja.' },
    { id: 's12', name: 'Ofício de Ofício e Separação Cooperativa', category: 'secretaria', desc: 'Ata de ordenação ministerial em eventos convencionais.' },
    { id: 's13', name: 'Estatísticas Globais de Presença Teológica', category: 'secretaria', desc: 'Percentual de membros inscritos versus presentes em sala de aula.' },
    { id: 's14', name: 'Controle de Doações de Livros e Teologia', category: 'secretaria', desc: 'Biblioteca pastoral contendo controle de empréstimos e devoluções.' },
    { id: 's15', name: 'Controle de Matrícula Teológica de Visitante', category: 'secretaria', desc: 'Visitante matriculado temporariamente na classe ebd de férias.' },
    { id: 's16', name: 'Geração de Formulário de Matrícula EBD', category: 'secretaria', desc: 'Ficha para preenchimento no início do semestre letivo.' },
    { id: 's17', name: 'Ficha de Evento Interno / Casamento', category: 'secretaria', desc: 'Reserva síncrona de templos e auditórios contendo checklist de recursos.' },
    { id: 's18', name: 'Impressão de Certificado de Membresia', category: 'secretaria', desc: 'Anotação formal contendo fotos e carimbo timbrado digital.' },
    { id: 's19', name: 'Relatórios Consolidados de Obreiros', category: 'secretaria', desc: 'Listagem de escala integrada de obreiros de todas as filiais.' },
    { id: 's20', name: 'Lembretes via WhatsApp para EBD', category: 'secretaria', desc: 'Automatização de mensagens convocando alunos na noite de Sábado.' },

    // INTEGRATED AI SERVICES (ai)
    { id: 'a1', name: 'Esboçador de Sermões Temáticos (IA)', category: 'ai', desc: 'Auxiliar teológico capaz de criar estruturas homiléticas de alto impacto.' },
    { id: 'a2', name: 'Aconselhador Pastoral Assistido', category: 'ai', desc: 'Ideias e subsídios baseados em psicologia cristã e versículos sagrados.' },
    { id: 'a3', name: 'Gerador de Mensagens e Devocionais', category: 'ai', desc: 'Confecção rápida de devocionais diários para redes sociais.' },
    { id: 'a4', name: 'Tradutor Bíblico e Contexto Hebraico/Grego', category: 'ai', desc: 'Explicações contextuais profundas de palavras bíblicas originais.' },
    { id: 'a5', name: 'Conversor Automático de Atas em PDF', category: 'ai', desc: 'Transformador de áudio transcrito em relatórios formais administrativos.' },
    { id: 'a6', name: 'Recomendação de Louvores por Mensagem', category: 'ai', desc: 'Associação inteligente de louvores que combinam com o sermão solar.' },
    { id: 'a7', name: 'Assistente Teológico Sistemático', category: 'ai', desc: 'Doutrinas sistemáticas (Eclesiologia, Soteriologia) ao seu dispor.' },
    { id: 'a8', name: 'Gerador de Perguntas para Escola Dominical', category: 'ai', desc: 'Questionários criados pela IA baseados na lição estudada.' },
    { id: 'a9', name: 'Redator de Boletins Ministeriais', category: 'ai', desc: 'Transformador de avisos rascunhados em um texto atraente e formal.' },
    { id: 'a10', name: 'Análise de Sentimentos em Reclamações', category: 'ai', desc: 'Avaliação assistida de feedbacks e canais pastorais de suporte.' },
    { id: 'a11', name: 'Orientador de Metas de Liderança', category: 'ai', desc: 'Ideias de engajamento para recuperação de membros distantes.' },
    { id: 'a12', name: 'Interpretação e Sugestão de Distritos', category: 'ai', desc: 'Análise estatística e recomendações para expansão de novos bairros.' },
    { id: 'a13', name: 'Geração de Sementes SQL Críticas', category: 'ai', desc: 'Facilitador para desenvolvedor na população rápida de modelos reais.' },
    { id: 'a14', name: 'Organizador de Ideias de Projetos', category: 'ai', desc: 'Auxiliar para estruturação de jantares, festivais e feiras de missões.' },
    { id: 'a15', name: 'Redigir Carta de Recomendação (Personalizada)', category: 'ai', desc: 'Emissor de textos elogiosos para membros valorosos migrando de filial.' },
    { id: 'a16', name: 'Gerador de Desafios Bíblicos Juvenis', category: 'ai', desc: 'Dinâmicas lúdicas para fins de entretenimento no departamento jovem.' },
    { id: 'a17', name: 'Auxiliar Homilético Integrado', category: 'ai', desc: 'Correção de ortografia e coerência em anotações de sermões pastorais.' },
    { id: 'a18', name: 'Resumidor de Reuniões de Conselho', category: 'ai', desc: 'Destaques e pontos de ação consolidados em segundos por IA.' },
    { id: 'a19', name: 'Criador de Copy para Eventos de Jovens', category: 'ai', desc: 'Chamadas persuasivas destinadas à atração de jovens de fora da igreja.' },
    { id: 'a20', name: 'Ideário Temático de Campanhas de Fé', category: 'ai', desc: 'Propostas de temas para semanas dedicadas de libertação ou cura.' },

    // ADMINISTRATIVE & SYSTEM SAFETY (seguranca)
    { id: 's_s1', name: 'Monitoramento Geral de Terminais (Logs)', category: 'seguranca', desc: 'Registro de IP de acessos e navegadores emparelhados.' },
    { id: 's_s2', name: 'Gestão de Usuários e Operadores', category: 'seguranca', desc: 'Controle de e-mails autorizados na administração geral.' },
    { id: 's_s3', name: 'Tabela Dinâmica de Permissões', category: 'seguranca', desc: 'Níveis de atribuição para restringir a tesouraria e a secretaria.' },
    { id: 's_s4', name: 'Trilha de Auditoria com Antes/Depois', category: 'seguranca', desc: 'Logs contendo deltas detalhados de dados modificados no banco.' },
    { id: 's_s5', name: 'Lixeira Inteligente (Recycle Bin)', category: 'seguranca', desc: 'Canal de retenção e resgate de cadastros excluídos acidentalmente.' },
    { id: 's_s6', name: 'Backup Completo em Arquivos JSON', category: 'seguranca', desc: 'Salva toda a base em um arquivo local em apenas um clique.' },
    { id: 's_s7', name: 'Importador de Dados de Arquivo Externo', category: 'seguranca', desc: 'Restauração rápida de todo o sistema GIPP a partir de backups.' },
    { id: 's_s8', name: 'Configuração Síncrona de Tema e Logo', category: 'seguranca', desc: 'Estilização visual e cores da congregação no menu administrativo.' },
    { id: 's_s9', name: 'Limpeza de Cache e Banco Local', category: 'seguranca', desc: 'Reseta o IndexedDB local para sincronização fresca de nuvem.' },
    { id: 's_s10', name: 'Fuso Horário e Idioma Integrado', category: 'seguranca', desc: 'Adequação do GIPP à fusos horários específicos de atuação.' },
    { id: 's_s11', name: 'Gerador de Chaves de Acesso API', category: 'seguranca', desc: 'Tokens criptográficos em casos de integrações em sites terceiros.' },
    { id: 's_s12', name: 'Configuração SSL da Sede Multi-Páginas', category: 'seguranca', desc: 'Diretiva de segurança SSL padrão de conexões de computadores.' },
    { id: 's_s13', name: 'Modo Desenvolvedor (Performance)', category: 'seguranca', desc: 'Monitor de processador local do banco de dados e sementeiras.' },
    { id: 's_s14', name: 'Verificação em Dois Etapas (2FA)', category: 'seguranca', desc: 'Configuração preventiva para evitar que invasores acessem a tesouraria.' },
    { id: 's_s15', name: 'Reset de Conta Master por Email', category: 'seguranca', desc: 'Controle de envio de redefinição imediata de senhas administrativas.' },
    { id: 's_s16', name: 'Notificações Google Firebase FCM', category: 'seguranca', desc: 'Tokenização e controle de notificações móveis de obreiros.' },
    { id: 's_s17', name: 'Controle de Propriedade Contábil', category: 'seguranca', desc: 'Permissões específicas para criação e exclusão de contas.' },
    { id: 's_s18', name: 'Assinaturas Digitais Criptografadas', category: 'seguranca', desc: 'Registros criptográficos permanentes nas tabelas de auditoria.' },
    { id: 's_s19', name: 'Histórico de Bloqueio de IPs Suspeitos', category: 'seguranca', desc: 'Monitoramento ativo de força bruta em acessos indesejados.' },
    { id: 's_s20', name: 'Recuperação de Parâmetros Originais', category: 'seguranca', desc: 'Restaurador padrão de fábrica de fontes, cores e acessos.' },
    // KIDS EXPANDED (v6.8.0)
    { id: 'k1', name: 'Check-in e Check-out Seguro - Salinha Kids', category: 'secretaria', desc: 'Controle de entrada e saída de crianças com código PIN secreto e crachás cadastrais.' },
    { id: 'k2', name: 'Painel de Relatório de Ocorrências - Salinha Kids', category: 'secretaria', desc: 'Resumo estatístico para coordenação ministerial com exportação em PDF timbrado.' },
    { id: 'k3', name: 'Notificações Ativas de Incidentes - Portal Kids', category: 'seguranca', desc: 'Disparo de alertas e som de notificações no Portal do Membro para avisar aos pais.' },
    { id: 'ebd1', name: 'Lançamento de Frequência Interativo - EBD', category: 'secretaria', desc: 'Controle de chamada dominical completo integrando registro de Bíblia, revista e ofertas.' },
    { id: 'ead1', name: 'Cursos EAD & Mentoria Acadêmica', category: 'secretaria', desc: 'Trilhas pedagógicas interativas com suporte a quizes doutrinários e certificados salvos em alta definição.' },
    { id: 'lit1', name: 'Agendamento Litúrgico & Séries de Sermões', category: 'secretaria', desc: 'Planeamento completo de rituais de cultos, cânticos congregacionais e pregações homiléticas pastorais.' },
    // GOOGLE WORKSPACE EXPANDED (v10.0.0)
    { id: 'g1', name: 'Google Meet - Videoconferências e Salas Ministeriais', category: 'google', desc: 'Salas oficiais de reuniões virtuais, ensaios e reuniões de diretoria integradas.' },
    { id: 'g2', name: 'Google Sheets - Planilhas Eclesiásticas na Nuvem', category: 'google', desc: 'Planilhas oficiais em nuvem sincronizadas com o ecossistema eclesiástico.' },
    { id: 'g3', name: 'Google Docs - Documentos e Ofícios Pastorais', category: 'google', desc: 'Editor oficial Google Docs para atas, convocações e cartas ministeriais na nuvem.' },
    { id: 'g4', name: 'Google Tasks - Gestão de Metas e Tarefas da Igreja', category: 'google', desc: 'Organização de pendências, checklists de eventos e metas da congregação.' },
    { id: 'g5', name: 'Google Calendar - Agenda Eclesiástica Unificada', category: 'google', desc: 'Sincronização de cultos, vigílias, conferências e eventos do ministério.' },
    { id: 'g6', name: 'Gmail Eclesiástico - Comunicação Ministerial Oficial', category: 'google', desc: 'Envio e recebimento de comunicados oficiais pelo correio do Google.' },
    { id: 'g7', name: 'Google Forms - Inscrições, Enquetes & Gestão na Nuvem', category: 'google', desc: 'Criação, gestão e exclusão definitiva de formulários do Google Drive.' },
    { id: 'g8', name: 'Google Classroom - Discipulado e Salas de Aula Teológicas', category: 'google', desc: 'Classes digitais para EBD, formação ministerial e cursos teológicos.' },
    // LOJA VIRTUAL & RETAGUARDA FISCAL EXPANDED (v11.0.0)
    { id: 'lj1', name: 'Loja Virtual Eclesiástica & Vitrine Online', category: 'secretaria', desc: 'Catálogo de livros, bíblias, uniformes e artigos com sacola interativa e checkout no Portal do Membro.' },
    { id: 'lj2', name: 'Emissão de Documento Fiscal / DAV & Chave Digital', category: 'financeiro', desc: 'Geração de Documentos Auxiliares de Venda (DAV) com chave de 44 dígitos, QR Code e cálculo de tributos.' },
    { id: 'lj3', name: 'Pedidos de Compra & Motor de Impressão Oficial', category: 'secretaria', desc: 'Emissão de Pedido de Compra timbrado com QR Code, resumo de itens e envio multicanal (WhatsApp/E-mail).' },
    { id: 'lj4', name: 'Retaguarda Comercial, Estoque & Esteira de Separação', category: 'financeiro', desc: 'Controle de estoque mínimo, movimentações, conferência de pagamentos e estorno automático.' },
    // MINISTÉRIO DE LOUVOR & REPERTÓRIO MUSICAL EXPANDED (v12.0.0)
    { id: 'ml1', name: 'Repertório Musical & Pastas Litúrgicas', category: 'louvor', desc: 'Catálogo completo de hinos e louvores organizados por pastas de cultos, eventos e estilos musicais.' },
    { id: 'ml2', name: 'Transposição Harmônica Dinâmica (+/- Semitons)', category: 'louvor', desc: 'Mudança instantânea do tom original da música com recálculo automático de notas, sustenidos, bemóis e baixos invertidos.' },
    { id: 'ml3', name: 'Capotraste Inteligente & Digitação de Formas', category: 'louvor', desc: 'Ajuste de afinação na 1ª à 7ª casa com cálculo automático dos acordes reais e dedilhados no violão.' },
    { id: 'ml4', name: 'Auto-Scroll Contínuo & Controle de Velocidade', category: 'louvor', desc: 'Rolagem automática da cifra com velocidades de 0.5x a 3.0x, atalho via teclado (Espaço) e parada no fim da folha.' },
    { id: 'ml5', name: 'Cursor Vertical de Foco & Realce da Linha Ativa', category: 'louvor', desc: 'Destaque visual da linha atual em execução com guia vertical de foco, toque para posicionar e botões de navegação.' },
    { id: 'ml6', name: 'Leitor de Culto ao Vivo (Worship Live Reader)', category: 'louvor', desc: 'Navegação sequencial de setlist em tempo real para equipe do altar, modo escuro de alto contraste e layout 2 colunas.' },
    { id: 'ml7', name: 'Metrônomo Sonoro e Visual Integrado', category: 'louvor', desc: 'Marcação rítmica precisa via Web Audio API, tempo acentuado, seletor de compassos (2/4, 3/4, 4/4, 6/8) e tap tempo.' },
    // AUDITORIA DE APARELHOS SAAS & TELEMETRIA REAL EXPANDED (v13.0.0)
    { id: 'ap1', name: 'Auditoria de Aparelhos SaaS & Telemetria em Tempo Real', category: 'seguranca', desc: 'Identificação contínua de hardware, IP público verídico, geolocalização física e detecção de status online (100% Real).' },
    { id: 'ap2', name: 'Gestão de Canais Push Criptografados (VAPID / FCM / PWA)', category: 'seguranca', desc: 'Monitoramento multicanal de assinaturas ativas para notificações institucionais, testes de transmissão e revogação remota.' },
    { id: 'ap3', name: 'Pareamento Rápido de Dispositivos via QR Code & PWA', category: 'seguranca', desc: 'Conexão instantânea de smartphones e tablets de obreiros via QR Code com suporte a instalação em tela cheia.' },
    { id: 'ap4', name: 'Universidade Teológica & E-books Dogmáticos (CGADB / CPAD)', category: 'secretaria', desc: 'Currículo acadêmico fundamentado nos 24 capítulos da Declaração de Fé das Assembleias de Deus com apostilas e certificação.' },
    // NOVIDADES GIPP v14.0.0 (REPERTÓRIO INTEGRAL, EBD COM METADADOS E CENTRAL DE UPDATES)
    { id: 'ml8', name: 'Repertório Musical e Cifras 100% Integrais (Sem Cortes)', category: 'louvor', desc: 'Canções e hinos da Harpa Cristã completos com introduções, todos os versos, refrões, pontes e finalizações íntegras.' },
    { id: 'ebd2', name: 'Revista EBD com Metadados & Exegese Sólida', category: 'secretaria', desc: 'Cadastro estruturado da lição: título da revista, trimestre, turma, editora, data, lição e capa oficial (computador ou online).' },
    { id: 'upd1', name: 'Central de Notificações de Atualizações do Sistema', category: 'seguranca', desc: 'Janela inteligente no login que apresenta todas as melhorias e novidades implementadas a cada nova versão do GIPP.' },
    // NOVIDADES GIPP v15.0.0 (GIPP IA, DASHBOARDS DINÂMICOS, TOKENS/CUSTOS E BADGE SMARTWATCH)
    { id: 'ia1', name: 'GIPP IA — Agente Analítico e Chat em Linguagem Natural', category: 'seguranca', desc: 'Assistente inteligente integrado aos 11 domínios autorizados do sistema com interpretação contínua de contexto e recomendações proativas.' },
    { id: 'ia2', name: 'Dashboards Dinâmicos & Relatórios Exportáveis (PDF/Excel)', category: 'financeiro', desc: 'Geração sob demanda pela GIPP IA de KPIs, gráficos interativos (barras, linhas, área e pizza) e tabelas pesquisáveis com exportação em PDF e Excel.' },
    { id: 'ia3', name: 'Contabilização de Tokens e Valor por Resposta (R$ e US$)', category: 'financeiro', desc: 'Exibição transparente ao final de cada resposta da GIPP IA dos tokens de entrada, saída e total, custo estimado em R$/US$ e acumulado da conversa.' },
    { id: 'ia4', name: 'Governança de Permissões, Auditoria & Chave API Dedicada IA', category: 'seguranca', desc: 'Isolamento estrito por perfil de acesso, histórico privativo no Firestore, auditoria exportável e suporte à chave exclusiva GIPP_IA_GEMINI_API_KEY.' },
    { id: 'ia5', name: 'Badge de Notificações Smartwatch & PWA (/pwa-badge-v2.png)', category: 'seguranca', desc: 'Ícone monocromático dedicado para notificações push em relógios inteligentes, smartphones Android e PWA com suporte oficial na Vercel.' }
  ], []);

  const filteredDirectory = useMemo(() => {
    return ALL_GIPP_MODULES.filter(mod => {
      const matchesSearch = mod.name.toLowerCase().includes(directorySearch.toLowerCase()) || 
                            mod.desc.toLowerCase().includes(directorySearch.toLowerCase());
      const matchesCategory = directoryFilter === 'todos' || mod.category === directoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [directorySearch, directoryFilter, ALL_GIPP_MODULES]);

  const manualData = [
    {
      id: 'introducao',
      title: '1. Visão Geral & Arquitetura Corporativa',
      shortTitle: 'Visão Geral',
      icon: BookOpen,
      category: 'Geral',
      content: (
        <div className="space-y-6">
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-semibold">
            Bem-vindo ao manual completo do **GIPP (Gestão Integrada de Portais Pastorais e Administrativos)**. 
            Esta plataforma representa o estado da arte na operação eclesiástica digitalizada. Projetada com foco
            em robustez contábil, acessibilidade de liderança e conformidade pastoral, o sistema organiza centenas de 
            ferramentas para governar congregações com segurança.
          </p>

          <div className="bg-slate-900 text-slate-100 rounded-3xl p-6 shadow-xl border border-slate-800 relative overflow-hidden">
            <div className="absolute -right-16 -top-16 w-44 h-44 bg-indigo-500/20 rounded-full blur-2xl pointer-events-none" />
            <div className="absolute -left-16 -bottom-16 w-44 h-44 bg-purple-500/20 rounded-full blur-2xl pointer-events-none" />
            
            <div className="relative z-10 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-rose-500 block" />
                  <span className="w-3 h-3 rounded-full bg-amber-500 block" />
                  <span className="w-3 h-3 rounded-full bg-emerald-500 block" />
                </div>
                <span className="text-[9px] font-mono tracking-widest text-slate-500 dark:text-slate-400 uppercase">Arquitetura Unificada GIPP v15.0.0 Ultimate Platinum v20</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                <div className="p-4 bg-slate-800 rounded-2xl border border-shadow border-slate-700/50">
                  <h5 className="text-indigo-400 font-extrabold text-xs uppercase tracking-wider mb-1">Membros (Rol)</h5>
                  <p className="text-[10px] text-slate-400 leading-normal">Fichamentos offline-first equipados com controle de dízimos históricos, credenciais digitais de identificação.</p>
                </div>
                <div className="p-4 bg-slate-800 rounded-2xl border border-shadow border-slate-700/50">
                  <h5 className="text-emerald-400 font-extrabold text-xs uppercase tracking-wider mb-1">Finanças & Balancetes</h5>
                  <p className="text-[10px] text-slate-400 leading-normal">Caixa, conciliação OFX eletrônica, geração de DRE e balancetes contábeis assinados com alta legibilidade.</p>
                </div>
                <div className="p-4 bg-slate-800 rounded-2xl border border-shadow border-slate-700/50">
                  <h5 className="text-purple-400 font-extrabold text-xs uppercase tracking-wider mb-1">Portal do Membro</h5>
                  <p className="text-[10px] text-slate-400 leading-normal">Página responsiva móvel permitindo consultas diretas de escalas de cultos, faturas, credenciais e agenda.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-800/70 rounded-2xl p-4 flex gap-3">
            <Lightbulb className="text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" size={20} />
            <div>
              <h4 className="text-xs font-black text-indigo-950 uppercase tracking-wide">Subsídio Especial: Tecnologia Offline-First</h4>
              <p className="text-xs text-indigo-800 dark:text-indigo-300 mt-1 leading-relaxed">
                O GIPP opera em sincronização dupla. Caso ocorra queda de conexões com a Internet em áreas rurais ou templos fechados, todos os lançamentos financeiros, agendas e presenças ficam operantes na memória segura do navegador. Ao restabelecer a rede, o sistema executa o envio sem duplicamento.
              </p>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'diretorio',
      title: '2. Diretório Geral de Ferramentas (200+ Recursos)',
      shortTitle: 'Diretório 200+ Módulos',
      icon: Layers,
      category: 'Geral',
      content: (
        <div className="space-y-6">
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-semibold">
            O ecossistema GIPP organiza mais de 200 recursos e sub-módulos divididos por pastas e competências.
            Use os filtros interativos abaixo para consultar a ficha explicativa detalhada de cada utilitário e sua aplicação.
          </p>

          {/* Directory Panel */}
          <div className="bg-slate-50 dark:bg-slate-800/50 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-4 no-print">
            <div className="flex flex-col md:flex-row justify-between gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold" size={14} />
                <input 
                  type="text"
                  placeholder="Pesquisar por recurso eclesiástico..."
                  className="w-full pl-9 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:border-indigo-500"
                  value={directorySearch}
                  onChange={e => setDirectorySearch(e.target.value)}
                />
              </div>

              <select
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none"
                value={directoryFilter}
                onChange={e => setDirectoryFilter(e.target.value)}
              >
                <option value="todos">Todos Departamentos (200+)</option>
                <option value="membros">Membros & CRM</option>
                <option value="financeiro">Finanças & Balancetes</option>
                <option value="celulas">Células & Redes</option>
                <option value="secretaria">Secretaria & EBD</option>
                <option value="louvor">Ministério de Louvor & Cifras</option>
                <option value="ai">Serviços com IA</option>
                <option value="seguranca">Segurança & Sistema</option>
              </select>
            </div>

            {/* Render items */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[350px] overflow-y-auto custom-scrollbar pr-1">
              {filteredDirectory.map((mod) => (
                <div key={mod.id} className="p-3 bg-white dark:bg-slate-900 hover:bg-indigo-50/20 dark:hover:bg-indigo-950/60 border border-slate-200 dark:border-slate-800 rounded-xl transition-all flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start gap-2">
                      <span className="text-xs font-black text-slate-800 dark:text-slate-100 leading-tight block">{mod.name}</span>
                      <span className="text-[8px] bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-bold px-1.5 py-0.5 rounded uppercase">{mod.category}</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1 leading-normal font-bold">{mod.desc}</p>
                  </div>
                  <div className="flex justify-between items-center mt-2 pt-1 border-t border-slate-100 dark:border-slate-800 text-[8.5px] text-slate-400">
                    <span className="font-semibold">ID: GIPP-{mod.id.toUpperCase()}</span>
                    <button 
                      onClick={() => {
                        setSelectedSubModule(mod);
                        generateAiContent(mod);
                      }}
                      className="text-indigo-600 dark:text-indigo-400 font-extrabold flex items-center gap-1 hover:underline cursor-pointer bg-transparent border-none outline-none hover:bg-slate-50 dark:hover:bg-slate-800 py-0.5 px-1.5 rounded transition-all"
                    >
                      Gerar Manual IA <Sparkles size={10} className="text-indigo-500" />
                    </button>
                  </div>
                </div>
              ))}
              {filteredDirectory.length === 0 && (
                <div className="p-8 text-center text-slate-400 col-span-2">
                  <Info className="mx-auto mb-2 opacity-50" size={24} />
                  <p className="text-xs font-semibold">Nenhum módulo encontrado na pesquisa.</p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-bold border-t border-slate-200 dark:border-slate-800 pt-3">
              <span>Listando {filteredDirectory.length} recursos correspondentes</span>
              <span className="text-indigo-600 dark:text-indigo-400 font-extrabold">200+ Sub-módulos Operantes</span>
            </div>
          </div>

          <div className="p-5 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/70 rounded-2xl flex gap-3 text-indigo-900 dark:text-indigo-200">
            <Cpu className="shrink-0 mt-0.5" size={18} />
            <p className="text-xs leading-relaxed">
              Todos os sub-recursos acima utilizam a API reativa de estados do GIPP. As alterações contábeis ou cadastros em qualquer uma dessas páginas refletem dinamicamente e em frações de milissegundos nos painéis master e de visualização dos pastores.
            </p>
          </div>
        </div>
      )
    },
    {
      id: 'membros',
      title: '3. Fichamento de Membros & CRM de Visitantes',
      shortTitle: 'Membros & Visitantes',
      icon: Users,
      category: 'Módulos',
      content: (
        <div className="space-y-6">
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-semibold">
            O **Módulo de Rol de Membros** gerencia o cadastro eclesiástico formal de cada congregação. Contendo dados civis, familiares, e o histórico de dízimos do indivíduo.
          </p>

          {/* User Guide Card */}
          <div className="space-y-4">
            <h4 className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-wider ml-1">Como Cadastrar um Novo Membro de Forma Correta:</h4>
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl relative shadow-sm">
                <span className="absolute -top-3 left-4 bg-indigo-600 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-black">1</span>
                <h5 className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-wide mt-2">Dados Civis</h5>
                <p className="text-[10px] text-slate-400 mt-1 font-bold">Insira Nome Completo, E-mail, Sexo, Estado Civil e Telefone. Evite codificações ou abreviações informais.</p>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl relative shadow-sm">
                <span className="absolute -top-3 left-4 bg-indigo-600 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-black">2</span>
                <h5 className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-wide mt-2">Cargo & Igreja</h5>
                <p className="text-[10px] text-slate-400 mt-1 font-bold">Defina o Cargo Eclesiástico do fiel (Auxiliar, Diácono, Presbítero, Obreiro, Pastor) e a Congregação de atuação.</p>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl relative shadow-sm">
                <span className="absolute -top-3 left-4 bg-indigo-600 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-black">3</span>
                <h5 className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-wide mt-2">Avatar & Biometria</h5>
                <p className="text-[10px] text-slate-400 mt-1 font-bold">Use o botão de câmera integrada para capturar o retrato oficial destinado às carteirinhas e de credenciamento em lote.</p>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
              <span className="text-[10px] font-black uppercase text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded">Ficha de Membro Ilustrada</span>
              <span className="text-[9px] text-slate-400 font-bold">Modelo GIPP Sede</span>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div className="w-14 h-14 bg-indigo-600 text-white rounded-2xl font-black text-lg flex items-center justify-center shadow-lg shadow-indigo-600/20">
                AF
              </div>
              <div className="space-y-1 text-center sm:text-left select-none">
                <h4 className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-wide">André de Figueiredo Souza</h4>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Cargo: Evangelista | Matriz Porto Alegre</p>
                <div className="flex gap-2 justify-center sm:justify-start mt-1">
                  <span className="text-[8px] bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-md font-bold uppercase">Rol Ativo</span>
                  <span className="text-[8px] bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded-md font-bold uppercase">Dizimista Fiel</span>
                  <span className="text-[8px] bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 px-2 py-0.5 rounded-md font-bold uppercase">Classe EBD: Líderes</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-100 dark:border-amber-800/70 rounded-2xl p-4 flex gap-3">
            <AlertTriangle className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" size={20} />
            <div>
              <h4 className="text-xs font-black text-amber-900 dark:text-amber-200 uppercase tracking-wide">Subsídio de Integração de Visitantes (CRM)</h4>
              <p className="text-xs text-amber-700 dark:text-amber-300 mt-1 leading-relaxed">
                Não encare visitantes apenas como cadastrais. O GIPP possui um **pipeline de consolidação** dedicado. Para cada visitante, registre o pedido de oração especial no topo e delegue para uma das redes de intercessão acompanhar. O obreiro receberá um lembrete no celular para telefonar no prazo de 48 horas.
              </p>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'financeiro',
      title: '4. Finanças: Fluxo, DRE & Conciliação Bancária',
      shortTitle: 'Finanças & Conciliação',
      icon: Wallet,
      category: 'Módulos',
      content: (
        <div className="space-y-6">
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-semibold">
            O **Módulo Financeiro** opera sob rigorosas regras contábeis comerciais. Unindo conciliação automatizada por arquivos extrato (OFX) com gráficos de indicadores de retenção de dízimos.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-2 shadow-sm">
              <h4 className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-wide flex items-center gap-1"><CheckCircle className="text-emerald-500" size={14} /> Lançamento de Receitas</h4>
              <p className="text-[10px] text-slate-400 font-bold leading-relaxed">Dízimos nominais vinculantes aos obreiros, ofertas gerais de cultos domésticos ou presenciais, carnes de campanhas para reformas e dízimos recolhidos por distritos.</p>
            </div>
            
            <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-2 shadow-sm">
              <h4 className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-wide flex items-center gap-1"><AlertTriangle className="text-rose-500" size={14} /> Centro de Custo de Despesas</h4>
              <p className="text-[10px] text-slate-400 font-bold leading-relaxed">Classificação formal de saídas contábeis por categoria (Infraestrutura, Missões, Proventos Pastorais, Aluguel, Água e Energia).</p>
            </div>
          </div>

          <div className="bg-gradient-to-r from-slate-900 to-indigo-950 text-white p-6 rounded-3xl relative overflow-hidden space-y-4">
            <h4 className="text-sm font-black tracking-tight uppercase text-indigo-300">Como Efetuar a Conciliação Bancária OFX:</h4>
            <p className="text-[11px] text-slate-300 leading-relaxed font-light">
              A conciliação bancária reduz o tempo operacional da tesouraria em até 85%. Em vez de cadastrar lançamentos repetitivos de tarifas e taxas bancárias à mão:
            </p>
            
            <ol className="text-xs text-white space-y-1.5 font-bold list-decimal list-inside pl-1 bg-slate-800 p-4 rounded-xl border border-slate-800">
              <li>Acesse o menu **Financeiro** &gt; Aba **Conciliação Bancária** (Aba 8).</li>
              <li>Faça download do arquivo de Extrato de Conta no formato **OFX** no Internet Banking de sua instituição.</li>
              <li>Importe o arquivo no campo de Upload do painel GIPP.</li>
              <li>O sistema cruza lançamentos idênticos e propõe novos cadastros automáticos de tarifas residuais.</li>
            </ol>
          </div>

          <div className="bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/70 rounded-2xl p-4 flex gap-3">
            <Lightbulb className="text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" size={20} />
            <div>
              <h4 className="text-xs font-black text-indigo-950 uppercase tracking-wide">DRE & Transparência Ministerial</h4>
              <p className="text-xs text-indigo-800 dark:text-indigo-300 mt-1 leading-relaxed">
                Utilize a sub-seccional de **Relatório DRE** para verificar o fluxo líquido anualizado da igreja. Ele compila o faturamento agregando as receitas ministeriais deduzidas das amortizações estruturadas para facilitar auditorias anuais de conselhos fiscais.
              </p>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'celulas',
      title: '5. Células e Redes Geográficas',
      shortTitle: 'Células & Redes',
      icon: MapPin,
      category: 'Módulos',
      content: (
        <div className="space-y-6">
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-semibold">
            As células ou pequenos grupos domésticos são células vitais no crescimento sadio da igreja. O GIPP possui um hub completo para registro de encontros, frequência nominal de frequentadores e relatórios de ofertas.
          </p>

          <div className="bg-indigo-950 text-indigo-100 p-6 rounded-3xl space-y-4">
            <h4 className="text-xs font-black text-indigo-300 uppercase tracking-widest flex items-center gap-1.5"><Layers size={14} /> Cadeia de Supervisão Hierárquica</h4>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
              <div className="p-3 bg-indigo-900 border border-indigo-800 rounded-xl">
                <span className="text-[9px] font-bold text-indigo-300 uppercase block">Supervisor de Rede</span>
                <p className="text-xs font-extrabold text-white mt-1">Supervisão de Área</p>
              </div>

              <div className="p-3 bg-indigo-900 border border-indigo-800 rounded-xl">
                <span className="text-[9px] font-bold text-indigo-300 uppercase block">Líderes de Célula</span>
                <p className="text-xs font-extrabold text-white mt-1">Controle de Reunião</p>
              </div>

              <div className="p-3 bg-indigo-900 border border-indigo-800 rounded-xl">
                <span className="text-[9px] font-bold text-indigo-300 uppercase block">Anfitrião Leste</span>
                <p className="text-xs font-extrabold text-white mt-1">Sedes Residenciais</p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-wider ml-1">Frequência e Sincronismo Semanal:</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Ao término de cada reunião nas quintas ou sextas-feiras, o Líder realiza a chamada via dispositivo celular de forma imediata. O relatório gera contagem de dízimos nominais ou ofertas de células que serão validados na tesouraria de Sábado pelo Tesoureiro Unificado para integridade fiscal.
            </p>
          </div>

          <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 rounded-2xl flex gap-3 text-emerald-950">
            <CheckCircle className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" size={18} />
            <div>
              <h4 className="text-xs font-black uppercase tracking-wide">Fórmula de Multiplicação de Célula</h4>
              <p className="text-xs text-emerald-800 dark:text-emerald-300 mt-1 leading-relaxed">
                O sistema de crescimento alerta o supervisor de área quando o limite máximo recomendado de participantes de uma reunião caseira (15 pessoas) for excedido por mais de 3 semanas consecutivas, instigando o planejamento de multiplicação ministerial.
              </p>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'secretaria',
      title: '6. Secretaria, EBD e Agendas Síncronas',
      shortTitle: 'Secretaria & EBD',
      icon: Calendar,
      category: 'Módulos',
      content: (
        <div className="space-y-6">
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-semibold">
            Evite conflitos de agendas de cultos e ensaios ministeriais. Consolidando eventos, classes da Escola Bíblica Dominical, notas de andamento de salas teológicas e registros de atas em um só lugar.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-slate-50 dark:bg-slate-800/50 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
              <span className="text-[9px] font-black uppercase text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 py-0.5 px-2 rounded-md inline-block">Módulo EBD</span>
              <h5 className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-wide">Classes e Estágios Teológicos</h5>
              <p className="text-[10px] text-slate-400 font-bold leading-normal">Cadastre lições bíblicas, presença bimestral de alunos das filiais, atribua professores titulados e confira o percentual acumulado de engajamento doutrinário da congregação.</p>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/50 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
              <span className="text-[9px] font-black uppercase text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/40 py-0.5 px-2 rounded-md inline-block">Agenda Central</span>
              <h5 className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-wide">Espaço Multi-Templos</h5>
              <p className="text-[10px] text-slate-400 font-bold leading-normal">Unifique reservas e agendas de auditórios, templos, batistérios de filiais de forma síncrona, evitando reuniões conflitantes de departamentos diversos na congregação.</p>
            </div>
          </div>

          <div className="bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/70 rounded-2xl p-4 flex gap-3 text-indigo-900 dark:text-indigo-200">
            <Lightbulb className="text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" size={20} />
            <div>
              <h4 className="text-xs font-black uppercase tracking-wide">Recurso de Envio Rápidos WhatsApp</h4>
              <p className="text-xs text-indigo-800 dark:text-indigo-300 mt-1 leading-relaxed">
                Na tela de Escalas da Secretaria, selecione a equipe pastoral encarregada, clique no botão "WhatsApp Lembrete" no cabeçalho. O sistema sintetiza uma convocação visual detalhada contendo horários e tarefas que pode ser remetida de forma automatizada ao obreiro selecionado.
              </p>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'ai',
      title: '7. Assistente de Inteligência Artificial GIPP',
      shortTitle: 'Assistente AI',
      icon: Sparkles,
      category: 'Módulos',
      content: (
        <div className="space-y-6">
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-semibold">
            O GIPP integra as inteligências artificiais inovadoras do ecossistema Google Gemini para acelerar a confecção de materiais de ensino ministerial de alta qualidade e relatórios gerenciais estruturados.
          </p>

          <div className="bg-slate-900 text-slate-100 rounded-3xl p-6 shadow-xl border border-slate-800 relative overflow-hidden">
            <div className="absolute right-0 top-0 translate-x-12 translate-y-12 opacity-5">
              <Sparkles size={180} />
            </div>

            <div className="relative z-10 space-y-4">
              <h4 className="text-xs font-mono tracking-widest text-indigo-400 uppercase">Inteligência Conversacional Teológica</h4>
              <h3 className="text-lg font-black tracking-tight leading-snug">Como se Beneficiar do Assistente AI GIPP</h3>
              <p className="text-xs text-slate-400 leading-relaxed font-bold">
                Localizada no atalho rápido <kbd className="bg-slate-800 px-1.5 py-0.5 rounded font-mono">Alt + A</kbd> do teclado, o assistente fornece soluções imediatas de auxílio à gestão da congregação:
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-left">
                <div className="p-3 bg-slate-800 rounded-xl border border-slate-800">
                  <span className="text-[10px] font-semibold text-indigo-400 uppercase">1. Esboços Homiléticos</span>
                  <p className="text-[10px] text-slate-400 mt-0.5 font-bold">Insira temas (ex: Retidão ou Generosidade) para obter esboços estruturados de cultos teológicos contendo introdução, versículos e ilustrações.</p>
                </div>

                <div className="p-3 bg-slate-800 rounded-xl border border-slate-800">
                  <span className="text-[10px] font-semibold text-emerald-400 uppercase">2. Aconselhamento de Suporte</span>
                  <p className="text-[10px] text-slate-400 mt-0.5 font-bold">Consulte subsídios éticos e baseados na psicologia cristã pastoral para aconselhar famílias em momentos difíceis.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/70 rounded-2xl p-4 flex gap-3 text-indigo-950">
            <Info className="text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" size={18} />
            <div>
              <h4 className="text-xs font-black uppercase tracking-wide">Uso e Segurança Ética de Dados</h4>
              <p className="text-xs text-indigo-800 dark:text-indigo-300 mt-1 leading-relaxed">
                Todas as consultas feitas no Assistente AI GIPP são unificadas e interpretadas estritamente de forma server-side protegida. Nenhum dado de sua igreja ou informações confidenciais de membros dízimos são compartilhadas no treinamento público de redes externas de inteligência artificial.
              </p>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'credenciais',
      title: '8. Carteirinhas de Membros, Credenciamento & Patrimônio',
      shortTitle: 'Carteirinhas & Patrimônio',
      icon: Award,
      category: 'Módulos',
      content: (
        <div className="space-y-6">
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-semibold">
            O **Controle de Carteirinhas** e inventário patrimonial garante a legitimidade dos bens físicos de sua congregação e a padronização profissional da apresentação ministerial de seus obreiros graduados.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-2">
              <h4 className="text-xs font-black text-indigo-900 dark:text-indigo-200 uppercase tracking-wide flex items-center gap-1"><Printer size={14} className="text-indigo-600 dark:text-indigo-400" /> Designer de Carteirinhas de Membros</h4>
              <p className="text-[10px] text-slate-400 font-bold leading-normal">
                Gere carteiras individuais ou credenciais ministeriais de diaconato, presbitério e pastorado no padrão convencional de PVC. O sistema anexa fotos de biometria e QRCode unificado validável na tela do Portal do Membro.
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-2">
              <h4 className="text-xs font-black text-emerald-900 dark:text-emerald-200 uppercase tracking-wide flex items-center gap-1"><Layers size={14} className="text-emerald-600 dark:text-emerald-400" /> Inventário de Patrimônio de Bens</h4>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-normal font-bold">
                Cadastre todo o acervo instrumental e de sonorização de sua congregação. Insira localizadores de sala, depreciação acumulada ao ano e gere termos de comodato assinados para evitar desvios patrimoniais de bens.
              </p>
            </div>
          </div>

          <div className="bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/70 rounded-2xl p-4 flex gap-3 text-indigo-950">
            <BookOpen className="text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" size={20} />
            <div>
              <h4 className="text-xs font-black uppercase tracking-wide">Como Efetuar Emissão de Credenciais em Lote</h4>
              <p className="text-xs text-indigo-800 dark:text-indigo-300 mt-1 leading-relaxed">
                Na barra superior de Controle de Credenciamento, selecione os obreiros desejados usando a caixa de seleção de dízimos. Clique em "Imprimir em Lote (PDF)" para exportar um layout grade A4 unificado, pronto para laminação e uso profissional imediato em convenções.
              </p>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'seguranca',
      title: '9. Controle de Acesso, Auditoria de Auditoria & Backup',
      shortTitle: 'Segurança & Auditoria',
      icon: Shield,
      category: 'Segurança',
      content: (
        <div className="space-y-6">
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-semibold">
            O GIPP opera sob severas medidas de sigilo e integridade estrutural contábil. Contendo trilhas de auditoria pontuais de alteração e lixeiras virtuais dedicadas ao resgate inteligente instantâneo de lançamentos.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
            <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 p-4 rounded-xl">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide block mb-1">Nível Master (Pastores)</span>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug font-bold">Acesso total irrestrito para parametrização do faturamento e restauração de dados críticos de filiais.</p>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 p-4 rounded-xl">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide block mb-1">Nível Secretaria</span>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug font-bold">Atribuível ao cadastro de fiéis em Rol de Membro, CRM de Visitantes e controle pedagógico da Escola EBD.</p>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 p-4 rounded-xl">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide block mb-1">Seccional Tesouraria</span>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug font-bold">Competências limitadas estritamente ao controle de lançamentos, fechamentos e conciliação bancária.</p>
            </div>
          </div>

          <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-100 dark:border-amber-800/70 rounded-2xl p-4 flex gap-3 text-amber-950">
            <AlertTriangle className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" size={20} />
            <div>
              <h4 className="text-xs font-black uppercase tracking-wide">Trilha de Auditoria com Deltas Detalhados</h4>
              <p className="text-xs text-amber-800 dark:text-amber-300 mt-1 leading-relaxed">
                Cada salvamento do Rol de Memembros ou faturas do faturamento gera um log automático na aba **Auditoria**. A tabela armazena a alteração feita na base relatando o id do operador, data, hora, e o delta do registro antes e depois da edição para controle inquebrável.
              </p>
            </div>
          </div>

          <div className="bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/70 rounded-2xl p-4 flex gap-3 text-indigo-950">
            <Lightbulb className="text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" size={20} />
            <div>
              <h4 className="text-xs font-black uppercase tracking-wide">Lixeira Virtual & Importações JSON de Emergência</h4>
              <p className="text-xs text-indigo-800 dark:text-indigo-300 mt-1 leading-relaxed">
                Excluiu um membro importante do Rol por engano? Não se desespere. O GIPP possui a aba **Lixeira Inteligente**. Cadastros apagados permanecem lá por até 90 dias e podem ser restaurados ao Rol Ativo em 1 clique sem perdas de dízimos históricos. Realize backups recorrentes salvando o arquivo JSON em cartões de memória.
              </p>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'faq',
      title: '10. Central de Ajuda & Dúvidas Frequentes',
      shortTitle: 'Dúvidas & FAQs',
      icon: HelpCircle,
      category: 'Suporte',
      content: (
        <div className="space-y-6">
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-semibold">
            Reunimos abaixo as resoluções técnicas de problemas comuns documentados nos canais corporativos de engenharia GIPP.
          </p>

          <div className="space-y-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl space-y-1.5 shadow-sm">
              <h4 className="text-xs font-black text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 block shrink-0" />
                Como redefinir a senha de acesso ao Portal dos Membros?
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed font-bold">
                Acesse o menu **Acessos do Portal** como administrador Master. Localize o membro, clique em "Resetar Credencial". O sistema redefinirá a senha padrão associada ao CPF ou código do indivíduo no Portal.
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl space-y-1.5 shadow-sm">
              <h4 className="text-xs font-black text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 block shrink-0" />
                Não recebo notificações de dispositivo celular GIPP?
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed font-bold">
                Ao abrir o sistema em seu smartphone de preferência, verifique se concedeu a autorização física de notificações em "Configurações do Google" de seu aparelho ou resete o Token móvel nas configurações do app.
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl space-y-1.5 shadow-sm">
              <h4 className="text-xs font-black text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 block shrink-0" />
                Dizimistas irregulares na listagem nominal do Rol?
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed font-bold">
                O GIPP categoriza dizimistas de acordo com dízimos do faturamento registrados nominalmente e síncronos nos últimos 3 meses correspondentes. Caso haja pendências de digitação pelo Tesoureiro, a tag sofrerá decréscimo.
              </p>
            </div>
          </div>

          <div className="bg-indigo-600 text-white rounded-3xl p-6 shadow-xl relative overflow-hidden group select-none">
            <div className="absolute right-0 bottom-0 translate-x-12 translate-y-12 opacity-5">
              <BookOpen size={200} />
            </div>
            <div className="relative z-10 space-y-3">
              <h4 className="text-sm font-black tracking-tight flex items-center gap-1.5"><Star size={16} className="text-amber-300" /> Precisa de Suporte Corporativo Customizado?</h4>
              <p className="text-xs text-indigo-100 leading-relaxed max-w-xl font-medium">
                Toda a equipe de infraestrutura e engenheiros GIPP está às ordens do seu ministério para garantir treinamento local e migrações tranquilas de suas bases antigas:
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4 pt-2 text-xs font-bold text-indigo-200">
                <a href={db.igreja?.saas_site || "https://gipp-site.vercel.app/"} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 hover:underline">
                  Website Oficial: {db.igreja?.saas_site ? db.igreja.saas_site.replace(/^https?:\/\//, '') : "gipp-site.vercel.app"}
                </a>
                <span className="hidden sm:inline">|</span>
                <span className="flex items-center gap-1.5">
                  <Mail size={14} />
                  {db.igreja?.saas_email || "patrickrodack@gmail.com"}
                </span>
                <span className="hidden sm:inline">|</span>
                <span className="flex items-center gap-1.5">
                  <Phone size={14} />
                  {db.igreja?.saas_whatsapp ? (
                    <a href={`https://wa.me/${db.igreja.saas_whatsapp}`} target="_blank" rel="noopener noreferrer" className="hover:underline">
                      WhatsApp: {db.igreja.saas_whatsapp}
                    </a>
                  ) : (
                    <span>+55 (80) 9999-9999 (Suporte)</span>
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'recursos_expandidos',
      title: '11. Recursos Expandidos: Kids, EBD, EAD, Liturgias & Missões',
      shortTitle: 'Recursos Expandidos',
      icon: Plus,
      category: 'Secretaria',
      content: (
        <div className="space-y-6">
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-semibold font-sans">
            O GIPP Versão 15.0.0 Ultimate Platinum v20 estende as fronteiras da governança com o novo módulo **GIPP IA** (agente analítico em linguagem natural com dashboards, relatórios PDF/Excel e transparência de tokens e valor por resposta), além dos subsistemas focados na Salinha Kids, suíte GIPP Escritório (DOCs e Planilhas), EBD dominical estruturada, Universidade Teológica CGADB/CPAD, Loja Virtual com emissão de DAV/Nota Fiscal, Ministério de Louvor com cifras 100% integrais sem cortes e Auditoria de Aparelhos SaaS com telemetria real.
          </p>

          <div className="bg-gradient-to-r from-blue-50 dark:from-blue-950/40 to-emerald-50 dark:to-emerald-950/30 border border-blue-200/80 dark:border-blue-800/70 rounded-2xl p-4 space-y-3 text-slate-900 dark:text-slate-100 shadow-xs">
            <div className="flex items-center gap-2 border-b border-blue-200/60 dark:border-blue-800/70 pb-2">
              <span className="p-1.5 bg-blue-600 text-white rounded-lg shadow-xs"><FileText size={18} /></span>
              <span className="p-1.5 bg-emerald-600 text-white rounded-lg shadow-xs"><Table size={18} /></span>
              <h4 className="text-xs font-black uppercase tracking-wide text-blue-950">Suíte GIPP Escritório: GIPP DOCs & GIPP Planilhas</h4>
            </div>
            <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed font-medium">
              O GIPP Escritório oferece ferramentas de produção de documentos e planilhas integradas diretamente no ambiente do sistema, sem necessidade de softwares externos.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              <div className="bg-white/90 dark:bg-slate-900 p-3 rounded-xl border border-blue-100 dark:border-blue-800/70 shadow-2xs">
                <span className="text-[11px] font-black text-blue-900 dark:text-blue-200 flex items-center gap-1.5 mb-1">
                  <FileText size={14} className="text-blue-600 dark:text-blue-400" /> GIPP DOCs (Processador de Texto)
                </span>
                <p className="text-[10px] text-slate-600 dark:text-slate-300 leading-normal">
                  Editor rico em formato Google Docs com salvamento de arquivos .gdoc, exportação para .docx e suporte a modelos predefinidos: Cartas de Recomendação, Ofícios Pastorais, Atas de Reunião, Certificados de Batismo e Regimentos Internos.
                </p>
              </div>
              <div className="bg-white/90 dark:bg-slate-900 p-3 rounded-xl border border-emerald-100 dark:border-emerald-800/70 shadow-2xs">
                <span className="text-[11px] font-black text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5 mb-1">
                  <Table size={14} className="text-emerald-600 dark:text-emerald-400" /> GIPP Planilhas (Planilhas Eletrônicas)
                </span>
                <p className="text-[10px] text-slate-600 dark:text-slate-300 leading-normal">
                  Editor de planilhas estilo Google Sheets/Excel com suporte a fórmulas, múltiplas abas, exportação para .xlsx e modelos eclesiásticos inclusos: Chamada EBD, Inventário de Patrimônio, Fluxo de Caixa, Dízimos/Ofertas e Escala de Louvor.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 p-4 rounded-xl">
              <span className="text-xs font-black text-slate-800 dark:text-slate-100 flex items-center gap-1.5 mb-1">
                <Baby size={16} className="text-rose-500" /> Salinha Kids & Segurança
              </span>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug font-bold">
                Controle de entrada e saída por PIN secreto de responsáveis legais. Emissão de alertas de incidentes urgentes via Portal do Membro para garantir total transparência junto aos familiares.
              </p>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 p-4 rounded-xl">
              <span className="text-xs font-black text-slate-800 dark:text-slate-100 flex items-center gap-1.5 mb-1">
                <GraduationCap size={16} className="text-indigo-500" /> Estudo de Teologia Básico GIPP
              </span>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug font-bold">
                Ensino sistemático canônico de acordo com a Declaração de Fé da CGADB. Dividido em níveis Básico, Médio e Avançado com quizzes, gabarito inteligente e caderno de anotações persistentes.
              </p>
            </div>
          </div>

          <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-100 dark:border-rose-800/70 rounded-2xl p-4 flex gap-3 text-rose-950">
            <Baby className="text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" size={20} />
            <div>
              <h4 className="text-xs font-black uppercase tracking-wide">Salinha Kids: Controle de Segurança & Relatórios</h4>
              <p className="text-xs text-rose-800 dark:text-rose-300 mt-1 leading-relaxed">
                As ocorrências registradas pela liderança de Salinha Kids são sincronizadas imediatamente com a coordenação geral. O coordenador pode emitir e exportar Relatórios de Ocorrências Diários ou Semanais em PDF para subsidiar as reuniões periódicas da denominação.
              </p>
            </div>
          </div>

          <div className="bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/70 rounded-2xl p-4 flex gap-3 text-indigo-950">
            <GraduationCap className="text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" size={20} />
            <div>
              <h4 className="text-xs font-black uppercase tracking-wide">Estudo de Teologia Básico GIPP & Declaração de Fé CGADB</h4>
              <p className="text-xs text-indigo-800 dark:text-indigo-300 mt-1 leading-relaxed">
                Desenvolvido em total consonância com as diretrizes e os 24 capítulos da Declaração de Fé das Assembleias de Deus (CGADB). Os alunos contam com módulos teológicos estruturados que cobrem Bibliologia, Teontologia, Cristologia, Pneumatologia, Hamartiologia, Soteriologia, Eclesiologia, Distintivos Pentecostais, Cura Divina, Escatologia Pré-Tribulacionista e Família. O sistema inclui questionários de fixação doutrinária de 2 questões ao final de cada lição, correção de gabarito em tempo real, além de um Caderno de Anotações integrado com salvamento em disco e exportador TXT imediato para consulta segura no púlpito.
              </p>
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex gap-3 text-slate-900 dark:text-slate-100">
            <Plus className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" size={20} />
            <div>
              <h4 className="text-xs font-black uppercase tracking-wide">Departamentos & Ministérios Estruturados</h4>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                Facilita a divisão e gestão por diretorias com canais específicos para o Ministério de Louvor (escalas de músicos e ensaios), Ministério de Mídia (equipamentos e escalas de transmissão) e Ministério da Família (aconselhamento conjugal e cursos de formação tradicional do lar baseados no Cap. 24 da CGADB).
              </p>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'google_integracao',
      title: '12. Suíte Google Integração Eclesiástica (Workspace Oficial)',
      shortTitle: 'Google Integração',
      icon: Globe,
      category: 'google',
      content: (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-emerald-50 dark:from-emerald-950/40 via-teal-50 dark:via-teal-950/30 to-blue-50 dark:to-blue-950/30 border border-emerald-200/80 dark:border-emerald-800/70 rounded-3xl p-6 shadow-xs relative overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-emerald-300/60 dark:border-emerald-800/70 pb-4 mb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-white dark:bg-slate-900 rounded-2xl shadow-xs border border-emerald-200 dark:border-emerald-800/70">
                  <GoogleGLogo size={28} />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-slate-100 tracking-tight">Divisão Oficial Google Integração</h3>
                  <p className="text-xs text-emerald-800 dark:text-emerald-300 font-semibold">Conectividade Segura via Google OAuth 2.0 & APIs Oficiais Google Cloud</p>
                </div>
              </div>
              <GoogleAuthorizedBadge />
            </div>

            <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed font-medium">
              O GIPP v15.0.0 integra de maneira nativa e oficial os 8 pilares da suíte Google Workspace, proporcionando à igreja conectividade global com proteção de dados corporativa, autenticação segura OAuth 2.0 e criptografia de ponta a ponta sem expor credenciais sensíveis.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-4">
              <div className="bg-white/90 dark:bg-slate-900 p-3.5 rounded-2xl border border-emerald-100 dark:border-emerald-800/70 shadow-2xs space-y-1">
                <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-black text-xs">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Google Meet (Videoconferências)
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-normal">
                  Criação e agendamento instantâneo de reuniões virtuais de diretoria, aconselhamentos pastorais remotos e ensaios de louvor com links diretos seguros.
                </p>
              </div>

              <div className="bg-white/90 dark:bg-slate-900 p-3.5 rounded-2xl border border-emerald-100 dark:border-emerald-800/70 shadow-2xs space-y-1">
                <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-black text-xs">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Google Sheets & Docs (Nuvem)
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-normal">
                  Acesso direto a planilhas contábeis e ofícios oficiais armazenados em sua conta Google Drive, permitindo colaboração simultânea em tempo real com diáconos e secretários.
                </p>
              </div>

              <div className="bg-white/90 dark:bg-slate-900 p-3.5 rounded-2xl border border-emerald-100 dark:border-emerald-800/70 shadow-2xs space-y-1">
                <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-black text-xs">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Google Forms & Gestão no Drive
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-normal">
                  Criação e gerenciamento completo de formulários para retiros, conferências e pesquisas. Permite visualização de respostas e exclusão definitiva de formulários indesejados diretamente no Drive.
                </p>
              </div>

              <div className="bg-white/90 dark:bg-slate-900 p-3.5 rounded-2xl border border-emerald-100 dark:border-emerald-800/70 shadow-2xs space-y-1">
                <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-black text-xs">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Google Calendar, Tasks, Gmail & Classroom
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-normal">
                  Sincronização de agendas litúrgicas, gestão de metas departamentais, disparo de emails corporativos e administração de turmas virtuais para discipulado.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-slate-900 text-slate-100 rounded-3xl p-6 shadow-lg border border-slate-800 space-y-3">
            <h4 className="text-xs font-black text-emerald-400 uppercase tracking-wider flex items-center gap-2">
              <Shield size={16} className="text-emerald-400" />
              Selo de Autorização e Garantia de Ambiente Seguro
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed font-medium">
              O selo <span className="text-emerald-300 font-bold">Google Autorizado</span> com pulso verde ativo presente nos menus e painéis certifica que o sistema opera dentro das mais rigorosas diretrizes de segurança da Google Cloud. Nenhuma senha de e-mail é armazenada localmente; a comunicação ocorre via tokens criptografados OAuth 2.0, garantindo confidencialidade absoluta para a tesouraria e secretaria eclesiástica.
            </p>
          </div>
        </div>
      )
    },
    {
      id: 'amparo_legal',
      title: '13. Proteção Constitucional & Liberdade Religiosa (Amparo Legal)',
      shortTitle: 'Amparo Constitucional',
      icon: ShieldAlert,
      category: 'Geral',
      content: (
        <div className="space-y-6">
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-semibold font-sans">
            O GIPP disponibiliza a visualização e impressão da Declaração de Amparo Legal com as garantias fundamentais da República Federativa do Brasil, que asseguram o pleno funcionamento e a liberdade de culto e de expressão de todas as igrejas e organizações religiosas do país.
          </p>

          <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-3xl p-6 shadow-xs relative overflow-hidden">
            <div className="absolute right-0 top-0 w-24 h-24 bg-amber-500/10 rounded-full blur-xl pointer-events-none" />
            <span className="text-[10px] font-black tracking-widest text-amber-700 dark:text-amber-300 uppercase bg-amber-100 dark:bg-amber-950/60 px-3 py-1 rounded-full inline-block border border-amber-300 dark:border-amber-800/70 mb-3">CONSTITUIÇÃO FEDERAL DE 1988</span>
            <div className="space-y-4">
              <div>
                <h4 className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span> Artigo 5º, Inciso VI (Liberdade de Culto)
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pl-3 italic font-serif">
                  "É inviolável a liberdade de consciência e de crença, sendo assegurado o livre exercício dos cultos religiosos e garantida, na forma da lei, a proteção aos locais de culto e a suas liturgias."
                </p>
              </div>
              
              <div>
                <h4 className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span> Artigo 5º, Inciso VIII (Objeção de Consciência)
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pl-3 italic font-serif">
                  "Ninguém será privado de direitos por motivo de crença religiosa ou de convicção filosófica ou política, salvo se as invocar para eximir-se de obrigação legal a todos imposta e recusar-se a cumprir prestação alternativa, fixada em lei."
                </p>
              </div>

              <div>
                <h4 className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span> Artigo 19º, Inciso I (Laicidade do Estado & Não Embaraço)
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pl-3 italic font-serif">
                  "É vedado à União, aos Estados, ao Distrito Federal e aos Municípios: I - estabelecer cultos religiosos ou igrejas, subvencioná-los, embaraçar-lhes o funcionamento ou manter com eles ou seus representantes relações de dependência ou aliança, ressalvada, na forma da lei, a colaboração de interesse público."
                </p>
              </div>
            </div>
          </div>

          <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 rounded-3xl p-6 shadow-xs">
            <span className="text-[10px] font-black tracking-widest text-emerald-700 dark:text-emerald-300 uppercase bg-emerald-100 dark:bg-emerald-950/60 px-3 py-1 rounded-full inline-block border border-emerald-200 dark:border-emerald-800/70 mb-3">PROTEÇÃO AO CÓDIGO CIVIL (LEI 10.825/2003)</span>
            <div className="space-y-2">
              <h4 className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Autonomia das Organizações Religiosas (Art. 44, §1º)
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed italic font-serif">
                "São livres a criação, a organização, a estruturação interna e o funcionamento das organizações religiosas, sendo vedado ao poder público negar-lhes reconhecimento ou registro dos atos constitutivos e de caráter necessário ao seu funcionamento."
              </p>
              <p className="text-[10px] text-emerald-800 dark:text-emerald-300 font-bold leading-relaxed pt-2">
                * Nota Interpretativa: Esta legislação blinda expressamente as igrejas contra quaisquer embaraços administrativos ou intromissões estatais sobre suas doutrinas, estruturas hierárquicas, credos confessados e condutas litúrgicas internas.
              </p>
            </div>
          </div>

          <div className="bg-slate-900 text-slate-100 rounded-3xl p-6 shadow-lg border border-slate-800">
            <h4 className="text-xs font-black text-indigo-400 uppercase tracking-wider mb-2">Utilização Pastoral e Administrativa</h4>
            <p className="text-xs text-slate-300 leading-relaxed font-medium">
              Esta declaração formal protege a liberdade evangélica/protestante e é disponibilizada no <strong className="text-white">Módulo Principal de Cadastro</strong> da Igreja. A liderança pastoral e operacional pode abrir o termo a qualquer momento para consultas, e também gerar impressões físicas detalhadas contendo o timbre, selos e certificações contidas na base do GIPP para resguardar as atividades da congregação.
            </p>
          </div>
        </div>
      )
    },
    {
      id: 'loja_virtual_fiscal',
      title: '14. Loja Virtual Eclesiástica, Emissão de DAV / Nota Fiscal & Retaguarda Comercial',
      shortTitle: 'Loja Virtual & Fiscal',
      icon: CreditCard,
      category: 'Financeiro',
      content: (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-emerald-50 dark:from-emerald-950/40 via-teal-50 dark:via-teal-950/30 to-indigo-50 dark:to-indigo-950/30 border border-emerald-200/80 dark:border-emerald-800/70 rounded-3xl p-6 shadow-xs relative overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-emerald-300/60 dark:border-emerald-800/70 pb-4 mb-4">
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
                  <CreditCard className="text-emerald-600 dark:text-emerald-400" size={22} />
                  Loja Virtual Eclesiástica & Emissão de Documentos Fiscais / DAV
                </h3>
                <p className="text-xs text-emerald-800 dark:text-emerald-300 font-semibold mt-0.5">Retaguarda de Vendas, Estoque, Pedidos de Compra e Notas Fiscais Auxiliares (DAV)</p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-600 text-white shadow-xs">
                Novo v11.0.0
              </span>
            </div>

            <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed font-medium">
              A **Loja Virtual Eclesiástica GIPP** permite que a igreja disponibilize para seus membros bíblias, livros teológicos, uniformes, camisetas de congressos e artigos com catálogo interativo, checkout transparente e motor completo de emissão de documentos.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-4">
              <div className="bg-white/90 dark:bg-slate-900 p-3.5 rounded-2xl border border-emerald-100 dark:border-emerald-800/70 shadow-2xs space-y-1">
                <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-black text-xs">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Emissão de Nota Fiscal / DAV
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-normal">
                  Geração automática do **Documento Auxiliar de Venda (DAV)** contendo número sequencial, série 001, chave de acesso digital de 44 dígitos, discriminação detalhada de produtos, alíquotas de impostos e QR Code de autenticação.
                </p>
              </div>

              <div className="bg-white/90 dark:bg-slate-900 p-3.5 rounded-2xl border border-emerald-100 dark:border-emerald-800/70 shadow-2xs space-y-1">
                <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-black text-xs">
                  <span className="w-2 h-2 rounded-full bg-indigo-500"></span> Pedido de Compra Oficial
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-normal">
                  Impressão e envio multicanal de **Pedido de Compra** estruturado com dados completos do comprador, dados da igreja sede/filial e esteira de expedição.
                </p>
              </div>

              <div className="bg-white/90 dark:bg-slate-900 p-3.5 rounded-2xl border border-emerald-100 dark:border-emerald-800/70 shadow-2xs space-y-1">
                <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-black text-xs">
                  <span className="w-2 h-2 rounded-full bg-amber-500"></span> Controle Rígido de Visualização
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-normal">
                  No Portal do Membro, a Nota Fiscal / DAV fica bloqueada com selo informativo até que a administração da igreja aprove e confirme o recebimento do pagamento.
                </p>
              </div>

              <div className="bg-white/90 dark:bg-slate-900 p-3.5 rounded-2xl border border-emerald-100 dark:border-emerald-800/70 shadow-2xs space-y-1">
                <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-black text-xs">
                  <span className="w-2 h-2 rounded-full bg-teal-500"></span> Envio Multicanal (WhatsApp / E-mail)
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-normal">
                  Envio instantâneo do resumo da nota fiscal e do pedido diretamente para o WhatsApp do cliente ou pelo Webmail integrado, com link direto e comprovante.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wide text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <CheckCircle size={16} className="text-emerald-600 dark:text-emerald-400" />
              Fluxo Operacional de Venda e Emissão
            </h4>
            <ol className="list-decimal list-inside text-xs text-slate-600 dark:text-slate-300 space-y-1.5 leading-relaxed font-medium">
              <li>O membro navega na Loja Virtual no Portal de Membros e realiza o pedido escolhendo a forma de pagamento (PIX, Cartão ou Boleto).</li>
              <li>O membro pode imprimir ou visualizar seu <strong>Pedido de Compra</strong> imediatamente.</li>
              <li>A tesouraria/secretaria confere o pagamento na Retaguarda Administrativa e clica em <strong>Confirmar Pagamento</strong>.</li>
              <li>O sistema emite e libera o <strong>Documento Fiscal / DAV</strong> no portal do membro e permite o envio por WhatsApp e E-mail.</li>
              <li>O produto segue para separação e entrega com baixa automática no controle de estoque.</li>
            </ol>
          </div>
        </div>
      )
    },
    {
      id: 'ministerio_louvor_repertorio',
      title: '15. Ministério de Louvor, Repertório Musical, Cifras Dinâmicas & Culto ao Vivo',
      shortTitle: 'Louvor & Repertório',
      icon: Music,
      category: 'Ministérios',
      content: (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-violet-50 dark:from-violet-950/40 via-purple-50 dark:via-purple-950/30 to-indigo-50 dark:to-indigo-950/30 border border-violet-200/80 dark:border-violet-800/70 rounded-3xl p-6 shadow-xs relative overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-violet-300/60 dark:border-violet-800/70 pb-4 mb-4">
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
                  <Music className="text-violet-600 dark:text-violet-400" size={22} />
                  Ministério de Louvor, Cifras Inteligentes & Culto ao Vivo
                </h3>
                <p className="text-xs text-violet-800 dark:text-violet-300 font-semibold mt-0.5">Repertório Musical, Transposição Harmônica, Capotraste, Auto-Scroll e Worship Live Reader</p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-violet-600 text-white shadow-xs">
                Atualizado v15.0.0
              </span>
            </div>

            <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed font-medium">
              O ecossistema do **Ministério de Louvor GIPP v15.0.0** transforma o acompanhamento musical nos cultos e ensaios, fornecendo aos músicos e regentes um leitor digital interativo de cifras harmônicas 100% integrais sem cortes (todas as estrofes, refrões, pontes e finalizações), rolagem automatizada contínua, metrônomo calibrado via Web Audio API e modo palco de alta legibilidade.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-4">
              <div className="bg-white/90 dark:bg-slate-900 p-3.5 rounded-2xl border border-violet-100 dark:border-violet-800/70 shadow-2xs space-y-1">
                <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-black text-xs">
                  <span className="w-2 h-2 rounded-full bg-violet-500"></span> Transposição Harmônica & Capotraste
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-normal">
                  Mudança instantânea do tom original (+/- semitons) com recálculo matemático de notas, acidentes (# e b) e baixos invertidos (ex: G/B, C/E, D/F#). Inclui cálculo de afinação com capotraste de 1ª a 7ª casa, exibindo as formas simples dedilhadas ideais para violão e guitarra.
                </p>
              </div>

              <div className="bg-white/90 dark:bg-slate-900 p-3.5 rounded-2xl border border-violet-100 dark:border-violet-800/70 shadow-2xs space-y-1">
                <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-black text-xs">
                  <span className="w-2 h-2 rounded-full bg-indigo-500"></span> Auto-Scroll Contínuo & Foco Vertical
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-normal">
                  Rolagem automática suave a 60fps com seletor de velocidade (0.5x a 3.0x), acionamento rápido por teclado (Barra de Espaço ou pedais Bluetooth), realce da linha ativa a 30% da tela e barra vertical de foco âmbar. Permite toque em qualquer verso para recentralização imediata.
                </p>
              </div>

              <div className="bg-white/90 dark:bg-slate-900 p-3.5 rounded-2xl border border-violet-100 dark:border-violet-800/70 shadow-2xs space-y-1">
                <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-black text-xs">
                  <span className="w-2 h-2 rounded-full bg-purple-500"></span> Leitor de Culto ao Vivo (Live Reader)
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-normal">
                  Estação imersiva para o palco com navegação sequencial da setlist litúrgica pelas teclas de setas, suporte a tela cheia, modo escuro de alto contraste (Dark Stage) para não ofuscar o templo e visualização em 2 colunas para tablets.
                </p>
              </div>

              <div className="bg-white/90 dark:bg-slate-900 p-3.5 rounded-2xl border border-violet-100 dark:border-violet-800/70 shadow-2xs space-y-1">
                <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-black text-xs">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Metrônomo Sonoro & Visual Integrado
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-normal">
                  Gerador rítmico nativo de estúdio via Web Audio API com latência zero (&lt;5ms), acentuação sonora do primeiro tempo, seletor de compassos (2/4, 3/4, 4/4, 6/8), botão Tap Tempo e pulso luminoso sincronizado para monitoração in-ear.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wide text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <CheckCircle size={16} className="text-violet-600 dark:text-violet-400" />
              Fluxo Litúrgico de Uso no Culto e Ensaios
            </h4>
            <ol className="list-decimal list-inside text-xs text-slate-600 dark:text-slate-300 space-y-1.5 leading-relaxed font-medium">
              <li>O ministro de louvor cria a pasta litúrgica da reunião (ex: "Culto de Santa Ceia") e insere os hinos e cânticos.</li>
              <li>A equipe musical abre a pasta no tablet, celular ou notebook e confere o tom e o andamento (BPM) das canções.</li>
              <li>Violonistas e solistas ajustam o capotraste e a tonalidade ideal diretamente na cifra, sem alterar a partitura dos demais.</li>
              <li>Durante a ministração no altar, o leitor de culto ao vivo acompanha a banda com auto-scroll ativado via teclado ou pedal.</li>
              <li>O cursor vertical âmbar destaca a linha ativa exata da letra, mantendo regentes e cantores em perfeita sincronia.</li>
            </ol>
          </div>
        </div>
      )
    },
    {
      id: 'auditoria_aparelhos_saas',
      title: '16. Auditoria de Aparelhos SaaS, Telemetria & Conexões Reais',
      shortTitle: 'Auditoria de Aparelhos',
      icon: Smartphone,
      category: 'Segurança',
      content: (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-emerald-50 dark:from-emerald-950/40 to-teal-50 dark:to-teal-950/30 border border-emerald-200 dark:border-emerald-800/70 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-emerald-200/60 dark:border-emerald-800/70 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
                  <Smartphone className="text-emerald-600 dark:text-emerald-400" size={22} />
                  Auditoria de Aparelhos SaaS & Telemetria em Tempo Real (100% Real)
                </h3>
                <p className="text-xs text-emerald-800 dark:text-emerald-300 font-semibold mt-0.5">Identificação Contínua de Hardware, IP Público Verídico, Status Online e Notificações Criptografadas</p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-600 text-white shadow-xs">
                Versão v15.0.0
              </span>
            </div>

            <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed font-medium">
              O módulo de **Auditoria de Aparelhos SaaS** opera em regime de telemetria autêntica, eliminando quaisquer dados simulados ou estáticos. Toda a informação apresentada no painel provém de sessões criptografadas ativas registradas na coleção <code className="text-emerald-800 dark:text-emerald-300 font-bold bg-white/70 dark:bg-slate-900 px-1 py-0.5 rounded text-[11px]">dispositivos_conectados</code> no Firestore, com atualização instantânea via ouvintes reativos (<code className="text-emerald-800 dark:text-emerald-300 font-bold bg-white/70 dark:bg-slate-900 px-1 py-0.5 rounded text-[11px]">onSnapshot</code>).
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-4">
              <div className="bg-white/90 dark:bg-slate-900 p-3.5 rounded-2xl border border-emerald-100 dark:border-emerald-800/70 shadow-2xs space-y-1">
                <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-black text-xs">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Resolução de IP & Geolocalização Física
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-normal">
                  Identificação do endereço IP de internet público real do terminal através do endpoint nativo <code className="text-indigo-700 dark:text-indigo-300 font-semibold">/api/client-info</code>, mapeando cidade, unidade federativa e provedor de acesso com total acurácia para auditoria ministerial.
                </p>
              </div>

              <div className="bg-white/90 dark:bg-slate-900 p-3.5 rounded-2xl border border-emerald-100 dark:border-emerald-800/70 shadow-2xs space-y-1">
                <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-black text-xs">
                  <span className="w-2 h-2 rounded-full bg-teal-500"></span> Identificação do Terminal do Operador
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-normal">
                  Distinção visual imediata entre o aparelho utilizado pelo operador no momento (sinalizado com tag animada <span className="text-emerald-700 dark:text-emerald-300 font-bold bg-emerald-100 dark:bg-emerald-950/60 px-1 py-0.5 rounded text-[10px]">Este Aparelho</span>) e os demais smartphones ou computadores autorizados da congregação.
                </p>
              </div>

              <div className="bg-white/90 dark:bg-slate-900 p-3.5 rounded-2xl border border-emerald-100 dark:border-emerald-800/70 shadow-2xs space-y-1">
                <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-black text-xs">
                  <span className="w-2 h-2 rounded-full bg-indigo-500"></span> Gestão Multicanal de Notificações Push
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-normal">
                  Auditoria de canais ativos de comunicação institucional criptografada: Web Push W3C com chaves públicas VAPID, Firebase Cloud Messaging (FCM) e sessões integradas ao Portal do Membro via Progressive Web App (PWA).
                </p>
              </div>

              <div className="bg-white/90 dark:bg-slate-900 p-3.5 rounded-2xl border border-emerald-100 dark:border-emerald-800/70 shadow-2xs space-y-1">
                <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-black text-xs">
                  <span className="w-2 h-2 rounded-full bg-amber-500"></span> Pareamento Rápido via QR Code
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-normal">
                  Conexão simplificada de novos tablets ou celulares de obreiros e líderes de departamento através de leitura direta de QR Code na tela, permitindo instalação de atalho nativo e sincronização segura com a Sede.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wide text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <CheckCircle size={16} className="text-emerald-600 dark:text-emerald-400" />
              Diretrizes de Segurança & Desconexão Remota
            </h4>
            <ol className="list-decimal list-inside text-xs text-slate-600 dark:text-slate-300 space-y-1.5 leading-relaxed font-medium">
              <li>Caso um aparelho cadastrado seja extraviado ou um operador seja desligado do ministério, o administrador MASTER pode revogar a credencial com um único clique.</li>
              <li>A sessão é encerrada na nuvem e o aparelho perderá permissão para receber ordens de serviço, mensagens e dados sigilosos da tesouraria ou rol de membros.</li>
              <li>O sistema mantém trilhas de auditoria criptografadas protegidas pela LGPD (Lei 13.709/2018) e Lei do Software (Lei 9.609/1998).</li>
            </ol>
          </div>
        </div>
      )
    },
    {
      id: 'novidades_v14',
      title: '17. Novidades v14.0.0: Repertório Integral, EBD com Metadados & Avisos de Atualização',
      shortTitle: 'Novidades v14.0.0',
      icon: Sparkles,
      category: 'Geral',
      content: (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 text-white rounded-3xl p-6 shadow-xl border border-indigo-700/50 relative overflow-hidden">
            <div className="absolute -right-12 -top-12 w-48 h-48 bg-indigo-500/20 rounded-full blur-2xl pointer-events-none" />
            <div className="relative z-10 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-amber-400 text-slate-950 shadow-sm">
                  Edição v14.0.0 Ultimate Platinum v19
                </span>
                <span className="text-xs font-bold text-indigo-200">Outubro 2026</span>
              </div>
              <h3 className="text-xl font-black text-white tracking-tight">
                Consolidação do Ministério de Louvor, Ensino Bíblico e Gestão de Versões
              </h3>
              <p className="text-xs text-indigo-100/90 leading-relaxed font-medium">
                A versão 14.0.0 eleva os pilares de adoração comunitária e educação cristã do GIPP, entregando canções integrais da primeira à última estrofe, cadastro oficial de lições da EBD com suporte a capas do computador e janela automática de novidades no login.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 w-fit">
                <Music size={22} />
              </div>
              <h4 className="text-xs font-black text-slate-900 dark:text-slate-100 uppercase tracking-wide">Cifras 100% Integrais (Sem Cortes)</h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                Todas as músicas do repertório e hinos da Harpa Cristã contêm a estrutura completa: [Intro], [Verso 1], [Pré-Refrão], [Refrão], [Verso 2], [Ponte], [Refrão Final] e [Outro]. Canções salvas anteriormente em formato reduzido recebem auto-upgrade transparente.
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 w-fit">
                <BookOpen size={22} />
              </div>
              <h4 className="text-xs font-black text-slate-900 dark:text-slate-100 uppercase tracking-wide">Revista EBD Estruturada</h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                Metadados completos: Título da Revista, Trimestre, Turma, Editora, Data da Lição, Número e Título. Permite importar capa direto do computador (com compressão rápida) ou via busca web, gerando conteúdo exegético e histórico aprofundado.
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 w-fit">
                <Bell size={22} />
              </div>
              <h4 className="text-xs font-black text-slate-900 dark:text-slate-100 uppercase tracking-wide">Janela de Novidades no Login</h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                Sempre que uma nova atualização é disponibilizada, o operador ou membro recebe uma janela ilustrada logo após autenticar-se. Ao fechar a janela, a confirmação é gravada para que não torne a aparecer até o próximo update oficial.
              </p>
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wide text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <CheckCircle size={16} className="text-emerald-600 dark:text-emerald-400" />
              Como Consultar as Notas de Atualização Manualmente
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
              Mesmo após fechar a janela automática de atualização, qualquer usuário pode revisitar o resumo de novidades a qualquer momento clicando no botão com ícone de brilho (<strong className="text-indigo-600 dark:text-indigo-400">NOVO</strong>) na barra superior ou clicando sobre o selo de versão (<strong className="text-emerald-700 dark:text-emerald-300">GIPP Versão 15.0.0</strong>) no rodapé da tela de login.
            </p>
          </div>
        </div>
      )
    },
    {
      id: 'novidades_v15',
      title: '18. Módulo GIPP IA & Novidades v15.0.0: Dashboards, Relatórios e Controle de Tokens',
      shortTitle: 'GIPP IA (v15.0.0)',
      icon: Cpu,
      category: 'Geral',
      content: (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-indigo-950 via-indigo-900 to-slate-900 text-white rounded-3xl p-6 shadow-xl border border-indigo-700/50 relative overflow-hidden">
            <div className="absolute -right-12 -top-12 w-48 h-48 bg-indigo-500/20 rounded-full blur-2xl pointer-events-none" />
            <div className="relative z-10 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-emerald-400 text-slate-950 shadow-sm">
                  Edição Atual v15.0.0 Ultimate Platinum v20
                </span>
                <span className="text-xs font-bold text-indigo-200">Dezembro 2026</span>
              </div>
              <h3 className="text-xl font-black text-white tracking-tight">
                GIPP IA: Assistente Operacional e Analítico com Dashboards e Transparência de Consumo
              </h3>
              <p className="text-xs text-indigo-100/90 leading-relaxed font-medium">
                A versão 15.0.0 transforma a consulta aos dados do sistema com o novo módulo GIPP IA. Pergunte em linguagem natural, gere dashboards e relatórios exportáveis em PDF e Excel, acompanhe o consumo real de tokens e o valor estimado em R$ e US$ ao final de cada resposta e conte com permissões rigorosamente auditadas.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 w-fit">
                <Cpu size={22} />
              </div>
              <h4 className="text-xs font-black text-slate-900 dark:text-slate-100 uppercase tracking-wide">Chat Contextual & 11 Domínios Reais</h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                Consulte Financeiro, Membros, Congregações, Visitantes, Secretaria/Produtividade, EBD/Cursos, Patrimônio/Frotas, Loja Virtual, DP/RH, Missões/Kids e Usuários/Auditoria mantendo o contexto ativo entre perguntas complementares (ex.: aplicar filtro de período ou região sem repetir a pergunta).
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 w-fit">
                <FileBarChart size={22} />
              </div>
              <h4 className="text-xs font-black text-slate-900 dark:text-slate-100 uppercase tracking-wide">Dashboards Dinâmicos & Exportação PDF/Excel</h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                Solicite visão geral, faturamento ou produtividade e receba cards de KPIs, gráficos interativos (barras, linhas, área e pizza com alternância rápida) e tabelas analíticas pesquisáveis prontas para exportar em PDF ou Excel (.xlsx).
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 w-fit">
                <Database size={22} />
              </div>
              <h4 className="text-xs font-black text-slate-900 dark:text-slate-100 uppercase tracking-wide">Tokens e Valor por Resposta (R$ e US$)</h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                Ao final de cada resposta da GIPP IA, o rodapé apresenta os tokens de entrada, saída e total (via metadados reais da API), o valor estimado em Reais e Dólares e o modelo utilizado. O total acumulado da conversa acompanha o rodapé do chat e é registrado na auditoria e nos relatórios exportados.
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 w-fit">
                <Shield size={22} />
              </div>
              <h4 className="text-xs font-black text-slate-900 dark:text-slate-100 uppercase tracking-wide">Permissões, Chave Dedicada & Badge Smartwatch</h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                Cada usuário acessa apenas módulos autorizados no seu perfil e mantém conversas privadas no Firestore. O servidor suporta chave API dedicada (<code className="font-mono text-[10px]">GIPP_IA_GEMINI_API_KEY</code>) exclusiva para o chat, e as notificações push de Smartwatch/PWA receberam badge dedicada (<code className="font-mono text-[10px]">/pwa-badge-v2.png</code>).
              </p>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'faq_geral',
      title: '19. FAQ Geral & Dúvidas Administrativas e Doutrinárias',
      shortTitle: 'Perguntas Frequentes (FAQ)',
      icon: HelpCircle,
      category: 'Suporte',
      content: (
        <div className="space-y-6">
          <div className="border-b border-indigo-50 pb-3">
            <h3 className="text-base font-black text-slate-800 dark:text-slate-100">Perguntas Frequentes (FAQ Geral)</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Respostas diretas e resoluções para as dúvidas operacionais e eclesiásticas mais comuns dos obreiros e secretários.</p>
          </div>

          <div className="space-y-3.5">
            <details className="group border border-slate-200 dark:border-slate-800 rounded-2xl p-4 bg-white dark:bg-slate-900 hover:bg-slate-50/50 dark:hover:bg-slate-800 transition-all cursor-pointer">
              <summary className="flex justify-between items-center text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-wider list-none outline-none">
                <span>1. Como conciliar o extrato bancário usando o arquivo de fluxo OFX?</span>
                <span className="text-indigo-600 dark:text-indigo-400 transition-transform duration-300 group-open:rotate-180">▼</span>
              </summary>
              <p className="mt-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium pl-2 border-l-2 border-indigo-500">
                Acesse o **Módulo de Tesouraria e Finanças**, clique na aba **Importação OFX**, selecione o arquivo gerado pelo internet banking da igreja e faça o upload. O GIPP irá analisar eletronicamente cada débito e crédito, permitindo associar entradas diretamente com os dízimos e as saídas com as despesas, gerando balancetes contábeis precisos e auditáveis.
              </p>
            </details>

            <details className="group border border-slate-200 dark:border-slate-800 rounded-2xl p-4 bg-white dark:bg-slate-900 hover:bg-slate-50/50 dark:hover:bg-slate-800 transition-all cursor-pointer">
              <summary className="flex justify-between items-center text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-wider list-none outline-none">
                <span>2. Como funciona o controle descentralizado das sub-congregações filiais?</span>
                <span className="text-indigo-600 dark:text-indigo-400 transition-transform duration-300 group-open:rotate-180">▼</span>
              </summary>
              <p className="mt-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium pl-2 border-l-2 border-indigo-500">
                No GIPP, cada congregação filha possui um perfil administrativo exclusivo. Os obreiros locais podem lançar dízimos, despesas de custeio locais e cadastrar membros daquela filial. Todavia, em consonância com as regras da CGADB, o CNPJ permanece centralizado na Sede Geral, que consolida todos os lançamentos para relatórios fiscais integrais.
              </p>
            </details>

            <details className="group border border-slate-200 dark:border-slate-800 rounded-2xl p-4 bg-white dark:bg-slate-900 hover:bg-slate-50/50 dark:hover:bg-slate-800 transition-all cursor-pointer">
              <summary className="flex justify-between items-center text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-wider list-none outline-none">
                <span>3. Como emitir a Credencial de Membro e Obreiro com validação via QR Code?</span>
                <span className="text-indigo-600 dark:text-indigo-400 transition-transform duration-300 group-open:rotate-180">▼</span>
              </summary>
              <p className="mt-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium pl-2 border-l-2 border-indigo-500">
                No **Módulo da Secretaria (Fichas)**, localize a pessoa desejada, clique em **Opções** e escolha **Gerar Credencial / ID Digital**. O sistema gera instantaneamente um arquivo PDF com o brasão oficial da igreja, as informações de cargo eclesiástico e um QR Code inviolável. Qualquer smartphone que ler este QR Code acessará um validador seguro do GIPP, certificando o status ativo do obreiro ou membro.
              </p>
            </details>

            <details className="group border border-slate-200 dark:border-slate-800 rounded-2xl p-4 bg-white dark:bg-slate-900 hover:bg-slate-50/50 dark:hover:bg-slate-800 transition-all cursor-pointer">
              <summary className="flex justify-between items-center text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-wider list-none outline-none">
                <span>4. Como funciona o bloqueio ou reativação rápida de um operador do sistema?</span>
                <span className="text-indigo-600 dark:text-indigo-400 transition-transform duration-300 group-open:rotate-180">▼</span>
              </summary>
              <p className="mt-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium pl-2 border-l-2 border-indigo-500">
                O administrador MASTER da igreja Sede tem controle total sobre os perfis operacionais no **Módulo de Usuários**. Se um obreiro mudar de congregação ou for temporariamente suspenso, o administrador MASTER pode abrir o cadastro do usuário, ativar a chave de **Bloqueado** e salvar. A conta de operador perderá o acesso instantaneamente. Para reativar o perfil, basta desativar a chave de bloqueio e o operador terá seus acessos originais devolvidos.
              </p>
            </details>

            <details className="group border border-slate-200 dark:border-slate-800 rounded-2xl p-4 bg-white dark:bg-slate-900 hover:bg-slate-50/50 dark:hover:bg-slate-800 transition-all cursor-pointer">
              <summary className="flex justify-between items-center text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-wider list-none outline-none">
                <span>5. Onde encontro o suporte dogmático da Declaração de Fé da CGADB?</span>
                <span className="text-indigo-600 dark:text-indigo-400 transition-transform duration-300 group-open:rotate-180">▼</span>
              </summary>
              <p className="mt-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium pl-2 border-l-2 border-indigo-500">
                No **Módulo da Universidade Teológica**, além das lições didáticas da grade, o estudante conta com o **Guia Dogmático da CGADB** integrado diretamente na aba **Anotações**. Lá estão resumidos os 24 capítulos fundamentais da doutrina assembleiana com suas respectivas referências bíblicas exegéticas. O estudante pode consultar e copiar o resumo de cada dogma de fé com um único clique para apoiar seus sermões ou trabalhos acadêmicos.
              </p>
            </details>
          </div>

          <div className="bg-slate-900 text-slate-100 rounded-3xl p-6 shadow-lg border border-slate-800 flex items-center gap-4">
            <HelpCircle size={32} className="text-indigo-400 shrink-0" />
            <div>
              <h4 className="text-xs font-black text-indigo-400 uppercase tracking-wider">Ainda precisa de Apoio Administrativo?</h4>
              <p className="text-[10px] text-slate-300 leading-relaxed font-medium mt-1">
                Se você encontrou um cenário excepcional ou necessita de configurações de servidor contábil, abra o canal oficial de **Suporte ao Desenvolvedor** no topo direito ou entre em contato com a equipe de engenharia do GIPP pelo ramal corporativo cadastrado.
              </p>
            </div>
          </div>
        </div>
      )
    }
  ];

  const filteredSections = useMemo(() => {
    if (!searchQuery) return manualData;
    const query = searchQuery.toLowerCase().trim();
    return manualData.filter(sec => {
      const matchTitle = sec.title.toLowerCase().includes(query);
      const matchShortTitle = sec.shortTitle.toLowerCase().includes(query);
      return matchTitle || matchShortTitle;
    });
  }, [searchQuery, manualData]);

  const activeContent = useMemo(() => {
    return manualData.find(sec => sec.id === activeSection) || manualData[0];
  }, [activeSection, manualData]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadActiveMaterialPdf = () => {
    try {
      const doc = new jsPDF({ unit: 'pt', format: 'a4' });
      let filename = '';

      if (selectedSubModule) {
        // Individual Sub-Module Manual
        const mod = selectedSubModule;
        filename = `gipp_manual_${mod.id.toLowerCase()}.pdf`;

        const info = aiContent || getOfflineDetailedManualFor(mod);

        // Header Banner
        doc.setFillColor(79, 70, 229); // indigo-600
        doc.rect(40, 40, 515, 60, 'F');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(14);
        doc.setTextColor(255, 255, 255);
        doc.text(`MANUAL OFICIAL GIPP - GIPP-${mod.id.toUpperCase()}`, 60, 75);

        doc.setFontSize(8.5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(224, 231, 255); // indigo-100
        doc.text(`Mapeamento de Processo • Emitido em ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')}`, 60, 90);

        // Subtitle Panel
        doc.setDrawColor(226, 232, 240);
        doc.setFillColor(248, 250, 252);
        doc.rect(40, 115, 515, 45, 'F');
        doc.rect(40, 115, 515, 45, 'S');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(30, 41, 59);
        doc.text(mod.name.toUpperCase(), 50, 132);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(71, 85, 105);
        const wrappedDesc = doc.splitTextToSize(mod.desc, 495);
        doc.text(wrappedDesc, 50, 147);

        let y = 185 + (wrappedDesc.length * 10);

        const sectionsToProcess = info.sections || [];
        sectionsToProcess.forEach((sect: any) => {
          const isSteps = sect.anchor === 'operacao' && sect.steps;
          const isSafety = sect.anchor === 'seguranca' && sect.levelRequired;
          const isFaq = sect.anchor === 'faq' && sect.questions;
          const isTips = sect.anchor === 'sugestoes' && sect.tips;

          if (y > 720) {
            doc.addPage();
            doc.setFillColor(79, 70, 229);
            doc.rect(40, 40, 515, 8, 'F');
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7.5);
            doc.setTextColor(148, 163, 184);
            doc.text(`MANUAL GIPP-${mod.id.toUpperCase()} - PÁG. ${doc.getNumberOfPages()}`, 40, 32);
            y = 65;
          }

          // Section Title
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(10.5);
          doc.setTextColor(15, 23, 42); // slate-900
          doc.text(sect.title.toUpperCase(), 40, y);
          doc.setDrawColor(226, 232, 240);
          doc.line(40, y + 4, 555, y + 4);
          y += 18;

          // Section Content
          if (sect.content && !isSafety) {
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(9);
            doc.setTextColor(71, 85, 105);
            const contentLines = doc.splitTextToSize(sect.content, 515);
            doc.text(contentLines, 40, y);
            y += (contentLines.length * 13) + 10;
          }

          // Operation steps list
          if (isSteps && sect.steps) {
            sect.steps.forEach((st: string, sIdx: number) => {
              if (y > 740) {
                doc.addPage();
                doc.setFillColor(79, 70, 229);
                doc.rect(40, 40, 515, 8, 'F');
                y = 65;
              }
              doc.setFont('helvetica', 'bold');
              doc.setFontSize(9);
              doc.setTextColor(79, 70, 229);
              doc.text(`Passo ${sIdx + 1}:`, 40, y);
              
              doc.setFont('helvetica', 'normal');
              doc.setFontSize(9);
              doc.setTextColor(71, 85, 105);
              const txtLines = doc.splitTextToSize(st, 460);
              doc.text(txtLines, 90, y);
              y += (txtLines.length * 13) + 8;
            });
            y += 5;
          }

          // Safety / Governance
          if (isSafety) {
            if (y > 720) {
              doc.addPage();
              doc.setFillColor(79, 70, 229);
              doc.rect(40, 40, 515, 8, 'F');
              y = 65;
            }
            // Draw an amber callout box
            doc.setFillColor(254, 243, 199); // amber-100
            doc.setDrawColor(252, 211, 77); // amber-300
            
            const boxContent = `Acesso Recomendado: ${sect.levelRequired}\n\n${sect.content}`;
            const boxLines = doc.splitTextToSize(boxContent, 485);
            const boxHeight = (boxLines.length * 13) + 16;
            
            doc.rect(40, y, 515, boxHeight, 'F');
            doc.rect(40, y, 515, boxHeight, 'S');
            
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8.5);
            doc.setTextColor(146, 64, 14); // amber-800
            doc.text(boxLines, 50, y + 14);
            
            y += boxHeight + 15;
          }

          // FAQs
          if (isFaq && sect.questions) {
            sect.questions.forEach((qItem: any) => {
              if (y > 720) {
                doc.addPage();
                doc.setFillColor(79, 70, 229);
                doc.rect(40, 40, 515, 8, 'F');
                y = 65;
              }
              doc.setFont('helvetica', 'bold');
              doc.setFontSize(9);
              doc.setTextColor(30, 41, 59);
              doc.text(`P: ${qItem.q}`, 40, y);
              y += 13;

              doc.setFont('helvetica', 'normal');
              doc.setFontSize(9);
              doc.setTextColor(100, 116, 139);
              const ansLines = doc.splitTextToSize(`R: ${qItem.a}`, 515);
              doc.text(ansLines, 40, y);
              y += (ansLines.length * 13) + 10;
            });
            y += 5;
          }

          // Bullet Tips
          if (isTips && sect.tips) {
            sect.tips.forEach((tp: string) => {
              if (y > 740) {
                doc.addPage();
                doc.setFillColor(79, 70, 229);
                doc.rect(40, 40, 515, 8, 'F');
                y = 65;
              }
              doc.setFont('helvetica', 'bold');
              doc.setFontSize(9);
              doc.text("• Conselho de Excelência:", 40, y);

              doc.setFont('helvetica', 'normal');
              doc.setFontSize(9);
              doc.setTextColor(71, 85, 105);
              const tipLines = doc.splitTextToSize(tp, 380);
              doc.text(tipLines, 175, y);
              y += (tipLines.length * 13) + 8;
            });
            y += 10;
          }

          y += 10;
        });

        // Add a footer line at the end
        doc.setFontSize(7.5);
        doc.setTextColor(148, 163, 184);
        doc.text('MANUAL COMPILADO EM ALTA RESOLUÇÃO AUTOMATICAMENTE VIA GOVERNANÇA GIPP® PLATFORM', 40, 805);

        doc.save(filename);
      } else {
        // Full Chapter Manual Group
        handleExportPdf([activeContent], ALL_GIPP_MODULES);
      }
    } catch (err) {
      console.error(err);
      appAlert('Erro ao exportar o PDF do material em modo leitura.', 'error');
    }
  };

  const renderEbookLayout = () => {
    return (
      <div className="space-y-12 max-w-4xl mx-auto text-left relative animate-entrance">
        <style dangerouslySetInnerHTML={{ __html: `
          @media print {
            body {
              background-color: white !important;
              color: #000000 !important;
            }
            .no-print {
              display: none !important;
            }
            .print-page-break {
              page-break-after: always !important;
              break-after: page !important;
            }
            .print-padding-reset {
              padding: 0 !important;
              margin: 0 !important;
            }
            h1, h2, h3, h4, h5, h6 {
              page-break-inside: avoid !important;
              break-inside: avoid !important;
            }
          }
        `}} />

        {/* E-book Cover Page */}
        <div className="relative overflow-hidden p-12 md:p-16 rounded-[3rem] shadow-2xl bg-slate-900 text-white min-h-[700px] flex flex-col justify-between print-page-break print-padding-reset border border-slate-800">
          <div className="absolute right-0 top-0 translate-x-1/4 -translate-y-1/4 w-[500px] h-[500px] bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute left-10 bottom-0 w-80 h-80 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
          
          <div className="space-y-6 my-auto relative z-10">
            <span className="text-[11px] uppercase font-mono tracking-[0.3em] bg-indigo-500/20 px-4 py-2 rounded-full inline-block backdrop-blur-sm border border-indigo-500/30 text-indigo-300 font-extrabold">
              SUÍTE DE GOVERNANÇA CORPORATIVA GIPP • VERSÃO 15.0.0 ULTIMATE PLATINUM v20
            </span>
            <h1 className="text-4xl md:text-5xl font-black tracking-tight leading-tight pt-2">
              Manual de Governança <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-violet-300">Eclesiástica & Sistemas GIPP</span>
            </h1>
            <div className="h-1.5 w-24 bg-indigo-500 rounded-full" />
            <p className="text-sm md:text-base text-slate-300 max-w-2xl font-light leading-relaxed">
              O e-book definitivo da Edição v15.0.0: agente inteligente GIPP IA com dashboards dinâmicos e transparência de tokens/custos, operação offline-first, tesouraria, controle patrimonial, EBD estruturada, Teologia CGADB e governança ministerial completa.
            </p>
          </div>

          <div className="border-t border-slate-800 pt-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-xs text-slate-400 font-semibold font-mono relative z-10">
            <div>
              <p className="font-extrabold text-slate-300">CORPORAÇÃO GIPP SAAS</p>
              <p>patrickrodack@gmail.com</p>
            </div>
            <div className="text-left sm:text-right">
              <p>Compilado com êxito</p>
              <p>Data: {new Date().toLocaleDateString('pt-BR')} às {new Date().toLocaleTimeString('pt-BR')}</p>
            </div>
          </div>
        </div>

        {/* Sumário */}
        <div className="bg-white dark:bg-slate-900 p-8 md:p-12 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm print-page-break">
          <h2 className="text-2xl font-black text-slate-800 dark:text-slate-100 tracking-tight mb-6 flex items-center gap-2">
            <Layers size={22} className="text-indigo-600 dark:text-indigo-400" />
            Sumário Técnico do Manual GIPP
          </h2>
          <p className="text-xs text-slate-400 font-semibold mb-8 leading-normal">
            Siga o sumário para navegar de forma offline ou clique para rolar diretamente até o capítulo pretendido na tela.
          </p>
          <div className="space-y-3.5">
            {manualData.map((sec, idx) => (
              <a 
                href={`#chap_${sec.id}`}
                key={sec.id}
                className="flex items-center justify-between p-3.5 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-100 dark:border-slate-800 rounded-2xl group transition-all"
              >
                <div className="flex items-center gap-3.5">
                  <span className="text-xs font-black font-mono text-indigo-500 w-6">{(idx + 1).toString().padStart(2, '0')}.</span>
                  <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200 group-hover:text-indigo-600 transition-colors">{sec.title}</span>
                </div>
                <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400">
                  <span className="uppercase tracking-wider">Capítulo {sec.category}</span>
                  <ChevronRight size={12} className="group-hover:translate-x-1 transition-transform" />
                </div>
              </a>
            ))}
          </div>
        </div>

        {/* Chapters */}
        {manualData.map((sec, idx) => {
          // get matching sub-modules for category expansion
          let submods = [];
          if (sec.id === 'credenciais') {
            submods = ALL_GIPP_MODULES.filter(m => 
              ['m18', 'm20', 'f21', 'c19', 's4', 's5', 's16', 's18', 's19', 's_s8'].includes(m.id) ||
              m.name.toLowerCase().includes('carteir') || 
              m.name.toLowerCase().includes('credenci') || 
              m.name.toLowerCase().includes('patrim')
            );
          } else if (sec.id === 'faq') {
            submods = [];
          } else if (sec.id === 'recursos_expandidos') {
            submods = ALL_GIPP_MODULES.filter(m => ['k1', 'k2', 'k3', 'ebd1', 'ead1', 'lit1'].includes(m.id));
          } else if (sec.id === 'ministerio_louvor_repertorio') {
            submods = ALL_GIPP_MODULES.filter(m => m.category === 'louvor' || m.id.startsWith('ml'));
          } else {
            submods = ALL_GIPP_MODULES.filter(m => m.category === sec.id);
          }

          return (
            <div 
              id={`chap_${sec.id}`}
              key={sec.id}
              className="bg-white dark:bg-slate-900 p-8 md:p-12 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-8 print-page-break relative text-left"
            >
              {/* Floating ID badge */}
              <div className="flex justify-between items-start border-b border-slate-100 dark:border-slate-800 pb-5">
                <div>
                  <span className="text-[10px] font-black uppercase text-indigo-600 dark:text-indigo-400 tracking-wider bg-indigo-50 dark:bg-indigo-950/40 py-1.5 px-3.5 rounded-full inline-block">
                    Capítulo {(idx + 1).toString().padStart(2, '0')} — {sec.category.toUpperCase()}
                  </span>
                  <h2 className="text-2xl font-black text-slate-800 dark:text-slate-100 tracking-tight mt-3">
                    {sec.title}
                  </h2>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-2xl text-slate-400">
                  <sec.icon size={22} className="text-indigo-600 dark:text-indigo-400" />
                </div>
              </div>

              {/* General introductory text from sec.content */}
              <div className="text-xs text-slate-600 dark:text-slate-300 font-semibold leading-relaxed space-y-4">
                {sec.content}
              </div>

              {/* Sub-modules expanded list */}
              {submods.length > 0 && (
                <div className="space-y-8 pt-6 border-t border-slate-100 dark:border-slate-800">
                  <h3 className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-widest flex items-center gap-1.5">
                    <Layers size={14} className="text-indigo-600 dark:text-indigo-400" />
                    Guias Operacionais de Sub-módulos ({submods.length} Recursos)
                  </h3>

                  <div className="space-y-6">
                    {submods.map((sm) => {
                      const details = getOfflineDetailedManualFor(sm);
                      
                      return (
                        <div 
                          key={sm.id} 
                          className="bg-slate-50/50 dark:bg-slate-800/50 p-6 rounded-2xl border border-slate-200/60 dark:border-slate-800 space-y-5 text-left"
                        >
                          {/* Submod Header */}
                          <div className="flex items-center justify-between flex-wrap gap-2">
                            <div>
                              <span className="text-[9px] font-black font-mono text-indigo-600 dark:text-indigo-400 uppercase tracking-wider block">GIPP-{sm.id.toUpperCase()}</span>
                              <h4 className="text-sm font-black text-slate-800 dark:text-slate-100 leading-tight">{sm.name}</h4>
                            </div>
                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 px-2 py-0.5 rounded">
                              Disponível Offline
                            </span>
                          </div>

                          <p className="text-[11.5px] text-slate-500 dark:text-slate-400 font-bold leading-normal">{sm.desc}</p>

                          {/* Dynamic detailed sections */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold pt-2 border-t border-slate-100 dark:border-slate-800">
                            {/* Step By Step */}
                            {details.sections.find((s: any) => s.anchor === 'operacao') && (
                              <div className="space-y-2">
                                <h5 className="text-[10px] font-black text-slate-700 dark:text-slate-200 uppercase tracking-wider">Passo a Passo de Operação</h5>
                                <ul className="space-y-1.5 pl-4 list-decimal text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
                                  {details.sections.find((s: any) => s.anchor === 'operacao')?.steps?.map((step: string, sIdx: number) => (
                                    <li key={sIdx}>{step}</li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {/* Security Role */}
                            {details.sections.find((s: any) => s.anchor === 'seguranca') && (
                              <div className="space-y-2 bg-white/70 dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
                                <h5 className="text-[10px] font-black text-amber-700 dark:text-amber-300 uppercase tracking-wider flex items-center gap-1">
                                  <Shield size={11} className="text-amber-500" /> Compliance & Governança
                                </h5>
                                <p className="text-[10.5px] font-black text-slate-700 dark:text-slate-200 font-mono">Cargo: {details.sections.find((s: any) => s.anchor === 'seguranca')?.levelRequired}</p>
                                <p className="text-[10.5px] text-slate-400 leading-relaxed font-bold">{details.sections.find((s: any) => s.anchor === 'seguranca')?.content}</p>
                              </div>
                            )}
                          </div>

                          {/* FAQs if present */}
                          {details.sections.find((s: any) => s.anchor === 'faq')?.questions && (
                            <div className="pt-2.5 border-t border-slate-100/65 dark:border-slate-800 space-y-2">
                              <h5 className="text-[10px] font-black text-indigo-950 uppercase tracking-wider">Dúvidas Práticas e Respostas</h5>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[10.5px]">
                                {details.sections.find((s: any) => s.anchor === 'faq')?.questions?.map((item: any, fIdx: number) => (
                                  <div key={fIdx} className="bg-indigo-50/20 dark:bg-indigo-950/40 p-2.5 rounded-lg border border-indigo-100/60 dark:border-indigo-800/70 leading-normal">
                                    <p className="font-extrabold text-indigo-900 dark:text-indigo-200">P: {item.q}</p>
                                    <p className="text-slate-500 dark:text-slate-400 font-bold mt-1">R: {item.a}</p>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Tips & Recommendations */}
                          {details.sections.find((s: any) => s.anchor === 'sugestoes')?.tips && (
                            <div className="text-[10.5px] font-bold text-slate-400/90 italic flex items-start gap-1.5 pt-1">
                              <Sparkles size={11} className="text-amber-500 bg-amber-50 dark:bg-amber-950/40 rounded p-[1px] shrink-0 inline-block mt-0.5" />
                              <span>Excelência: {details.sections.find((s: any) => s.anchor === 'sugestoes')?.tips?.[0]}</span>
                            </div>
                          )}

                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Dynamic Header */}
      <div className="relative overflow-hidden p-8 md:p-10 rounded-2xl shadow-2xl bg-gradient-to-r from-slate-900 to-indigo-950 text-white select-none">
        <div className="absolute right-0 top-0 translate-x-1/4 -translate-y-1/4 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute left-10 bottom-0 w-60 h-60 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-2">
            <span className="text-[10px] uppercase font-mono tracking-[0.2em] bg-white/10 px-3.5 py-1.5 rounded-full inline-block backdrop-blur-sm border border-white/5 text-indigo-300 font-extrabold text-xs">Suíte de Apoio Administrativo</span>
            <h1 className="text-3xl md:text-4xl font-black tracking-tight leading-none mt-2 flex items-center gap-2">
              <BookOpen className="text-indigo-400 shrink-0" size={36} />
              Manual do Usuário GIPP
            </h1>
            <p className="text-xs md:text-sm text-slate-300 max-w-2xl font-light">
              Bem-vindo ao centro unificado de governança, documentação sistêmica de mais de 200 subsistemas corporativos e manuais corporativos do GIPP.
            </p>
          </div>
          
          <div className="flex flex-wrap gap-2.5 no-print">
            <button 
              onClick={() => setIsEbookMode(!isEbookMode)}
              className={`flex items-center gap-1.5 px-4.5 py-2.5 active:scale-95 text-xs font-black rounded-2xl tracking-wide border transition-all shadow-md cursor-pointer ${
                isEbookMode 
                  ? 'bg-amber-500 border-amber-600 text-slate-900 hover:bg-amber-400' 
                  : 'bg-white/10 border-white/10 text-white hover:bg-white/15'
              }`}
            >
              <Layers size={13} />
              {isEbookMode ? 'Modo Leitura Direta' : 'Modo E-Book Completo'}
            </button>
            <button 
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4.5 py-2.5 bg-white/10 hover:bg-white/15 active:scale-95 text-white text-xs font-bold rounded-2xl tracking-wide border border-white/10 transition-all shadow-lg backdrop-blur-sm cursor-pointer"
            >
              <Printer size={13} />
              {isEbookMode ? 'Imprimir E-Book' : 'Imprimir Geral (PDF)'}
            </button>
            <button 
              onClick={() => handleExportPdf(manualData, ALL_GIPP_MODULES)}
              className="flex items-center gap-1.5 px-4.5 py-2.5 bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white text-xs font-bold rounded-2xl tracking-wide border border-white/10 transition-all shadow-lg cursor-pointer"
            >
              <Download size={13} />
              Exportar E-Book PDF
            </button>
          </div>
        </div>
      </div>

      {/* Main Panel */}
      {isEbookMode ? renderEbookLayout() : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Table of Contents and Search Bar */}
        <div className="lg:col-span-4 space-y-6 no-print">
          {/* Search Box */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-3xl border-white/60 space-y-3 shadow-md shadow-indigo-500/[0.02]">
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Pesquisar Tópicos</label>
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input 
                type="text" 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Ex. OFX, credencias, dízimo, EBD..." 
                className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 rounded-2xl text-xs font-semibold text-slate-700 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 outline-none transition-all"
              />
            </div>
          </div>

          {/* Interactive Index */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl border-white/60 space-y-4">
            <h3 className="font-black text-xs text-slate-800 dark:text-slate-100 uppercase tracking-widest ml-1 flex items-center gap-1">Sumário dos Capítulos</h3>
            
            <div className="space-y-1.5 max-h-[500px] overflow-y-auto custom-scrollbar">
              {filteredSections.map(sec => {
                const ItemIcon = sec.icon;
                const isSelected = sec.id === activeSection;
                return (
                  <button
                    key={sec.id}
                    onClick={() => { setActiveSection(sec.id); setSelectedSubModule(null); }}
                    className={`w-full flex items-center justify-between text-left p-3 rounded-2xl transition-all cursor-pointer ${
                      isSelected 
                        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25 scale-[1.01]' 
                        : 'bg-white dark:bg-slate-900 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/60 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-300 border border-slate-100 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`p-2 rounded-xl shrink-0 ${isSelected ? 'bg-white/20 text-white' : 'bg-slate-50 dark:bg-slate-800/50 text-slate-400'}`}>
                        <ItemIcon size={16} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-black truncate leading-tight">{sec.shortTitle}</p>
                        <span className={`text-[9.5px] font-bold block ${isSelected ? 'text-indigo-200' : 'text-slate-400'}`}>{sec.category}</span>
                      </div>
                    </div>
                    <ChevronRight size={14} className={`opacity-80 shrink-0 ${isSelected ? 'text-white' : 'text-slate-400'}`} />
                  </button>
                );
              })}
              {filteredSections.length === 0 && (
                <div className="p-8 text-center text-slate-400">
                  <HelpCircle className="mx-auto mb-2 opacity-50" size={32} />
                  <p className="text-xs font-semibold">Nenhum termo encontrado.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Content viewer */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-10 rounded-2xl border-white/60 space-y-6 shadow-sm min-h-[500px]">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="space-y-1">
              <span className="text-[10px] font-black uppercase text-indigo-600 dark:text-indigo-400 tracking-wider bg-indigo-50 dark:bg-indigo-950/40 py-1.5 px-3.5 rounded-full inline-block">
                {selectedSubModule ? 'Assessoria IA GIPP' : `Seção ${activeContent.category}`}
              </span>
              <h2 className="text-2xl font-black text-slate-800 dark:text-slate-100 tracking-tight mt-2 flex items-center gap-2">
                {selectedSubModule ? (
                  <>
                    <Sparkles size={24} className="text-indigo-600 dark:text-indigo-400" />
                    Módulo GIPP-{selectedSubModule.id.toUpperCase()}
                  </>
                ) : (
                  <>
                    <activeContent.icon size={24} className="text-indigo-600 dark:text-indigo-400" />
                    {activeContent.title}
                  </>
                )}
              </h2>
            </div>

            <div className="flex gap-2 shrink-0">
              <button
                onClick={() => setIsReadingMode(true)}
                className="flex items-center gap-1.5 px-4.5 py-2.5 bg-slate-900 hover:bg-slate-800 active:scale-95 text-white text-xs font-bold rounded-2xl tracking-wide transition-all shadow-md cursor-pointer shrink-0 no-print"
              >
                <BookOpen size={13} />
                Modo Leitura
              </button>
              <button
                onClick={handleDownloadActiveMaterialPdf}
                className="flex items-center gap-1.5 px-4.5 py-2.5 bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white text-xs font-bold rounded-2xl tracking-wide transition-all shadow-md cursor-pointer shrink-0 no-print"
              >
                <Download size={13} />
                {selectedSubModule ? 'Baixar este Manual (PDF)' : 'Baixar Capítulo (PDF)'}
              </button>
            </div>
          </div>

          <div className="animate-entrance print:block">
            {selectedSubModule ? (
              renderAiManualView()
            ) : (
              <div className="space-y-6 text-left">
                {activeContent.content}
                
                {['membros', 'financeiro', 'celulas', 'secretaria', 'ai', 'seguranca', 'credenciais', 'google_integracao'].includes(activeContent.id) && (
                  renderCategorySubModules(activeContent.id)
                )}
              </div>
            )}
          </div>

          {/* Nav buttons inside pages */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-6 flex justify-between items-center text-xs font-bold text-slate-500 dark:text-slate-400 no-print">
            <span>Página de Consulta Dinâmica</span>
            <div className="flex gap-2">
              {manualData.map((sec, idx) => {
                const isSelected = sec.id === activeSection;
                return (
                  <button 
                    key={sec.id} 
                    onClick={() => { setActiveSection(sec.id); setSelectedSubModule(null); }} 
                    className={`w-3 h-3 rounded-full transition-all cursor-pointer ${isSelected ? 'bg-indigo-600 scale-125 shadow-sm' : 'bg-slate-200 dark:bg-slate-700 hover:bg-slate-300'}`} 
                    title={sec.shortTitle}
                  />
                );
              })}
            </div>
          </div>
        </div>

      </div>
      )}

      {/* FULL SCREEN READING OVERLAY */}
      {isReadingMode && (
        <div className={`fixed inset-0 z-[20000] flex flex-col overflow-hidden animate-fadeIn ${
          readingContrast === 'high' ? 'bg-black text-white' : 
          readingContrast === 'sepia' ? 'bg-[#f4eccf] text-[#433422]' : 
          'bg-[#f4f1ea] text-slate-900 dark:text-slate-100'
        }`}>
          {/* Control Panel Bar */}
          <div className="border-b border-white/10 px-6 py-4 flex flex-col md:flex-row justify-between items-center gap-4 shadow-md bg-slate-900 text-white select-none shrink-0">
            <div className="flex items-center gap-3 text-left">
              <BookOpen className="text-indigo-400" size={24}/>
              <div>
                <h3 className="font-sans text-lg font-black tracking-wide uppercase leading-none">
                  {selectedSubModule ? `GIPP-${selectedSubModule.id.toUpperCase()} — ${selectedSubModule.name}` : activeContent.title}
                </h3>
                <p className="text-[10px] text-slate-400 font-mono mt-1 uppercase tracking-wider font-bold">Modo Leitura Expandido • Suíte GIPP</p>
              </div>
            </div>

            {/* Controls */}
            <div className="flex flex-wrap items-center gap-6 text-xs font-black uppercase tracking-wider">
              {/* Font Size Adjusters */}
              <div className="flex items-center gap-2 bg-white/10 rounded-xl p-1 border border-white/10">
                <button 
                  onClick={() => setReadingFontSize(f => Math.max(12, f - 2))} 
                  className="px-3 py-1.5 hover:bg-white/10 rounded-lg transition-colors font-mono"
                  title="Diminuir Fonte"
                >
                  A-
                </button>
                <button 
                  onClick={() => setReadingFontSize(18)} 
                  className="px-3 py-1.5 hover:bg-white/10 rounded-lg transition-colors"
                  title="Tamanho Padrão"
                >
                  A
                </button>
                <button 
                  onClick={() => setReadingFontSize(f => Math.min(32, f + 2))} 
                  className="px-3 py-1.5 hover:bg-white/10 rounded-lg transition-colors font-mono"
                  title="Aumentar Fonte"
                >
                  A+
                </button>
              </div>

              {/* Contrast Choices */}
              <div className="flex items-center gap-1 bg-white/10 rounded-xl p-1 border border-white/10">
                <button 
                  onClick={() => setReadingContrast('normal')} 
                  className={`px-3 py-1.5 rounded-lg transition-colors ${readingContrast === 'normal' ? 'bg-indigo-600 text-white' : 'hover:bg-white/10'}`}
                >
                  Padrão
                </button>
                <button 
                  onClick={() => setReadingContrast('sepia')} 
                  className={`px-3 py-1.5 rounded-lg transition-colors ${readingContrast === 'sepia' ? 'bg-[#433422] text-[#f4eccf]' : 'hover:bg-white/10'}`}
                >
                  Sépia
                </button>
                <button 
                  onClick={() => setReadingContrast('high')} 
                  className={`px-3 py-1.5 rounded-lg transition-colors ${readingContrast === 'high' ? 'bg-white text-slate-950 border border-white' : 'hover:bg-white/10'}`}
                >
                  Contraste
                </button>
              </div>

              {/* Exit button */}
              <button 
                onClick={() => setIsReadingMode(false)} 
                className="flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl transition-all shadow-md active:scale-95"
              >
                <X size={16}/> Sair
              </button>
            </div>
          </div>

          {/* Content Body */}
          <div className="flex-1 overflow-y-auto p-8 md:p-16 flex justify-center custom-scrollbar">
            <div className="max-w-3xl w-full select-text leading-relaxed whitespace-pre-wrap transition-all pb-24 text-left" style={{ fontSize: `${readingFontSize}px` }}>
              {selectedSubModule ? (
                renderAiManualView()
              ) : (
                <div className="space-y-6 text-left">
                  {activeContent.content}
                  
                  {['membros', 'financeiro', 'celulas', 'secretaria', 'ai', 'seguranca', 'credenciais', 'google_integracao'].includes(activeContent.id) && (
                    renderCategorySubModules(activeContent.id)
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
