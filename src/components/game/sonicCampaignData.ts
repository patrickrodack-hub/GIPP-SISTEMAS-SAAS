import { HeroId } from '../sonicHeroes';

export type BiomeType =
  | 'desert'
  | 'red_sea'
  | 'jerusalem'
  | 'babylon'
  | 'galilee'
  | 'patmos';

export interface ZoneConfig {
  id: number;
  biome: BiomeType;
  eraLabel: string;
  location: string;
  name: string;
  subtitle: string;
  chapterTitle: string;
  storyBrief: string;
  historicalNote: string;
  verse: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  hillColor1: string;
  hillColor2: string;
  groundTop: string;
  groundCheck1: string;
  groundCheck2: string;
  accentColor: string;
  bossName: string;
  bossTitle: string;
  bossMaxHp: number;
  bossColor: string;
  bossSecondary: string;
  length: number;
  hasMovingPlatforms: boolean;
}

export const CAMPAIGN_ZONES: ZoneConfig[] = [
  {
    id: 1,
    biome: 'desert',
    eraLabel: 'Capítulo 1 · Era dos Patriarcas',
    location: 'Ur dos Caldeus → Canaã',
    name: 'DESERTO DA PROMESSA',
    subtitle: 'Dunas de Canaã & Oásis de Manre · Ato 1',
    chapterTitle: 'O Chamado da Fé',
    storyBrief:
      'A jornada começa sob o sol escaldante das caravanas antigas. Almas perdidas vagam pelo deserto da dúvida — corra pelas dunas douradas, salte pelos oásis e vença o Espírito de Babel que tenta confundir os viajantes.',
    historicalNote:
      'Na tradição bíblica, os patriarcas percorreram as rotas entre a Mesopotâmia, Hebrom e o Egito confiando apenas na promessa invisível de Deus.',
    verse: '“Sai-te da tua terra... para a terra que eu te mostrarei.” (Gênesis 12:1)',
    skyTop: '#451a03',
    skyMid: '#b45309',
    skyBottom: '#fcd34d',
    hillColor1: '#d97706',
    hillColor2: '#92400e',
    groundTop: '#fbbf24',
    groundCheck1: '#a16207',
    groundCheck2: '#854d0e',
    accentColor: '#fde047',
    bossName: 'ESPÍRITO DE BABEL',
    bossTitle: 'Arquiteto da Confusão',
    bossMaxHp: 6,
    bossColor: '#f97316',
    bossSecondary: '#7c2d12',
    length: 6200,
    hasMovingPlatforms: false
  },
  {
    id: 2,
    biome: 'red_sea',
    eraLabel: 'Capítulo 2 · O Grande Êxodo',
    location: 'Pi-Hairote · Mar Vermelho',
    name: 'MAR VERMELHO ABERTO',
    subtitle: 'Travessia Entre Muralhas de Água · Ato 2',
    chapterTitle: 'O Caminho no Meio das Águas',
    storyBrief:
      'Um vento impetuoso dividiu as águas em duas muralhas cristalinas! Avance em velocidade máxima pelo leito seco do mar, resgate o povo cativo e derrote o Faraó das Trevas antes que o cativeiro retorne.',
    historicalNote:
      'Guiado pela Coluna de Nuvem de dia e pela Coluna de Fogo à noite, Israel atravessou o mar a pés enxutos — símbolo eterno de libertação e batismo.',
    verse: '“O SENHOR pelejará por vós, e vós vos calareis.” (Êxodo 14:14)',
    skyTop: '#082f49',
    skyMid: '#0369a1',
    skyBottom: '#22d3ee',
    hillColor1: '#0e7490',
    hillColor2: '#155e75',
    groundTop: '#38bdf8',
    groundCheck1: '#78716c',
    groundCheck2: '#57534e',
    accentColor: '#67e8f9',
    bossName: 'FARAÓ DAS TREVAS',
    bossTitle: 'Opressor do Cativeiro',
    bossMaxHp: 7,
    bossColor: '#ef4444',
    bossSecondary: '#7f1d1d',
    length: 6700,
    hasMovingPlatforms: true
  },
  {
    id: 3,
    biome: 'jerusalem',
    eraLabel: 'Capítulo 3 · Reino de Israel',
    location: 'Vale de Elá & Sião',
    name: 'MUROS DE JERUSALÉM',
    subtitle: 'Vale de Elá & Colinas de Sião · Ato 3',
    chapterTitle: 'Coragem Contra Gigantes',
    storyBrief:
      'Das colinas de oliveiras de Judá às muralhas brancas da Cidade Santa, um gigante sombrio desafia o arraial. Escale os arcos dourados de Sião, liberte os cidadãos e derrube a Sombra de Golias.',
    historicalNote:
      'Jerusalém, edificada sobre os montes de Sião, tornou-se o centro de adoração do povo de Deus e o palco das maiores vitórias da fé de Israel.',
    verse: '“Porque do SENHOR é a guerra, e ele vos entregará na nossa mão.” (1 Samuel 17:47)',
    skyTop: '#1e3a8a',
    skyMid: '#2563eb',
    skyBottom: '#93c5fd',
    hillColor1: '#15803d',
    hillColor2: '#166534',
    groundTop: '#22c55e',
    groundCheck1: '#cbd5e1',
    groundCheck2: '#94a3b8',
    accentColor: '#facc15',
    bossName: 'GIGANTE DE GATE',
    bossTitle: 'Sombra de Golias',
    bossMaxHp: 8,
    bossColor: '#dc2626',
    bossSecondary: '#450a0a',
    length: 7100,
    hasMovingPlatforms: true
  },
  {
    id: 4,
    biome: 'babylon',
    eraLabel: 'Capítulo 4 · Exílio & Prova de Fogo',
    location: 'Babilônia · Portões de Bronze',
    name: 'FORNALHA DA BABILÔNIA',
    subtitle: 'Zigurates & Prova de Fogo · Ato 4',
    chapterTitle: 'Firmes no Meio da Fornalha',
    storyBrief:
      'Sob o céu púrpura dos palácios de Babilônia, brasas ardentes sobem pelos terraços de bronze. Mantenha o passo firme, atravesse plataformas suspensas sobre o fogo e derrote Baal-Berite.',
    historicalNote:
      'Mesmo exilados na poderosa Babilônia, servos fiéis recusaram-se a dobrar os joelhos diante de ídolos, testemunhando o livramento sobrenatural nas chamas.',
    verse: '“Quando passares pelo fogo, não te queimarás, nem a chama arderá em ti.” (Isaías 43:2)',
    skyTop: '#0f172a',
    skyMid: '#4c1d95',
    skyBottom: '#c2410c',
    hillColor1: '#312e81',
    hillColor2: '#1e1b4b',
    groundTop: '#f59e0b',
    groundCheck1: '#334155',
    groundCheck2: '#1e293b',
    accentColor: '#fb923c',
    bossName: 'BAAL-BERITE',
    bossTitle: 'Senhor da Soberba e Fornalha',
    bossMaxHp: 9,
    bossColor: '#a855f7',
    bossSecondary: '#581c87',
    length: 7400,
    hasMovingPlatforms: true
  },
  {
    id: 5,
    biome: 'galilee',
    eraLabel: 'Capítulo 5 · O Evangelho',
    location: 'Mar da Galileia & Getsêmani',
    name: 'MAR DA GALILEIA',
    subtitle: 'Águas da Vigília & Monte das Oliveiras · Ato 5',
    chapterTitle: 'Pescadores de Almas',
    storyBrief:
      'Sob a luz prateada sobre o lago da Galileia, barcos de pescadores aguardam a palavra de paz. Corra sobre os píeres antigos, resgate os corações cansados e disperse a Legião da Sombra.',
    historicalNote:
      'Às margens da Galileia, pescadores simples deixaram suas redes para anunciar o Reino dos Céus, levando cura e salvação a todas as aldeias.',
    verse: '“O Filho do Homem veio buscar e salvar o que se havia perdido.” (Lucas 19:10)',
    skyTop: '#020617',
    skyMid: '#1e3a8a',
    skyBottom: '#38bdf8',
    hillColor1: '#1e40af',
    hillColor2: '#172554',
    groundTop: '#34d399',
    groundCheck1: '#78350f',
    groundCheck2: '#451a03',
    accentColor: '#7dd3fc',
    bossName: 'LEGIÃO DA SOMBRA',
    bossTitle: 'Príncipe do Engano',
    bossMaxHp: 10,
    bossColor: '#0ea5e9',
    bossSecondary: '#1e1b4b',
    length: 7600,
    hasMovingPlatforms: true
  },
  {
    id: 6,
    biome: 'patmos',
    eraLabel: 'Capítulo Final · Apocalipse',
    location: 'Ilha de Patmos → Nova Jerusalém',
    name: 'SANTUÁRIO DE PATMOS',
    subtitle: 'Rumo à Nova Jerusalém · Ato Final',
    chapterTitle: 'A Vitória Eterna do Cordeiro',
    storyBrief:
      'Os céus se abrem em ouro e púrpura! Dos rochedos de Patmos às colunas flutuantes do Santuário Celeste, enfrente Abaddon do Abismo na batalha decisiva para abrir o caminho rumo ao Galardão Eterno.',
    historicalNote:
      'No livro do Apocalipse, o Senhor revela o triunfo definitivo da luz sobre as trevas e a promessa da Nova Jerusalém preparada para os vencedores.',
    verse: '“Ao que vencer, dar-lhe-ei que se assente comigo no meu trono.” (Apocalipse 3:21)',
    skyTop: '#2e1065',
    skyMid: '#9f1239',
    skyBottom: '#f59e0b',
    hillColor1: '#7c2d12',
    hillColor2: '#4c0519',
    groundTop: '#fde047',
    groundCheck1: '#f1f5f9',
    groundCheck2: '#cbd5e1',
    accentColor: '#fef08a',
    bossName: 'ABADDON DO ABISMO',
    bossTitle: 'Destruidor das Trevas · Chefe Final',
    bossMaxHp: 12,
    bossColor: '#e11d48',
    bossSecondary: '#4c0519',
    length: 8000,
    hasMovingPlatforms: true
  }
];

// ============================================================================
// FINAIS EXCLUSIVOS POR PERSONAGEM (PARTE 1 DO ENREDO FINAL EM 2 ATOS)
// ============================================================================
export interface HeroEndingScript {
  heroId: HeroId;
  epilogueTag: string;
  title: string;
  subtitle: string;
  locationLabel: string;
  sceneTheme:
    | 'ascension'
    | 'patmos_scroll'
    | 'pentecost'
    | 'mission_crown'
    | 'zion_harp'
    | 'egypt_reunion'
    | 'mount_nebo'
    | 'starry_covenant';
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  accentHex: string;
  beats: Array<{
    heading: string;
    narration: string;
  }>;
  verse: string;
  verseRef: string;
  bridgeToJesusText: string;
}

export const HERO_ENDINGS: Record<HeroId, HeroEndingScript> = {
  jesus: {
    heroId: 'jesus',
    epilogueTag: 'Final Exclusivo · Jesus Cristo',
    title: 'A RESSURREIÇÃO E A ASCENSÃO EM GLÓRIA',
    subtitle: 'O Túmulo Vazio & O Triunfo sobre a Morte no Monte das Oliveiras',
    locationLabel: 'Jerusalém · Monte das Oliveiras',
    sceneTheme: 'ascension',
    skyTop: '#1e1b4b',
    skyMid: '#b45309',
    skyBottom: '#fef08a',
    accentHex: '#facc15',
    beats: [
      {
        heading: 'A Pedra Foi Removida',
        narration:
          'Ao romper da alva, a morte não pôde deter o Autor da Vida. A cruz se tornou trono de graça e cada alma resgatada recebeu vestes brancas de salvação.'
      },
      {
        heading: 'A Grande Comissão',
        narration:
          'Diante dos discípulos reunidos no Monte das Oliveiras, o Senhor estendeu Suas mãos feridas em bênção: “Eis que estou convosco todos os dias, até a consumação dos séculos.”'
      },
      {
        heading: 'Elevado em Nuvens de Glória',
        narration:
          'Envolto em esplendor eterno, Jesus subiu aos céus para preparar lugar nas mansões celestiais, aguardando o encontro com toda a Igreja redimida.'
      }
    ],
    verse: '“Não está aqui, porque já ressuscitou, como tinha dito.”',
    verseRef: 'Mateus 28:6 · Atos 1:9-11',
    bridgeToJesusText: 'Agora contemple a chegada das almas salvas diante do Trono Celestial...'
  },
  joao: {
    heroId: 'joao',
    epilogueTag: 'Final Exclusivo · João, o Discípulo Amado',
    title: 'A REVELAÇÃO NA ILHA DE PATMOS',
    subtitle: 'Os Sete Castiçais de Ouro & A Visão da Nova Jerusalém',
    locationLabel: 'Ilha de Patmos · Mar Egeu',
    sceneTheme: 'patmos_scroll',
    skyTop: '#082f49',
    skyMid: '#0369a1',
    skyBottom: '#bae6fd',
    accentHex: '#38bdf8',
    beats: [
      {
        heading: 'No Espírito, no Dia do Senhor',
        narration:
          'Exilado nas rochas de Patmos por amor à Palavra, João ouviu atrás de si uma grande voz como de trombeta, enquanto sete castiçais de ouro iluminavam o mar.'
      },
      {
        heading: 'O Pergaminho da Eternidade',
        narration:
          'Com coração cheio de amor, o discípulo amado registrou fielmente cada visão: o triunfo definitivo do Cordeiro e o enxugar de toda lágrima.'
      },
      {
        heading: '“Ora, vem, Senhor Jesus!”',
        narration:
          'Contemplando a Cidade Santa descendo ataviada do céu, João levantou os olhos para o Trono, onde o próprio Cristo o recebe em glória.'
      }
    ],
    verse: '“E eu, João, vi a santa cidade, a nova Jerusalém, que de Deus descia do céu.”',
    verseRef: 'Apocalipse 21:2 · Apocalipse 22:20',
    bridgeToJesusText: 'A visão de João se cumpre diante dos seus olhos: o encontro eterno com Jesus no Céu...'
  },
  pedro: {
    heroId: 'pedro',
    epilogueTag: 'Final Exclusivo · Pedro, Pescador de Homens',
    title: 'O PENTECOSTES E AS CHAVES DO REINO',
    subtitle: 'O Derramar do Espírito Santo & A Igreja Edificada sobre a Rocha',
    locationLabel: 'Jerusalém · O Cenáculo',
    sceneTheme: 'pentecost',
    skyTop: '#042f2e',
    skyMid: '#0f766e',
    skyBottom: '#fde68a',
    accentHex: '#2dd4bf',
    beats: [
      {
        heading: 'De Pescador a Coluna da Igreja',
        narration:
          'Aquele que um dia deixou as redes na Galileia agora permanece inabalável. Restaurado pelo amor do Mestre, Pedro ergue as Chaves do Reino em fidelidade.'
      },
      {
        heading: 'Fogo do Céu em Jerusalém',
        narration:
          'No dia de Pentecostes, um som vindo do céu encheu toda a casa e línguas como de fogo repousaram sobre os discípulos. Três mil almas foram resgatadas em um só dia!'
      },
      {
        heading: 'O Rebanho Conduzido ao Sumo Pastor',
        narration:
          'Tendo apascentado as ovelhas com coragem até o fim, Pedro apresenta o fruto de sua pesca milagrosa ao Sumo Pastor, recebendo a incorruptível coroa de glória.'
      }
    ],
    verse: '“E, quando aparecer o Sumo Pastor, alcançareis a incorruptível coroa de glória.”',
    verseRef: '1 Pedro 5:4 · Atos 2:1-41',
    bridgeToJesusText: 'A pesca maravilhosa chega ao porto celestial: contemple agora a recepção de Jesus no Céu...'
  },
  paulo: {
    heroId: 'paulo',
    epilogueTag: 'Final Exclusivo · Paulo, Apóstolo dos Gentios',
    title: 'A CARREIRA COMPLETADA E A COROA DA JUSTIÇA',
    subtitle: 'Das Viagens Missionárias às Epístolas que Iluminaram as Nações',
    locationLabel: 'De Antioquia a Roma · Via das Nações',
    sceneTheme: 'mission_crown',
    skyTop: '#4c0519',
    skyMid: '#9f1239',
    skyBottom: '#fdba74',
    accentHex: '#fb7185',
    beats: [
      {
        heading: 'O Evangelho Levado aos Confins da Terra',
        narration:
          'Por mares tempestuosos, estradas romanas e cidades antigas, Paulo empunhou a Espada do Espírito e anunciou a graça que transforma perseguidores em apóstolos.'
      },
      {
        heading: 'Cartas Vivas para Todas as Gerações',
        narration:
          'Mesmo diante de cadeias e provas, suas epístolas ecoaram pelas igrejas com força indestrutível: “Em todas estas coisas somos mais do que vencedores.”'
      },
      {
        heading: '“Guardei a Fé”',
        narration:
          'Ao cruzar a linha final da corrida missionária, a Coroa da Justiça resplandece nos céus, reservada pelo Justo Juiz para Paulo e todos os que amam a Sua vinda.'
      }
    ],
    verse: '“Combati o bom combate, acabei a carreira, guardei a fé. Desde agora, a coroa da justiça me está guardada.”',
    verseRef: '2 Timóteo 4:7-8 · Romanos 8:37',
    bridgeToJesusText: 'A corrida apostólica alcança o galardão supremo: veja agora o recebimento eterno com Jesus...'
  },
  davi: {
    heroId: 'davi',
    epilogueTag: 'Final Exclusivo · Davi, Rei e Pastor de Israel',
    title: 'O TRONO DE SIÃO E OS SALMOS ETERNOS',
    subtitle: 'A Arca da Aliança em Jerusalém & A Promessa do Reino Sem Fim',
    locationLabel: 'Monte Sião · Cidade de Davi',
    sceneTheme: 'zion_harp',
    skyTop: '#1e1b4b',
    skyMid: '#6b21a8',
    skyBottom: '#fde047',
    accentHex: '#c084fc',
    beats: [
      {
        heading: 'O Pastor que Derrubou Gigantes',
        narration:
          'Das pastagens de Belém ao Vale de Elá, Davi provou que a verdadeira força não está em espadas ou lanças, mas em confiar inteiramente no Senhor dos Exércitos.'
      },
      {
        heading: 'Louvor que Ecoa pelos Séculos',
        narration:
          'Com sua harpa de ouro diante da Arca da Aliança em Jerusalém, Davi compôs os Salmos que consolam o povo de Deus em todas as eras.'
      },
      {
        heading: 'A Promessa do Filho de Davi',
        narration:
          'Deus firmou com Davi uma aliança perpétua: de sua descendência viria o Rei dos Reis, cujo trono jamais terá fim — o próprio Jesus Cristo!'
      }
    ],
    verse: '“Certamente que a bondade e a misericórdia me seguirão todos os dias da minha vida; e habitarei na casa do SENHOR por longos dias.”',
    verseRef: 'Salmos 23:6 · 2 Samuel 7:16',
    bridgeToJesusText: 'O louvor da harpa de Davi une-se aos coros celestiais diante do Filho de Davi, Jesus Cristo...'
  },
  jose: {
    heroId: 'jose',
    epilogueTag: 'Final Exclusivo · José, Governador do Egito',
    title: 'FARTURA, PERDÃO E O REENCONTRO DA FAMÍLIA',
    subtitle: 'Dos Sonhos de Juventude à Salvação de Toda uma Nação',
    locationLabel: 'Palácio de Gósen · Terra do Egito',
    sceneTheme: 'egypt_reunion',
    skyTop: '#064e3b',
    skyMid: '#059669',
    skyBottom: '#fde68a',
    accentHex: '#34d399',
    beats: [
      {
        heading: 'Da Cisterna e Prisão ao Governo',
        narration:
          'Mesmo traído e esquecido no cárcere, José jamais perdeu a integridade. Deus lhe deu sabedoria celestial para interpretar sonhos e preservar milhares de vidas na grande fome.'
      },
      {
        heading: 'O Poder Restaurador do Perdão',
        narration:
          'Vestido com honra e diante de seus irmãos, José escolheu a graça em vez da vingança: “Vós bem intentastes mal contra mim, porém Deus o tornou em bem.”'
      },
      {
        heading: 'O Abraço de Jacó e a Prefiguração de Cristo',
        narration:
          'Os celeiros transbordaram, a família de Israel foi salva e a história de José brilhou como retrato fiel do Salvador que perdoa e dá o Pão da Vida.'
      }
    ],
    verse: '“Deus me enviou adiante de vós, para conservar vossa sucessão na terra, e para guardar-vos em vida por um grande livramento.”',
    verseRef: 'Gênesis 45:7 · Gênesis 50:20',
    bridgeToJesusText: 'Aquele que prefigurou o Salvador encontra-se agora com o próprio Pão da Vida no Céu...'
  },
  moises: {
    heroId: 'moises',
    epilogueTag: 'Final Exclusivo · Moisés, Libertador de Israel',
    title: 'O MONTE NEBO E A TERRA PROMETIDA',
    subtitle: 'O Cajado do Livramento, a Lei do Sinai e a Visão de Canaã',
    locationLabel: 'Topo do Monte Nebo · Fronteira de Canaã',
    sceneTheme: 'mount_nebo',
    skyTop: '#083344',
    skyMid: '#0e7490',
    skyBottom: '#fcd34d',
    accentHex: '#22d3ee',
    beats: [
      {
        heading: 'Quarenta Anos Guiados pela Nuvem',
        narration:
          'Da sarça ardente ao Mar Vermelho aberto e às águas da rocha, Moisés conduziu uma multidão pelo deserto com mansidão, intercessão e fé inabalável.'
      },
      {
        heading: 'Contemplando a Promessa do Alto',
        narration:
          'No cume luminoso do Monte Nebo, o Senhor mostrou a Moisés toda a Terra Prometida estendendo-se sob o sol dourado — a herança garantida ao povo da aliança.'
      },
      {
        heading: 'No Monte da Glória com o Messias',
        narration:
          'Fiel em toda a casa de Deus, Moisés entrou em uma Canaã ainda maior: a pátria celestial, onde contempla face a face o Profeta maior que ele anunciou.'
      }
    ],
    verse: '“E nunca mais se levantou em Israel profeta algum como Moisés, a quem o SENHOR conhecera face a face.”',
    verseRef: 'Deuteronômio 34:10 · Hebreus 3:5',
    bridgeToJesusText: 'A caminhada pelo deserto chega enfim à Canaã Celestial, onde Jesus acolhe os redimidos...'
  },
  abraao: {
    heroId: 'abraao',
    epilogueTag: 'Final Exclusivo · Abraão, o Pai da Fé',
    title: 'A PROMESSA DAS ESTRELAS E A CIDADE CELESTIAL',
    subtitle: 'O Amigo de Deus & A Descendência Inumerável da Fé',
    locationLabel: 'Carvalhais de Manre · Sob o Céu de Canaã',
    sceneTheme: 'starry_covenant',
    skyTop: '#0f172a',
    skyMid: '#312e81',
    skyBottom: '#f59e0b',
    accentHex: '#fbbf24',
    beats: [
      {
        heading: 'Creu Contra a Esperança',
        narration:
          'Chamado a deixar tudo e caminhar para o desconhecido, Abraão ergueu altares de fé por toda Canaã, confiando que Deus é poderoso para cumprir tudo o que promete.'
      },
      {
        heading: 'Incontáveis Como as Estrelas do Céu',
        narration:
          'Cada alma resgatada nesta corrida brilha no firmamento como uma estrela viva da aliança: em sua descendência foram benditas todas as famílias da terra.'
      },
      {
        heading: 'A Cidade Cujo Arquiteto é Deus',
        narration:
          'Abraão sempre aguardou a cidade que tem fundamentos eternos. Agora, o Pai da Fé contempla realizada a promessa definitiva em Cristo Jesus!'
      }
    ],
    verse: '“Porque esperava a cidade que tem fundamentos, da qual o artífice e construtor é Deus.”',
    verseRef: 'Hebreus 11:10 · Gênesis 15:5',
    bridgeToJesusText: 'A Cidade Celestial esperada por Abraão abre suas portas de ouro diante de Jesus...'
  }
};

export const HERO_CHAPTER_QUOTES: Record<HeroId, string[]> = {
  jesus: [
    '“Eu sou a luz do mundo; quem me segue não andará em trevas.”',
    '“No mar e na tempestade, a Minha paz acalma as águas.”',
    '“Jerusalém, quantas vezes quis ajuntar os teus filhos sob as minhas asas!”',
    '“Tende bom ânimo; eu venci o mundo!”',
    '“Vinde após mim, e eu vos farei pescadores de homens.”',
    '“Eis que venho sem demora, e o meu galardão está comigo!”'
  ],
  joao: [
    '“No princípio era o Verbo, e a luz resplandece nas trevas.”',
    '“O perfeito amor lança fora todo o medo diante das águas!”',
    '“Vimos a Sua glória, cheia de graça e de verdade.”',
    '“Maior é o que está em nós do que o que está no mundo!”',
    '“Às margens da Galileia ouvi o chamado que mudou minha vida.”',
    '“As portas da Nova Jerusalém se abrem — ora, vem, Senhor Jesus!”'
  ],
  pedro: [
    '“Senhor, para quem iremos nós? Tu tens as palavras da vida eterna!”',
    '“Sobre a Tua palavra, avanço sem temer as ondas!”',
    '“Edificados como pedras vivas na casa espiritual de Deus.”',
    '“A nossa fé provada pelo fogo é mais preciosa do que o ouro!”',
    '“Lançaremos as redes novamente sobre a Tua palavra!”',
    '“Com as chaves do Reino, proclamamos a vitória eterna!”'
  ],
  paulo: [
    '“O justo viverá pela fé — prossigo para o alvo!”',
    '“Se Deus é por nós, quem será contra nós?”',
    '“Não me envergonho do Evangelho: é poder de Deus para salvação.”',
    '“Em tudo somos atribulados, mas não angustiados!”',
    '“Tudo posso naquele que me fortalece!”',
    '“Combati o bom combate, acabei a carreira, guardei a fé!”'
  ],
  davi: [
    '“O Senhor é o meu pastor; nada me faltará neste caminho.”',
    '“Ainda que as águas rujam, Deus é o nosso refúgio e fortaleza!”',
    '“Não temerei gigante algum: venho em nome do Senhor dos Exércitos!”',
    '“O Senhor é a minha luz e a minha salvação; de quem terei medo?”',
    '“Cantarei ao Senhor enquanto eu viver!”',
    '“Subamos ao monte do Senhor com cânticos de vitória!”'
  ],
  jose: [
    '“Os sonhos que Deus plantou jamais serão frustrados.”',
    '“O Senhor está comigo em cada passo desta travessia!”',
    '“A sabedoria do alto edifica cidades e salva famílias.”',
    '“Mesmo na prova mais quente, Deus transforma o mal em bem!”',
    '“Há abundância de graça para alimentar toda alma faminta.”',
    '“O grande livramento do Senhor se cumpre plenamente!”'
  ],
  moises: [
    '“O Deus de Abraão, Isaque e Jacó nos guia neste deserto.”',
    '“Estendo o cajado da fé: marchai pelo meio do Mar Vermelho!”',
    '“Sede fortes e corajosos; o Senhor vai adiante de vós!”',
    '“Na sarça e na fornalha, o fogo de Deus não consome os fiéis!”',
    '“Da rocha brota água viva para sustentar o povo.”',
    '“Contemplo a herança eterna além do horizonte!”'
  ],
  abraao: [
    '“Pela fé partimos para a terra da promessa, confiando em Deus.”',
    '“Nada é demasiadamente difícil para o Senhor Todo-Poderoso!”',
    '“Deus proverá para Si a vitória no monte!”',
    '“A aliança do Senhor permanece firme através dos tempos.”',
    '“Olhai para o céu: cada alma resgatada é uma estrela viva!”',
    '“Eis a cidade celestial cujo arquiteto e construtor é Deus!”'
  ]
};
