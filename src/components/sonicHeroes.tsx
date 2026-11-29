import React from 'react';

export type HeroId =
  | 'jesus'
  | 'joao'
  | 'pedro'
  | 'paulo'
  | 'davi'
  | 'jose'
  | 'moises'
  | 'abraao';

export interface BiblicalHero {
  id: HeroId;
  name: string;
  shortName: string;
  title: string;
  symbol: string;
  verse: string;
  biblicalTrait: string;
  abilityName: string;
  abilityDesc: string;
  dashCallout: string;
  bossHitCallout: string;
  accentHex: string;
  auraInner: string;
  auraMid: string;
  auraOuter: string;
  trailColor: string;
  stats: {
    speed: number;
    jump: number;
    faith: number;
  };
  perks: {
    maxSpeedBonus: number;
    jumpBonus: number;
    dashBonus: number;
    startingShield: boolean;
    startingLives: number;
    soulMagnetRadius: number;
    soulScoreMultiplier: number;
    maxLostSouls: number;
    bossBonusDamage: boolean;
    extraInvulnFrames: number;
  };
}

export const BIBLICAL_HEROES: BiblicalHero[] = [
  {
    id: 'jesus',
    name: 'Jesus Cristo',
    shortName: 'Jesus',
    title: 'O Salvador do Mundo',
    symbol: '✝',
    verse: '“Eu sou o caminho, e a verdade e a vida.” (João 14:6)',
    biblicalTrait: 'Túnica branca radiante, faixa real vermelha e auréola de luz celestial.',
    abilityName: 'Luz da Salvação',
    abilityDesc: 'Inicia com Escudo da Fé ativo, atributos equilibrados e aura dourada.',
    dashCallout: 'INVESTIDA DE LUZ!',
    bossHitCallout: 'GOLPE DE LUZ!',
    accentHex: '#facc15',
    auraInner: '#ffffff',
    auraMid: '#fef08a',
    auraOuter: '#f59e0b',
    trailColor: '#fde047',
    stats: { speed: 4, jump: 4, faith: 5 },
    perks: {
      maxSpeedBonus: 0.4,
      jumpBonus: 0.3,
      dashBonus: 0.6,
      startingShield: true,
      startingLives: 3,
      soulMagnetRadius: 58,
      soulScoreMultiplier: 1.0,
      maxLostSouls: 8,
      bossBonusDamage: false,
      extraInvulnFrames: 10
    }
  },
  {
    id: 'joao',
    name: 'João',
    shortName: 'João',
    title: 'O Discípulo Amado',
    symbol: '✦',
    verse: '“Amados, amemo-nos uns aos outros; porque o amor é de Deus.” (1 João 4:7)',
    biblicalTrait: 'Manto azul-celeste, faixa prateada e o pergaminho do Evangelho e do Apocalipse.',
    abilityName: 'Visão de Patmos',
    abilityDesc: 'Atrai almas a longa distância e concede +25% de pontos por cada resgate.',
    dashCallout: 'REVELAÇÃO CELESTIAL!',
    bossHitCallout: 'VERBO DA VIDA!',
    accentHex: '#38bdf8',
    auraInner: '#ffffff',
    auraMid: '#bae6fd',
    auraOuter: '#0284c7',
    trailColor: '#7dd3fc',
    stats: { speed: 4, jump: 4, faith: 5 },
    perks: {
      maxSpeedBonus: 0.3,
      jumpBonus: 0.2,
      dashBonus: 0.5,
      startingShield: false,
      startingLives: 3,
      soulMagnetRadius: 155,
      soulScoreMultiplier: 1.25,
      maxLostSouls: 6,
      bossBonusDamage: false,
      extraInvulnFrames: 15
    }
  },
  {
    id: 'pedro',
    name: 'Pedro',
    shortName: 'Pedro',
    title: 'Pescador de Homens',
    symbol: '⚷',
    verse: '“Tu és Pedro, e sobre esta pedra edificarei a minha igreja.” (Mateus 16:18)',
    biblicalTrait: 'Túnica de pescador da Galileia, manto ocre e as Chaves do Reino.',
    abilityName: 'Firmeza da Rocha',
    abilityDesc: 'Inicia com 4 vidas e Escudo da Fé ativo desde o começo da jornada.',
    dashCallout: 'FORÇA DA ROCHA!',
    bossHitCallout: 'CHAVES DO REINO!',
    accentHex: '#2dd4bf',
    auraInner: '#ffffff',
    auraMid: '#99f6e4',
    auraOuter: '#0f766e',
    trailColor: '#5eead4',
    stats: { speed: 3, jump: 4, faith: 5 },
    perks: {
      maxSpeedBonus: 0.1,
      jumpBonus: 0.2,
      dashBonus: 0.6,
      startingShield: true,
      startingLives: 4,
      soulMagnetRadius: 68,
      soulScoreMultiplier: 1.0,
      maxLostSouls: 5,
      bossBonusDamage: false,
      extraInvulnFrames: 20
    }
  },
  {
    id: 'paulo',
    name: 'Paulo',
    shortName: 'Paulo',
    title: 'Apóstolo dos Gentios',
    symbol: '⚔',
    verse: '“Combati o bom combate, acabei a carreira, guardei a fé.” (2 Timóteo 4:7)',
    biblicalTrait: 'Manto grená apostólico, cinto missionário e a Espada do Espírito.',
    abilityName: 'Corrida Missionária',
    abilityDesc: 'Maior velocidade máxima de corrida e Spin Dash ultrarrápido.',
    dashCallout: 'ESPADA DO ESPÍRITO!',
    bossHitCallout: 'PODER DO EVANGELHO!',
    accentHex: '#f43f5e',
    auraInner: '#ffffff',
    auraMid: '#fda4af',
    auraOuter: '#be123c',
    trailColor: '#fb7185',
    stats: { speed: 5, jump: 4, faith: 4 },
    perks: {
      maxSpeedBonus: 1.8,
      jumpBonus: 0.25,
      dashBonus: 2.2,
      startingShield: false,
      startingLives: 3,
      soulMagnetRadius: 72,
      soulScoreMultiplier: 1.1,
      maxLostSouls: 7,
      bossBonusDamage: false,
      extraInvulnFrames: 12
    }
  },
  {
    id: 'davi',
    name: 'Davi',
    shortName: 'Davi',
    title: 'Rei e Pastor de Israel',
    symbol: '♛',
    verse: '“Eu venho a ti em nome do SENHOR dos Exércitos.” (1 Samuel 17:45)',
    biblicalTrait: 'Coroa dourada, capa real vermelha, túnica azul-real e funda da vitória.',
    abilityName: 'Vencedor de Gigantes',
    abilityDesc: 'Salto mais alto de todos e causa dano dobrado (2×) nos Chefes Demônios.',
    dashCallout: 'PEDRA DA VITÓRIA!',
    bossHitCallout: 'GOLPE DE DAVI! 2×',
    accentHex: '#a855f7',
    auraInner: '#ffffff',
    auraMid: '#fde047',
    auraOuter: '#7e22ce',
    trailColor: '#c084fc',
    stats: { speed: 4, jump: 5, faith: 4 },
    perks: {
      maxSpeedBonus: 0.6,
      jumpBonus: 1.4,
      dashBonus: 0.9,
      startingShield: false,
      startingLives: 3,
      soulMagnetRadius: 62,
      soulScoreMultiplier: 1.0,
      maxLostSouls: 7,
      bossBonusDamage: true,
      extraInvulnFrames: 15
    }
  },
  {
    id: 'jose',
    name: 'José',
    shortName: 'José',
    title: 'Governador do Egito',
    symbol: '◈',
    verse: '“Deus me enviou adiante de vós, para conservar a vida.” (Gênesis 45:5)',
    biblicalTrait: 'Túnica de várias cores, colar dourado de governador e sabedoria dos sonhos.',
    abilityName: 'Sabedoria e Fartura',
    abilityDesc: 'Resgate de almas rende +50% de pontos e espalha no máximo 4 almas ao levar dano.',
    dashCallout: 'FARTURA E GRAÇA!',
    bossHitCallout: 'SABEDORIA DO ALTO!',
    accentHex: '#10b981',
    auraInner: '#ffffff',
    auraMid: '#6ee7b7',
    auraOuter: '#059669',
    trailColor: '#34d399',
    stats: { speed: 4, jump: 4, faith: 5 },
    perks: {
      maxSpeedBonus: 0.5,
      jumpBonus: 0.4,
      dashBonus: 0.7,
      startingShield: false,
      startingLives: 3,
      soulMagnetRadius: 96,
      soulScoreMultiplier: 1.5,
      maxLostSouls: 4,
      bossBonusDamage: false,
      extraInvulnFrames: 20
    }
  },
  {
    id: 'moises',
    name: 'Moisés',
    shortName: 'Moisés',
    title: 'Libertador de Israel',
    symbol: '☤',
    verse: '“O SENHOR pelejará por vós, e vós vos calareis.” (Êxodo 14:14)',
    biblicalTrait: 'Barba e cabelos brancos, manto do deserto e o Cajado que abriu o Mar Vermelho.',
    abilityName: 'Cajado do Mar Vermelho',
    abilityDesc: 'Inicia com Escudo da Fé, invulnerabilidade estendida e Spin Dash poderoso.',
    dashCallout: 'MAR VERMELHO ABERTO!',
    bossHitCallout: 'PODER DO CAJADO!',
    accentHex: '#06b6d4',
    auraInner: '#ffffff',
    auraMid: '#67e8f9',
    auraOuter: '#0e7490',
    trailColor: '#22d3ee',
    stats: { speed: 4, jump: 4, faith: 5 },
    perks: {
      maxSpeedBonus: 0.7,
      jumpBonus: 0.45,
      dashBonus: 1.4,
      startingShield: true,
      startingLives: 3,
      soulMagnetRadius: 86,
      soulScoreMultiplier: 1.1,
      maxLostSouls: 5,
      bossBonusDamage: false,
      extraInvulnFrames: 45
    }
  },
  {
    id: 'abraao',
    name: 'Abraão',
    shortName: 'Abraão',
    title: 'O Pai da Fé',
    symbol: '★',
    verse: '“Olha para os céus e conta as estrelas... assim será a tua descendência.” (Gênesis 15:5)',
    biblicalTrait: 'Turbante patriarcal com cordão dourado, barba grisalha e manto das promessas.',
    abilityName: 'Promessa das Estrelas',
    abilityDesc: 'Inicia com 4 vidas, atrai almas próximas e recebe +30% de pontos por resgate.',
    dashCallout: 'PROMESSA DAS ESTRELAS!',
    bossHitCallout: 'FÉ DE ABRAÃO!',
    accentHex: '#f59e0b',
    auraInner: '#ffffff',
    auraMid: '#fde68a',
    auraOuter: '#b45309',
    trailColor: '#fbbf24',
    stats: { speed: 4, jump: 4, faith: 5 },
    perks: {
      maxSpeedBonus: 0.45,
      jumpBonus: 0.4,
      dashBonus: 0.85,
      startingShield: false,
      startingLives: 4,
      soulMagnetRadius: 118,
      soulScoreMultiplier: 1.3,
      maxLostSouls: 5,
      bossBonusDamage: false,
      extraInvulnFrames: 25
    }
  }
];

export function getHeroById(id: HeroId): BiblicalHero {
  return BIBLICAL_HEROES.find((h) => h.id === id) || BIBLICAL_HEROES[0];
}

// ============================================================================
// RETRATO SVG ESTILIZADO DE CADA PERSONAGEM BÍBLICO (PARA MENU E HUD)
// ============================================================================
export const HeroPortraitSvg: React.FC<{ heroId: HeroId; size?: number; className?: string }> = ({
  heroId,
  size = 44,
  className = ''
}) => {
  switch (heroId) {
    case 'jesus':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <radialGradient id="bg-jesus" cx="50%" cy="40%" r="60%">
              <stop offset="0%" stopColor="#fef08a" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#1e1b4b" />
            </radialGradient>
          </defs>
          <rect width="64" height="64" rx="14" fill="url(#bg-jesus)" />
          {/* Auréola */}
          <ellipse cx="32" cy="11" rx="13" ry="4" fill="none" stroke="#fde047" strokeWidth="2.8" />
          {/* Cabelos */}
          <path d="M19 25 C18 14, 46 14, 45 25 L47 40 L17 40 Z" fill="#5c2d16" />
          {/* Rosto */}
          <circle cx="32" cy="26" r="10.5" fill="#fed7aa" />
          {/* Barba */}
          <path d="M22.5 28 Q32 40 41.5 28 Q39 36 32 37 Q25 36 22.5 28 Z" fill="#5c2d16" />
          {/* Olhos */}
          <circle cx="28.5" cy="24.5" r="1.4" fill="#1e293b" />
          <circle cx="35.5" cy="24.5" r="1.4" fill="#1e293b" />
          {/* Túnica branca */}
          <path d="M15 62 L21 39 L43 39 L49 62 Z" fill="#f8fafc" />
          {/* Faixa vermelha */}
          <path d="M23 39 L43 60 L37 62 L19 42 Z" fill="#dc2626" />
        </svg>
      );

    case 'joao':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <radialGradient id="bg-joao" cx="50%" cy="40%" r="60%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#0f172a" />
            </radialGradient>
          </defs>
          <rect width="64" height="64" rx="14" fill="url(#bg-joao)" />
          {/* Estrela de Patmos */}
          <circle cx="51" cy="14" r="3" fill="#bae6fd" opacity="0.85" />
          {/* Cabelos jovens castanhos */}
          <path d="M20 25 C19 13, 45 13, 44 25 L45 35 L19 35 Z" fill="#6b3a1e" />
          {/* Rosto sereno */}
          <circle cx="32" cy="26" r="10.5" fill="#fde0bd" />
          <circle cx="28.5" cy="25" r="1.4" fill="#1e293b" />
          <circle cx="35.5" cy="25" r="1.4" fill="#1e293b" />
          <path d="M29 31 Q32 33 35 31" fill="none" stroke="#9a3412" strokeWidth="1.4" strokeLinecap="round" />
          {/* Túnica azul-celeste */}
          <path d="M15 62 L21 38 L43 38 L49 62 Z" fill="#0284c7" />
          {/* Faixa prata */}
          <path d="M22 38 L42 60 L36 62 L18 41 Z" fill="#e0f2fe" />
          {/* Pergaminho na mão */}
          <rect x="44" y="42" width="11" height="14" rx="2" fill="#fef3c7" stroke="#d97706" strokeWidth="1.4" />
          <line x1="46.5" y1="46" x2="52.5" y2="46" stroke="#92400e" strokeWidth="1.2" />
          <line x1="46.5" y1="50" x2="52.5" y2="50" stroke="#92400e" strokeWidth="1.2" />
        </svg>
      );

    case 'pedro':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <radialGradient id="bg-pedro" cx="50%" cy="40%" r="60%">
              <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#0f172a" />
            </radialGradient>
          </defs>
          <rect width="64" height="64" rx="14" fill="url(#bg-pedro)" />
          {/* Cabelo curto encrespado */}
          <path d="M19 25 C18 12, 46 12, 45 25 Z" fill="#3b2314" />
          {/* Rosto robusto */}
          <circle cx="32" cy="26" r="10.5" fill="#f6c499" />
          {/* Barba forte */}
          <path d="M21.5 27 Q32 41 42.5 27 Q40 37 32 38 Q24 37 21.5 27 Z" fill="#3b2314" />
          <circle cx="28.5" cy="24.5" r="1.4" fill="#1e293b" />
          <circle cx="35.5" cy="24.5" r="1.4" fill="#1e293b" />
          {/* Túnica de pescador azul-petróleo */}
          <path d="M14 62 L20 39 L44 39 L50 62 Z" fill="#0f766e" />
          {/* Manto ocre nos ombros */}
          <path d="M18 39 L30 56 L22 62 L14 62 Z" fill="#d97706" />
          {/* Chave dourada do Reino */}
          <circle cx="48" cy="46" r="4.5" fill="none" stroke="#facc15" strokeWidth="2.2" />
          <line x1="48" y1="50.5" x2="48" y2="59" stroke="#facc15" strokeWidth="2.2" />
          <line x1="48" y1="55" x2="52" y2="55" stroke="#facc15" strokeWidth="2" />
        </svg>
      );

    case 'paulo':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <radialGradient id="bg-paulo" cx="50%" cy="40%" r="60%">
              <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#1e1b4b" />
            </radialGradient>
          </defs>
          <rect width="64" height="64" rx="14" fill="url(#bg-paulo)" />
          {/* Cabelo curto nas laterais */}
          <path d="M20 26 C20 15, 44 15, 44 26 Z" fill="#271c19" />
          {/* Rosto */}
          <circle cx="32" cy="26" r="10.5" fill="#f5cba7" />
          {/* Barba aparada */}
          <path d="M22.5 28 Q32 40 41.5 28 Q39 36 32 37.5 Q25 36 22.5 28 Z" fill="#271c19" />
          <circle cx="28.5" cy="24.5" r="1.4" fill="#1e293b" />
          <circle cx="35.5" cy="24.5" r="1.4" fill="#1e293b" />
          {/* Túnica pergaminho + manto grená */}
          <path d="M15 62 L21 39 L43 39 L49 62 Z" fill="#fef3c7" />
          <path d="M15 62 L21 39 L34 39 L26 62 Z" fill="#9f1239" />
          <path d="M36 39 L43 39 L49 62 L40 62 Z" fill="#9f1239" />
          {/* Espada do Espírito */}
          <line x1="48" y1="36" x2="48" y2="57" stroke="#fde047" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="43" y1="51" x2="53" y2="51" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case 'davi':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <radialGradient id="bg-davi" cx="50%" cy="40%" r="60%">
              <stop offset="0%" stopColor="#a855f7" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#0f172a" />
            </radialGradient>
          </defs>
          <rect width="64" height="64" rx="14" fill="url(#bg-davi)" />
          {/* Capa real rubra ao fundo */}
          <path d="M13 62 L19 38 L45 38 L51 62 Z" fill="#b91c1c" />
          {/* Cabelos ruivo-castanhos */}
          <path d="M20 26 C19 16, 45 16, 44 26 L45 34 L19 34 Z" fill="#9a3412" />
          {/* Coroa Dourada de Rei */}
          <path d="M21 20 L23 10 L28 15 L32 8 L36 15 L41 10 L43 20 Z" fill="#facc15" stroke="#ca8a04" strokeWidth="1" />
          {/* Rosto */}
          <circle cx="32" cy="27" r="10" fill="#fed7aa" />
          <circle cx="28.5" cy="26" r="1.4" fill="#1e293b" />
          <circle cx="35.5" cy="26" r="1.4" fill="#1e293b" />
          {/* Túnica azul-real com borda dourada */}
          <path d="M18 62 L22 39 L42 39 L46 62 Z" fill="#1d4ed8" />
          <line x1="32" y1="39" x2="32" y2="62" stroke="#facc15" strokeWidth="2.5" />
        </svg>
      );

    case 'jose':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <radialGradient id="bg-jose" cx="50%" cy="40%" r="60%">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#0f172a" />
            </radialGradient>
          </defs>
          <rect width="64" height="64" rx="14" fill="url(#bg-jose)" />
          {/* Cabelo escuro estilo governador */}
          <path d="M20 26 C19 13, 45 13, 44 26 L45 34 L19 34 Z" fill="#1e1b18" />
          {/* Faixa dourada na fronte */}
          <rect x="21" y="18" width="22" height="3.2" rx="1.5" fill="#facc15" />
          {/* Rosto */}
          <circle cx="32" cy="27" r="10" fill="#f5cba7" />
          <circle cx="28.5" cy="26" r="1.4" fill="#1e293b" />
          <circle cx="35.5" cy="26" r="1.4" fill="#1e293b" />
          {/* Túnica Colorida (Listras vibrantes) */}
          <path d="M15 62 L21 39 L43 39 L49 62 Z" fill="#f59e0b" />
          <rect x="21" y="39" width="4.5" height="23" fill="#dc2626" />
          <rect x="25.5" y="39" width="4.5" height="23" fill="#facc15" />
          <rect x="30" y="39" width="4.5" height="23" fill="#06b6d4" />
          <rect x="34.5" y="39" width="4.5" height="23" fill="#7c3aed" />
          <rect x="39" y="39" width="4.5" height="23" fill="#10b981" />
          {/* Colar dourado de Governador */}
          <path d="M23 39 Q32 45 41 39" fill="none" stroke="#fde047" strokeWidth="3.2" />
        </svg>
      );

    case 'moises':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <radialGradient id="bg-moises" cx="50%" cy="40%" r="60%">
              <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#0f172a" />
            </radialGradient>
          </defs>
          <rect width="64" height="64" rx="14" fill="url(#bg-moises)" />
          {/* Cabelos brancos longos */}
          <path d="M18 26 C17 12, 47 12, 46 26 L48 40 L16 40 Z" fill="#e2e8f0" />
          {/* Rosto */}
          <circle cx="32" cy="26" r="10" fill="#f5cba7" />
          {/* Longa barba branca */}
          <path d="M22 28 Q32 46 42 28 Q40 41 32 44 Q24 41 22 28 Z" fill="#f8fafc" />
          <circle cx="28.5" cy="24.5" r="1.4" fill="#1e293b" />
          <circle cx="35.5" cy="24.5" r="1.4" fill="#1e293b" />
          {/* Manto do deserto */}
          <path d="M15 62 L21 40 L43 40 L49 62 Z" fill="#d6d3d1" />
          <path d="M15 62 L21 40 L31 40 L25 62 Z" fill="#b45309" />
          {/* Cajado luminoso */}
          <line x1="51" y1="18" x2="51" y2="60" stroke="#78350f" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="51" cy="17" r="4" fill="#67e8f9" opacity="0.9" />
        </svg>
      );

    case 'abraao':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <radialGradient id="bg-abraao" cx="50%" cy="40%" r="60%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#1e1b4b" />
            </radialGradient>
          </defs>
          <rect width="64" height="64" rx="14" fill="url(#bg-abraao)" />
          {/* Estrelas da Promessa */}
          <circle cx="13" cy="13" r="1.8" fill="#fde047" />
          <circle cx="52" cy="12" r="2.2" fill="#fde047" />
          <circle cx="54" cy="23" r="1.4" fill="#fef08a" />
          {/* Turbante patriarcal (Keffiyeh) */}
          <path d="M18 36 L19 20 C20 11, 44 11, 45 20 L46 36 Z" fill="#fef3c7" />
          <path d="M19 20 Q32 23 45 20" fill="none" stroke="#d97706" strokeWidth="3" />
          {/* Rosto */}
          <circle cx="32" cy="28" r="9.5" fill="#f0c194" />
          {/* Barba grisalha */}
          <path d="M23 30 Q32 45 41 30 Q39 41 32 43 Q25 41 23 30 Z" fill="#cbd5e1" />
          <circle cx="28.5" cy="26.5" r="1.4" fill="#1e293b" />
          <circle cx="35.5" cy="26.5" r="1.4" fill="#1e293b" />
          {/* Manto patriarcal índigo e areia */}
          <path d="M15 62 L21 40 L43 40 L49 62 Z" fill="#312e81" />
          <path d="M23 40 L41 62 L35 62 L19 43 Z" fill="#f59e0b" />
        </svg>
      );
  }
};

// ============================================================================
// RENDERIZAÇÃO 2D NO CANVAS HORIZONTAL PARA TODOS OS 8 PERSONAGENS BÍBLICOS
// ============================================================================
export interface CanvasPlayerState {
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  spinning: boolean;
  crouching: boolean;
  invulnerableTimer: number;
  shield: boolean;
  animFrame: number;
}

export function drawHeroOnCanvas(
  ctx: CanvasRenderingContext2D,
  hero: BiblicalHero,
  p: CanvasPlayerState,
  px: number,
  py: number,
  timeFrames: number
) {
  ctx.save();
  if (p.invulnerableTimer > 0 && Math.floor(p.invulnerableTimer / 4) % 2 === 0) {
    ctx.globalAlpha = 0.45;
  }

  // Escudo da Fé ativo
  if (p.shield) {
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.88)';
    ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(px + p.w / 2, py + p.h / 2, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Modo Salto Giratório / Spin Dash Temático por Personagem
  if (p.spinning) {
    const cx = px + p.w / 2;
    const cy = py + p.h / 2 + 4;
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 30);
    grad.addColorStop(0, hero.auraInner);
    grad.addColorStop(0.55, hero.auraMid);
    grad.addColorStop(1, hero.auraOuter);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(cx, cy);
    ctx.rotate(timeFrames * 0.45 * p.facing);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3.5;

    if (hero.id === 'davi' || hero.id === 'abraao') {
      // Estrela radiante giratória
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const r = i % 2 === 0 ? 17 : 7;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.stroke();
    } else if (hero.id === 'moises') {
      // Ondas do Mar Vermelho girando
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 1.3);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 14, Math.PI, Math.PI * 2.3);
      ctx.stroke();
    } else if (hero.id === 'jose') {
      // Raios multicoloridos da túnica
      const colors = ['#ef4444', '#facc15', '#06b6d4', '#a855f7', '#10b981'];
      colors.forEach((col, i) => {
        const a = (i * Math.PI * 2) / colors.length;
        ctx.strokeStyle = col;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 18, Math.sin(a) * 18);
        ctx.stroke();
      });
    } else {
      // Cruz / Espada de Luz giratória
      ctx.beginPath();
      ctx.moveTo(-16, 0);
      ctx.lineTo(16, 0);
      ctx.moveTo(0, -16);
      ctx.lineTo(0, 16);
      ctx.stroke();
    }

    ctx.restore();
    return;
  }

  // Avatar em pé / correndo / agachado
  const cx = px + p.w / 2;
  const crouchOffset = p.crouching ? 12 : 0;
  const hairFlow = -p.facing * Math.min(12, Math.abs(p.vx) * 1.1);
  const stride = Math.abs(p.vx) > 0.3 ? Math.sin(p.animFrame * 2.2) * 11 : 0;

  // Capa ou aura traseira específica (Davi / Paulo / Abraão)
  if (hero.id === 'davi') {
    // Capa real vermelha esvoaçante
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.moveTo(cx - p.facing * 6, py + 22 + crouchOffset);
    ctx.lineTo(cx - p.facing * (20 + Math.abs(p.vx) * 1.1), py + 44);
    ctx.lineTo(cx - p.facing * 4, py + 47);
    ctx.closePath();
    ctx.fill();
  } else if (hero.id === 'abraao') {
    // Estrelinhas brilhando em volta do Pai da Fé
    const starPulse = Math.sin(timeFrames * 0.12) * 3;
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(cx - p.facing * 18, py + 4 + starPulse, 2.5, 0, Math.PI * 2);
    ctx.arc(cx + p.facing * 16, py - 2 - starPulse, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pés com sandálias em movimento de corrida estilo Sonic
  ctx.fillStyle = hero.id === 'davi' || hero.id === 'jose' ? '#b45309' : '#92400e';
  ctx.beginPath();
  ctx.ellipse(cx + stride, py + 52, 8, 4.5, 0, 0, Math.PI * 2);
  ctx.ellipse(cx - stride, py + 52, 8, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Túnica principal por personagem
  const drawTunicShape = (color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx - 11, py + 21 + crouchOffset);
    ctx.lineTo(cx + 11, py + 21 + crouchOffset);
    ctx.lineTo(cx + 16, py + 48);
    ctx.lineTo(cx - 16, py + 48);
    ctx.closePath();
    ctx.fill();
  };

  if (hero.id === 'jesus') {
    drawTunicShape('#f8fafc');
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx - 8 * p.facing, py + 22 + crouchOffset);
    ctx.lineTo(cx + 10 * p.facing, py + 44);
    ctx.stroke();
  } else if (hero.id === 'joao') {
    drawTunicShape('#0284c7');
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(cx - 8 * p.facing, py + 22 + crouchOffset);
    ctx.lineTo(cx + 10 * p.facing, py + 44);
    ctx.stroke();
    // Pergaminho luminoso na mão
    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 1.5;
    ctx.fillRect(cx + p.facing * 9, py + 26 + crouchOffset, 8, 11);
    ctx.strokeRect(cx + p.facing * 9, py + 26 + crouchOffset, 8, 11);
  } else if (hero.id === 'pedro') {
    drawTunicShape('#0f766e');
    // Manto ocre de pescador
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx - 9 * p.facing, py + 22 + crouchOffset);
    ctx.lineTo(cx + 8 * p.facing, py + 44);
    ctx.stroke();
    // Chave dourada do Reino no cinto
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx + p.facing * 10, py + 34 + crouchOffset, 3.5, 0, Math.PI * 2);
    ctx.moveTo(cx + p.facing * 10, py + 37.5 + crouchOffset);
    ctx.lineTo(cx + p.facing * 10, py + 44 + crouchOffset);
    ctx.stroke();
  } else if (hero.id === 'paulo') {
    drawTunicShape('#fef3c7');
    // Manto grená apostólico
    ctx.fillStyle = '#9f1239';
    ctx.beginPath();
    ctx.moveTo(cx - 11, py + 21 + crouchOffset);
    ctx.lineTo(cx + 2, py + 21 + crouchOffset);
    ctx.lineTo(cx - 1, py + 48);
    ctx.lineTo(cx - 16, py + 48);
    ctx.closePath();
    ctx.fill();
    // Espada do Espírito brilhando à frente
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(cx + p.facing * 10, py + 36 + crouchOffset);
    ctx.lineTo(cx + p.facing * 23, py + 17 + crouchOffset);
    ctx.stroke();
    ctx.shadowBlur = 0;
  } else if (hero.id === 'davi') {
    drawTunicShape('#1d4ed8');
    // Faixa dourada real
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, py + 21 + crouchOffset);
    ctx.lineTo(cx, py + 48);
    ctx.stroke();
    // Funda / brilho dourado na mão
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx + p.facing * 12, py + 31 + crouchOffset, 4, 0, Math.PI * 1.5);
    ctx.stroke();
  } else if (hero.id === 'jose') {
    // Túnica de Várias Cores (icônica!)
    drawTunicShape('#f59e0b');
    const stripeColors = ['#dc2626', '#facc15', '#06b6d4', '#7c3aed', '#10b981'];
    stripeColors.forEach((col, idx) => {
      ctx.fillStyle = col;
      ctx.fillRect(cx - 12 + idx * 5, py + 23 + crouchOffset, 4.5, 24 - crouchOffset * 0.3);
    });
    // Colar dourado de Governador do Egito
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(cx, py + 21 + crouchOffset, 9, 0.15, Math.PI - 0.15);
    ctx.stroke();
  } else if (hero.id === 'moises') {
    drawTunicShape('#e7e5e4');
    // Manto bronze do deserto
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(cx - 9 * p.facing, py + 22 + crouchOffset);
    ctx.lineTo(cx + 8 * p.facing, py + 46);
    ctx.stroke();
    // Cajado de Moisés com ponta luminosa turquesa
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(cx + p.facing * 14, py + 4 + crouchOffset);
    ctx.lineTo(cx + p.facing * 11, py + 50);
    ctx.stroke();
    ctx.fillStyle = '#67e8f9';
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(cx + p.facing * 14, py + 4 + crouchOffset, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  } else if (hero.id === 'abraao') {
    drawTunicShape('#312e81');
    // Faixa dourada patriarcal
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(cx - 8 * p.facing, py + 22 + crouchOffset);
    ctx.lineTo(cx + 10 * p.facing, py + 45);
    ctx.stroke();
  }

  // Cabeça, cabelos, barba e adereços bíblicos
  if (hero.id === 'jesus') {
    // Auréola Dourada Luminosa
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3.5;
    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.ellipse(cx, py - 4 + crouchOffset, 15, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#5c2d16';
    ctx.beginPath();
    ctx.arc(cx - p.facing * 3 + hairFlow * 0.4, py + 12 + crouchOffset, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.arc(cx + p.facing * 2, py + 11 + crouchOffset, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#5c2d16';
    ctx.beginPath();
    ctx.arc(cx + p.facing * 3, py + 15 + crouchOffset, 8, 0.1, Math.PI - 0.1);
    ctx.fill();
  } else if (hero.id === 'joao') {
    // Cabelo castanho ondulado sem barba pesada (jovem discípulo)
    ctx.fillStyle = '#6b3a1e';
    ctx.beginPath();
    ctx.arc(cx - p.facing * 2 + hairFlow * 0.35, py + 11 + crouchOffset, 11.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fde0bd';
    ctx.beginPath();
    ctx.arc(cx + p.facing * 2, py + 11 + crouchOffset, 9.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (hero.id === 'pedro') {
    ctx.fillStyle = '#3b2314';
    ctx.beginPath();
    ctx.arc(cx - p.facing * 2, py + 10 + crouchOffset, 11.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f6c499';
    ctx.beginPath();
    ctx.arc(cx + p.facing * 2, py + 11 + crouchOffset, 10, 0, Math.PI * 2);
    ctx.fill();

    // Barba robusta de pescador
    ctx.fillStyle = '#3b2314';
    ctx.beginPath();
    ctx.arc(cx + p.facing * 3, py + 15 + crouchOffset, 8.8, 0.05, Math.PI - 0.05);
    ctx.fill();
  } else if (hero.id === 'paulo') {
    ctx.fillStyle = '#271c19';
    ctx.beginPath();
    ctx.arc(cx - p.facing * 2, py + 10 + crouchOffset, 10.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f5cba7';
    ctx.beginPath();
    ctx.arc(cx + p.facing * 2, py + 11 + crouchOffset, 9.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#271c19';
    ctx.beginPath();
    ctx.arc(cx + p.facing * 3, py + 15 + crouchOffset, 8, 0.1, Math.PI - 0.1);
    ctx.fill();
  } else if (hero.id === 'davi') {
    // Cabelos ruivo-castanhos
    ctx.fillStyle = '#9a3412';
    ctx.beginPath();
    ctx.arc(cx - p.facing * 2 + hairFlow * 0.3, py + 11 + crouchOffset, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.arc(cx + p.facing * 2, py + 11 + crouchOffset, 9.8, 0, Math.PI * 2);
    ctx.fill();

    // Coroa Real Dourada
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - 9, py + 3 + crouchOffset);
    ctx.lineTo(cx - 8, py - 6 + crouchOffset);
    ctx.lineTo(cx - 3, py - 1 + crouchOffset);
    ctx.lineTo(cx, py - 8 + crouchOffset);
    ctx.lineTo(cx + 3, py - 1 + crouchOffset);
    ctx.lineTo(cx + 8, py - 6 + crouchOffset);
    ctx.lineTo(cx + 9, py + 3 + crouchOffset);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hero.id === 'jose') {
    ctx.fillStyle = '#1e1b18';
    ctx.beginPath();
    ctx.arc(cx - p.facing * 2, py + 10 + crouchOffset, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f5cba7';
    ctx.beginPath();
    ctx.arc(cx + p.facing * 2, py + 11 + crouchOffset, 9.8, 0, Math.PI * 2);
    ctx.fill();

    // Tiara dourada de Governador
    ctx.fillStyle = '#facc15';
    ctx.fillRect(cx - 8, py + 3 + crouchOffset, 18, 3);
  } else if (hero.id === 'moises') {
    // Longos cabelos brancos
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(cx - p.facing * 3 + hairFlow * 0.45, py + 12 + crouchOffset, 12.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f5cba7';
    ctx.beginPath();
    ctx.arc(cx + p.facing * 2, py + 11 + crouchOffset, 9.8, 0, Math.PI * 2);
    ctx.fill();

    // Longa barba branca venerável
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(cx - 4 + p.facing * 2, py + 15 + crouchOffset);
    ctx.lineTo(cx + 9 + p.facing * 2, py + 15 + crouchOffset);
    ctx.lineTo(cx + p.facing * 4, py + 29 + crouchOffset);
    ctx.closePath();
    ctx.fill();
  } else if (hero.id === 'abraao') {
    // Turbante patriarcal com véu esvoaçante
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(cx - p.facing * 2 + hairFlow * 0.35, py + 11 + crouchOffset, 12.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f0c194';
    ctx.beginPath();
    ctx.arc(cx + p.facing * 2, py + 12 + crouchOffset, 9.5, 0, Math.PI * 2);
    ctx.fill();

    // Cordão dourado no turbante
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 10, py + 5 + crouchOffset);
    ctx.lineTo(cx + 11, py + 5 + crouchOffset);
    ctx.stroke();

    // Barba grisalha patriarcal
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(cx - 4 + p.facing * 2, py + 16 + crouchOffset);
    ctx.lineTo(cx + 8 + p.facing * 2, py + 16 + crouchOffset);
    ctx.lineTo(cx + p.facing * 4, py + 27 + crouchOffset);
    ctx.closePath();
    ctx.fill();
  }

  // Olho expressivo voltado para a direção do movimento
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(cx + p.facing * 6, py + 8 + crouchOffset, 2.5, 3.5);

  ctx.restore();
}
