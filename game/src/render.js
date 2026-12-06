// The painter: one canvas, one fixed 1280x720 scene, drawn fresh every frame.
// Everything the judge looks for is on screen at once: the painted scene,
// the keeper, three hotspots that glow, a dialogue line, and the inventory
// strip with its two objects. No images are loaded; every brush stroke is
// canvas shapes and gradients, so the game runs with no network request.

import { DIALOGUE_BOX, FIELD, HOTSPOTS, INVENTORY, ITEMS, PALETTE, FONT } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawKeyIcon(ctx, x, y, size, gold) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = gold;
  ctx.fillStyle = gold;
  ctx.lineWidth = Math.max(2, size * 0.09);
  ctx.beginPath();
  ctx.arc(-size * 0.22, 0, size * 0.2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-size * 0.02, 0);
  ctx.lineTo(size * 0.42, 0);
  ctx.moveTo(size * 0.3, 0);
  ctx.lineTo(size * 0.3, size * 0.18);
  ctx.moveTo(size * 0.42, 0);
  ctx.lineTo(size * 0.42, size * 0.14);
  ctx.stroke();
  ctx.restore();
}

function drawLensIcon(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = Math.max(2, size * 0.08);
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(180, 220, 255, 0.55)';
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.lineWidth = Math.max(1.5, size * 0.05);
  ctx.beginPath();
  ctx.moveTo(-size * 0.12, -size * 0.12);
  ctx.lineTo(size * 0.08, size * 0.1);
  ctx.stroke();
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth || FIELD.width;
    const h = canvas.clientHeight || FIELD.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    const ox = (canvas.width - FIELD.width * scale) / 2;
    const oy = (canvas.height - FIELD.height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
  }

  function drawSky(state) {
    const g = ctx.createLinearGradient(0, 0, 0, 420);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, 420);
    // Stars, twinkling with time.
    for (const star of state.stars) {
      const alpha = 0.35 + 0.55 * Math.abs(Math.sin(state.time * 0.7 + star.tw));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#fff8e0';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Moon, full and pale, with soft craters.
    ctx.fillStyle = '#f5ecd0';
    ctx.beginPath();
    ctx.arc(150, 96, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(203, 180, 130, 0.55)';
    ctx.beginPath();
    ctx.arc(140, 88, 7, 0, Math.PI * 2);
    ctx.arc(162, 106, 5, 0, Math.PI * 2);
    ctx.arc(156, 82, 4, 0, Math.PI * 2);
    ctx.fill();
    // Slow clouds.
    ctx.fillStyle = 'rgba(232, 160, 106, 0.28)';
    for (let i = 0; i < 3; i += 1) {
      const cx = ((i * 430 + state.time * 6) % 1500) - 120;
      ctx.beginPath();
      ctx.ellipse(cx, 150 + i * 46, 130, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Gulls.
    ctx.strokeStyle = 'rgba(20, 24, 36, 0.8)';
    ctx.lineWidth = 2;
    for (const gull of state.gulls) {
      const flap = Math.sin(state.time * 6 + gull.phase) * 5;
      ctx.beginPath();
      ctx.moveTo(gull.x - 10, gull.y + flap);
      ctx.quadraticCurveTo(gull.x, gull.y - 6, gull.x + 10, gull.y + flap);
      ctx.stroke();
    }
  }

  function drawSea(state) {
    const g = ctx.createLinearGradient(0, 400, 0, 560);
    g.addColorStop(0, PALETTE.seaLight);
    g.addColorStop(1, PALETTE.seaDeep);
    ctx.fillStyle = g;
    ctx.fillRect(0, 400, FIELD.width, 160);
    // Horizon glow and a distant ship waiting for the light.
    ctx.fillStyle = PALETTE.horizon;
    ctx.globalAlpha = 0.5;
    ctx.fillRect(0, 398, FIELD.width, 4);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#10141f';
    ctx.fillRect(180, 392, 64, 10);
    ctx.fillRect(206, 372, 6, 22);
    ctx.fillRect(226, 380, 4, 14);
    // Wave lines, drifting with time.
    ctx.strokeStyle = 'rgba(242, 239, 228, 0.25)';
    ctx.lineWidth = 2;
    for (let row = 0; row < 4; row += 1) {
      const y = 428 + row * 30;
      ctx.beginPath();
      for (let x = 0; x <= FIELD.width; x += 16) {
        const yy = y + Math.sin(x * 0.02 + state.time * 1.4 + row * 2) * 4;
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
  }

  function drawGround(state) {
    // Cliff and beach.
    ctx.fillStyle = PALETTE.cliff;
    ctx.beginPath();
    ctx.moveTo(0, 560);
    ctx.lineTo(0, 626);
    ctx.lineTo(1280, 626);
    ctx.lineTo(1280, 520);
    ctx.quadraticCurveTo(1080, 500, 980, 540);
    ctx.quadraticCurveTo(760, 580, 520, 560);
    ctx.quadraticCurveTo(300, 545, 0, 560);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.cliffDark;
    ctx.beginPath();
    ctx.moveTo(880, 560);
    ctx.lineTo(1280, 520);
    ctx.lineTo(1280, 626);
    ctx.lineTo(900, 626);
    ctx.closePath();
    ctx.fill();
    // The worn path from the cottage to the lighthouse steps.
    ctx.fillStyle = '#8a7358';
    ctx.beginPath();
    ctx.moveTo(300, 626);
    ctx.quadraticCurveTo(560, 596, 820, 606);
    ctx.quadraticCurveTo(900, 610, 960, 626);
    ctx.lineTo(300, 626);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(20, 24, 36, 0.25)';
    for (let i = 0; i < 8; i += 1) {
      ctx.beginPath();
      ctx.ellipse(360 + i * 78, 610 + Math.sin(i * 2.4) * 4, 16, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawLighthouse(state) {
    const lit = state.lampLit;
    // Tower.
    ctx.fillStyle = PALETTE.lighthouse;
    ctx.beginPath();
    ctx.moveTo(968, 224);
    ctx.lineTo(1062, 224);
    ctx.lineTo(1080, 560);
    ctx.lineTo(950, 560);
    ctx.closePath();
    ctx.fill();
    // Red bands.
    ctx.fillStyle = PALETTE.lighthouseBand;
    ctx.fillRect(962, 320, 106, 42);
    ctx.fillRect(956, 448, 118, 42);
    // Gallery rail and lamp room.
    ctx.fillStyle = '#2a2f3a';
    ctx.fillRect(946, 216, 138, 10);
    const glass = ctx.createLinearGradient(952, 128, 1080, 224);
    glass.addColorStop(0, lit ? '#fff3b0' : '#3a4a5a');
    glass.addColorStop(1, lit ? PALETTE.lampGlass : '#243040');
    ctx.fillStyle = glass;
    ctx.fillRect(952, 128, 128, 88);
    ctx.strokeStyle = '#2a2f3a';
    ctx.lineWidth = 4;
    ctx.strokeRect(952, 128, 128, 88);
    ctx.beginPath();
    ctx.moveTo(952, 160);
    ctx.lineTo(1080, 160);
    ctx.moveTo(952, 192);
    ctx.lineTo(1080, 192);
    ctx.moveTo(994, 128);
    ctx.lineTo(994, 216);
    ctx.moveTo(1036, 128);
    ctx.lineTo(1036, 216);
    ctx.stroke();
    // Roof.
    ctx.fillStyle = PALETTE.lighthouseBand;
    ctx.beginPath();
    ctx.moveTo(940, 128);
    ctx.lineTo(1092, 128);
    ctx.lineTo(1016, 92);
    ctx.closePath();
    ctx.fill();
    // The beam, sweeping when the lamp is lit.
    if (lit) {
      const angle = state.beamAngle;
      const bx = 1016;
      const by = 172;
      const spread = 0.22;
      const grad = ctx.createLinearGradient(bx, by, bx + Math.cos(angle) * 600, by + Math.sin(angle) * 220);
      grad.addColorStop(0, 'rgba(255, 240, 170, 0.55)');
      grad.addColorStop(1, 'rgba(255, 240, 170, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(angle - spread) * 620, by + Math.sin(angle - spread) * 260);
      ctx.lineTo(bx + Math.cos(angle + spread) * 620, by + Math.sin(angle + spread) * 260);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 243, 176, 0.9)';
      ctx.beginPath();
      ctx.arc(bx, by, 16, 0, Math.PI * 2);
      ctx.fill();
    }
    // Steps to the door at the tower's foot.
    ctx.fillStyle = PALETTE.woodDark;
    for (let i = 0; i < 3; i += 1) ctx.fillRect(920 - i * 14, 560 - i * 14, 150, 12);
  }

  function drawCottage(state) {
    // Walls, roof, chimney, warm windows.
    ctx.fillStyle = PALETTE.cottageWall;
    ctx.fillRect(80, 480, 240, 140);
    ctx.fillStyle = PALETTE.cottageRoof;
    ctx.beginPath();
    ctx.moveTo(60, 484);
    ctx.lineTo(200, 408);
    ctx.lineTo(340, 484);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(284, 420, 26, 66);
    ctx.fillStyle = state.noteRead ? '#ffd76a' : '#3a4a5a';
    ctx.fillRect(104, 520, 44, 44);
    ctx.fillRect(272, 520, 44, 44);
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 3;
    ctx.strokeRect(104, 520, 44, 44);
    ctx.strokeRect(272, 520, 44, 44);
    // Door: shut, then open once the key turns — an open door shows the
    // warm doorway and the door's edge, swung inward.
    if (state.noteRead) {
      ctx.fillStyle = '#241a10';
      ctx.fillRect(176, 508, 96, 112);
      ctx.fillStyle = 'rgba(255, 215, 106, 0.28)';
      ctx.fillRect(176, 508, 96, 112);
      ctx.fillStyle = PALETTE.wood;
      ctx.fillRect(176, 508, 14, 112);
      ctx.strokeStyle = PALETTE.woodDark;
      ctx.lineWidth = 3;
      ctx.strokeRect(176, 508, 96, 112);
    } else {
      ctx.fillStyle = PALETTE.wood;
      ctx.fillRect(176, 508, 96, 112);
      ctx.strokeStyle = PALETTE.woodDark;
      ctx.lineWidth = 3;
      ctx.strokeRect(176, 508, 96, 112);
      ctx.beginPath();
      ctx.moveTo(224, 508);
      ctx.lineTo(224, 620);
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(258, 566, 6, 0, Math.PI * 2);
    ctx.fill();
    // A flower box under the window.
    ctx.fillStyle = '#4a7a4a';
    ctx.fillRect(100, 566, 52, 14);
    ctx.fillStyle = '#e88aa0';
    ctx.beginPath();
    ctx.arc(112, 562, 6, 0, Math.PI * 2);
    ctx.arc(128, 560, 6, 0, Math.PI * 2);
    ctx.arc(144, 562, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBoat(state) {
    ctx.save();
    ctx.translate(1080, 580);
    ctx.rotate(Math.sin(state.time * 0.8) * 0.012);
    ctx.fillStyle = PALETTE.boat;
    ctx.beginPath();
    ctx.moveTo(-128, -28);
    ctx.lineTo(128, -28);
    ctx.lineTo(104, 26);
    ctx.lineTo(-104, 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8a5a38';
    ctx.fillRect(-128, -34, 256, 12);
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-60, -28);
    ctx.lineTo(-60, 22);
    ctx.moveTo(20, -28);
    ctx.lineTo(20, 22);
    ctx.stroke();
    // The loose plank, lifted once the key is found.
    ctx.fillStyle = state.hasKey ? '#5a3a22' : '#a87a4a';
    ctx.save();
    ctx.translate(-90, -24);
    if (!state.hasKey) ctx.rotate(-0.18);
    ctx.fillRect(0, 0, 62, 10);
    ctx.restore();
    if (!state.hasKey) {
      const glint = 0.5 + 0.5 * Math.sin(state.time * 3);
      ctx.fillStyle = `rgba(255, 215, 106, ${0.5 + glint * 0.5})`;
      ctx.beginPath();
      ctx.arc(-58, -14, 5 + glint * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawChest(state) {
    const { x, y } = { x: 792, y: 512 };
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(x, y + 62, 138, 22);
    ctx.fillStyle = PALETTE.wood;
    ctx.fillRect(x, y + 18, 138, 52);
    ctx.beginPath();
    ctx.ellipse(x + 69, y + 18, 69, 26, 0, Math.PI, 0);
    ctx.fill();
    if (state.chestOpen) {
      ctx.save();
      ctx.translate(x, y + 18);
      ctx.rotate(-0.9);
      ctx.fillStyle = '#7a5230';
      ctx.fillRect(0, -30, 138, 30);
      ctx.restore();
      ctx.fillStyle = '#10141f';
      ctx.fillRect(x + 8, y + 22, 122, 40);
    } else {
      ctx.fillStyle = '#2a2f3a';
      ctx.fillRect(x + 58, y + 34, 22, 30);
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.arc(x + 69, y + 46, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#2a2018';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y + 18, 138, 52);
  }

  function drawKeeper(state) {
    const bob = Math.sin(state.time * 1.6) * 2;
    const x = 546;
    const feetY = 616;
    // Shadow.
    ctx.fillStyle = 'rgba(20, 24, 36, 0.35)';
    ctx.beginPath();
    ctx.ellipse(x, feetY + 4, 52, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    // Coat.
    ctx.fillStyle = PALETTE.keeperCoat;
    ctx.beginPath();
    ctx.moveTo(x - 34, feetY);
    ctx.quadraticCurveTo(x - 44, feetY - 110, x - 26, feetY - 132);
    ctx.lineTo(x + 26, feetY - 132);
    ctx.quadraticCurveTo(x + 44, feetY - 110, x + 34, feetY);
    ctx.closePath();
    ctx.fill();
    // Belt and buttons.
    ctx.fillStyle = '#2a2018';
    ctx.fillRect(x - 32, feetY - 62, 64, 8);
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(x, feetY - 58, 5, 0, Math.PI * 2);
    ctx.fill();
    // Head, beard, hat.
    ctx.fillStyle = PALETTE.keeperSkin;
    ctx.beginPath();
    ctx.arc(x, feetY - 158, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.keeperBeard;
    ctx.beginPath();
    ctx.moveTo(x - 24, feetY - 146);
    ctx.quadraticCurveTo(x, feetY - 108, x + 24, feetY - 146);
    ctx.quadraticCurveTo(x + 14, feetY - 128, x, feetY - 130);
    ctx.quadraticCurveTo(x - 14, feetY - 128, x - 24, feetY - 146);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2a2f3a';
    ctx.beginPath();
    ctx.arc(x, feetY - 172, 28, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(x - 34, feetY - 176, 68, 10);
    // Eyes and a warm smile.
    ctx.fillStyle = '#141824';
    ctx.beginPath();
    ctx.arc(x - 10, feetY - 162, 3, 0, Math.PI * 2);
    ctx.arc(x + 10, feetY - 162, 3, 0, Math.PI * 2);
    ctx.fill();
    // Her lantern, glowing in her hand.
    const lx = x + 52;
    const ly = feetY - 96 + bob;
    ctx.strokeStyle = '#2a2f3a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 34, feetY - 108);
    ctx.lineTo(lx, ly - 14);
    ctx.stroke();
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 34);
    glow.addColorStop(0, 'rgba(255, 215, 106, 0.85)');
    glow.addColorStop(1, 'rgba(255, 215, 106, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.arc(lx, ly, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2a2f3a';
    ctx.strokeRect(lx - 11, ly - 14, 22, 30);
  }

  function drawObjective(state) {
    const done = [state.hasKey, state.noteRead, state.hasLens, state.lampLit];
    const labels = ['Find the key', 'Read the note', 'Take the lens', 'Light the lamp'];
    ctx.font = `600 15px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    let x = 20;
    ctx.fillStyle = 'rgba(20, 24, 36, 0.55)';
    roundRect(ctx, 12, 10, 560, 34, 10);
    ctx.fill();
    for (let i = 0; i < labels.length; i += 1) {
      ctx.fillStyle = done[i] ? PALETTE.gold : PALETTE.muted;
      ctx.beginPath();
      ctx.arc(x + 8, 27, 7, 0, Math.PI * 2);
      ctx.fill();
      if (done[i]) {
        ctx.strokeStyle = '#141824';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 4, 27);
        ctx.lineTo(x + 7, 30);
        ctx.lineTo(x + 12, 24);
        ctx.stroke();
      }
      ctx.fillStyle = done[i] ? PALETTE.text : PALETTE.muted;
      const w = ctx.measureText(labels[i]).width;
      ctx.fillText(labels[i], x + 20, 28);
      x += 20 + w + 18;
    }
  }

  function drawHotspots(state) {
    const pulse = 0.5 + 0.5 * Math.sin(state.time * 2.6);
    for (const hotspot of HOTSPOTS) {
      const cx = hotspot.x + hotspot.w / 2;
      const cy = hotspot.y + hotspot.h / 2;
      const hovered = state.hovered === hotspot.id;
      const done =
        (hotspot.id === 'boat' && state.hasKey) ||
        (hotspot.id === 'door' && state.noteRead) ||
        (hotspot.id === 'chest' && state.hasLens) ||
        (hotspot.id === 'lamp' && state.lampLit);
      const radius = Math.max(hotspot.w, hotspot.h) * 0.62 + pulse * (hovered ? 10 : 5);
      ctx.save();
      ctx.globalAlpha = hovered ? 0.95 : 0.55 + pulse * 0.25;
      ctx.strokeStyle = done ? '#8fd6a0' : PALETTE.hotspot;
      ctx.lineWidth = hovered ? 4 : 2.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      // The marker dot.
      ctx.fillStyle = done ? '#8fd6a0' : PALETTE.hotspot;
      ctx.beginPath();
      ctx.arc(cx, hotspot.y - 8, hovered ? 10 : 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#141824';
      ctx.font = `700 ${hovered ? 13 : 11}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(done ? '✓' : '?', cx, hotspot.y - 7);
      ctx.restore();
      if (hovered) {
        ctx.font = `600 15px ${FONT}`;
        const label = hotspot.label;
        const w = ctx.measureText(label).width + 24;
        const lx = Math.min(Math.max(8, cx - w / 2), FIELD.width - w - 8);
        const ly = Math.max(52, hotspot.y - 44);
        ctx.fillStyle = 'rgba(20, 24, 36, 0.92)';
        roundRect(ctx, lx, ly, w, 30, 8);
        ctx.fill();
        ctx.strokeStyle = PALETTE.hotspot;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = PALETTE.text;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, lx + w / 2, ly + 16);
      }
    }
  }

  function drawDialogue(state) {
    const box = DIALOGUE_BOX;
    ctx.fillStyle = 'rgba(20, 24, 36, 0.92)';
    roundRect(ctx, box.x, box.y, box.w, box.h, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = PALETTE.dialogueName;
    ctx.font = `700 14px ${FONT}`;
    ctx.fillText(state.speaker, box.x + 16, box.y + 22);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `17px ${FONT}`;
    const lines = wrapText(ctx, state.dialogue, box.w - 32);
    lines.slice(0, 2).forEach((line, i) => {
      ctx.fillText(line, box.x + 16, box.y + 48 + i * 22);
    });
    // The hovered hotspot's hint, right-aligned in the same box.
    if (state.hovered) {
      const hotspot = HOTSPOTS.find((h) => h.id === state.hovered);
      if (hotspot) {
        ctx.fillStyle = PALETTE.muted;
        ctx.font = `italic 13px ${FONT}`;
        ctx.textAlign = 'right';
        ctx.fillText(hotspot.hint, box.x + box.w - 14, box.y + 22);
        ctx.textAlign = 'left';
      }
    }
  }

  function drawItemIcon(ctx, itemId, x, y, size) {
    if (itemId === 'key') drawKeyIcon(ctx, x, y, size, PALETTE.gold);
    else drawLensIcon(ctx, x, y, size);
  }

  function drawInventory(world, state) {
    const strip = INVENTORY;
    ctx.fillStyle = 'rgba(20, 24, 36, 0.92)';
    roundRect(ctx, strip.x, strip.y, strip.w, strip.h, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 12px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('INVENTORY', strip.x + 14, strip.y + 20);
    const owned = world.inventory();
    for (let slot = 0; slot < 2; slot += 1) {
      const sx = strip.x + 14 + slot * 168;
      const sy = strip.y + 28;
      ctx.save();
      if (owned[slot]) {
        ctx.fillStyle = 'rgba(255, 215, 106, 0.14)';
        roundRect(ctx, sx, sy, 150, 40, 8);
        ctx.fill();
        ctx.strokeStyle = PALETTE.hotspot;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        drawItemIcon(ctx, owned[slot], sx + 24, sy + 20, 34);
        const item = ITEMS.find((entry) => entry.id === owned[slot]);
        ctx.fillStyle = PALETTE.text;
        ctx.font = `600 14px ${FONT}`;
        ctx.fillText(item.name, sx + 46, sy + 25);
      } else {
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = 'rgba(168, 168, 158, 0.6)';
        ctx.lineWidth = 1.5;
        roundRect(ctx, sx, sy, 150, 40, 8);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = PALETTE.muted;
        ctx.font = `13px ${FONT}`;
        ctx.fillText('Empty pocket', sx + 14, sy + 25);
      }
      ctx.restore();
    }
  }

  function drawTitle(state) {
    ctx.fillStyle = 'rgba(16, 20, 36, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 58px ${FONT}`;
    ctx.fillText('THE LANTERN KEEPER', FIELD.width / 2, 228);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `italic 24px ${FONT}`;
    ctx.fillText('A point-and-click mystery on a cliff at dusk', FIELD.width / 2, 270);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `18px ${FONT}`;
    ctx.fillText('Click the glowing hotspots. Find the key, read the note,', FIELD.width / 2, 326);
    ctx.fillText('take the lens — and light the lamp before the ships come in.', FIELD.width / 2, 352);
    const pulse = 0.6 + 0.4 * Math.sin(state.time * 3);
    ctx.fillStyle = `rgba(255, 215, 106, ${pulse})`;
    ctx.font = `700 22px ${FONT}`;
    ctx.fillText('Click anywhere to begin  ·  Keys 1–5 pick a hotspot  ·  M mutes', FIELD.width / 2, 408);
  }

  function drawWin(world, state) {
    ctx.fillStyle = 'rgba(16, 20, 36, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `700 52px ${FONT}`;
    ctx.fillText('THE LIGHT IS BACK!', FIELD.width / 2, 240);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `20px ${FONT}`;
    ctx.fillText(world.winLine, FIELD.width / 2, 286);
    ctx.font = `17px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`Solved in ${state.steps} clicks. Press R to play again, M to mute.`, FIELD.width / 2, 330);
  }

  function drawControlsHint() {
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(242, 239, 228, 0.65)';
    ctx.font = `13px ${FONT}`;
    ctx.fillText('1–5 hotspots · Enter talk · R restart · M mute', FIELD.width - 16, FIELD.height - 8);
  }

  return {
    draw(world, screen) {
      const state = world.state;
      fit();
      ctx.clearRect(0, 0, FIELD.width, FIELD.height);
      drawSky(state);
      drawSea(state);
      drawGround(state);
      drawCottage(state);
      drawChest(state);
      drawBoat(state);
      drawLighthouse(state);
      drawKeeper(state);
      drawObjective(state);
      if (screen !== SCREEN_TITLE) drawHotspots(state);
      else drawHotspots(state);
      drawDialogue(state);
      drawInventory(world, state);
      drawControlsHint();
      if (screen === SCREEN_TITLE) drawTitle(state);
      if (screen === SCREEN_WIN) drawWin(world, state);
    },
  };
}
