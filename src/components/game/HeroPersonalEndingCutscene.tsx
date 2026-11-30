import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crown,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  BookOpen
} from 'lucide-react';
import { BiblicalHero, HeroPortraitSvg, drawHeroOnCanvas } from '../sonicHeroes';
import { HeroEndingScript } from './sonicCampaignData';

interface HeroPersonalEndingCutsceneProps {
  hero: BiblicalHero;
  ending: HeroEndingScript;
  score: number;
  totalSouls: number;
  onContinueToJesusEnding: () => void;
  onPlayMusic?: () => void;
  muted: boolean;
  toggleAudio: () => void;
}

export const HeroPersonalEndingCutscene: React.FC<HeroPersonalEndingCutsceneProps> = ({
  hero,
  ending,
  score,
  totalSouls,
  onContinueToJesusEnding,
  onPlayMusic,
  muted,
  toggleAudio
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [beatIndex, setBeatIndex] = useState(0);
  const [replayKey, setReplayKey] = useState(0);

  // Toca a harpa celestial ao iniciar o Ato Final (Parte 1)
  useEffect(() => {
    if (!muted && onPlayMusic) {
      onPlayMusic();
    }
  }, [muted, onPlayMusic, replayKey]);

  // Avança automaticamente entre os 3 momentos narrativos (sem pular o 3º automaticamente para o usuário curtir)
  useEffect(() => {
    if (beatIndex >= ending.beats.length - 1) return;
    const timer = window.setTimeout(() => {
      setBeatIndex((prev) => Math.min(ending.beats.length - 1, prev + 1));
    }, 6500);
    return () => window.clearTimeout(timer);
  }, [beatIndex, ending.beats.length, replayKey]);

  // Loop de renderização cinematográfica 1280x720 específica de cada herói bíblico
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1280;
    const H = 720;
    let animId = 0;
    let t = 0;

    // Partículas de luz flutuantes
    const particles = Array.from({ length: 64 }, (_, i) => ({
      x: (i * 97 + Math.random() * 140) % W,
      y: Math.random() * H,
      spd: 0.35 + (i % 5) * 0.18,
      size: 1.4 + (i % 4) * 0.85,
      phase: i * 0.7
    }));

    const render = () => {
      t++;

      // 1. Céu em gradiente temático de 3 paradas
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, ending.skyTop);
      sky.addColorStop(0.55, ending.skyMid);
      sky.addColorStop(1, ending.skyBottom);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // 2. Halo central de glória e raios giratórios suaves
      const gloryX = W * 0.5;
      const gloryY = H * 0.28;
      const halo = ctx.createRadialGradient(gloryX, gloryY, 15, gloryX, gloryY, 390);
      halo.addColorStop(0, 'rgba(255, 251, 235, 0.92)');
      halo.addColorStop(0.32, `${ending.accentHex}55`);
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(gloryX, gloryY, 390, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(gloryX, gloryY);
      ctx.rotate(t * 0.0022);
      for (let i = 0; i < 14; i++) {
        ctx.rotate((Math.PI * 2) / 14);
        ctx.fillStyle = 'rgba(255, 250, 220, 0.065)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-26, 560);
        ctx.lineTo(26, 560);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // 3. Cenário Bíblico Exclusivo por Personagem
      let heroX = W * 0.5;
      let heroY = 395;

      switch (ending.sceneTheme) {
        case 'ascension': {
          // Monte das Oliveiras + Túmulo Vazio à esquerda + Nuvens de Glória
          ctx.fillStyle = '#3f2e1f';
          ctx.beginPath();
          ctx.moveTo(0, 520);
          ctx.quadraticCurveTo(260, 410, 520, 500);
          ctx.quadraticCurveTo(860, 420, W, 510);
          ctx.lineTo(W, H);
          ctx.lineTo(0, H);
          ctx.closePath();
          ctx.fill();

          // Túmulo vazio com pedra rolada (esquerda)
          ctx.fillStyle = '#64748b';
          ctx.beginPath();
          ctx.arc(210, 470, 74, Math.PI, 0);
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.ellipse(210, 466, 30, 42, 0, 0, Math.PI * 2);
          ctx.fill();
          // Pedra rolada ao lado
          ctx.fillStyle = '#475569';
          ctx.beginPath();
          ctx.arc(298, 480, 32, 0, Math.PI * 2);
          ctx.fill();

          // Três cruzes distantes iluminadas ao amanhecer (direita)
          ctx.strokeStyle = 'rgba(254, 240, 138, 0.65)';
          ctx.lineWidth = 4;
          const crossPositions = [
            { x: 1010, y: 455, h: 55 },
            { x: 1060, y: 440, h: 78 },
            { x: 1110, y: 455, h: 55 }
          ];
          crossPositions.forEach((c) => {
            ctx.beginPath();
            ctx.moveTo(c.x, c.y);
            ctx.lineTo(c.x, c.y - c.h);
            ctx.moveTo(c.x - c.h * 0.34, c.y - c.h * 0.7);
            ctx.lineTo(c.x + c.h * 0.34, c.y - c.h * 0.7);
            ctx.stroke();
          });

          // Nuvem luminosa de ascensão sob Jesus
          const floatOffset = Math.sin(t * 0.04) * 14;
          heroY = 305 + floatOffset;
          ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
          for (let i = -2; i <= 2; i++) {
            ctx.beginPath();
            ctx.arc(heroX + i * 38, heroY + 128 + Math.abs(i) * 5, 36 - Math.abs(i) * 4, 0, Math.PI * 2);
            ctx.fill();
          }
          break;
        }

        case 'patmos_scroll': {
          // Mar Egeu cintilante + Rochedo de Patmos + 7 Castiçais de Ouro + Nova Jerusalém no céu
          // Silhueta celestial da Nova Jerusalém nas nuvens
          ctx.fillStyle = 'rgba(254, 240, 138, 0.25)';
          const towers = [480, 535, 595, 650, 710, 760];
          towers.forEach((tx, idx) => {
            const th = 70 + (idx % 3) * 35;
            ctx.fillRect(tx, 230 - th, 36, th);
            ctx.beginPath();
            ctx.arc(tx + 18, 230 - th, 18, Math.PI, 0);
            ctx.fill();
          });

          // Mar Egeu animado
          const seaGrad = ctx.createLinearGradient(0, 440, 0, H);
          seaGrad.addColorStop(0, '#0284c7');
          seaGrad.addColorStop(1, '#082f49');
          ctx.fillStyle = seaGrad;
          ctx.fillRect(0, 445, W, H - 445);

          ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
          ctx.lineWidth = 2;
          for (let r = 0; r < 6; r++) {
            const wy = 465 + r * 32;
            ctx.beginPath();
            for (let wx = 0; wx <= W; wx += 40) {
              const offset = Math.sin(wx * 0.015 + t * 0.05 + r) * 6;
              if (wx === 0) ctx.moveTo(wx, wy + offset);
              else ctx.lineTo(wx, wy + offset);
            }
            ctx.stroke();
          }

          // Sete Castiçais de Ouro (Apocalipse 1:12)
          for (let i = 0; i < 7; i++) {
            const lx = 310 + i * 110;
            const ly = 445;
            ctx.fillStyle = '#eab308';
            ctx.fillRect(lx - 4, ly - 58, 8, 58);
            ctx.fillRect(lx - 18, ly - 4, 36, 8);
            ctx.fillRect(lx - 14, ly - 62, 28, 6);
            // Chama dourada viva
            const flicker = Math.sin(t * 0.16 + i) * 3;
            const flameGrad = ctx.createRadialGradient(lx, ly - 74, 2, lx, ly - 74, 24);
            flameGrad.addColorStop(0, '#ffffff');
            flameGrad.addColorStop(0.45, '#fde047');
            flameGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
            ctx.fillStyle = flameGrad;
            ctx.beginPath();
            ctx.arc(lx, ly - 74 + flicker * 0.3, 22, 0, Math.PI * 2);
            ctx.fill();
          }

          // Rochedo de Patmos onde João contempla a visão
          ctx.fillStyle = '#334155';
          ctx.beginPath();
          ctx.moveTo(420, H);
          ctx.lineTo(500, 470);
          ctx.lineTo(780, 470);
          ctx.lineTo(860, H);
          ctx.closePath();
          ctx.fill();
          heroY = 362;
          break;
        }

        case 'pentecost': {
          // Arcos do Cenáculo em Jerusalém + Línguas de Fogo descendo + Chaves do Reino
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(0, 480, W, H - 480);

          // Colunas de pedra de Jerusalém
          for (let i = 0; i < 6; i++) {
            const cx = 130 + i * 204;
            ctx.fillStyle = 'rgba(226, 232, 240, 0.22)';
            ctx.fillRect(cx, 170, 34, 315);
            ctx.fillStyle = 'rgba(250, 204, 21, 0.45)';
            ctx.fillRect(cx - 6, 162, 46, 10);
          }

          // Línguas de fogo descendo suavemente pelo Cenáculo
          for (let i = 0; i < 12; i++) {
            const fx = 160 + i * 88 + Math.sin(t * 0.04 + i) * 14;
            const fy = 150 + ((t * 1.1 + i * 47) % 240);
            const fGrad = ctx.createRadialGradient(fx, fy, 2, fx, fy, 22);
            fGrad.addColorStop(0, '#ffffff');
            fGrad.addColorStop(0.4, '#fbbf24');
            fGrad.addColorStop(0.8, '#f97316');
            fGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
            ctx.fillStyle = fGrad;
            ctx.beginPath();
            ctx.ellipse(fx, fy, 11, 20, 0, 0, Math.PI * 2);
            ctx.fill();
          }

          // Chave Dourada Luminosa no topo
          ctx.save();
          ctx.translate(W * 0.5, 168 + Math.sin(t * 0.05) * 6);
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(-28, 0, 18, 0, Math.PI * 2);
          ctx.moveTo(-10, 0);
          ctx.lineTo(48, 0);
          ctx.moveTo(30, 0);
          ctx.lineTo(30, 14);
          ctx.moveTo(42, 0);
          ctx.lineTo(42, 18);
          ctx.stroke();
          ctx.restore();

          heroY = 372;
          break;
        }

        case 'mission_crown': {
          // Estradas & Colunas Romanas + Navio Missionário + Coroa da Justiça
          // Mar Mediterrâneo ao fundo
          ctx.fillStyle = '#7c2d12';
          ctx.fillRect(0, 440, W, 90);
          // Navio missionário navegando à direita
          const shipX = 870 + Math.sin(t * 0.025) * 28;
          const shipY = 440 + Math.sin(t * 0.06) * 4;
          ctx.fillStyle = '#451a03';
          ctx.beginPath();
          ctx.moveTo(shipX, shipY);
          ctx.lineTo(shipX + 120, shipY);
          ctx.lineTo(shipX + 96, shipY + 28);
          ctx.lineTo(shipX + 20, shipY + 28);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#fef3c7';
          ctx.beginPath();
          ctx.moveTo(shipX + 60, shipY - 75);
          ctx.quadraticCurveTo(shipX + 115, shipY - 38, shipX + 60, shipY - 8);
          ctx.closePath();
          ctx.fill();

          // Via pavimentada
          ctx.fillStyle = '#334155';
          ctx.fillRect(0, 480, W, H - 480);
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(0, 476, W, 6);

          // Coroa da Justiça flutuando acima de Paulo
          const crownY = 175 + Math.sin(t * 0.05) * 8;
          ctx.save();
          ctx.translate(W * 0.5, crownY);
          ctx.fillStyle = '#facc15';
          ctx.shadowColor = '#fde047';
          ctx.shadowBlur = 22;
          ctx.beginPath();
          ctx.moveTo(-42, 20);
          ctx.lineTo(-48, -16);
          ctx.lineTo(-20, 4);
          ctx.lineTo(0, -26);
          ctx.lineTo(20, 4);
          ctx.lineTo(48, -16);
          ctx.lineTo(42, 20);
          ctx.closePath();
          ctx.fill();
          ctx.restore();

          heroY = 370;
          break;
        }

        case 'zion_harp': {
          // Monte Sião, Muralhas de Jerusalém, Arca da Aliança e Ondas Musicais de Louvor
          ctx.fillStyle = '#3b0764';
          ctx.beginPath();
          ctx.moveTo(0, 500);
          ctx.quadraticCurveTo(320, 390, 640, 465);
          ctx.quadraticCurveTo(960, 390, W, 500);
          ctx.lineTo(W, H);
          ctx.lineTo(0, H);
          ctx.closePath();
          ctx.fill();

          // Degraus brancos do Templo de Sião
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(360, 475, 560, 26);
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(300, 501, 680, 240);

          // Arca da Aliança Dourada à direita
          const arkX = 770;
          const arkY = 425;
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(arkX, arkY, 96, 50);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(arkX - 18, arkY + 34, 132, 6);
          ctx.fillRect(arkX - 4, arkY - 6, 104, 8);
          // Asas douradas sobre a Arca
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(arkX + 28, arkY - 8, 20, Math.PI, Math.PI * 1.9);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(arkX + 68, arkY - 8, 20, Math.PI * 1.1, Math.PI * 2);
          ctx.stroke();

          // Notas musicais douradas subindo aos céus
          ctx.fillStyle = 'rgba(254, 240, 138, 0.85)';
          ctx.font = 'bold 28px serif';
          for (let i = 0; i < 7; i++) {
            const nx = 360 + i * 95 + Math.sin(t * 0.04 + i) * 18;
            const ny = 420 - ((t * 0.9 + i * 52) % 270);
            ctx.fillText(i % 2 === 0 ? '♪' : '♫', nx, ny);
          }

          heroX = W * 0.45;
          heroY = 365;
          break;
        }

        case 'egypt_reunion': {
          // 11 Estrelas + Sol e Lua (Sonho de José cumprido) + Searas Douradas de Gósen
          for (let i = 0; i < 11; i++) {
            const ang = Math.PI + (i / 10) * Math.PI;
            const sx = W * 0.5 + Math.cos(ang) * 340;
            const sy = 265 + Math.sin(ang) * 155;
            const pulse = 5 + Math.sin(t * 0.08 + i) * 2;
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.arc(sx, sy, pulse, 0, Math.PI * 2);
            ctx.fill();
          }

          // Pirâmides distantes sob o pôr do sol dourado
          ctx.fillStyle = 'rgba(6, 78, 59, 0.55)';
          [220, 920].forEach((px) => {
            ctx.beginPath();
            ctx.moveTo(px - 110, 480);
            ctx.lineTo(px, 340);
            ctx.lineTo(px + 110, 480);
            ctx.closePath();
            ctx.fill();
          });

          // Campos de trigo dourado (fartura)
          ctx.fillStyle = '#065f46';
          ctx.fillRect(0, 475, W, H - 475);
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 3;
          for (let wx = 40; wx < W; wx += 26) {
            const sway = Math.sin(t * 0.05 + wx * 0.04) * 6;
            ctx.beginPath();
            ctx.moveTo(wx, 505);
            ctx.quadraticCurveTo(wx + sway, 468, wx + sway * 1.4, 444);
            ctx.stroke();
          }

          heroY = 365;
          break;
        }

        case 'mount_nebo': {
          // Vales verdes de Canaã ao longe + Rio Jordão brilhando + Penhasco do Monte Nebo
          ctx.fillStyle = '#15803d';
          ctx.beginPath();
          ctx.moveTo(0, 520);
          ctx.quadraticCurveTo(450, 390, 920, 440);
          ctx.quadraticCurveTo(1140, 405, W, 465);
          ctx.lineTo(W, H);
          ctx.lineTo(0, H);
          ctx.closePath();
          ctx.fill();

          // Rio Jordão serpenteando até a Terra Prometida
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 14;
          ctx.beginPath();
          ctx.moveTo(760, 425);
          ctx.bezierCurveTo(850, 465, 690, 525, 860, 590);
          ctx.stroke();

          // Tábuas da Lei radiantes no horizonte
          ctx.save();
          ctx.fillStyle = 'rgba(254, 240, 138, 0.35)';
          ctx.beginPath();
          ctx.roundRect(820, 160, 44, 58, [18, 18, 4, 4]);
          ctx.roundRect(872, 160, 44, 58, [18, 18, 4, 4]);
          ctx.fill();
          ctx.restore();

          // Penhasco do Monte Nebo onde Moisés contempla Canaã
          ctx.fillStyle = '#475569';
          ctx.beginPath();
          ctx.moveTo(0, 475);
          ctx.lineTo(680, 475);
          ctx.lineTo(750, H);
          ctx.lineTo(0, H);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(0, 470, 680, 10);

          heroX = W * 0.42;
          heroY = 360;
          break;
        }

        case 'starry_covenant': {
          // Céu estrelado infinito da Promessa a Abraão + Cidade Celestial no alto + Dunas de Manre
          for (let i = 0; i < 95; i++) {
            const sx = (i * 137 + 31) % W;
            const sy = 25 + ((i * 73) % 340);
            const twinkle = 0.8 + Math.abs(Math.sin(t * 0.05 + i)) * 2.2;
            ctx.fillStyle = i % 5 === 0 ? '#fde047' : '#ffffff';
            ctx.beginPath();
            ctx.arc(sx, sy, twinkle, 0, Math.PI * 2);
            ctx.fill();
          }

          // Cidade Celestial brilhando nas nuvens altas
          ctx.fillStyle = 'rgba(254, 240, 138, 0.3)';
          for (let i = 0; i < 7; i++) {
            const cx = 440 + i * 64;
            const ch = 48 + ((i * 23) % 45);
            ctx.fillRect(cx, 250 - ch, 32, ch);
          }

          // Dunas douradas de Manre + Tenda Patriarcal à esquerda
          ctx.fillStyle = '#78350f';
          ctx.beginPath();
          ctx.moveTo(0, 500);
          ctx.quadraticCurveTo(360, 420, 740, 485);
          ctx.quadraticCurveTo(1040, 430, W, 495);
          ctx.lineTo(W, H);
          ctx.lineTo(0, H);
          ctx.closePath();
          ctx.fill();

          // Tenda de Abraão
          ctx.fillStyle = '#451a03';
          ctx.beginPath();
          ctx.moveTo(150, 485);
          ctx.lineTo(255, 395);
          ctx.lineTo(365, 485);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.moveTo(235, 485);
          ctx.lineTo(255, 440);
          ctx.lineTo(275, 485);
          ctx.closePath();
          ctx.fill();

          heroY = 368;
          break;
        }
      }

      // 4. Desenha o Herói Bíblico Escolhido em Destaque Vivo (escala 2.1x)
      ctx.save();
      const auraPulse = 78 + Math.sin(t * 0.07) * 10;
      const heroAura = ctx.createRadialGradient(heroX, heroY + 48, 8, heroX, heroY + 48, auraPulse);
      heroAura.addColorStop(0, `${hero.auraInner}aa`);
      heroAura.addColorStop(0.5, `${hero.accentHex}44`);
      heroAura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = heroAura;
      ctx.beginPath();
      ctx.arc(heroX, heroY + 48, auraPulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(heroX - 44, heroY);
      ctx.scale(2.1, 2.1);
      drawHeroOnCanvas(
        ctx,
        hero,
        {
          w: 42,
          h: 56,
          vx: 0,
          vy: 0,
          facing: 1,
          spinning: false,
          crouching: false,
          invulnerableTimer: 0,
          shield: false,
          animFrame: t * 0.06
        },
        0,
        0,
        t
      );
      ctx.restore();

      // 5. Partículas celestes subindo
      ctx.save();
      for (const pt of particles) {
        pt.y -= pt.spd;
        if (pt.y < -12) {
          pt.y = H + 12;
          pt.x = Math.random() * W;
        }
        const alpha = 0.35 + Math.abs(Math.sin(t * 0.05 + pt.phase)) * 0.65;
        ctx.fillStyle = `rgba(254, 240, 138, ${alpha})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [hero, ending, replayKey]);

  const currentBeat = ending.beats[beatIndex] || ending.beats[0];
  const isLastBeat = beatIndex >= ending.beats.length - 1;

  return (
    <div className="absolute inset-0 z-30 flex flex-col justify-between overflow-hidden bg-black select-none">
      {/* CANVAS DA CENA EXCLUSIVA DO HERÓI BÍBLICO */}
      <canvas
        ref={canvasRef}
        width={1280}
        height={720}
        className="w-full h-full object-contain block absolute inset-0"
      />

      {/* CABEÇALHO TRANSPARENTE (PARTE 1 DE 2) */}
      <div className="relative z-10 p-4 md:p-5 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-b from-slate-950/55 via-slate-950/20 to-transparent">
        <div className="flex items-center gap-3">
          <HeroPortraitSvg heroId={hero.id} size={46} className="rounded-xl shadow-lg border border-white/25" />
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md text-slate-950"
                style={{ backgroundColor: ending.accentHex }}
              >
                ENREDO FINAL · PARTE 1 DE 2
              </span>
              <span className="text-[11px] font-bold text-slate-200 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                {ending.locationLabel}
              </span>
            </div>
            <h2 className="text-sm sm:text-lg md:text-xl font-black text-white tracking-wide leading-tight mt-0.5 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
              {ending.title}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleAudio}
            className="p-2 rounded-xl bg-slate-950/45 hover:bg-slate-900/70 text-amber-300 border border-white/20 cursor-pointer backdrop-blur-[2px]"
            title={muted ? 'Ativar Áudio' : 'Silenciar'}
          >
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
          <button
            type="button"
            onClick={() => {
              setBeatIndex(0);
              setReplayKey((k) => k + 1);
            }}
            className="px-3 py-1.5 rounded-xl bg-slate-950/45 hover:bg-slate-900/70 text-slate-100 border border-white/20 text-xs font-bold flex items-center gap-1.5 cursor-pointer backdrop-blur-[2px]"
          >
            <RotateCcw size={13} /> Rever Cena
          </button>
        </div>
      </div>

      {/* CARTÃO NARRATIVO TRANSLÚCIDO NO RODAPÉ (DEIXA A ANIMAÇÃO TOTALMENTE VISÍVEL) */}
      <div className="relative z-10 p-3 md:p-5 bg-gradient-to-t from-slate-950/80 via-slate-950/45 to-transparent flex flex-col items-center w-full">
        <div
          className="w-full max-w-4xl rounded-2xl bg-slate-950/45 backdrop-blur-[4px] border p-4 md:p-5 shadow-2xl space-y-3"
          style={{ borderColor: `${ending.accentHex}77` }}
        >
          {/* Cabeçalho da Cena Atual + Indicadores dos 3 Momentos */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookOpen size={15} style={{ color: ending.accentHex }} />
              <span
                className="text-xs font-black uppercase tracking-wider"
                style={{ color: ending.accentHex }}
              >
                {ending.epilogueTag} · Ato {beatIndex + 1}/{ending.beats.length}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {ending.beats.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setBeatIndex(idx)}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    idx === beatIndex ? 'w-7 bg-amber-400' : 'w-2 bg-white/30 hover:bg-white/60'
                  }`}
                  aria-label={`Cena ${idx + 1}`}
                />
              ))}
            </div>
          </div>

          {/* Narração Bíblica */}
          <div>
            <h3 className="text-base sm:text-lg md:text-xl font-black text-white leading-snug drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
              {currentBeat.heading}
            </h3>
            <p className="text-xs sm:text-sm text-slate-100 leading-relaxed mt-1 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
              {currentBeat.narration}
            </p>
          </div>

          {/* Base Bíblica + Ponte para o Final com Jesus */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-white/15">
            <div className="text-left min-w-0">
              <p className="text-[11px] sm:text-xs text-amber-200 italic font-medium leading-snug">
                {ending.verse} <span className="not-italic font-bold text-amber-400">({ending.verseRef})</span>
              </p>
              <p className="text-[11px] text-slate-300 mt-0.5">
                {isLastBeat ? ending.bridgeToJesusText : `${totalSouls} almas resgatadas · ${score.toLocaleString('pt-BR')} pts`}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {beatIndex > 0 && (
                <button
                  type="button"
                  onClick={() => setBeatIndex((b) => Math.max(0, b - 1))}
                  className="p-2 rounded-xl bg-slate-900/75 hover:bg-slate-800 text-slate-200 border border-white/15 cursor-pointer"
                  title="Momento Anterior"
                >
                  <ChevronLeft size={16} />
                </button>
              )}

              {!isLastBeat ? (
                <>
                  <button
                    type="button"
                    onClick={() => setBeatIndex((b) => Math.min(ending.beats.length - 1, b + 1))}
                    className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs flex items-center gap-1 cursor-pointer border border-white/20"
                  >
                    Próximo <ChevronRight size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={onContinueToJesusEnding}
                    className="px-3.5 py-2 rounded-xl bg-amber-400/90 hover:bg-amber-300 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Crown size={14} /> Ir ao Final com Jesus
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={onContinueToJesusEnding}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center gap-2 shadow-xl shadow-amber-500/30 cursor-pointer animate-pulse"
                >
                  <Sparkles size={15} />
                  Continuar: Encontro Final com Jesus no Céu
                  <ChevronRight size={16} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
