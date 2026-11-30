import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Play, Pause, RotateCcw, Volume2, VolumeX, Trophy, Heart, Users,
  Zap, Shield, Sparkles, Maximize2, Minimize2, Smartphone, ArrowLeft,
  ArrowRight, ArrowDown, ArrowUp, Flame, Crown, CheckCircle2, Check,
  BookOpen, MapPin, ChevronRight, Film
} from 'lucide-react';
import {
  BIBLICAL_HEROES,
  HeroId,
  HeroPortraitSvg,
  drawHeroOnCanvas,
  getHeroById
} from './sonicHeroes';
import {
  CAMPAIGN_ZONES,
  HERO_ENDINGS,
  HERO_CHAPTER_QUOTES
} from './game/sonicCampaignData';
import {
  drawBiblicalBiomeBackground,
  drawBiomePlatform
} from './game/sonicBiomesRenderer';
import { HeroPersonalEndingCutscene } from './game/HeroPersonalEndingCutscene';

interface SonicCristaoGameProps {
  onGameOver: (score: number) => void;
  highScore: number;
}

// ============================================================================
// SINTETIZADOR DE ÁUDIO 16-BIT (ESTILO MEGA DRIVE / SONIC 2)
// ============================================================================
class RetroSoundEngine {
  private ctx: AudioContext | null = null;
  public muted: boolean = false;

  private getCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playJump() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    const now = ctx.currentTime;
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.16);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  playRescueSoul() {
    // Timbre cristalino inspirado no som de anel do Sonic 2
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [987.77, 1318.51]; // B5 -> E6
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.055);
      gain.gain.setValueAtTime(0.16, now + idx * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.19);
    });
  }

  playSpinDashCharge(chargeLevel: number) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    const baseFreq = 220 + chargeLevel * 65;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.6, now + 0.12);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  playSpinDashRelease() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(720, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.25);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  playSpring() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.22);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  playBossHit() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.setValueAtTime(95, now + 0.06);
    osc.frequency.setValueAtTime(210, now + 0.12);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  playHurt() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.linearRampToValueAtTime(120, now + 0.35);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.36);
  }

  playVictory() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const melody = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    melody.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.11);
      gain.gain.setValueAtTime(0.16, now + i * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.11 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.11);
      osc.stop(now + i * 0.11 + 0.23);
    });
  }

  playHeavenlyHymn() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Arpejo celestial de Harpa e Glória (C4, E4, G4, B4, C5, D5, E5, G5, C6)
    const notes = [261.63, 329.63, 392.00, 493.88, 523.25, 587.33, 659.25, 783.99, 1046.50];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.14, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 1.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 1.15);
    });
  }
}

const soundFX = new RetroSoundEngine();

// ============================================================================
// CAMPANHA BÍBLICA COMPLETA (6 CAPÍTULOS COM BIOMAS E CHEFES DISTINTOS)
// ============================================================================
const ZONES = CAMPAIGN_ZONES;

// ============================================================================
// TIPOS DE ENTIDADES DO JOGO
// ============================================================================
interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
  type: 'ground' | 'floating' | 'moving' | 'loop_ramp' | 'bridge';
  baseX?: number;
  baseY?: number;
  moveAxis?: 'x' | 'y';
  moveRange?: number;
  moveSpeed?: number;
  prevX?: number;
  prevY?: number;
}

interface SoulPerson {
  id: number;
  x: number;
  y: number;
  baseY: number;
  rescued: boolean;
  scattered?: boolean;
  vx?: number;
  vy?: number;
  shirtColor: string;
  label: string;
}

interface SpringPad {
  x: number;
  y: number;
  power: number;
  compressed: number;
}

interface SpeedPad {
  x: number;
  y: number;
  w: number;
}

interface BlessingBox {
  id: number;
  x: number;
  y: number;
  type: 'shield' | 'souls10' | 'speed' | 'life';
  broken: boolean;
}

interface ShadowMinion {
  id: number;
  x: number;
  y: number;
  minX: number;
  maxX: number;
  vx: number;
  alive: boolean;
}

interface CheckpointPost {
  x: number;
  y: number;
  activated: boolean;
}

interface DemonProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  text?: string;
}

export default function SonicCristaoGame({ onGameOver, highScore }: SonicCristaoGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [gameState, setGameState] = useState<'menu' | 'story_intro' | 'playing' | 'paused' | 'zone_clear' | 'gameover' | 'hero_ending' | 'victory'>('menu');
  const [selectedHeroId, setSelectedHeroId] = useState<HeroId>('jesus');
  const selectedHeroRef = useRef<HeroId>('jesus');
  const [currentZoneIdx, setCurrentZoneIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [rescuedSouls, setRescuedSouls] = useState(0);
  const [totalRescuedAllZones, setTotalRescuedAllZones] = useState(0);
  const [lives, setLives] = useState(3);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [stageProgress, setStageProgress] = useState(0);
  const [comboUI, setComboUI] = useState(0);
  const [muted, setMuted] = useState(false);
  const [isLandscapeFullscreen, setIsLandscapeFullscreen] = useState(false);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [bossActiveUI, setBossActiveUI] = useState(false);
  const [bossHpUI, setBossHpUI] = useState({ current: 6, max: 6, name: '', phase: 1 });

  const selectHero = (id: HeroId) => {
    setSelectedHeroId(id);
    selectedHeroRef.current = id;
  };

  const selectedHero = getHeroById(selectedHeroId);

  // Detectar se o dispositivo está na vertical para exibir modo horizontal forçado ou aviso
  useEffect(() => {
    const checkOrientation = () => {
      const portrait = window.innerHeight > window.innerWidth && window.innerWidth < 900;
      setIsPortraitMobile(portrait);
    };
    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    return () => window.removeEventListener('resize', checkOrientation);
  }, []);

  const toggleAudio = () => {
    soundFX.muted = !muted;
    setMuted(!muted);
  };

  const enterHorizontalFullscreen = async () => {
    try {
      if (containerRef.current && containerRef.current.requestFullscreen) {
        await containerRef.current.requestFullscreen();
      }
      const scr = window.screen as Screen & { orientation?: { lock?: (o: string) => Promise<void> } };
      if (scr.orientation && scr.orientation.lock) {
        await scr.orientation.lock('landscape').catch(() => {});
      }
      setIsLandscapeFullscreen(true);
    } catch {
      setIsLandscapeFullscreen(!isLandscapeFullscreen);
    }
  };

  // ============================================================================
  // ESTADO MUTÁVEL DO MOTOR DE JOGO (60 FPS)
  // ============================================================================
  const keysRef = useRef<{ left: boolean; right: boolean; up: boolean; down: boolean; jump: boolean; dash: boolean }>({
    left: false,
    right: false,
    up: false,
    down: false,
    jump: false,
    dash: false
  });

  const engineRef = useRef<{
    player: {
      x: number;
      y: number;
      vx: number;
      vy: number;
      w: number;
      h: number;
      grounded: boolean;
      facing: 1 | -1;
      spinning: boolean;
      crouching: boolean;
      spinDashCharge: number;
      invulnerableTimer: number;
      shield: boolean;
      speedBoostTimer: number;
      animFrame: number;
      checkpointX: number;
      checkpointY: number;
    };
    cameraX: number;
    soulsCount: number;
    totalSoulsCount: number;
    scoreCount: number;
    livesCount: number;
    comboCount: number;
    comboTimer: number;
    timeFrames: number;
    titleCardTimer: number;
    platforms: Platform[];
    souls: SoulPerson[];
    springs: SpringPad[];
    speedPads: SpeedPad[];
    boxes: BlessingBox[];
    minions: ShadowMinion[];
    checkpoints: CheckpointPost[];
    particles: Particle[];
    boss: {
      active: boolean;
      defeated: boolean;
      x: number;
      y: number;
      vx: number;
      vy: number;
      hp: number;
      maxHp: number;
      hitFlash: number;
      attackTimer: number;
      phase: number;
      projectiles: DemonProjectile[];
    };
  }>({
    player: {
      x: 160,
      y: 420,
      vx: 0,
      vy: 0,
      w: 42,
      h: 56,
      grounded: false,
      facing: 1,
      spinning: false,
      crouching: false,
      spinDashCharge: 0,
      invulnerableTimer: 0,
      shield: false,
      speedBoostTimer: 0,
      animFrame: 0,
      checkpointX: 160,
      checkpointY: 420
    },
    cameraX: 0,
    soulsCount: 0,
    totalSoulsCount: 0,
    scoreCount: 0,
    livesCount: 3,
    comboCount: 0,
    comboTimer: 0,
    timeFrames: 0,
    titleCardTimer: 150,
    platforms: [],
    souls: [],
    springs: [],
    speedPads: [],
    boxes: [],
    minions: [],
    checkpoints: [],
    particles: [],
    boss: {
      active: false,
      defeated: false,
      x: 6000,
      y: 260,
      vx: 3,
      vy: 0,
      hp: 6,
      maxHp: 6,
      hitFlash: 0,
      attackTimer: 0,
      phase: 1,
      projectiles: []
    }
  });

  // ============================================================================
  // GERADOR PROCEDURAL DE FASES NO ESTILO SONIC 2 (MULTI-CAMADAS, LOOPS, MOLAS)
  // ============================================================================
  const buildZoneLevel = useCallback((zoneIndex: number, resetScoreAndLives: boolean) => {
    const zone = ZONES[zoneIndex];
    const st = engineRef.current;
    const hero = getHeroById(selectedHeroRef.current);

    if (resetScoreAndLives) {
      st.scoreCount = 0;
      st.livesCount = hero.perks.startingLives;
      st.totalSoulsCount = 0;
      setScore(0);
      setLives(hero.perks.startingLives);
      setTotalRescuedAllZones(0);
    }

    st.soulsCount = 0;
    st.comboCount = 0;
    st.comboTimer = 0;
    setRescuedSouls(0);
    setComboUI(0);
    setStageProgress(0);
    st.timeFrames = 0;
    setElapsedSeconds(0);
    st.titleCardTimer = 140;
    st.cameraX = 0;
    st.particles = [];

    st.player = {
      x: 160,
      y: 420,
      vx: 0,
      vy: 0,
      w: 42,
      h: 56,
      grounded: false,
      facing: 1,
      spinning: false,
      crouching: false,
      spinDashCharge: 0,
      invulnerableTimer: 0,
      shield: resetScoreAndLives ? hero.perks.startingShield : (st.player.shield || hero.perks.startingShield),
      speedBoostTimer: 0,
      animFrame: 0,
      checkpointX: 160,
      checkpointY: 420
    };

    const platforms: Platform[] = [];
    const souls: SoulPerson[] = [];
    const springs: SpringPad[] = [];
    const speedPads: SpeedPad[] = [];
    const boxes: BlessingBox[] = [];
    const minions: ShadowMinion[] = [];
    const checkpoints: CheckpointPost[] = [];

    const shirtPalette = ['#38bdf8', '#f472b6', '#a78bfa', '#34d399', '#fbbf24', '#fb7185'];
    const soulLabels = ['Jovem', 'Família', 'Obreiro', 'Criança', 'Viajante', 'Pescador'];
    let soulId = 1;
    let boxId = 1;
    let minionId = 1;

    // Construção de segmentos da fase até a arena do chefe
    let cursorX = 0;
    const bossArenaStart = zone.length - 1150;

    // Plataforma inicial segura
    platforms.push({ x: 0, y: 540, w: 950, h: 220, type: 'ground' });
    speedPads.push({ x: 520, y: 532, w: 90 });

    // Fileira inicial de pessoas para resgatar (como as argolas iniciais de Emerald Hill)
    for (let i = 0; i < 6; i++) {
      souls.push({
        id: soulId++,
        x: 300 + i * 65,
        y: 485,
        baseY: 485,
        rescued: false,
        shirtColor: shirtPalette[i % shirtPalette.length],
        label: soulLabels[i % soulLabels.length]
      });
    }

    cursorX = 950;
    let segIdx = 0;

    while (cursorX < bossArenaStart) {
      const segW = 680 + (segIdx % 3) * 160;
      const gap = segIdx % 4 === 2 ? 130 : 0; // Fosso ocasional com ponte ou mola
      cursorX += gap;

      const groundY = 540 - ((segIdx % 3 === 1) ? 40 : 0);
      platforms.push({ x: cursorX, y: groundY, w: segW, h: 260, type: 'ground' });

      const midY = groundY - 135;
      const highY = groundY - 265;

      // Plataformas móveis temáticas nos capítulos avançados (Mar Vermelho, Jerusalém, Babilônia, Galileia, Patmos)
      if (zone.hasMovingPlatforms && segIdx % 2 === 1) {
        const isVertical = segIdx % 4 === 3;
        platforms.push({
          x: cursorX + 120,
          y: midY,
          w: 220,
          h: 26,
          type: 'moving',
          baseX: cursorX + 120,
          baseY: midY,
          moveAxis: isVertical ? 'y' : 'x',
          moveRange: isVertical ? 65 : 95,
          moveSpeed: 0.032 + zoneIndex * 0.004,
          prevX: cursorX + 120,
          prevY: midY
        });
      } else {
        platforms.push({
          x: cursorX + 90,
          y: midY,
          w: 260,
          h: 26,
          type: 'floating'
        });
      }

      if (segIdx % 2 === 0) {
        platforms.push({
          x: cursorX + 260,
          y: highY,
          w: 310,
          h: 26,
          type: 'floating'
        });

        // Arco de pessoas no topo (recompensa por explorar rota alta)
        for (let k = 0; k < 5; k++) {
          const arcOffset = Math.sin((k / 4) * Math.PI) * 45;
          souls.push({
            id: soulId++,
            x: cursorX + 295 + k * 52,
            y: highY - 52 - arcOffset,
            baseY: highY - 52 - arcOffset,
            rescued: false,
            shirtColor: shirtPalette[(soulId + k) % shirtPalette.length],
            label: soulLabels[(soulId + k) % soulLabels.length]
          });
        }
      }

      // Pessoas na rota principal
      for (let k = 0; k < 4; k++) {
        souls.push({
          id: soulId++,
          x: cursorX + 120 + k * 68,
          y: groundY - 52,
          baseY: groundY - 52,
          rescued: false,
          shirtColor: shirtPalette[(soulId + k) % shirtPalette.length],
          label: soulLabels[(soulId + k) % soulLabels.length]
        });
      }

      // Mola estilo Sonic (vermelha/amarela) para impulsionar à rota superior
      springs.push({
        x: cursorX + 55,
        y: groundY - 24,
        power: -18.5,
        compressed: 0
      });

      // Tapete de velocidade (Boost Pad)
      if (segIdx % 2 === 1) {
        speedPads.push({
          x: cursorX + segW - 220,
          y: groundY - 8,
          w: 95
        });
      }

      // Monitor de Bênção (Escudo da Fé, +10 Almas, Velocidade Celestial)
      const boxTypes: Array<'shield' | 'souls10' | 'speed' | 'life'> = ['shield', 'souls10', 'speed', 'life'];
      boxes.push({
        id: boxId++,
        x: cursorX + 195,
        y: midY - 44,
        type: boxTypes[segIdx % boxTypes.length],
        broken: false
      });

      // Inimigo menor de patrulha (Sombra da Dúvida)
      minions.push({
        id: minionId++,
        x: cursorX + 360,
        y: groundY - 40,
        minX: cursorX + 220,
        maxX: cursorX + segW - 80,
        vx: 2.2 + zoneIndex * 0.4,
        alive: true
      });

      // Poste de Checkpoint a cada 2 segmentos
      if (segIdx === 2 || segIdx === 4) {
        checkpoints.push({
          x: cursorX + segW - 90,
          y: groundY - 64,
          activated: false
        });
      }

      cursorX += segW;
      segIdx++;
    }

    // Arena Final do Chefe Demônio (Plana e ampla com 2 plataformas laterais de apoio)
    platforms.push({
      x: bossArenaStart,
      y: 540,
      w: 1350,
      h: 220,
      type: 'ground'
    });
    platforms.push({
      x: bossArenaStart + 180,
      y: 395,
      w: 190,
      h: 24,
      type: 'floating'
    });
    platforms.push({
      x: bossArenaStart + 760,
      y: 395,
      w: 190,
      h: 24,
      type: 'floating'
    });

    // Pessoas cativas na entrada da arena do chefe
    for (let i = 0; i < 5; i++) {
      souls.push({
        id: soulId++,
        x: bossArenaStart + 60 + i * 55,
        y: 485,
        baseY: 485,
        rescued: false,
        shirtColor: shirtPalette[i % shirtPalette.length],
        label: soulLabels[i % soulLabels.length]
      });
    }

    st.platforms = platforms;
    st.souls = souls;
    st.springs = springs;
    st.speedPads = speedPads;
    st.boxes = boxes;
    st.minions = minions;
    st.checkpoints = checkpoints;

    st.boss = {
      active: false,
      defeated: false,
      x: bossArenaStart + 680,
      y: 250,
      vx: 3.4 + zoneIndex * 0.7,
      vy: 0,
      hp: zone.bossMaxHp,
      maxHp: zone.bossMaxHp,
      hitFlash: 0,
      attackTimer: 90,
      phase: 1,
      projectiles: []
    };

    setBossActiveUI(false);
    setBossHpUI({ current: zone.bossMaxHp, max: zone.bossMaxHp, name: zone.bossName, phase: 1 });
  }, []);

  // ============================================================================
  // CONTROLES DE TECLADO
  // ============================================================================
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameState === 'story_intro' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        setGameState('playing');
        return;
      }
      if (gameState !== 'playing') return;
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') keysRef.current.left = true;
      if (k === 'arrowright' || k === 'd') keysRef.current.right = true;
      if (k === 'arrowdown' || k === 's') keysRef.current.down = true;
      if (k === 'arrowup' || k === 'w' || k === ' ') {
        e.preventDefault();
        keysRef.current.jump = true;
      }
      if (k === 'shift' || k === 'x' || k === 'k') {
        e.preventDefault();
        keysRef.current.dash = true;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') keysRef.current.left = false;
      if (k === 'arrowright' || k === 'd') keysRef.current.right = false;
      if (k === 'arrowdown' || k === 's') keysRef.current.down = false;
      if (k === 'arrowup' || k === 'w' || k === ' ') keysRef.current.jump = false;
      if (k === 'shift' || k === 'x' || k === 'k') keysRef.current.dash = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [gameState]);

  // ============================================================================
  // AÇÃO DIRETA DE SPIN DASH (INVESTIDA DE LUZ) E PULO
  // ============================================================================
  const triggerSpinDashAction = () => {
    const st = engineRef.current;
    const p = st.player;
    const hero = getHeroById(selectedHeroRef.current);
    if (p.grounded) {
      p.crouching = true;
      p.spinDashCharge = Math.min(10, p.spinDashCharge + 3.5);
      soundFX.playSpinDashCharge(p.spinDashCharge);
      // Soltar imediatamente um impulso supersônico se já carregou
      const boostSpeed = 13.5 + hero.perks.dashBonus + p.spinDashCharge * 0.65;
      p.vx = p.facing * boostSpeed;
      p.spinning = true;
      p.crouching = false;
      p.spinDashCharge = 0;
      soundFX.playSpinDashRelease();
      for (let i = 0; i < 12; i++) {
        st.particles.push({
          x: p.x + p.w / 2,
          y: p.y + p.h - 8,
          vx: -p.facing * (2 + Math.random() * 6),
          vy: -Math.random() * 4,
          life: 24,
          maxLife: 24,
          color: hero.trailColor,
          size: 5
        });
      }
      st.particles.push({
        x: p.x + p.w / 2,
        y: p.y - 8,
        vx: 0,
        vy: -1.3,
        life: 36,
        maxLife: 36,
        color: hero.trailColor,
        size: 13,
        text: hero.dashCallout
      });
    } else {
      // Air Dash de Luz no ar
      p.vx = p.facing * (12 + hero.perks.dashBonus * 0.7);
      p.spinning = true;
      soundFX.playSpinDashRelease();
    }
  };

  // ============================================================================
  // LOOP PRINCIPAL 60 FPS (FÍSICA SONIC 2 + RENDERIZAÇÃO CANVAS HORIZONTAL 1280x720)
  // ============================================================================
  useEffect(() => {
    if (gameState !== 'playing') return;

    let animId: number;
    const W = 1280;
    const H = 720;

    const spawnParticles = (x: number, y: number, color: string, count = 10, text?: string) => {
      const st = engineRef.current;
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.5;
        const spd = 2 + Math.random() * 5;
        st.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 1.5,
          life: 32,
          maxLife: 32,
          color,
          size: 4 + Math.random() * 3
        });
      }
      if (text) {
        st.particles.push({
          x,
          y: y - 16,
          vx: 0,
          vy: -1.4,
          life: 45,
          maxLife: 45,
          color: '#fef08a',
          size: 14,
          text
        });
      }
    };

    const damagePlayer = () => {
      const st = engineRef.current;
      const p = st.player;
      const hero = getHeroById(selectedHeroRef.current);
      if (p.invulnerableTimer > 0) return;

      // Se tiver Escudo da Fé, perde apenas o escudo
      if (p.shield) {
        p.shield = false;
        p.invulnerableTimer = 95 + hero.perks.extraInvulnFrames;
        p.vy = -8;
        p.vx = -p.facing * 6;
        soundFX.playHurt();
        spawnParticles(p.x + p.w / 2, p.y + p.h / 2, '#38bdf8', 18, 'ESCUDO DA FÉ PROTEGEU!');
        return;
      }

      // Se tiver Pessoas Resgatadas (> 0), espalha algumas como as argolas do Sonic
      if (st.soulsCount > 0) {
        const lostCount = Math.min(st.soulsCount, hero.perks.maxLostSouls);
        st.soulsCount = Math.max(0, st.soulsCount - lostCount);
        setRescuedSouls(st.soulsCount);
        p.invulnerableTimer = 110 + hero.perks.extraInvulnFrames;
        p.vy = -9.5;
        p.vx = -p.facing * 7;
        p.spinning = false;
        soundFX.playHurt();

        const shirtColors = ['#38bdf8', '#f472b6', '#fbbf24', '#34d399'];
        for (let i = 0; i < lostCount; i++) {
          const angle = Math.PI * 0.2 + (i / Math.max(1, lostCount - 1)) * Math.PI * 0.6;
          st.souls.push({
            id: Date.now() + i,
            x: p.x + p.w / 2,
            y: p.y,
            baseY: p.y,
            rescued: false,
            scattered: true,
            vx: Math.cos(angle) * (i % 2 === 0 ? 5.5 : -5.5),
            vy: -Math.sin(angle) * 9 - 2,
            shirtColor: shirtColors[i % shirtColors.length],
            label: 'Resgatar!'
          });
        }
        spawnParticles(p.x + p.w / 2, p.y + p.h / 2, '#f87171', 14, 'RECUPERE AS ALMAS!');
        return;
      }

      // Sem escudo e sem almas acumuladas: perde 1 vida
      soundFX.playHurt();
      st.livesCount -= 1;
      setLives(st.livesCount);
      if (st.livesCount <= 0) {
        onGameOver(st.scoreCount);
        setGameState('gameover');
        return;
      }
      // Respawn no último Checkpoint
      p.x = p.checkpointX;
      p.y = p.checkpointY - 40;
      p.vx = 0;
      p.vy = 0;
      p.invulnerableTimer = 120;
      spawnParticles(p.x + p.w / 2, p.y + p.h / 2, '#fbbf24', 20, 'RENASCIMENTO PELA GRAÇA!');
    };

    const updatePhysics = () => {
      const st = engineRef.current;
      const p = st.player;
      const keys = keysRef.current;
      const zone = ZONES[currentZoneIdx];
      const hero = getHeroById(selectedHeroRef.current);
      const bossArenaStart = zone.length - 1150;

      st.timeFrames++;
      if (st.timeFrames % 60 === 0) {
        setElapsedSeconds(Math.floor(st.timeFrames / 60));
      }
      if (st.timeFrames % 12 === 0) {
        const pct = Math.min(100, Math.max(0, Math.round((p.x / Math.max(1, bossArenaStart)) * 100)));
        setStageProgress(pct);
      }
      if (st.comboTimer > 0) {
        st.comboTimer--;
        if (st.comboTimer === 0) {
          st.comboCount = 0;
          setComboUI(0);
        }
      }
      if (st.titleCardTimer > 0) st.titleCardTimer--;
      if (p.invulnerableTimer > 0) p.invulnerableTimer--;
      if (p.speedBoostTimer > 0) p.speedBoostTimer--;

      // Atualiza plataformas móveis antes da colisão
      for (const plat of st.platforms) {
        if (plat.type === 'moving' && plat.baseX !== undefined && plat.baseY !== undefined) {
          plat.prevX = plat.x;
          plat.prevY = plat.y;
          const wave = Math.sin(st.timeFrames * (plat.moveSpeed || 0.035));
          if (plat.moveAxis === 'y') {
            plat.y = plat.baseY + wave * (plat.moveRange || 60);
          } else {
            plat.x = plat.baseX + wave * (plat.moveRange || 90);
          }
        }
      }

      // Parâmetros de velocidade estilo Sonic 2 + atributos do personagem bíblico
      const maxSpeed = (p.speedBoostTimer > 0 ? 15.5 : 11.5) + hero.perks.maxSpeedBonus;
      const accel = p.grounded ? 0.52 + hero.perks.maxSpeedBonus * 0.05 : 0.36;
      const friction = p.spinning ? 0.985 : 0.89;
      const gravity = 0.66;

      // Agachar e carregar Spin Dash (Investida de Luz)
      if (p.grounded && keys.down && Math.abs(p.vx) < 2.2) {
        p.crouching = true;
        p.vx *= 0.7;
        if (keys.jump || keys.dash) {
          keys.jump = false;
          keys.dash = false;
          p.spinDashCharge = Math.min(10, p.spinDashCharge + 2.5);
          soundFX.playSpinDashCharge(p.spinDashCharge);
          spawnParticles(p.x + p.w / 2, p.y + p.h - 6, hero.trailColor, 4);
        }
      } else {
        if (p.crouching && p.spinDashCharge > 0) {
          // Soltou o botão de baixo: Dispara Spin Dash!
          const dashVelocity = 12.5 + hero.perks.dashBonus + p.spinDashCharge * 0.75;
          p.vx = p.facing * dashVelocity;
          p.spinning = true;
          p.spinDashCharge = 0;
          soundFX.playSpinDashRelease();
          spawnParticles(p.x + p.w / 2, p.y + p.h / 2, hero.trailColor, 15, hero.dashCallout);
        }
        p.crouching = false;
      }

      // Botão dedicado de Spin Dash rápido
      if (keys.dash && !p.crouching) {
        keys.dash = false;
        triggerSpinDashAction();
      }

      // Movimentação Horizontal
      if (!p.crouching) {
        if (keys.left) {
          p.facing = -1;
          if (p.vx > 0) p.vx -= accel * 2.1; // Freio rápido clássico do Sonic
          else if (p.vx > -maxSpeed) p.vx -= accel;
        } else if (keys.right) {
          p.facing = 1;
          if (p.vx < 0) p.vx += accel * 2.1;
          else if (p.vx < maxSpeed) p.vx += accel;
        } else {
          p.vx *= friction;
          if (Math.abs(p.vx) < 0.12) {
            p.vx = 0;
            if (p.grounded) p.spinning = false;
          }
        }
      }

      // Pulo (Salto Giratório de Luz)
      if (keys.jump && p.grounded && !p.crouching) {
        keys.jump = false;
        p.vy = -14.2 - hero.perks.jumpBonus;
        p.grounded = false;
        p.spinning = true;
        soundFX.playJump();
      }

      // Aplicar gravidade e velocidades
      p.vy = Math.min(16, p.vy + gravity);
      p.x += p.vx;
      p.y += p.vy;

      // Limites horizontais (trava na arena do chefe quando ativa)
      const minX = st.boss.active ? bossArenaStart + 20 : 20;
      const maxX = zone.length - 80;
      if (p.x < minX) {
        p.x = minX;
        p.vx = 0;
      }
      if (p.x > maxX) {
        p.x = maxX;
        p.vx = 0;
      }

      // Colisão com Plataformas (incluindo acompanhamento de plataformas móveis)
      p.grounded = false;
      for (const plat of st.platforms) {
        const withinX = p.x + p.w * 0.8 > plat.x && p.x + p.w * 0.2 < plat.x + plat.w;
        if (withinX && p.vy >= 0) {
          const feetY = p.y + p.h;
          const prevFeetY = feetY - p.vy;
          if (prevFeetY <= plat.y + 20 && feetY >= plat.y - 4) {
            p.y = plat.y - p.h;
            p.vy = 0;
            p.grounded = true;
            if (plat.type === 'moving' && plat.prevX !== undefined && plat.prevY !== undefined) {
              p.x += plat.x - plat.prevX;
              p.y += plat.y - plat.prevY;
            }
            if (Math.abs(p.vx) < 4.5) p.spinning = false;
          }
        }
      }

      // Queda em abismo
      if (p.y > H + 140) {
        damagePlayer();
      }

      // Animação de corrida proporcional à velocidade
      p.animFrame += 0.12 + Math.abs(p.vx) * 0.04;

      // Rastro de luz celestial em alta velocidade
      if (Math.abs(p.vx) > 9.5 && st.timeFrames % 3 === 0) {
        st.particles.push({
          x: p.x + p.w / 2,
          y: p.y + p.h / 2,
          vx: -p.vx * 0.2,
          vy: (Math.random() - 0.5) * 1.5,
          life: 16,
          maxLife: 16,
          color: hero.trailColor,
          size: 7
        });
      }

      // Colisão com Molas (Springs)
      for (const sp of st.springs) {
        if (sp.compressed > 0) sp.compressed--;
        if (
          p.x + p.w > sp.x &&
          p.x < sp.x + 44 &&
          p.y + p.h >= sp.y &&
          p.y + p.h <= sp.y + 34 &&
          p.vy >= 0
        ) {
          p.vy = sp.power;
          p.grounded = false;
          p.spinning = true;
          sp.compressed = 15;
          soundFX.playSpring();
          spawnParticles(sp.x + 22, sp.y, '#fbbf24', 10);
        }
      }

      // Colisão com Tapetes de Impulso (Speed Pads)
      for (const pad of st.speedPads) {
        if (
          p.grounded &&
          p.x + p.w > pad.x &&
          p.x < pad.x + pad.w &&
          Math.abs(p.y + p.h - pad.y) < 24
        ) {
          p.vx = 15.2;
          p.facing = 1;
          p.spinning = true;
          soundFX.playSpinDashRelease();
          spawnParticles(pad.x + pad.w / 2, pad.y, '#38bdf8', 12, 'IMPULSO DO ESPÍRITO!');
        }
      }

      // Checkpoints
      for (const cp of st.checkpoints) {
        if (!cp.activated && Math.abs(p.x - cp.x) < 42 && Math.abs(p.y - cp.y) < 70) {
          cp.activated = true;
          p.checkpointX = cp.x;
          p.checkpointY = cp.y;
          soundFX.playRescueSoul();
          spawnParticles(cp.x, cp.y, '#fbbf24', 18, 'CHECKPOINT DA CRUZ!');
        }
      }

      // Monitores de Bênção
      for (const box of st.boxes) {
        if (box.broken) continue;
        const hitX = p.x + p.w > box.x && p.x < box.x + 44;
        const hitY = p.y + p.h > box.y && p.y < box.y + 44;
        if (hitX && hitY && (p.spinning || p.vy > 0 || Math.abs(p.vx) > 6)) {
          box.broken = true;
          if (p.vy > 0) p.vy = -8.5;
          soundFX.playBossHit();
          if (box.type === 'shield') {
            p.shield = true;
            spawnParticles(box.x + 22, box.y + 22, '#38bdf8', 18, 'ESCUDO DA FÉ!');
          } else if (box.type === 'souls10') {
            st.soulsCount += 10;
            st.totalSoulsCount += 10;
            st.scoreCount += 1000;
            setRescuedSouls(st.soulsCount);
            setTotalRescuedAllZones(st.totalSoulsCount);
            setScore(st.scoreCount);
            spawnParticles(box.x + 22, box.y + 22, '#fbbf24', 18, '+10 ALMAS RESGATADAS!');
          } else if (box.type === 'speed') {
            p.speedBoostTimer = 480;
            spawnParticles(box.x + 22, box.y + 22, '#fde047', 18, 'VELOCIDADE CELESTIAL!');
          } else if (box.type === 'life') {
            st.livesCount += 1;
            setLives(st.livesCount);
            spawnParticles(box.x + 22, box.y + 22, '#4ade80', 18, '+1 VIDA EXTRA!');
          }
        }
      }

      // Coleta de Pessoas (Almas Resgatadas)
      for (const soul of st.souls) {
        if (soul.rescued) continue;

        // Física para almas espalhadas após dano
        if (soul.scattered) {
          soul.x += soul.vx || 0;
          soul.y += soul.vy || 0;
          soul.vy = (soul.vy || 0) + 0.42;
          if (soul.y > 495) {
            soul.y = 495;
            soul.vy = -(soul.vy || 0) * 0.65;
            soul.vx = (soul.vx || 0) * 0.85;
          }
        } else {
          soul.y = soul.baseY + Math.sin(st.timeFrames * 0.07 + soul.id) * 5;
        }

        const dx = p.x + p.w / 2 - soul.x;
        const dy = p.y + p.h / 2 - soul.y;
        const dist = Math.hypot(dx, dy);

        // Atração espiritual de almas (ex.: João, Abraão, José)
        if (!soul.scattered && dist > 38 && dist < hero.perks.soulMagnetRadius) {
          soul.x += (dx / dist) * 5.2;
          soul.baseY += (dy / dist) * 5.2;
          soul.y = soul.baseY;
        }

        if (dist < 44 && p.invulnerableTimer < 85) {
          soul.rescued = true;
          st.soulsCount += 1;
          if (!soul.scattered) {
            st.totalSoulsCount += 1;
            st.comboCount = Math.min(12, st.comboCount + 1);
            st.comboTimer = 150;
            setComboUI(st.comboCount);
          }
          const comboMult = st.comboCount >= 3 ? 1 + (st.comboCount - 2) * 0.15 : 1;
          const pts = Math.round(100 * hero.perks.soulScoreMultiplier * comboMult);
          st.scoreCount += pts;
          setRescuedSouls(st.soulsCount);
          setTotalRescuedAllZones(st.totalSoulsCount);
          setScore(st.scoreCount);
          soundFX.playRescueSoul();
          spawnParticles(
            soul.x,
            soul.y,
            hero.trailColor,
            8,
            st.comboCount >= 3 ? `COMBO x${st.comboCount}! +${pts}` : hero.perks.soulScoreMultiplier > 1 ? `+1 ALMA (+${pts})` : '+1 ALMA'
          );
        }
      }

      // Inimigos menores (Sombras)
      for (const m of st.minions) {
        if (!m.alive) continue;
        m.x += m.vx;
        if (m.x < m.minX || m.x > m.maxX) m.vx *= -1;

        const dx = p.x + p.w / 2 - (m.x + 20);
        const dy = p.y + p.h / 2 - (m.y + 20);
        if (Math.hypot(dx, dy) < 40) {
          const isAttacking = p.spinning || p.vy > 1 || p.speedBoostTimer > 0;
          if (isAttacking) {
            m.alive = false;
            if (p.vy > 0) p.vy = -10.5;
            st.scoreCount += 250;
            setScore(st.scoreCount);
            soundFX.playBossHit();
            spawnParticles(m.x + 20, m.y + 20, '#38bdf8', 15, 'LUZ VENCEU AS TREVAS! +250');
          } else {
            damagePlayer();
          }
        }
      }

      // ======================================================================
      // BATALHA CONTRA O CHEFE DEMÔNIO NO FINAL DA FASE
      // ======================================================================
      const boss = st.boss;
      if (!boss.active && !boss.defeated && p.x > bossArenaStart - 80) {
        boss.active = true;
        setBossActiveUI(true);
        setBossHpUI({ current: boss.hp, max: boss.maxHp, name: zone.bossName, phase: boss.phase });
      }

      if (boss.active && !boss.defeated) {
        if (boss.hitFlash > 0) boss.hitFlash--;

        // Movimento senoidal e investidas do chefe (acelera na Fase 2)
        boss.x += boss.vx;
        boss.y = 235 + Math.sin(st.timeFrames * (boss.phase === 2 ? 0.075 : 0.05)) * (boss.phase === 2 ? 78 : 65);

        const leftBound = bossArenaStart + 120;
        const rightBound = zone.length - 180;
        if (boss.x < leftBound) {
          boss.x = leftBound;
          boss.vx = Math.abs(boss.vx);
        }
        if (boss.x > rightBound) {
          boss.x = rightBound;
          boss.vx = -Math.abs(boss.vx);
        }

        // Disparo de projéteis sombrios (Fase 2 dispara rajada dupla/tripla)
        boss.attackTimer--;
        if (boss.attackTimer <= 0) {
          const baseCooldown = Math.max(44, 96 - currentZoneIdx * 9);
          boss.attackTimer = boss.phase === 2 ? Math.max(36, Math.round(baseCooldown * 0.78)) : baseCooldown;
          const angleToPlayer = Math.atan2(p.y + p.h / 2 - (boss.y + 45), p.x + p.w / 2 - (boss.x + 45));
          const spd = 6.0 + currentZoneIdx * 0.65 + (boss.phase === 2 ? 1.1 : 0);
          const spreadOffsets = boss.phase === 2
            ? (currentZoneIdx >= 4 ? [-0.24, 0, 0.24] : [-0.16, 0.16])
            : [0];
          for (const offset of spreadOffsets) {
            boss.projectiles.push({
              x: boss.x + 45,
              y: boss.y + 55,
              vx: Math.cos(angleToPlayer + offset) * spd,
              vy: Math.sin(angleToPlayer + offset) * spd,
              radius: 13,
              color: zone.bossColor
            });
          }
        }

        // Atualizar projéteis do chefe
        for (let i = boss.projectiles.length - 1; i >= 0; i--) {
          const proj = boss.projectiles[i];
          proj.x += proj.vx;
          proj.y += proj.vy;
          const dist = Math.hypot(p.x + p.w / 2 - proj.x, p.y + p.h / 2 - proj.y);
          if (dist < proj.radius + 22) {
            boss.projectiles.splice(i, 1);
            damagePlayer();
            continue;
          }
          if (proj.y > H || proj.x < bossArenaStart || proj.x > zone.length) {
            boss.projectiles.splice(i, 1);
          }
        }

        // Colisão entre Herói Bíblico e o Chefe Demônio
        const bCenterX = boss.x + 48;
        const bCenterY = boss.y + 48;
        const pCenterX = p.x + p.w / 2;
        const pCenterY = p.y + p.h / 2;
        const distBoss = Math.hypot(pCenterX - bCenterX, pCenterY - bCenterY);

        if (distBoss < 64 && boss.hitFlash === 0) {
          const playerAttacking = p.spinning || p.vy < -2 || p.vy > 1 || Math.abs(p.vx) > 9;
          if (playerAttacking) {
            const bossDmg = hero.perks.bossBonusDamage ? 2 : 1;
            boss.hp = Math.max(0, boss.hp - bossDmg);
            boss.hitFlash = 38;
            // Transição para Fase 2 (Fúria das Trevas) ao atingir <= 50% de vida
            if (boss.hp > 0 && boss.phase === 1 && boss.hp <= Math.ceil(boss.maxHp / 2)) {
              boss.phase = 2;
              boss.vx = boss.vx * 1.35;
              spawnParticles(bCenterX, bCenterY - 24, '#fb7185', 24, 'FASE 2 · FÚRIA DAS TREVAS!');
            }
            // Rebote clássico do Sonic 2 ao acertar o chefe
            p.vy = -10.5;
            p.vx = (pCenterX < bCenterX ? -1 : 1) * 8.5;
            p.spinning = true;
            soundFX.playBossHit();
            setBossHpUI({ current: Math.max(0, boss.hp), max: boss.maxHp, name: zone.bossName, phase: boss.phase });
            spawnParticles(bCenterX, bCenterY, hero.trailColor, 22, hero.bossHitCallout);

            if (boss.hp <= 0) {
              boss.defeated = true;
              boss.active = false;
              boss.projectiles = [];
              setBossActiveUI(false);
              const timeBonus = Math.max(500, 5000 - Math.floor(st.timeFrames / 60) * 20);
              const soulsBonus = st.soulsCount * 100;
              st.scoreCount += 2500 + timeBonus + soulsBonus;
              setScore(st.scoreCount);
              onGameOver(st.scoreCount);
              soundFX.playVictory();
              spawnParticles(bCenterX, bCenterY, '#fde047', 45, 'VITÓRIA PELA FÉ!');

              setTimeout(() => {
                if (currentZoneIdx + 1 < ZONES.length) {
                  setGameState('zone_clear');
                } else {
                  // ENREDO FINAL EM 2 PARTES: 1º Final Exclusivo do Herói -> 2º Final Celestial com Jesus
                  setGameState('hero_ending');
                }
              }, 1100);
            }
          } else {
            damagePlayer();
          }
        }
      }

      // Atualizar partículas
      for (let i = st.particles.length - 1; i >= 0; i--) {
        const pt = st.particles[i];
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.life--;
        if (pt.life <= 0) st.particles.splice(i, 1);
      }

      // Câmera horizontal suave seguindo o jogador (com look-ahead estilo Sonic 2)
      const targetCamX = boss.active
        ? bossArenaStart - 20
        : Math.max(0, Math.min(zone.length - W, p.x - W * 0.32 + p.vx * 14));
      st.cameraX += (targetCamX - st.cameraX) * 0.14;
    };

    // ========================================================================
    // RENDERIZAÇÃO GRÁFICA NO CANVAS HORIZONTAL (1280 x 720)
    // ========================================================================
    const renderScene = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const st = engineRef.current;
      const p = st.player;
      const camX = st.cameraX;
      const zone = ZONES[currentZoneIdx];

      // 1 & 2. Cenário Bíblico Temático em Paralaxe Multi-Camada + Partículas Atmosféricas
      drawBiblicalBiomeBackground(ctx, zone, camX, st.timeFrames, W, H);

      // 3. Plataformas Temáticas por Bioma Bíblico (inclui indicador em plataformas móveis)
      for (const plat of st.platforms) {
        if (plat.x + plat.w < camX - 100 || plat.x > camX + W + 100) continue;
        const sx = plat.x - camX;
        drawBiomePlatform(ctx, zone, plat, sx);
      }

      // 4. Tapetes de Velocidade (Boost Pads)
      for (const pad of st.speedPads) {
        const sx = pad.x - camX;
        if (sx + pad.w < 0 || sx > W) continue;
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(sx, pad.y - 6, pad.w, 12);
        ctx.fillStyle = '#fde047';
        for (let a = 0; a < 3; a++) {
          const ax = sx + 16 + a * 26 + ((st.timeFrames * 2) % 14);
          ctx.beginPath();
          ctx.moveTo(ax, pad.y - 5);
          ctx.lineTo(ax + 12, pad.y);
          ctx.lineTo(ax, pad.y + 5);
          ctx.fill();
        }
      }

      // 5. Molas (Springs)
      for (const sp of st.springs) {
        const sx = sp.x - camX;
        if (sx < -60 || sx > W + 60) continue;
        const compOffset = sp.compressed > 0 ? 8 : 0;
        // Espiral amarela
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(sx + 8, sp.y + 24);
        ctx.lineTo(sx + 36, sp.y + 14 + compOffset);
        ctx.lineTo(sx + 8, sp.y + 8 + compOffset);
        ctx.stroke();
        // Topo vermelho da mola
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(sx + 2, sp.y + compOffset, 40, 10);
        ctx.fillStyle = '#fca5a5';
        ctx.fillRect(sx + 6, sp.y + compOffset + 2, 32, 3);
      }

      // 6. Postes de Checkpoint (Cruz Luminosa)
      for (const cp of st.checkpoints) {
        const sx = cp.x - camX;
        if (sx < -60 || sx > W + 60) continue;
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(sx - 4, cp.y, 8, 64);
        // Cruz no topo
        ctx.fillStyle = cp.activated ? '#facc15' : '#64748b';
        ctx.fillRect(sx - 14, cp.y - 12, 28, 8);
        ctx.fillRect(sx - 4, cp.y - 24, 8, 28);
        if (cp.activated) {
          ctx.save();
          ctx.shadowColor = '#fde047';
          ctx.shadowBlur = 18;
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(sx, cp.y - 10, 22, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 7. Monitores de Bênção
      for (const box of st.boxes) {
        if (box.broken) continue;
        const sx = box.x - camX;
        if (sx < -60 || sx > W + 60) continue;
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 3;
        ctx.fillRect(sx, box.y, 44, 44);
        ctx.strokeRect(sx, box.y, 44, 44);

        ctx.fillStyle = '#0f172a';
        ctx.fillRect(sx + 5, box.y + 5, 34, 34);

        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fde047';
        const iconText =
          box.type === 'shield' ? '🛡️' : box.type === 'souls10' ? '+10' : box.type === 'speed' ? '⚡' : '❤️';
        ctx.fillText(iconText, sx + 22, box.y + 28);
      }

      // 8. Representações de Pessoas a Serem Resgatadas (Substituindo as Argolas)
      for (const soul of st.souls) {
        if (soul.rescued) continue;
        const sx = soul.x - camX;
        if (sx < -60 || sx > W + 60) continue;

        ctx.save();
        // Aura dourada ao redor da pessoa
        const pulse = 18 + Math.sin(st.timeFrames * 0.12 + soul.id) * 3;
        const aura = ctx.createRadialGradient(sx, soul.y, 2, sx, soul.y, pulse);
        aura.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
        aura.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(sx, soul.y, pulse, 0, Math.PI * 2);
        ctx.fill();

        // Corpo estilizado da Pessoa erguendo os braços
        // Cabeça
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.arc(sx, soul.y - 10, 6.5, 0, Math.PI * 2);
        ctx.fill();

        // Túnica/Camisa colorida
        ctx.fillStyle = soul.shirtColor;
        ctx.beginPath();
        ctx.roundRect(sx - 6, soul.y - 3, 12, 14, 4);
        ctx.fill();

        // Braços erguidos (pedindo resgate/louvando)
        const armWave = Math.sin(st.timeFrames * 0.15 + soul.id) * 3;
        ctx.strokeStyle = soul.shirtColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(sx - 5, soul.y);
        ctx.lineTo(sx - 12, soul.y - 8 + armWave);
        ctx.moveTo(sx + 5, soul.y);
        ctx.lineTo(sx + 12, soul.y - 8 - armWave);
        ctx.stroke();
        ctx.restore();
      }

      // 9. Inimigos Menores (Sombras)
      for (const m of st.minions) {
        if (!m.alive) continue;
        const sx = m.x - camX;
        if (sx < -60 || sx > W + 60) continue;

        ctx.save();
        ctx.fillStyle = '#31102f';
        ctx.beginPath();
        ctx.arc(sx + 20, m.y + 20, 18, 0, Math.PI * 2);
        ctx.fill();

        // Pequenos chifres sombrios
        ctx.fillStyle = '#e11d48';
        ctx.beginPath();
        ctx.moveTo(sx + 8, m.y + 6);
        ctx.lineTo(sx + 2, m.y - 6);
        ctx.lineTo(sx + 15, m.y + 4);
        ctx.moveTo(sx + 32, m.y + 6);
        ctx.lineTo(sx + 38, m.y - 6);
        ctx.lineTo(sx + 25, m.y + 4);
        ctx.fill();

        // Olhos brilhantes
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(sx + 11, m.y + 15, 5, 5);
        ctx.fillRect(sx + 24, m.y + 15, 5, 5);
        ctx.restore();
      }

      // 10. Chefe de Fase (Demônio) e Seus Projéteis
      const boss = st.boss;
      if (boss.active && !boss.defeated) {
        const bx = boss.x - camX;
        const by = boss.y;

        ctx.save();
        if (boss.hitFlash % 4 > 1) {
          ctx.filter = 'brightness(2.5)';
        }

        // Asas de morcego/demônio batendo
        const wingFlap = Math.sin(st.timeFrames * 0.22) * 24;
        ctx.fillStyle = boss.hitFlash > 0 ? '#ffffff' : zone.bossSecondary;
        // Asa esquerda
        ctx.beginPath();
        ctx.moveTo(bx + 25, by + 40);
        ctx.lineTo(bx - 42, by + 5 + wingFlap);
        ctx.lineTo(bx - 22, by + 65);
        ctx.closePath();
        ctx.fill();
        // Asa direita
        ctx.beginPath();
        ctx.moveTo(bx + 70, by + 40);
        ctx.lineTo(bx + 138, by + 5 + wingFlap);
        ctx.lineTo(bx + 118, by + 65);
        ctx.closePath();
        ctx.fill();

        // Corpo do Chefe Demônio
        ctx.fillStyle = boss.hitFlash > 0 ? '#fecaca' : zone.bossColor;
        ctx.beginPath();
        ctx.arc(bx + 48, by + 48, 42, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#fde047';
        ctx.stroke();

        // Chifres Grandes Curvos
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.moveTo(bx + 18, by + 18);
        ctx.lineTo(bx - 8, by - 22);
        ctx.lineTo(bx + 34, by + 10);
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(bx + 78, by + 18);
        ctx.lineTo(bx + 104, by - 22);
        ctx.lineTo(bx + 62, by + 10);
        ctx.fill();

        // Olhos flamejantes e expressão
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(bx + 26, by + 34, 14, 9);
        ctx.fillRect(bx + 56, by + 34, 14, 9);

        // Tridente / Cetro sombrio
        ctx.strokeStyle = '#f87171';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(bx + 12, by + 80);
        ctx.lineTo(bx + 12, by + 20);
        ctx.stroke();

        ctx.restore();

        // Projéteis de fogo sombrio
        for (const proj of boss.projectiles) {
          const px = proj.x - camX;
          ctx.save();
          ctx.fillStyle = proj.color;
          ctx.shadowColor = '#f43f5e';
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.arc(px, proj.y, proj.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(px, proj.y, proj.radius * 0.45, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // 11. Personagem Principal Bíblico Selecionado
      const px = p.x - camX;
      const py = p.y;
      const activeHero = getHeroById(selectedHeroRef.current);
      drawHeroOnCanvas(ctx, activeHero, p, px, py, st.timeFrames);

      // 12. Partículas e Textos Flutuantes
      for (const pt of st.particles) {
        const sx = pt.x - camX;
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        if (pt.text) {
          ctx.font = '900 14px sans-serif';
          ctx.fillStyle = pt.color;
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 3;
          ctx.strokeText(pt.text, sx, pt.y);
          ctx.fillText(pt.text, sx, pt.y);
        } else {
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.arc(sx, pt.y, pt.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 13. Title Card Cinematográfico de Abertura do Capítulo
      if (st.titleCardTimer > 0) {
        const alpha = Math.min(1, st.titleCardTimer / 35);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
        ctx.fillRect(0, H * 0.27, W, 190);

        ctx.fillStyle = zone.accentColor;
        ctx.fillRect(W * 0.16, H * 0.24, 16, 235);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(W * 0.16 + 16, H * 0.24, 6, 235);

        ctx.font = '800 15px sans-serif';
        ctx.fillStyle = zone.accentColor;
        ctx.fillText(`${zone.eraLabel.toUpperCase()} · ${zone.location.toUpperCase()}`, W * 0.21, H * 0.33);

        ctx.font = '900 42px sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(zone.name, W * 0.21, H * 0.40);

        ctx.font = '700 18px sans-serif';
        ctx.fillStyle = '#fde047';
        ctx.fillText(`${zone.chapterTitle.toUpperCase()} — ${zone.subtitle}`, W * 0.21, H * 0.45);

        ctx.font = 'italic 15px sans-serif';
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(zone.verse, W * 0.21, H * 0.50);
        ctx.restore();
      }
    };

    const tick = () => {
      updatePhysics();
      renderScene();
      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [gameState, currentZoneIdx, onGameOver]);

  const startNewGame = (zoneIdx = 0, showStoryBriefing = true) => {
    setCurrentZoneIdx(zoneIdx);
    buildZoneLevel(zoneIdx, true);
    setGameState(showStoryBriefing ? 'story_intro' : 'playing');
  };

  const advanceToNextZone = () => {
    const nextIdx = currentZoneIdx + 1;
    if (nextIdx < ZONES.length) {
      setCurrentZoneIdx(nextIdx);
      buildZoneLevel(nextIdx, false);
      setGameState('story_intro');
    } else {
      setGameState('hero_ending');
    }
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const currentZone = ZONES[currentZoneIdx];

  return (
    <div
      ref={containerRef}
      className="w-full h-full flex flex-col bg-slate-950 text-white select-none overflow-hidden relative"
    >
      {/* AVISO DE ROTAÇÃO AUTOMÁTICA CASO ESTEJA EM CELULAR NA VERTICAL */}
      {isPortraitMobile && (
        <div className="bg-amber-500/20 border-b border-amber-500/40 px-4 py-2 flex items-center justify-between text-xs text-amber-200 shrink-0">
          <div className="flex items-center gap-2">
            <Smartphone size={16} className="rotate-90 text-amber-400 shrink-0" />
            <span>Modo Horizontal Recomendado: Gire o aparelho ou ative a Tela Horizontal Cheia.</span>
          </div>
          <button
            onClick={enterHorizontalFullscreen}
            className="px-3 py-1 bg-amber-400 text-slate-950 font-black rounded-lg text-[11px] cursor-pointer shrink-0"
          >
            Fixar Horizontal
          </button>
        </div>
      )}

      {/* CONTAINER HORIZONTAL 16:9 DO JOGO */}
      <div className="flex-1 w-full flex items-center justify-center bg-black relative overflow-hidden p-1 md:p-3">
        <div className="relative w-full max-w-[1280px] aspect-video bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 shadow-2xl flex items-center justify-center">
          {/* CANVAS HORIZONTAL 1280x720 */}
          <canvas
            ref={canvasRef}
            width={1280}
            height={720}
            className="w-full h-full object-contain block"
          />

          {/* HUD CLÁSSICO SONIC 2 (CANTO SUPERIOR ESQUERDO + BARRA DO CHEFE) */}
          {gameState === 'playing' && (
            <>
              <div className="absolute top-3 left-4 z-20 flex flex-col gap-1.5 pointer-events-none font-mono">
                <div className="flex items-center gap-3 bg-slate-950/75 backdrop-blur-md px-3.5 py-1.5 rounded-xl border border-amber-400/30">
                  <span className="text-amber-400 font-black text-xs md:text-sm tracking-wider uppercase">PONTOS</span>
                  <span className="text-white font-black text-sm md:text-base">{score.toLocaleString('pt-BR')}</span>
                  <span className="text-slate-600">·</span>
                  <span className="text-amber-400 font-black text-xs md:text-sm tracking-wider uppercase">TEMPO</span>
                  <span className="text-white font-black text-sm md:text-base">{formatTime(elapsedSeconds)}</span>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <div className="flex items-center gap-2 bg-slate-950/75 backdrop-blur-md px-3.5 py-1.5 rounded-xl border border-sky-400/30 w-fit">
                    <Users size={15} className="text-sky-400" />
                    <span className="text-sky-300 font-black text-xs md:text-sm uppercase tracking-wider">PESSOAS RESGATADAS:</span>
                    <span className={`font-black text-base md:text-lg ${rescuedSouls === 0 ? 'text-rose-400 animate-pulse' : 'text-amber-300'}`}>
                      {rescuedSouls}
                    </span>
                  </div>

                  {/* VIDAS DO PERSONAGEM BÍBLICO SELECIONADO */}
                  <div
                    className="flex items-center gap-2 bg-slate-950/75 backdrop-blur-md px-3 py-1 rounded-xl border"
                    style={{ borderColor: `${selectedHero.accentHex}55` }}
                  >
                    <HeroPortraitSvg heroId={selectedHero.id} size={22} className="rounded-md shrink-0" />
                    <span
                      className="text-[11px] font-black uppercase leading-none"
                      style={{ color: selectedHero.accentHex }}
                    >
                      {selectedHero.shortName}
                    </span>
                    <span className="text-xs font-black text-white leading-tight tabular-nums">× {lives}</span>
                  </div>

                  {/* COMBO DE RESGATE */}
                  {comboUI >= 2 && (
                    <div className="flex items-center gap-1 bg-amber-400/90 text-slate-950 px-2.5 py-1 rounded-xl font-black text-xs shadow-lg animate-pulse">
                      <Sparkles size={13} /> COMBO ×{comboUI}
                    </div>
                  )}
                </div>

                {/* BARRA DE PROGRESSO DO CAPÍTULO ATÉ A ARENA DO CHEFE */}
                {!bossActiveUI && (
                  <div className="flex items-center gap-2 bg-slate-950/70 backdrop-blur-md px-3 py-1 rounded-xl border border-white/15 w-fit">
                    <span className="text-[10px] font-bold text-amber-300 uppercase">
                      Cap. {currentZone.id}/{ZONES.length} · {currentZone.name}
                    </span>
                    <div className="w-24 sm:w-32 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-200"
                        style={{ width: `${stageProgress}%`, backgroundColor: currentZone.accentColor }}
                      />
                    </div>
                    <span className="text-[10px] text-slate-300 tabular-nums">{stageProgress}%</span>
                  </div>
                )}
              </div>

              {/* BARRA DE VIDA DO CHEFE DEMÔNIO (FINAL DA FASE) */}
              {bossActiveUI && (
                <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 bg-rose-950/90 border border-rose-500/60 px-5 py-2 rounded-2xl backdrop-blur-md flex flex-col items-center min-w-[270px] shadow-xl">
                  <div className="flex items-center gap-2 text-xs font-black text-rose-200 uppercase tracking-wider mb-1">
                    <Flame size={14} className="text-rose-400 animate-bounce" />
                    <span>{bossHpUI.name}</span>
                    {bossHpUI.phase === 2 && (
                      <span className="px-1.5 py-0.5 rounded bg-rose-500 text-white text-[9px] font-black">
                        FASE 2 · FÚRIA
                      </span>
                    )}
                  </div>
                  <div className="w-full h-3 bg-slate-900 rounded-full overflow-hidden border border-rose-500/40">
                    <div
                      className="h-full bg-gradient-to-r from-rose-600 via-amber-500 to-yellow-300 transition-all duration-200"
                      style={{ width: `${(bossHpUI.current / Math.max(1, bossHpUI.max)) * 100}%` }}
                    />
                  </div>
                </div>
              )}

              {/* CONTROLES DE PAUSA, SOM E TELA HORIZONTAL (TOPO DIREITO) */}
              <div className="absolute top-3 right-4 z-20 flex items-center gap-2">
                <button
                  onClick={toggleAudio}
                  className="p-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-slate-200 border border-slate-700/80 cursor-pointer"
                  title={muted ? 'Ativar Som 16-bit' : 'Silenciar'}
                >
                  {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                </button>
                <button
                  onClick={enterHorizontalFullscreen}
                  className="p-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-slate-200 border border-slate-700/80 cursor-pointer"
                  title="Tela Horizontal Cheia"
                >
                  {isLandscapeFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
                </button>
                <button
                  onClick={() => setGameState('paused')}
                  className="px-3 py-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-xs font-black text-white border border-slate-700/80 flex items-center gap-1.5 cursor-pointer"
                >
                  <Pause size={14} /> Pausa
                </button>
              </div>

              {/* CONTROLES ESTILO JOYSTICK (DIRECIONAL + BOTÕES ARCADE) COM ELEVAÇÃO E TRANSPARÊNCIA */}
              <div className="absolute bottom-6 sm:bottom-8 md:bottom-10 inset-x-4 sm:inset-x-8 md:inset-x-12 z-20 flex items-end justify-between pointer-events-none">
                {/* LADO ESQUERDO: CONTROLE DE JOYSTICK DIRECIONAL (D-PAD CRUZADO TRANSLÚCIDO) */}
                <div className="relative w-36 h-36 md:w-40 md:h-40 rounded-full bg-slate-950/35 backdrop-blur-md border border-white/20 shadow-2xl flex items-center justify-center p-1 pointer-events-auto select-none touch-none">
                  {/* Anel estético interior */}
                  <div className="absolute inset-2 rounded-full border border-white/10 pointer-events-none" />

                  {/* Direcional: Cima */}
                  <button
                    type="button"
                    onPointerDown={(e) => { e.preventDefault(); keysRef.current.up = true; }}
                    onPointerUp={(e) => { e.preventDefault(); keysRef.current.up = false; }}
                    onPointerLeave={(e) => { e.preventDefault(); keysRef.current.up = false; }}
                    onPointerCancel={(e) => { e.preventDefault(); keysRef.current.up = false; }}
                    className="absolute top-1.5 left-1/2 -translate-x-1/2 w-11 h-11 rounded-t-xl rounded-b-sm bg-white/10 hover:bg-white/20 active:bg-sky-400/40 border border-white/20 text-white/90 active:text-sky-200 flex items-center justify-center shadow-md active:scale-95 transition-all cursor-pointer touch-none"
                    aria-label="Cima"
                  >
                    <ArrowUp size={20} />
                  </button>

                  {/* Direcional: Baixo (Agachar / Carregar Spin Dash) */}
                  <button
                    type="button"
                    onPointerDown={(e) => { e.preventDefault(); keysRef.current.down = true; }}
                    onPointerUp={(e) => { e.preventDefault(); keysRef.current.down = false; }}
                    onPointerLeave={(e) => { e.preventDefault(); keysRef.current.down = false; }}
                    onPointerCancel={(e) => { e.preventDefault(); keysRef.current.down = false; }}
                    className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-11 h-11 rounded-b-xl rounded-t-sm bg-white/10 hover:bg-white/20 active:bg-amber-400/40 border border-white/20 text-white/90 active:text-amber-200 flex items-center justify-center shadow-md active:scale-95 transition-all cursor-pointer touch-none"
                    aria-label="Baixo / Agachar"
                  >
                    <ArrowDown size={20} />
                  </button>

                  {/* Direcional: Esquerda */}
                  <button
                    type="button"
                    onPointerDown={(e) => { e.preventDefault(); keysRef.current.left = true; }}
                    onPointerUp={(e) => { e.preventDefault(); keysRef.current.left = false; }}
                    onPointerLeave={(e) => { e.preventDefault(); keysRef.current.left = false; }}
                    onPointerCancel={(e) => { e.preventDefault(); keysRef.current.left = false; }}
                    className="absolute left-1.5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-l-xl rounded-r-sm bg-white/10 hover:bg-white/20 active:bg-indigo-400/40 border border-white/20 text-white/90 active:text-indigo-200 flex items-center justify-center shadow-md active:scale-95 transition-all cursor-pointer touch-none"
                    aria-label="Mover para Esquerda"
                  >
                    <ArrowLeft size={20} />
                  </button>

                  {/* Direcional: Direita */}
                  <button
                    type="button"
                    onPointerDown={(e) => { e.preventDefault(); keysRef.current.right = true; }}
                    onPointerUp={(e) => { e.preventDefault(); keysRef.current.right = false; }}
                    onPointerLeave={(e) => { e.preventDefault(); keysRef.current.right = false; }}
                    onPointerCancel={(e) => { e.preventDefault(); keysRef.current.right = false; }}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-r-xl rounded-l-sm bg-white/10 hover:bg-white/20 active:bg-indigo-400/40 border border-white/20 text-white/90 active:text-indigo-200 flex items-center justify-center shadow-md active:scale-95 transition-all cursor-pointer touch-none"
                    aria-label="Mover para Direita"
                  >
                    <ArrowRight size={20} />
                  </button>

                  {/* Núcleo Central do Joystick */}
                  <div className="w-10 h-10 rounded-full bg-slate-950/50 border border-white/15 flex items-center justify-center pointer-events-none shadow-inner">
                    <div className="w-3.5 h-3.5 rounded-full bg-white/25" />
                  </div>
                </div>

                {/* LADO DIREITO: BOTÕES DE AÇÃO JOYSTICK (B = SPIN DASH, A = SALTAR) COM TRANSPARÊNCIA */}
                <div className="flex items-center gap-3 md:gap-5 pointer-events-auto select-none touch-none">
                  {/* Botão B: SPIN DASH (Investida de Luz) */}
                  <button
                    type="button"
                    onPointerDown={(e) => { e.preventDefault(); triggerSpinDashAction(); }}
                    className="relative group w-16 h-16 md:w-20 md:h-20 rounded-full bg-amber-500/20 active:bg-amber-500/50 hover:bg-amber-500/30 backdrop-blur-md border-2 border-amber-400/60 shadow-xl shadow-amber-500/20 flex flex-col items-center justify-center text-amber-300 active:scale-90 transition-all cursor-pointer touch-none mb-3 md:mb-5"
                    aria-label="Spin Dash / Investida de Luz"
                  >
                    <span className="absolute -top-1.5 right-1 px-1.5 py-0.2 rounded-full bg-amber-400 text-slate-950 text-[9px] font-black uppercase shadow-xs">
                      B
                    </span>
                    <Zap size={22} className="text-amber-300 drop-shadow group-active:scale-110 transition-transform" fill="currentColor" />
                    <span className="text-[9px] font-black tracking-wider uppercase mt-0.5 text-amber-200">
                      DASH
                    </span>
                  </button>

                  {/* Botão A: SALTAR / PULO DE LUZ */}
                  <button
                    type="button"
                    onPointerDown={(e) => { e.preventDefault(); keysRef.current.jump = true; }}
                    onPointerUp={(e) => { e.preventDefault(); keysRef.current.jump = false; }}
                    onPointerLeave={(e) => { e.preventDefault(); keysRef.current.jump = false; }}
                    onPointerCancel={(e) => { e.preventDefault(); keysRef.current.jump = false; }}
                    className="relative group w-18 h-18 md:w-22 md:h-22 rounded-full bg-sky-500/20 active:bg-sky-500/50 hover:bg-sky-500/30 backdrop-blur-md border-2 border-sky-400/60 shadow-xl shadow-sky-500/25 flex flex-col items-center justify-center text-sky-200 active:scale-90 transition-all cursor-pointer touch-none"
                    aria-label="Saltar"
                  >
                    <span className="absolute -top-1.5 right-1.5 px-1.5 py-0.2 rounded-full bg-sky-400 text-slate-950 text-[9px] font-black uppercase shadow-xs">
                      A
                    </span>
                    <ArrowUp size={24} className="text-sky-300 drop-shadow group-active:scale-110 transition-transform" />
                    <span className="text-[10px] font-black tracking-wider uppercase mt-0.5 text-sky-100">
                      SALTAR
                    </span>
                  </button>
                </div>
              </div>
            </>
          )}

          {/* TELA INICIAL (MENU PRINCIPAL HORIZONTAL COM SELEÇÃO DOS 8 PERSONAGENS BÍBLICOS) */}
          {gameState === 'menu' && (
            <div className="absolute inset-0 z-30 bg-gradient-to-br from-slate-950/96 via-indigo-950/92 to-slate-900/96 flex flex-col justify-between p-4 sm:p-6 md:p-7 overflow-y-auto">
              {/* Cabeçalho enxuto */}
              <div className="flex flex-wrap items-center justify-between gap-3 shrink-0 pb-2 border-b border-slate-800/80">
                <div className="flex items-baseline gap-3">
                  <h1 className="text-xl sm:text-2xl md:text-3xl font-black tracking-tight text-white leading-none">
                    CORRIDA DA SALVAÇÃO
                  </h1>
                  <span className="hidden sm:inline text-xs font-bold text-amber-400">
                    O Resgate das Almas · 16-Bit Horizontal
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-300">
                  <span className="tabular-nums">
                    Recorde: <strong className="text-amber-400">{highScore.toLocaleString('pt-BR')} Pts</strong>
                  </span>
                  <button
                    type="button"
                    onClick={enterHorizontalFullscreen}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Maximize2 size={13} /> Tela Cheia
                  </button>
                </div>
              </div>

              {/* Miolo Principal: Grade dos 8 Personagens (Esquerda) + Ficha & Iniciar (Direita) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-5 items-stretch my-auto py-3">
                {/* Coluna Esquerda: Seleção do Personagem Bíblico + Escolha de Zona */}
                <div className="lg:col-span-7 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider text-amber-300">
                        Escolha seu Personagem Bíblico (8 Heróis da Fé)
                      </h2>
                      <span className="text-[11px] text-slate-400">
                        Clique para selecionar
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {BIBLICAL_HEROES.map((hero) => {
                        const isSelected = hero.id === selectedHero.id;
                        return (
                          <button
                            key={hero.id}
                            type="button"
                            onClick={() => selectHero(hero.id)}
                            className={`relative flex flex-col items-center text-center p-2.5 rounded-xl border transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-slate-800/95 shadow-lg scale-[1.02]'
                                : 'bg-slate-900/75 border-slate-800 hover:border-slate-600 hover:bg-slate-800/60'
                            }`}
                            style={
                              isSelected
                                ? {
                                    borderColor: hero.accentHex,
                                    boxShadow: `0 0 0 1px ${hero.accentHex}66, 0 8px 20px -6px ${hero.accentHex}44`
                                  }
                                : undefined
                            }
                          >
                            {isSelected && (
                              <span
                                className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full flex items-center justify-center text-slate-950"
                                style={{ backgroundColor: hero.accentHex }}
                              >
                                <Check size={11} strokeWidth={3} />
                              </span>
                            )}
                            <HeroPortraitSvg heroId={hero.id} size={46} className="rounded-lg mb-1.5 shadow-md" />
                            <span className="text-xs font-black text-white leading-tight truncate w-full">
                              {hero.name}
                            </span>
                            <span className="text-[10px] text-slate-400 leading-tight truncate w-full mt-0.5">
                              {hero.title}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Seleção rápida dos 6 Capítulos Bíblicos (Modo História) */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Campanha Bíblica · 6 Ambientes Históricos com {selectedHero.shortName}:
                      </p>
                      <span className="text-[10px] text-amber-300 font-semibold">
                        Final em 2 Atos (Herói + Jesus)
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {ZONES.map((z, idx) => (
                        <button
                          key={z.id}
                          type="button"
                          onClick={() => startNewGame(idx, true)}
                          className="p-2 rounded-xl bg-slate-900/85 hover:bg-indigo-950/80 border border-slate-700/80 hover:border-amber-400/60 text-left transition-all cursor-pointer group"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <p className="text-[10px] font-black uppercase" style={{ color: z.accentColor }}>
                              Cap. {z.id}
                            </p>
                            <span className="text-[9px] text-slate-400 truncate">{z.location.split('·')[0]}</span>
                          </div>
                          <p className="text-[11px] font-black text-white truncate group-hover:text-amber-200 mt-0.5">
                            {z.name}
                          </p>
                          <p className="text-[10px] text-rose-400 truncate">Chefe: {z.bossName}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Coluna Direita: Detalhes Bíblicos do Personagem Selecionado + Botão Jogar */}
                <div
                  className="lg:col-span-5 bg-slate-900/90 border rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3"
                  style={{ borderColor: `${selectedHero.accentHex}55` }}
                >
                  <div className="space-y-2.5">
                    {/* Identidade do Herói */}
                    <div className="flex items-center gap-3.5">
                      <HeroPortraitSvg heroId={selectedHero.id} size={62} className="rounded-xl shrink-0 shadow-lg" />
                      <div className="min-w-0">
                        <p
                          className="text-[11px] font-bold uppercase tracking-wider"
                          style={{ color: selectedHero.accentHex }}
                        >
                          {selectedHero.title}
                        </p>
                        <h3 className="text-xl sm:text-2xl font-black text-white leading-tight truncate">
                          {selectedHero.name}
                        </h3>
                        <p className="text-[11px] text-slate-400 italic leading-snug mt-0.5">
                          {selectedHero.verse}
                        </p>
                      </div>
                    </div>

                    {/* Características Bíblicas, Habilidade e Final Exclusivo */}
                    <div className="space-y-2 text-xs border-t border-slate-800 pt-2">
                      <div>
                        <span className="font-bold text-slate-400 uppercase text-[10px] tracking-wider block">
                          Características Bíblicas
                        </span>
                        <p className="text-slate-200 leading-relaxed mt-0.5">
                          {selectedHero.biblicalTrait}
                        </p>
                      </div>
                      <div className="bg-slate-950/70 rounded-xl p-2.5 border border-slate-800">
                        <div className="flex items-center gap-1.5 font-black text-xs" style={{ color: selectedHero.accentHex }}>
                          <Sparkles size={13} />
                          <span>Dom Especial: {selectedHero.abilityName}</span>
                        </div>
                        <p className="text-[11px] text-slate-300 leading-snug mt-0.5">
                          {selectedHero.abilityDesc}
                        </p>
                      </div>
                      <div className="bg-slate-950/55 rounded-xl px-2.5 py-2 border border-slate-800/90 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1">
                            <Film size={11} /> Final Exclusivo (Parte 1 de 2)
                          </span>
                          <p className="text-[11px] font-bold text-white truncate">
                            {HERO_ENDINGS[selectedHero.id].title}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setGameState('hero_ending')}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-amber-300 shrink-0 cursor-pointer border border-amber-400/30"
                          title="Assistir ao enredo final de 2 partes deste personagem"
                        >
                          Assistir Final
                        </button>
                      </div>
                    </div>

                    {/* Barras de Atributos */}
                    <div className="space-y-1.5 pt-0.5">
                      {[
                        { label: 'Velocidade', val: selectedHero.stats.speed },
                        { label: 'Salto', val: selectedHero.stats.jump },
                        { label: 'Fé & Proteção', val: selectedHero.stats.faith }
                      ].map((attr) => (
                        <div key={attr.label} className="flex items-center gap-2.5 text-[11px]">
                          <span className="w-24 text-slate-400 font-semibold">{attr.label}</span>
                          <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{
                                width: `${(attr.val / 5) * 100}%`,
                                backgroundColor: selectedHero.accentHex
                              }}
                            />
                          </div>
                          <span className="w-6 text-right font-mono font-bold text-slate-200 tabular-nums">
                            {attr.val}/5
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Ação Principal */}
                  <button
                    type="button"
                    onClick={() => startNewGame(0, true)}
                    className="w-full py-3 px-5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-xl shadow-amber-500/20 cursor-pointer active:scale-[0.98] transition-all"
                  >
                    <Play size={17} fill="currentColor" /> Iniciar Modo História com {selectedHero.name}
                  </button>
                </div>
              </div>

              {/* Rodapé de Controles */}
              <div className="text-[11px] text-slate-400 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2 shrink-0">
                <span>Teclado: Setas/WASD (Correr) · Espaço (Saltar) · Shift ou ↓+Espaço (Spin Dash)</span>
                <span>6 Capítulos Bíblicos · Finais Exclusivos por Herói + Final Celestial com Jesus</span>
              </div>
            </div>
          )}

          {/* TELA DE MODO HISTÓRIA: PRÓLOGO DO CAPÍTULO BÍBLICO ANTES DE INICIAR A FASE */}
          {gameState === 'story_intro' && (
            <div
              className="absolute inset-0 z-30 flex flex-col justify-between p-5 sm:p-7 md:p-9 overflow-y-auto"
              style={{
                background: `linear-gradient(155deg, ${currentZone.skyTop}f4 0%, ${currentZone.skyMid}eb 55%, #020617f5 100%)`
              }}
            >
              {/* Cabeçalho do Capítulo */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className="px-2.5 py-1 rounded-lg text-[11px] font-black uppercase tracking-wider text-slate-950"
                    style={{ backgroundColor: currentZone.accentColor }}
                  >
                    {currentZone.eraLabel}
                  </span>
                  <span className="text-xs font-semibold text-slate-200 flex items-center gap-1">
                    <MapPin size={13} className="text-amber-300" /> {currentZone.location}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setGameState('menu')}
                  className="text-xs font-bold text-slate-300 hover:text-white px-3 py-1.5 rounded-lg bg-slate-950/40 hover:bg-slate-900/70 border border-white/15 cursor-pointer"
                >
                  Voltar ao Menu
                </button>
              </div>

              {/* Conteúdo Histórico & Narrativo */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 my-auto py-4 items-center">
                <div className="lg:col-span-7 space-y-3.5 text-left">
                  <div>
                    <p className="text-xs font-black uppercase tracking-widest text-amber-300">
                      {currentZone.chapterTitle}
                    </p>
                    <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight leading-none mt-1">
                      {currentZone.name}
                    </h2>
                    <p className="text-xs sm:text-sm text-amber-100/90 mt-1 font-medium">
                      {currentZone.subtitle}
                    </p>
                  </div>

                  <p className="text-sm sm:text-base text-white/95 leading-relaxed bg-slate-950/45 border border-white/15 rounded-2xl p-4">
                    {currentZone.storyBrief}
                  </p>

                  <div className="bg-slate-950/40 border border-amber-400/30 rounded-2xl p-3.5 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-amber-300">
                      <BookOpen size={13} /> Contexto Histórico-Bíblico
                    </div>
                    <p className="text-xs text-slate-200 leading-relaxed">
                      {currentZone.historicalNote}
                    </p>
                    <p className="text-xs text-amber-200 italic font-semibold pt-1">
                      {currentZone.verse}
                    </p>
                  </div>
                </div>

                {/* Coluna Direita: Fala do Personagem Selecionado + Dossiê do Chefe */}
                <div className="lg:col-span-5 space-y-3.5">
                  <div
                    className="bg-slate-950/65 backdrop-blur-md rounded-2xl p-4 border space-y-2.5"
                    style={{ borderColor: `${selectedHero.accentHex}70` }}
                  >
                    <div className="flex items-center gap-3">
                      <HeroPortraitSvg heroId={selectedHero.id} size={52} className="rounded-xl shrink-0 shadow-lg" />
                      <div>
                        <span
                          className="text-[10px] font-black uppercase tracking-wider block"
                          style={{ color: selectedHero.accentHex }}
                        >
                          Palavra de {selectedHero.name}
                        </span>
                        <span className="text-xs text-slate-300 font-semibold">{selectedHero.title}</span>
                      </div>
                    </div>
                    <p className="text-sm text-white italic leading-relaxed font-serif">
                      {HERO_CHAPTER_QUOTES[selectedHero.id]?.[currentZoneIdx] || selectedHero.verse}
                    </p>
                  </div>

                  <div className="bg-rose-950/55 backdrop-blur-md rounded-2xl p-4 border border-rose-500/40 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider text-rose-300 flex items-center gap-1">
                        <Flame size={12} /> Desafio do Capítulo
                      </span>
                      <p className="text-base font-black text-white mt-0.5">{currentZone.bossName}</p>
                      <p className="text-xs text-rose-200">{currentZone.bossTitle} · {currentZone.bossMaxHp} Pontos de Vida</p>
                    </div>
                    <div className="text-right text-[10px] text-slate-300 font-mono shrink-0">
                      <div className="text-amber-300 font-bold">
                        {currentZone.hasMovingPlatforms ? 'Plataformas Móveis' : 'Rota Clássica'}
                      </div>
                      <div>Fase 2 em 50% HP</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Botão Iniciar Capítulo */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-3">
                <span className="text-xs text-slate-300">
                  Pressione <strong className="text-amber-300">Enter</strong> ou clique ao lado para começar a fase
                </span>
                <button
                  type="button"
                  onClick={() => setGameState('playing')}
                  className="px-7 py-3.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-black text-xs sm:text-sm uppercase tracking-wider flex items-center gap-2 shadow-xl shadow-amber-500/30 cursor-pointer active:scale-95 transition-all"
                >
                  <Play size={16} fill="currentColor" /> Iniciar Capítulo {currentZone.id} <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* MODAL DE PAUSA */}
          {gameState === 'paused' && (
            <div className="absolute inset-0 z-30 bg-slate-950/85 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
              <HeroPortraitSvg heroId={selectedHero.id} size={56} className="rounded-xl mb-3 shadow-lg" />
              <h2 className="text-3xl font-black text-white mb-1">JOGO PAUSADO</h2>
              <p className="text-xs text-slate-300 mb-6">
                {selectedHero.name} · Zona {currentZone.id}: {currentZone.name}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  onClick={() => setGameState('playing')}
                  className="px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer"
                >
                  <Play size={15} fill="currentColor" /> Continuar
                </button>
                <button
                  onClick={() => startNewGame(currentZoneIdx)}
                  className="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer"
                >
                  <RotateCcw size={15} /> Reiniciar Ato
                </button>
                <button
                  onClick={() => setGameState('menu')}
                  className="px-5 py-3 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 font-bold text-xs uppercase tracking-wider cursor-pointer"
                >
                  Trocar Personagem
                </button>
              </div>
            </div>
          )}

          {/* TELA DE FASE CONCLUÍDA (ACT CLEAR TALLY ESTILO SONIC 2) */}
          {gameState === 'zone_clear' && (
            <div className="absolute inset-0 z-30 bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
              <div className="mb-3 flex items-center gap-3">
                <HeroPortraitSvg heroId={selectedHero.id} size={56} className="rounded-xl shadow-lg" />
                <div className="w-12 h-12 rounded-2xl bg-amber-400/20 border border-amber-400/40 text-amber-300 flex items-center justify-center">
                  <CheckCircle2 size={28} />
                </div>
              </div>
              <h2 className="text-3xl md:text-4xl font-black text-white tracking-tight">
                {selectedHero.shortName.toUpperCase()} VENCEU O ATO {currentZone.id}!
              </h2>
              <p className="text-xs text-amber-300 font-bold uppercase tracking-widest mt-1 mb-6">
                {currentZone.bossName} Foi Derrotado · {currentZone.name} Libertada
              </p>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 w-full max-w-md space-y-2.5 text-sm mb-6">
                <div className="flex justify-between text-slate-300">
                  <span>Personagem:</span>
                  <strong className="text-white">{selectedHero.name}</strong>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Pessoas Resgatadas no Ato:</span>
                  <strong className="text-sky-400 tabular-nums">{rescuedSouls} Almas</strong>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Bônus de Resgate:</span>
                  <strong className="text-amber-400 tabular-nums">+{(rescuedSouls * 100).toLocaleString('pt-BR')} Pts</strong>
                </div>
                <div className="flex justify-between text-slate-300 border-t border-slate-800 pt-2">
                  <span>Pontuação Total:</span>
                  <strong className="text-emerald-400 text-base tabular-nums">{score.toLocaleString('pt-BR')} Pts</strong>
                </div>
              </div>

              <button
                onClick={advanceToNextZone}
                className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center gap-2 shadow-xl cursor-pointer"
              >
                <Play size={16} fill="currentColor" /> Avançar para Zona {currentZoneIdx + 2}: {ZONES[currentZoneIdx + 1]?.name}
              </button>
            </div>
          )}

          {/* TELA DE VITÓRIA · PARTE 1 DE 2: FINAL EXCLUSIVO DO PERSONAGEM BÍBLICO */}
          {gameState === 'hero_ending' && (
            <HeroPersonalEndingCutscene
              hero={selectedHero}
              ending={HERO_ENDINGS[selectedHero.id]}
              score={score}
              totalSouls={totalRescuedAllZones > 0 ? totalRescuedAllZones : Math.max(rescuedSouls, 25)}
              onContinueToJesusEnding={() => setGameState('victory')}
              onPlayMusic={() => soundFX.playHeavenlyHymn()}
              muted={muted}
              toggleAudio={toggleAudio}
            />
          )}

          {/* TELA DE VITÓRIA · PARTE 2 DE 2: O PEQUENO FILME CELESTIAL (JESUS AO LADO DE DEUS RECEBENDO AS ALMAS NO CÉU) */}
          {gameState === 'victory' && (
            <HeavenlyVictoryCutscene
              score={score}
              totalSouls={totalRescuedAllZones > 0 ? totalRescuedAllZones : Math.max(rescuedSouls, 25)}
              heroName={selectedHero.name}
              onWatchHeroEnding={() => setGameState('hero_ending')}
              onRestart={() => startNewGame(0, true)}
              onMenu={() => setGameState('menu')}
              toggleAudio={toggleAudio}
              muted={muted}
            />
          )}

          {/* TELA DE GAME OVER */}
          {gameState === 'gameover' && (
            <div className="absolute inset-0 z-30 bg-slate-950/92 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
              <h2 className="text-4xl font-black text-rose-500 mb-2">FIM DE JORNADA</h2>
              <p className="text-xs text-slate-300 max-w-md mb-6">
                “Não temas, porque eu sou contigo; não te assombres, porque eu sou o teu Deus.” (Isaías 41:10)
              </p>
              <p className="text-lg font-black text-amber-400 mb-6">
                Pontuação Alcançada: {score.toLocaleString('pt-BR')} Pts
              </p>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => startNewGame(currentZoneIdx)}
                  className="px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer"
                >
                  <RotateCcw size={15} /> Tentar Zona {currentZone.id} Novamente
                </button>
                <button
                  onClick={() => setGameState('menu')}
                  className="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs uppercase tracking-wider cursor-pointer"
                >
                  Menu Principal
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// O PEQUENO FILME CELESTIAL: JESUS AO LADO DE DEUS RECEBENDO AS ALMAS NO CÉU
// ============================================================================
interface HeavenlyVictoryCutsceneProps {
  score: number;
  totalSouls: number;
  heroName?: string;
  onWatchHeroEnding?: () => void;
  onRestart: () => void;
  onMenu: () => void;
  toggleAudio: () => void;
  muted: boolean;
}

function HeavenlyVictoryCutscene({
  score,
  totalSouls,
  heroName,
  onWatchHeroEnding,
  onRestart,
  onMenu,
  toggleAudio,
  muted
}: HeavenlyVictoryCutsceneProps) {
  const cutsceneCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [replayKey, setReplayKey] = useState(0);

  useEffect(() => {
    soundFX.playHeavenlyHymn();
  }, [replayKey]);

  useEffect(() => {
    const canvas = cutsceneCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let t = 0;
    const W = 1280;
    const H = 720;

    // Partículas de pó de ouro e luz celestial
    const sparkles: Array<{ x: number; y: number; spd: number; size: number; alpha: number; phase: number }> = [];
    for (let i = 0; i < 60; i++) {
      sparkles.push({
        x: Math.random() * W,
        y: Math.random() * H,
        spd: 0.4 + Math.random() * 0.8,
        size: 2 + Math.random() * 3.5,
        alpha: Math.random(),
        phase: Math.random() * Math.PI * 2
      });
    }

    const render = () => {
      t++;

      // 1. Céu Celestial em Gradiente Glorioso (Púrpura imperial, Ouro resplandecente e Azul Celeste)
      const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
      skyGrad.addColorStop(0, '#0f0a2a');
      skyGrad.addColorStop(0.3, '#3b1257');
      skyGrad.addColorStop(0.65, '#b45309');
      skyGrad.addColorStop(1, '#fef08a');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, H);

      // 2. Feixes de Luz Divina (God Rays) irradiando do Trono Central
      ctx.save();
      const throneX = W * 0.68;
      const throneY = H * 0.32;
      const numRays = 18;
      for (let i = 0; i < numRays; i++) {
        const rayAngle = (Math.PI * 2 * i) / numRays + Math.sin(t * 0.008) * 0.15;
        const rayWidth = 0.08 + Math.sin(t * 0.02 + i) * 0.03;
        ctx.fillStyle = `rgba(254, 240, 138, ${0.08 + Math.sin(t * 0.03 + i) * 0.05})`;
        ctx.beginPath();
        ctx.moveTo(throneX, throneY);
        ctx.lineTo(throneX + Math.cos(rayAngle - rayWidth) * 1100, throneY + Math.sin(rayAngle - rayWidth) * 1100);
        ctx.lineTo(throneX + Math.cos(rayAngle + rayWidth) * 1100, throneY + Math.sin(rayAngle + rayWidth) * 1100);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // 3. A Nova Jerusalém no Horizonte Celestial (Torres de Cristal e Cúpulas Douradas)
      ctx.save();
      ctx.fillStyle = 'rgba(254, 240, 138, 0.22)';
      // Torres ao fundo
      const spires = [
        { x: 120, w: 55, h: 220 },
        { x: 210, w: 75, h: 290 },
        { x: 320, w: 60, h: 240 },
        { x: 420, w: 90, h: 330 },
        { x: 550, w: 80, h: 280 }
      ];
      for (const sp of spires) {
        ctx.beginPath();
        ctx.moveTo(sp.x, H * 0.6);
        ctx.lineTo(sp.x + sp.w / 2, H * 0.6 - sp.h);
        ctx.lineTo(sp.x + sp.w, H * 0.6);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // 4. As Portas Peroladas da Cidade Santa (Pearly Gates)
      ctx.save();
      const gateX = W * 0.22;
      const gateY = H * 0.52;

      // Colunas de Pérola e Jaspe
      ctx.fillStyle = '#f8fafc';
      ctx.shadowColor = '#facc15';
      ctx.shadowBlur = 18;
      ctx.fillRect(gateX - 35, gateY - 170, 32, 230);
      ctx.fillRect(gateX + 115, gateY - 170, 32, 230);
      // Arco superior de ouro fino
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(gateX + 56, gateY - 170, 75, Math.PI, 0);
      ctx.stroke();

      // Pérolas gigantes nos pilares
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(gateX - 19, gateY - 185, 20, 0, Math.PI * 2);
      ctx.arc(gateX + 131, gateY - 185, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 5. As Ruas de Ouro Transparentes como Cristal (Apocalipse 21:21)
      ctx.save();
      const goldRoad = ctx.createLinearGradient(0, H * 0.85, W, H * 0.5);
      goldRoad.addColorStop(0, 'rgba(234, 179, 8, 0.7)');
      goldRoad.addColorStop(0.5, 'rgba(254, 240, 138, 0.9)');
      goldRoad.addColorStop(1, 'rgba(255, 255, 255, 0.95)');
      ctx.fillStyle = goldRoad;
      ctx.beginPath();
      ctx.moveTo(0, H);
      ctx.lineTo(W * 0.45, H);
      ctx.lineTo(W * 0.85, H * 0.55);
      ctx.lineTo(W * 0.58, H * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 6. Nuvens de Glória Flutuantes (Shekinah)
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      for (let i = 0; i < 7; i++) {
        const cx = ((i * 240 + t * 0.3) % (W + 280)) - 140;
        const cy = H * 0.62 + Math.sin(t * 0.02 + i) * 16;
        ctx.beginPath();
        ctx.arc(cx, cy, 65, 0, Math.PI * 2);
        ctx.arc(cx + 55, cy - 20, 80, 0, Math.PI * 2);
        ctx.arc(cx + 120, cy, 65, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 7. O TRONO DE DEUS PAI (A MAJESTADE CELESTIAL - Apocalipse 4)
      ctx.save();
      // Arco-íris em redor do trono semelhante à esmeralda (Ap 4:3)
      const rainbowPulse = 180 + Math.sin(t * 0.03) * 15;
      const rainbowGrad = ctx.createRadialGradient(throneX, throneY, 50, throneX, throneY, rainbowPulse);
      rainbowGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      rainbowGrad.addColorStop(0.4, 'rgba(254, 240, 138, 0.65)');
      rainbowGrad.addColorStop(0.75, 'rgba(52, 211, 153, 0.45)');
      rainbowGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = rainbowGrad;
      ctx.beginPath();
      ctx.arc(throneX, throneY, rainbowPulse, 0, Math.PI * 2);
      ctx.fill();

      // Estrutura do Trono Celestial
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.shadowColor = '#facc15';
      ctx.shadowBlur = 30;
      ctx.beginPath();
      ctx.ellipse(throneX - 60, throneY + 30, 85, 30, 0, 0, Math.PI * 2);
      ctx.fill();

      // Resplendor Divino do Pai (Luz inacessível e gloriosa)
      const fatherGlow = ctx.createRadialGradient(throneX - 60, throneY - 15, 10, throneX - 60, throneY - 15, 95);
      fatherGlow.addColorStop(0, '#ffffff');
      fatherGlow.addColorStop(0.4, '#fef08a');
      fatherGlow.addColorStop(0.8, '#f59e0b');
      fatherGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = fatherGlow;
      ctx.beginPath();
      ctx.arc(throneX - 60, throneY - 15, 95, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 8. JESUS CRISTO À DESTRA DO PAI (RECEBENDO AS ALMAS DE BRAÇOS ABERTOS)
      ctx.save();
      const jesusX = throneX + 45;
      const jesusY = throneY + 30;

      // Auréola da Glória de Jesus
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 4;
      ctx.shadowColor = '#facc15';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(jesusX, jesusY - 60, 24, 0, Math.PI * 2);
      ctx.stroke();

      // Coroa do Rei dos Reis
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(jesusX - 16, jesusY - 74);
      ctx.lineTo(jesusX - 18, jesusY - 90);
      ctx.lineTo(jesusX - 8, jesusY - 80);
      ctx.lineTo(jesusX, jesusY - 95);
      ctx.lineTo(jesusX + 8, jesusY - 80);
      ctx.lineTo(jesusX + 18, jesusY - 90);
      ctx.lineTo(jesusX + 16, jesusY - 74);
      ctx.closePath();
      ctx.fill();

      // Cabelos e barba
      ctx.fillStyle = '#5c2d16';
      ctx.beginPath();
      ctx.arc(jesusX, jesusY - 56, 17, 0, Math.PI * 2);
      ctx.fill();

      // Rosto acolhedor e sereno de Jesus
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.arc(jesusX, jesusY - 56, 13, 0, Math.PI * 2);
      ctx.fill();

      // Olhos sorridentes e barba
      ctx.fillStyle = '#5c2d16';
      ctx.beginPath();
      ctx.arc(jesusX, jesusY - 52, 10, 0.1, Math.PI - 0.1);
      ctx.fill();
      ctx.fillStyle = '#331707';
      ctx.fillRect(jesusX - 6, jesusY - 60, 3, 3);
      ctx.fillRect(jesusX + 3, jesusY - 60, 3, 3);
      // Sorriso paternal bondoso
      ctx.strokeStyle = '#9a3412';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(jesusX, jesusY - 54, 5, 0.2, Math.PI - 0.2);
      ctx.stroke();

      // Túnica Branca Resplandecente
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#fef08a';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(jesusX - 18, jesusY - 42);
      ctx.lineTo(jesusX + 18, jesusY - 42);
      ctx.lineTo(jesusX + 28, jesusY + 45);
      ctx.lineTo(jesusX - 28, jesusY + 45);
      ctx.closePath();
      ctx.fill();

      // Manto Real Carmesim / Púrpura sobre os ombros
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(jesusX - 18, jesusY - 40);
      ctx.lineTo(jesusX - 8, jesusY - 40);
      ctx.lineTo(jesusX + 24, jesusY + 42);
      ctx.lineTo(jesusX + 12, jesusY + 44);
      ctx.closePath();
      ctx.fill();

      // Braços Abertos de Jesus em Gestor de Amor e Acolhimento
      const armWave = Math.sin(t * 0.05) * 4;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      // Braço esquerdo aberto estendido para as almas
      ctx.beginPath();
      ctx.moveTo(jesusX - 16, jesusY - 32);
      ctx.lineTo(jesusX - 52, jesusY - 18 + armWave);
      ctx.stroke();
      // Braço direito aberto acolhedor
      ctx.beginPath();
      ctx.moveTo(jesusX + 16, jesusY - 32);
      ctx.lineTo(jesusX + 52, jesusY - 18 - armWave);
      ctx.stroke();

      // Mãos com chagas de amor resplandecentes
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.arc(jesusX - 54, jesusY - 18 + armWave, 6, 0, Math.PI * 2);
      ctx.arc(jesusX + 54, jesusY - 18 - armWave, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(jesusX - 54, jesusY - 18 + armWave, 2.5, 0, Math.PI * 2);
      ctx.arc(jesusX + 54, jesusY - 18 - armWave, 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // 9. AS ALMAS COM ROSTOS VISÍVEIS ENTRANDO NO CÉU (PROCISSÃO DE JÚBILO)
      // 6 Almas com rostos humanos detalhados, sorrisos, cabelos, coroas de vida e vestes brancas
      const soulsList = [
        { name: 'Jovem Mulher', hairColor: '#6d28d9', hairStyle: 'long', crown: '#facc15', baseDist: 0.78, yOff: 0 },
        { name: 'Ancião de Barba', hairColor: '#e2e8f0', hairStyle: 'beard', crown: '#fbbf24', baseDist: 0.62, yOff: -12 },
        { name: 'Criança Alegre', hairColor: '#f59e0b', hairStyle: 'short', crown: '#fde047', baseDist: 0.48, yOff: 8 },
        { name: 'Homem Jovem', hairColor: '#1e293b', hairStyle: 'curly', crown: '#f59e0b', baseDist: 0.34, yOff: -8 },
        { name: 'Mulher Idosa', hairColor: '#cbd5e1', hairStyle: 'bun', crown: '#fbbf24', baseDist: 0.20, yOff: 4 },
        { name: 'Jovem Discípulo', hairColor: '#92400e', hairStyle: 'short', crown: '#facc15', baseDist: 0.06, yOff: -6 }
      ];

      for (let i = 0; i < soulsList.length; i++) {
        const s = soulsList[i];
        // Caminham suavemente pela rua de ouro em direção a Jesus
        const progress = ((t * 0.0035 + s.baseDist) % 1.0);
        // Coordenadas ao longo da rua de ouro que sobe da esquerda para a direita
        const startX = W * 0.12;
        const startY = H * 0.88;
        const targetX = jesusX - 70;
        const targetY = jesusY + 20;

        const soulX = startX + (targetX - startX) * progress;
        const soulY = startY + (targetY - startY) * progress + s.yOff + Math.sin(t * 0.08 + i) * 5;
        const scale = 0.65 + progress * 0.42;

        ctx.save();
        ctx.translate(soulX, soulY);
        ctx.scale(scale, scale);

        // Aura dourada em volta da alma redimida
        const soulAura = ctx.createRadialGradient(0, -18, 5, 0, -18, 38);
        soulAura.addColorStop(0, 'rgba(254, 240, 138, 0.75)');
        soulAura.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = soulAura;
        ctx.beginPath();
        ctx.arc(0, -18, 38, 0, Math.PI * 2);
        ctx.fill();

        // Vestes Brancas Purificadas (Apocalipse 7:14)
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = '#fef08a';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(-11, -8);
        ctx.lineTo(11, -8);
        ctx.lineTo(16, 28);
        ctx.lineTo(-16, 28);
        ctx.closePath();
        ctx.fill();

        // Braços erguidos em louvor e gratidão
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(-10, -5);
        ctx.lineTo(-18, -20 + Math.sin(t * 0.1 + i) * 3);
        ctx.moveTo(10, -5);
        ctx.lineTo(18, -20 - Math.sin(t * 0.1 + i) * 3);
        ctx.stroke();

        // Cabeça e Cabelos
        ctx.fillStyle = s.hairColor;
        ctx.beginPath();
        ctx.arc(0, -20, 14, 0, Math.PI * 2);
        ctx.fill();

        // Rosto Humano Iluminado e Expressivo
        ctx.fillStyle = '#fed7aa';
        ctx.beginPath();
        ctx.arc(0, -19, 10.5, 0, Math.PI * 2);
        ctx.fill();

        // Bochechas rosadas de felicidade eterna
        ctx.fillStyle = 'rgba(244, 63, 94, 0.45)';
        ctx.beginPath();
        ctx.arc(-5.5, -16.5, 2.5, 0, Math.PI * 2);
        ctx.arc(5.5, -16.5, 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Olhos sorridentes (em arco de alegria)
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(-4, -20.5, 2.5, Math.PI * 0.1, Math.PI * 0.9);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(4, -20.5, 2.5, Math.PI * 0.1, Math.PI * 0.9);
        ctx.stroke();

        // Grande sorriso de paz e contentamento
        ctx.strokeStyle = '#9a3412';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, -17, 5, 0.1, Math.PI - 0.1);
        ctx.stroke();

        // Barba caso seja o ancião
        if (s.hairStyle === 'beard') {
          ctx.fillStyle = '#e2e8f0';
          ctx.beginPath();
          ctx.arc(0, -13, 7, 0.1, Math.PI - 0.1);
          ctx.fill();
        }

        // Coroa de Ouro da Vitória (Coroa da Vida - Apocalipse 2:10)
        ctx.fillStyle = s.crown;
        ctx.beginPath();
        ctx.moveTo(-9, -29);
        ctx.lineTo(-10, -36);
        ctx.lineTo(-4, -31);
        ctx.lineTo(0, -38);
        ctx.lineTo(4, -31);
        ctx.lineTo(10, -36);
        ctx.lineTo(9, -29);
        ctx.closePath();
        ctx.fill();

        // Pequena jóia rubi ou esmeralda na coroa
        ctx.fillStyle = i % 2 === 0 ? '#ef4444' : '#10b981';
        ctx.beginPath();
        ctx.arc(0, -32, 1.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      // 10. Partículas de Pó Dourado e Centelhas Celestes Subindo
      ctx.save();
      for (const sp of sparkles) {
        sp.y -= sp.spd;
        if (sp.y < -10) {
          sp.y = H + 10;
          sp.x = Math.random() * W;
        }
        const blink = Math.abs(Math.sin(t * 0.05 + sp.phase));
        ctx.fillStyle = `rgba(254, 240, 138, ${0.4 + blink * 0.6})`;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size * (0.8 + blink * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [replayKey]);

  return (
    <div className="absolute inset-0 z-30 flex flex-col justify-between overflow-hidden bg-black select-none">
      {/* CANVAS DO FILME CELESTIAL */}
      <canvas
        ref={cutsceneCanvasRef}
        width={1280}
        height={720}
        className="w-full h-full object-contain block absolute inset-0"
      />

      {/* CABEÇALHO CINEMATOGRÁFICO DECORATIVO (FUNDO TRANSPARENTE) */}
      <div className="relative z-10 p-4 md:p-6 flex items-center justify-between bg-gradient-to-b from-slate-950/40 via-transparent to-transparent">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-400/20 border border-amber-400/40 text-amber-300 flex items-center justify-center shadow-lg shadow-amber-500/20">
            <Crown size={22} className="animate-pulse" />
          </div>
          <div>
            <span className="text-[10px] md:text-xs font-black uppercase tracking-widest text-amber-400 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
              ENREDO FINAL · PARTE 2 DE 2 · O RESGATE CONSUMADO{heroName ? ` (${heroName.toUpperCase()})` : ''}
            </span>
            <h2 className="text-sm md:text-lg font-black text-white tracking-wide leading-none mt-0.5 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
              Jesus Cristo Recebe os Redimidos nos Céus
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={toggleAudio}
            className="p-2.5 rounded-xl bg-slate-950/35 hover:bg-slate-900/60 text-amber-300 border border-amber-400/40 cursor-pointer shadow-md backdrop-blur-[2px]"
            title={muted ? 'Ativar Harpa Celestial' : 'Silenciar'}
          >
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
          <button
            onClick={() => setReplayKey(k => k + 1)}
            className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 border border-amber-400/50 text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-md backdrop-blur-[2px]"
            title="Assistir à cena celestial novamente"
          >
            <RotateCcw size={13} /> Assistir Novamente
          </button>
        </div>
      </div>

      {/* PLACA DA PROMESSA SAGRADA E CONTROLES FINAIS (FUNDO TRANSPARENTE PARA EXIBIR A ANIMAÇÃO) */}
      <div className="relative z-10 p-3 md:p-5 bg-transparent flex flex-col items-center max-w-4xl mx-auto w-full text-center space-y-2.5">
        {/* FRASE SOLICITADA PELO USUÁRIO EM DESTAQUE COM MOLDURA DOURADA E FUNDO TRANSPARENTE */}
        <div className="p-3.5 md:p-4 rounded-2xl bg-slate-950/15 border-2 border-amber-400/65 shadow-xl shadow-black/30 w-full max-w-3xl">
          <div className="flex items-center justify-center gap-2 mb-1">
            <Sparkles size={16} className="text-amber-400 animate-spin drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]" />
            <span className="text-[10px] font-black uppercase tracking-widest text-amber-300 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
              A PROMESSA ETERNA AO VENCEDOR
            </span>
            <Sparkles size={16} className="text-amber-400 animate-spin drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]" />
          </div>
          <h3 className="text-base sm:text-xl md:text-2xl font-black text-amber-300 tracking-wide font-serif leading-snug drop-shadow-[0_2px_8px_rgba(0,0,0,0.98)]">
            “Aquele que perseverar até o fim, receberá o seu galardão e herdará os céus.”
          </h3>
          <p className="text-[11px] md:text-xs text-white font-semibold italic mt-1.5 drop-shadow-[0_2px_6px_rgba(0,0,0,0.98)]">
            “Ao que vencer, dar-lhe-ei que se assente comigo no meu trono; assim como eu venci e me assentei com meu Pai no seu trono.” (Apocalipse 3:21 · Mateus 24:13 · Apocalipse 2:10)
          </p>
        </div>

        {/* ESTATÍSTICAS DO GALARDÃO COM FUNDO TRANSPARENTE */}
        <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-mono">
          <div className="bg-slate-950/25 px-3.5 py-1.5 rounded-xl border border-sky-400/50 flex items-center gap-2 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
            <Users size={14} className="text-sky-400" />
            <span className="text-white font-semibold">Almas Entrando no Céu:</span>
            <strong className="text-sky-300 text-sm">{totalSouls}</strong>
          </div>
          <div className="bg-slate-950/25 px-3.5 py-1.5 rounded-xl border border-amber-400/50 flex items-center gap-2 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
            <Trophy size={14} className="text-amber-400" />
            <span className="text-white font-semibold">Galardão Conquistado:</span>
            <strong className="text-amber-300 text-sm">{score.toLocaleString('pt-BR')} Pts</strong>
          </div>
          <div className="bg-slate-950/25 px-3.5 py-1.5 rounded-xl border border-emerald-400/50 flex items-center gap-2 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
            <Crown size={14} className="text-emerald-400" />
            <span className="text-emerald-300 font-bold uppercase">Coroa da Vida Concedida</span>
          </div>
        </div>

        {/* BOTÕES DE REVER PARTE 1, JOGAR NOVAMENTE E RETORNAR */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          {onWatchHeroEnding && heroName && (
            <button
              onClick={onWatchHeroEnding}
              className="px-4 py-2.5 rounded-xl bg-slate-900/75 hover:bg-slate-800 text-amber-200 border border-amber-400/45 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer backdrop-blur-[2px]"
            >
              <Film size={14} /> Rever Final de {heroName}
            </button>
          )}
          <button
            onClick={onRestart}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center gap-2 shadow-xl shadow-amber-500/25 active:scale-95 transition-all cursor-pointer"
          >
            <RotateCcw size={14} /> Jogar Novamente
          </button>
          <button
            onClick={onMenu}
            className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs uppercase tracking-wider transition-all cursor-pointer"
          >
            Menu Principal
          </button>
        </div>
      </div>
    </div>
  );
}

