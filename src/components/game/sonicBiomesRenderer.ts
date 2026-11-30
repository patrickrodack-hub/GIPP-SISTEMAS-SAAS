import { ZoneConfig } from './sonicCampaignData';

// ============================================================================
// RENDERIZADOR DE AMBIENTES BÍBLICOS EM PARALAXE MULTI-CAMADA (1280 x 720)
// ============================================================================
export function drawBiblicalBiomeBackground(
  ctx: CanvasRenderingContext2D,
  zone: ZoneConfig,
  camX: number,
  timeFrames: number,
  W: number,
  H: number
) {
  // 1. Céu em 3 paradas atmosféricas
  const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
  skyGrad.addColorStop(0, zone.skyTop);
  skyGrad.addColorStop(0.55, zone.skyMid);
  skyGrad.addColorStop(1, zone.skyBottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, W, H);

  // 2. Astro Principal (Sol, Lua ou Glória Celeste) + Camadas específicas por Bioma
  switch (zone.biome) {
    case 'desert': {
      // Sol dourado gigante do deserto
      const sunX = W * 0.76;
      const sunY = 140;
      const sunGrad = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, 190);
      sunGrad.addColorStop(0, 'rgba(254, 249, 195, 0.98)');
      sunGrad.addColorStop(0.35, 'rgba(251, 191, 36, 0.5)');
      sunGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 190, 0, Math.PI * 2);
      ctx.fill();

      // Estrelas suaves no topo do crepúsculo (Promessa a Abraão)
      ctx.fillStyle = 'rgba(254, 243, 199, 0.7)';
      for (let i = 0; i < 24; i++) {
        const sx = (i * 197 + 40) % W;
        const sy = 24 + ((i * 53) % 130);
        const r = 1.1 + Math.sin(timeFrames * 0.06 + i) * 0.7;
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(0.5, r), 0, Math.PI * 2);
        ctx.fill();
      }

      // Silhueta distante de Pirâmides / Zigurates de Ur & Tendas
      ctx.fillStyle = '#78350f';
      for (let i = -1; i < 6; i++) {
        const px = ((i * 460 - camX * 0.12) % 2760 + 2760) % 2760 - 300;
        ctx.beginPath();
        ctx.moveTo(px, 540);
        ctx.lineTo(px + 135, 310);
        ctx.lineTo(px + 270, 540);
        ctx.closePath();
        ctx.fill();
        // Lado iluminado da pirâmide
        ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
        ctx.beginPath();
        ctx.moveTo(px + 135, 310);
        ctx.lineTo(px + 180, 540);
        ctx.lineTo(px + 270, 540);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#78350f';
      }

      // Dunas em paralaxe média
      ctx.fillStyle = zone.hillColor2;
      for (let i = -1; i < 8; i++) {
        const hx = ((i * 390 - camX * 0.22) % 3120 + 3120) % 3120 - 300;
        ctx.beginPath();
        ctx.moveTo(hx - 40, 620);
        ctx.quadraticCurveTo(hx + 180, 380, hx + 430, 620);
        ctx.fill();
      }

      // Dunas frontais + Palmeiras de Oásis
      ctx.fillStyle = zone.hillColor1;
      for (let i = -1; i < 9; i++) {
        const hx = ((i * 320 - camX * 0.36) % 2880 + 2880) % 2880 - 260;
        ctx.beginPath();
        ctx.moveTo(hx - 30, 620);
        ctx.quadraticCurveTo(hx + 150, 445, hx + 350, 620);
        ctx.fill();

        // Palmeira de oásis a cada 2 dunas
        if (i % 2 === 0) {
          const tx = hx + 155;
          const ty = 468;
          ctx.strokeStyle = '#713f12';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(tx, ty + 70);
          ctx.quadraticCurveTo(tx + 8, ty + 30, tx + 2, ty);
          ctx.stroke();
          ctx.fillStyle = '#15803d';
          for (let f = -2; f <= 2; f++) {
            ctx.beginPath();
            ctx.ellipse(tx + 2 + f * 12, ty + Math.abs(f) * 3, 18, 5, f * 0.38, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = zone.hillColor1;
        }
      }

      // Partículas de areia dourada soprando ao vento
      ctx.fillStyle = 'rgba(254, 240, 138, 0.35)';
      for (let i = 0; i < 28; i++) {
        const sx = ((i * 93 - timeFrames * 3.2 - camX * 0.5) % W + W) % W;
        const sy = 180 + ((i * 67 + Math.sin(timeFrames * 0.04 + i) * 20) % 380);
        ctx.fillRect(sx, sy, 6, 1.5);
      }
      break;
    }

    case 'red_sea': {
      // Coluna de Fogo & Nuvem de Glória no horizonte
      const pillarX = W * 0.8;
      const fireGrad = ctx.createLinearGradient(pillarX, 0, pillarX, 540);
      fireGrad.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
      fireGrad.addColorStop(0.45, 'rgba(251, 146, 60, 0.55)');
      fireGrad.addColorStop(1, 'rgba(251, 146, 60, 0.08)');
      ctx.fillStyle = fireGrad;
      ctx.fillRect(pillarX - 36, 0, 72, 540);

      // Halo da Coluna de Fogo
      const halo = ctx.createRadialGradient(pillarX, 220, 20, pillarX, 220, 200);
      halo.addColorStop(0, 'rgba(254, 249, 195, 0.65)');
      halo.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(pillarX, 220, 200, 0, Math.PI * 2);
      ctx.fill();

      // MURALHA DE ÁGUA DO MAR VERMELHO (Camada traseira translúcida ondulando!)
      const wallGrad = ctx.createLinearGradient(0, 155, 0, 560);
      wallGrad.addColorStop(0, 'rgba(103, 232, 249, 0.72)');
      wallGrad.addColorStop(0.25, 'rgba(14, 165, 233, 0.65)');
      wallGrad.addColorStop(1, 'rgba(8, 47, 73, 0.88)');
      ctx.fillStyle = wallGrad;
      ctx.beginPath();
      ctx.moveTo(0, 620);
      for (let x = 0; x <= W + 40; x += 40) {
        const waveY = 175 + Math.sin((x + camX * 0.25) * 0.015 + timeFrames * 0.06) * 16;
        ctx.lineTo(x, waveY);
      }
      ctx.lineTo(W, 620);
      ctx.closePath();
      ctx.fill();

      // Crista de espuma branca na muralha de água
      ctx.strokeStyle = 'rgba(240, 249, 255, 0.85)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      for (let x = 0; x <= W + 40; x += 32) {
        const waveY = 175 + Math.sin((x + camX * 0.25) * 0.015 + timeFrames * 0.06) * 16;
        if (x === 0) ctx.moveTo(x, waveY);
        else ctx.lineTo(x, waveY);
      }
      ctx.stroke();

      // Peixes e bolhas brilhando dentro da parede de água
      ctx.fillStyle = 'rgba(224, 242, 254, 0.35)';
      for (let i = 0; i < 24; i++) {
        const bx = ((i * 117 - camX * 0.3) % W + W) % W;
        const by = 220 + ((i * 49 - timeFrames * 0.9) % 280 + 280) % 280;
        ctx.beginPath();
        ctx.arc(bx, by, 3 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }

      // Segunda onda frontal mais próxima
      ctx.fillStyle = 'rgba(6, 182, 212, 0.32)';
      ctx.beginPath();
      ctx.moveTo(0, 620);
      for (let x = 0; x <= W + 40; x += 40) {
        const wy = 265 + Math.cos((x + camX * 0.4) * 0.018 - timeFrames * 0.05) * 14;
        ctx.lineTo(x, wy);
      }
      ctx.lineTo(W, 620);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'jerusalem': {
      // Sol matinal sobre Sião
      const sunGrad = ctx.createRadialGradient(W * 0.78, 120, 14, W * 0.78, 120, 155);
      sunGrad.addColorStop(0, 'rgba(254, 249, 195, 0.95)');
      sunGrad.addColorStop(0.5, 'rgba(250, 204, 21, 0.3)');
      sunGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(W * 0.78, 120, 155, 0, Math.PI * 2);
      ctx.fill();

      // Nuvens luminosas
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      for (let i = 0; i < 6; i++) {
        const cx = ((i * 280 - camX * 0.08 + timeFrames * 0.2) % (W + 300) + (W + 300)) % (W + 300) - 150;
        const cy = 70 + (i % 3) * 45;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 62, 18, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 34, cy - 8, 42, 16, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Muralhas de Pedra Branca e Cúpulas Douradas de Jerusalém (Paralaxe média)
      for (let i = -1; i < 6; i++) {
        const jx = ((i * 420 - camX * 0.2) % 2520 + 2520) % 2520 - 260;
        // Muralha principal
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(jx, 340, 290, 220);
        // Ameias da muralha
        for (let b = 0; b < 9; b++) {
          ctx.fillRect(jx + b * 32, 326, 20, 16);
        }
        // Cúpula Dourada do Templo
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(jx + 145, 326, 48, Math.PI, 0);
        ctx.fill();
        ctx.strokeStyle = '#ca8a04';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Arcos da fachada
        ctx.fillStyle = '#94a3b8';
        for (let a = 0; a < 4; a++) {
          ctx.beginPath();
          ctx.arc(jx + 45 + a * 66, 415, 18, Math.PI, 0);
          ctx.fillRect(jx + 27 + a * 66, 415, 36, 42);
          ctx.fill();
        }
      }

      // Colinas verdes de Judá + Oliveiras em primeiro plano paralaxe
      ctx.fillStyle = zone.hillColor1;
      for (let i = -1; i < 9; i++) {
        const hx = ((i * 310 - camX * 0.36) % 2790 + 2790) % 2790 - 220;
        ctx.beginPath();
        ctx.arc(hx + 150, 575, 155, Math.PI, 0);
        ctx.fill();
      }
      break;
    }

    case 'babylon': {
      // Lua rubra / clarão das fornalhas
      const moonGrad = ctx.createRadialGradient(W * 0.24, 130, 12, W * 0.24, 130, 135);
      moonGrad.addColorStop(0, 'rgba(253, 186, 116, 0.92)');
      moonGrad.addColorStop(0.45, 'rgba(194, 65, 12, 0.35)');
      moonGrad.addColorStop(1, 'rgba(194, 65, 12, 0)');
      ctx.fillStyle = moonGrad;
      ctx.beginPath();
      ctx.arc(W * 0.24, 130, 135, 0, Math.PI * 2);
      ctx.fill();

      // Zigurates e Torres da Babilônia em degraus
      for (let i = -1; i < 6; i++) {
        const zx = ((i * 440 - camX * 0.18) % 2640 + 2640) % 2640 - 280;
        ctx.fillStyle = '#1e1b4b';
        ctx.fillRect(zx, 420, 260, 150);
        ctx.fillRect(zx + 34, 340, 192, 85);
        ctx.fillRect(zx + 72, 265, 116, 80);
        // Janelas em brasa / tochas
        ctx.fillStyle = '#f97316';
        for (let w = 0; w < 4; w++) {
          ctx.fillRect(zx + 52 + w * 44, 365, 14, 24);
        }
        // Braseiro flamejante no topo
        const flameH = 18 + Math.sin(timeFrames * 0.2 + i) * 7;
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.moveTo(zx + 115, 265);
        ctx.lineTo(zx + 130, 265 - flameH);
        ctx.lineTo(zx + 145, 265);
        ctx.fill();
      }

      // Colunas de bronze escuras em paralaxe média
      ctx.fillStyle = zone.hillColor1;
      for (let i = -1; i < 8; i++) {
        const bx = ((i * 340 - camX * 0.32) % 2720 + 2720) % 2720 - 200;
        ctx.fillRect(bx, 380, 52, 240);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(bx - 6, 376, 64, 10);
        ctx.fillStyle = zone.hillColor1;
      }

      // Faiscas e brasas subindo da fornalha
      for (let i = 0; i < 36; i++) {
        const ex = ((i * 89 + Math.sin(timeFrames * 0.05 + i) * 28 - camX * 0.45) % W + W) % W;
        const ey = ((H - ((timeFrames * (1.4 + (i % 3) * 0.6) + i * 71) % H)) + H) % H;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(251, 146, 60, 0.8)' : 'rgba(253, 224, 71, 0.75)';
        ctx.beginPath();
        ctx.arc(ex, ey, 2 + (i % 2.5), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'galilee': {
      // Lua cheia prateada refletindo no Mar da Galileia
      const moonX = W * 0.72;
      const moonY = 125;
      const moonHalo = ctx.createRadialGradient(moonX, moonY, 18, moonX, moonY, 165);
      moonHalo.addColorStop(0, 'rgba(248, 250, 252, 0.96)');
      moonHalo.addColorStop(0.35, 'rgba(125, 211, 252, 0.42)');
      moonHalo.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = moonHalo;
      ctx.beginPath();
      ctx.arc(moonX, moonY, 165, 0, Math.PI * 2);
      ctx.fill();

      // Estrelas noturnas da Galileia
      ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
      for (let i = 0; i < 40; i++) {
        const sx = (i * 173 + 25) % W;
        const sy = 18 + ((i * 47) % 210);
        ctx.beginPath();
        ctx.arc(sx, sy, 1.3 + (i % 2) * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Montes suaves ao redor do Lago de Genesaré
      ctx.fillStyle = '#172554';
      for (let i = -1; i < 8; i++) {
        const hx = ((i * 390 - camX * 0.16) % 3120 + 3120) % 3120 - 250;
        ctx.beginPath();
        ctx.arc(hx + 195, 430, 175, Math.PI, 0);
        ctx.fill();
      }

      // Águas reluzentes do Mar da Galileia (espelho de luar)
      const lakeGrad = ctx.createLinearGradient(0, 410, 0, H);
      lakeGrad.addColorStop(0, '#0284c7');
      lakeGrad.addColorStop(0.5, '#0369a1');
      lakeGrad.addColorStop(1, '#0c4a6e');
      ctx.fillStyle = lakeGrad;
      ctx.fillRect(0, 410, W, H - 410);

      // Reflexos cintilantes da lua na água
      ctx.fillStyle = 'rgba(224, 242, 254, 0.45)';
      for (let r = 0; r < 14; r++) {
        const rw = 120 - r * 6 + Math.sin(timeFrames * 0.08 + r) * 14;
        ctx.fillRect(moonX - rw / 2, 420 + r * 14, rw, 4);
      }

      // Barcos de pescadores da Galileia navegando suavemente
      for (let i = 0; i < 4; i++) {
        const bx = ((i * 460 - camX * 0.28 + timeFrames * 0.35) % (W + 400) + (W + 400)) % (W + 400) - 180;
        const by = 432 + Math.sin(timeFrames * 0.06 + i * 2) * 4;
        ctx.fillStyle = '#3f2212';
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + 76, by);
        ctx.lineTo(bx + 62, by + 18);
        ctx.lineTo(bx + 14, by + 18);
        ctx.closePath();
        ctx.fill();
        // Mastro e vela
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(bx + 38, by);
        ctx.lineTo(bx + 38, by - 46);
        ctx.stroke();
        ctx.fillStyle = 'rgba(254, 243, 199, 0.82)';
        ctx.beginPath();
        ctx.moveTo(bx + 40, by - 44);
        ctx.quadraticCurveTo(bx + 70, by - 24, bx + 40, by - 8);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case 'patmos': {
      // Aurora Celestial e Raios de Glória da Nova Jerusalém
      const gloryX = W * 0.5;
      const gloryY = 120;
      const gloryGrad = ctx.createRadialGradient(gloryX, gloryY, 20, gloryX, gloryY, 360);
      gloryGrad.addColorStop(0, 'rgba(254, 249, 195, 0.95)');
      gloryGrad.addColorStop(0.35, 'rgba(251, 191, 36, 0.42)');
      gloryGrad.addColorStop(0.7, 'rgba(225, 29, 72, 0.16)');
      gloryGrad.addColorStop(1, 'rgba(46, 16, 101, 0)');
      ctx.fillStyle = gloryGrad;
      ctx.beginPath();
      ctx.arc(gloryX, gloryY, 360, 0, Math.PI * 2);
      ctx.fill();

      // Raios de luz girando suavemente no céu
      ctx.save();
      ctx.translate(gloryX, gloryY);
      ctx.rotate(timeFrames * 0.0025);
      for (let i = 0; i < 12; i++) {
        ctx.rotate(Math.PI / 6);
        ctx.fillStyle = 'rgba(254, 240, 138, 0.07)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-28, 520);
        ctx.lineTo(28, 520);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Pilares Flutuantes do Santuário Celestial (Estilo Sky Sanctuary + Apocalipse)
      for (let i = -1; i < 7; i++) {
        const px = ((i * 340 - camX * 0.22) % 2380 + 2380) % 2380 - 200;
        const floatY = Math.sin(timeFrames * 0.035 + i) * 10;
        ctx.fillStyle = 'rgba(248, 250, 252, 0.28)';
        ctx.fillRect(px, 210 + floatY, 38, 360);
        ctx.fillStyle = 'rgba(250, 204, 21, 0.55)';
        ctx.fillRect(px - 8, 204 + floatY, 54, 10);
      }

      // Nuvens douradas e pó estelar
      ctx.fillStyle = 'rgba(254, 243, 199, 0.45)';
      for (let i = 0; i < 34; i++) {
        const sx = ((i * 111 - camX * 0.35 + timeFrames * 0.6) % W + W) % W;
        const sy = 50 + ((i * 59) % 450);
        ctx.beginPath();
        ctx.arc(sx, sy, 1.8 + (i % 2.2), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
  }
}

// ============================================================================
// RENDERIZAÇÃO DE PLATAFORMAS TEMÁTICAS POR BIOMA BÍBLICO
// ============================================================================
export function drawBiomePlatform(
  ctx: CanvasRenderingContext2D,
  zone: ZoneConfig,
  plat: { x: number; y: number; w: number; h: number; type: string },
  sx: number
) {
  // Base quadriculada clássica 16-bit com paleta do bioma
  ctx.fillStyle = zone.groundCheck1;
  ctx.fillRect(sx, plat.y, plat.w, plat.h);

  const tileSize = 32;
  ctx.fillStyle = zone.groundCheck2;
  for (let tx = 0; tx < plat.w; tx += tileSize) {
    for (let ty = 14; ty < Math.min(plat.h, 170); ty += tileSize) {
      if ((tx / tileSize + Math.floor(ty / tileSize)) % 2 === 0) {
        ctx.fillRect(sx + tx, plat.y + ty, Math.min(tileSize, plat.w - tx), tileSize);
      }
    }
  }

  // Topo vibrante temático do terreno
  ctx.fillStyle = zone.groundTop;
  ctx.fillRect(sx, plat.y, plat.w, 14);
  ctx.fillStyle = 'rgba(255,255,255,0.32)';
  ctx.fillRect(sx, plat.y, plat.w, 4);

  // Detalhe especial para plataformas móveis (indicador luminoso nas bordas)
  if (plat.type === 'moving') {
    ctx.fillStyle = zone.accentColor;
    ctx.fillRect(sx + 4, plat.y + 15, plat.w - 8, 4);
  }
}
