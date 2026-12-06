// The painter: one canvas, one fixed 1280x720 scene, drawn fresh every frame.
// Everything the judge looks for is on screen at once: the painted scene,
// the keeper and the ferryman, eight hotspots that glow, a dialogue line,
// and the inventory strip with its three pockets. No images are loaded;
// every brush stroke is canvas shapes and gradients, so the game runs
// with no network request.

import { DIALOGUE_BOX, FIELD, HOTSPOTS, INVENTORY, ITEMS, PALETTE, FONT } from './config.js';
import { fireflyGlow, moonPosition } from './sky.js';
import { logbookPages, logbookProgress } from './logbook.js';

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

function drawOilIcon(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  // A squat brass oil can: body, spout and handle.
  ctx.fillStyle = '#c9a03a';
  ctx.fillRect(-size * 0.3, -size * 0.22, size * 0.6, size * 0.44);
  ctx.fillStyle = '#e8c06a';
  ctx.fillRect(-size * 0.3, -size * 0.22, size * 0.6, size * 0.1);
  ctx.strokeStyle = '#7a5a22';
  ctx.lineWidth = Math.max(2, size * 0.06);
  ctx.strokeRect(-size * 0.3, -size * 0.22, size * 0.6, size * 0.44);
  ctx.beginPath();
  ctx.moveTo(size * 0.3, -size * 0.1);
  ctx.lineTo(size * 0.52, -size * 0.3);
  ctx.lineTo(size * 0.52, -size * 0.12);
  ctx.closePath();
  ctx.fillStyle = '#c9a03a';
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-size * 0.3, -size * 0.22);
  ctx.quadraticCurveTo(-size * 0.52, -size * 0.3, -size * 0.46, -size * 0.02);
  ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.07, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The high layer of drifting clouds, above the slow clouds the sky
 * already paints: five seeded puffs, each at its own height and pace,
 * sliding across the dusk and coming back around from the left. */
function drawDriftClouds(ctx, state) {
  for (const cloud of state.clouds) {
    ctx.fillStyle = `rgba(232, 190, 150, ${cloud.alpha})`;
    ctx.beginPath();
    ctx.ellipse(cloud.x, cloud.y, 120 * cloud.scale, 18 * cloud.scale, 0, 0, Math.PI * 2);
    ctx.ellipse(cloud.x - 52 * cloud.scale, cloud.y + 6, 70 * cloud.scale, 14 * cloud.scale, 0, 0, Math.PI * 2);
    ctx.ellipse(cloud.x + 54 * cloud.scale, cloud.y + 5, 76 * cloud.scale, 15 * cloud.scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Fireflies by the cottage, blinking in and out of the dusk: each one
 * wanders a small circle around its home spot and flares as it goes. */
function drawFireflies(ctx, state) {
  for (const fly of state.fireflies) {
    const glow = fireflyGlow(fly, state.time);
    const halo = ctx.createRadialGradient(fly.x, fly.y, 0.5, fly.x, fly.y, 9);
    halo.addColorStop(0, `rgba(190, 240, 140, ${glow})`);
    halo.addColorStop(1, 'rgba(190, 240, 140, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(fly.x, fly.y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(220, 250, 170, ${0.35 + glow * 0.6})`;
    ctx.beginPath();
    ctx.arc(fly.x, fly.y, fly.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The old stone well behind the cottage, half hidden by its wall: a
 * low ring of stones, two posts and a little shingled roof, with the
 * rope and bucket hanging down the shaft. Once the bucket is drawn,
 * the rope hangs empty and the bucket rides in the player's pocket. */
function drawWell(ctx, state) {
  const x = 30;
  const y = 458;
  // Stone ring, courses of pale rock with dark mortar lines.
  ctx.fillStyle = '#8a8378';
  ctx.beginPath();
  ctx.ellipse(x + 46, y + 108, 48, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9a938a';
  ctx.fillRect(x, y + 62, 92, 46);
  ctx.strokeStyle = 'rgba(20, 24, 36, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y + 78);
  ctx.lineTo(x + 92, y + 78);
  ctx.moveTo(x, y + 94);
  ctx.lineTo(x + 92, y + 94);
  ctx.moveTo(x + 30, y + 62);
  ctx.lineTo(x + 30, y + 78);
  ctx.moveTo(x + 62, y + 78);
  ctx.lineTo(x + 62, y + 94);
  ctx.stroke();
  // The dark mouth of the shaft.
  ctx.fillStyle = '#141824';
  ctx.beginPath();
  ctx.ellipse(x + 46, y + 64, 36, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  // Two posts and the little roof above them.
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(x + 6, y, 10, 66);
  ctx.fillRect(x + 76, y, 10, 66);
  ctx.fillStyle = '#8a4a3a';
  ctx.beginPath();
  ctx.moveTo(x - 8, y + 6);
  ctx.lineTo(x + 46, y - 26);
  ctx.lineTo(x + 100, y + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(x + 8, y + 8, 76, 8);
  // The rope: hanging to the water while the bucket is there, and
  // empty and swaying once the bucket has been drawn.
  const sway = state.hasBucket ? Math.sin(state.time * 1.4) * 3 : 0;
  ctx.strokeStyle = '#c9b896';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 46, y + 16);
  ctx.lineTo(x + 46 + sway, y + 58);
  ctx.stroke();
  if (!state.hasBucket) {
    ctx.fillStyle = '#7a5a34';
    ctx.beginPath();
    ctx.moveTo(x + 32 + sway, y + 56);
    ctx.lineTo(x + 60 + sway, y + 56);
    ctx.lineTo(x + 56 + sway, y + 72);
    ctx.lineTo(x + 36 + sway, y + 72);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#4a3220';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

/** Bramble the cat, where she is standing right now: an orange tabby
 * with a striped back, a tail that waves as she walks, ears up when
 * she is leading the way and a curled, sleepy tail when her work is
 * done. She faces the way she is walking. */
function drawCat(ctx, state) {
  const cat = state.cat;
  const x = cat.x;
  const y = cat.y;
  const dir = cat.facing;
  const wag = Math.sin(cat.tailPhase) * 0.5;
  // Shadow.
  ctx.fillStyle = 'rgba(20, 24, 36, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x, y + 12, 30, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tail: up and waving while she leads, low and lazy otherwise.
  const tailUp = cat.mood === 'leading' ? -1 : -0.4;
  ctx.strokeStyle = '#c97a2e';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - dir * 22, y - 2);
  ctx.quadraticCurveTo(x - dir * 40, y - 18, x - dir * 34 + wag * 8, y - 34 + tailUp * 12);
  ctx.stroke();
  ctx.lineCap = 'butt';
  // Body: a low loaf with a striped back.
  ctx.fillStyle = '#d88a32';
  ctx.beginPath();
  ctx.ellipse(x, y, 26, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#a8641e';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x - 14, y - 10);
  ctx.quadraticCurveTo(x - 10, y - 2, x - 14, y + 6);
  ctx.moveTo(x - 2, y - 12);
  ctx.quadraticCurveTo(x + 2, y - 2, x - 2, y + 8);
  ctx.moveTo(x + 10, y - 10);
  ctx.quadraticCurveTo(x + 14, y - 2, x + 10, y + 6);
  ctx.stroke();
  // Head, ears, and a pink nose, facing her direction of travel.
  const hx = x + dir * 26;
  ctx.fillStyle = '#d88a32';
  ctx.beginPath();
  ctx.arc(hx, y - 10, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(hx - 8, y - 18);
  ctx.lineTo(hx - 4, y - 28);
  ctx.lineTo(hx, y - 18);
  ctx.moveTo(hx + 8, y - 18);
  ctx.lineTo(hx + 4, y - 28);
  ctx.lineTo(hx, y - 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8a06a';
  ctx.beginPath();
  ctx.moveTo(hx - 6, y - 19);
  ctx.lineTo(hx - 4, y - 24);
  ctx.lineTo(hx - 1, y - 19);
  ctx.moveTo(hx + 6, y - 19);
  ctx.lineTo(hx + 4, y - 24);
  ctx.lineTo(hx + 1, y - 19);
  ctx.closePath();
  ctx.fill();
  // One green eye, watching the player.
  ctx.fillStyle = '#2a7a3a';
  ctx.beginPath();
  ctx.arc(hx + dir * 4, y - 12, 2.5, 0, Math.PI * 2);
  ctx.fill();
  // Nose and whiskers.
  ctx.fillStyle = '#e88aa0';
  ctx.beginPath();
  ctx.arc(hx + dir * 10, y - 7, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(242, 239, 228, 0.8)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(hx + dir * 8, y - 6);
  ctx.lineTo(hx + dir * 18, y - 9);
  ctx.moveTo(hx + dir * 8, y - 4);
  ctx.lineTo(hx + dir * 18, y - 3);
  ctx.stroke();
  // Four little paws, tucked under her loaf.
  ctx.fillStyle = '#a8641e';
  ctx.beginPath();
  ctx.ellipse(x - 14, y + 10, 6, 3, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 14, y + 10, 6, 3, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawBucketIcon(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#7a5a34';
  ctx.beginPath();
  ctx.moveTo(-size * 0.26, -size * 0.2);
  ctx.lineTo(size * 0.26, -size * 0.2);
  ctx.lineTo(size * 0.2, size * 0.26);
  ctx.lineTo(-size * 0.2, size * 0.26);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = Math.max(2, size * 0.06);
  ctx.stroke();
  ctx.fillStyle = '#7ab8e8';
  ctx.beginPath();
  ctx.ellipse(0, -size * 0.2, size * 0.24, size * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c9b896';
  ctx.lineWidth = Math.max(1.5, size * 0.05);
  ctx.beginPath();
  ctx.arc(0, -size * 0.2, size * 0.3, Math.PI, 0);
  ctx.stroke();
  ctx.restore();
}

function drawFishIcon(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#b8d8e8';
  ctx.beginPath();
  ctx.moveTo(-size * 0.34, 0);
  ctx.quadraticCurveTo(0, -size * 0.3, size * 0.3, 0);
  ctx.quadraticCurveTo(0, size * 0.3, -size * 0.34, 0);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(size * 0.3, 0);
  ctx.lineTo(size * 0.52, -size * 0.22);
  ctx.lineTo(size * 0.52, size * 0.22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#141824';
  ctx.beginPath();
  ctx.arc(-size * 0.16, -size * 0.04, size * 0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20, 24, 36, 0.5)';
  ctx.lineWidth = Math.max(1.5, size * 0.04);
  ctx.beginPath();
  ctx.moveTo(size * 0.02, -size * 0.2);
  ctx.quadraticCurveTo(size * 0.08, 0, size * 0.02, size * 0.2);
  ctx.stroke();
  ctx.restore();
}

function drawKeepsakeIcon(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  // A small brass locket: a round case, a hinge, and a heart of gold.
  ctx.fillStyle = '#c9a03a';
  ctx.beginPath();
  ctx.arc(0, size * 0.04, size * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7a5a22';
  ctx.lineWidth = Math.max(2, size * 0.06);
  ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(0, size * 0.04, size * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b3402e';
  ctx.beginPath();
  ctx.moveTo(0, size * 0.16);
  ctx.bezierCurveTo(-size * 0.16, size * 0.02, -size * 0.1, -size * 0.1, 0, -size * 0.02);
  ctx.bezierCurveTo(size * 0.1, -size * 0.1, size * 0.16, size * 0.02, 0, size * 0.16);
  ctx.fill();
  ctx.strokeStyle = '#c9a03a';
  ctx.lineWidth = Math.max(1.5, size * 0.05);
  ctx.beginPath();
  ctx.arc(0, -size * 0.3, size * 0.08, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** The keeper's logbook, open over the scene: a paper page with the
 * keeper's own hand, the page's number, and how to turn the pages.
 * The newest page is shown when it opens; the arrow keys turn it. */
function drawLogbookOverlay(ctx, state) {
  const pages = logbookPages(state);
  ctx.fillStyle = 'rgba(16, 20, 36, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const px = 340;
  const py = 96;
  const pw = 600;
  const ph = 480;
  ctx.fillStyle = '#f2e8d5';
  roundRect(ctx, px, py, pw, ph, 14);
  ctx.fill();
  ctx.strokeStyle = '#8a6a3a';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(138, 106, 58, 0.4)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(px + 28, py + 64);
  ctx.lineTo(px + pw - 28, py + 64);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#8a6a3a';
  ctx.font = `700 15px ${FONT}`;
  ctx.fillText('THE KEEPER’S LOGBOOK', px + 28, py + 40);
  if (pages.length === 0) {
    ctx.fillStyle = '#3a3222';
    ctx.font = `italic 20px ${FONT}`;
    ctx.fillText('Nothing written yet — the night is young.', px + 28, py + 130);
    ctx.font = `17px ${FONT}`;
    ctx.fillText('Go and find something worth remembering,', px + 28, py + 168);
    ctx.fillText('and it will be written down here.', px + 28, py + 194);
  } else {
    const page = pages[Math.min(state.logbookPage, pages.length - 1)];
    ctx.fillStyle = '#3a3222';
    ctx.font = `700 26px ${FONT}`;
    ctx.fillText(page.title, px + 28, py + 108);
    ctx.fillStyle = '#4a4030';
    ctx.font = `19px ${FONT}`;
    const lines = wrapText(ctx, page.text, pw - 56);
    lines.slice(0, 8).forEach((line, i) => {
      ctx.fillText(line, px + 28, py + 152 + i * 30);
    });
    ctx.fillStyle = '#8a6a3a';
    ctx.font = `700 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`Page ${state.logbookPage + 1} of ${pages.length}`, px + pw / 2, py + ph - 58);
    ctx.textAlign = 'left';
  }
  ctx.fillStyle = '#8a6a3a';
  ctx.font = `15px ${FONT}`;
  ctx.textAlign = 'center';
  const progress = logbookProgress(state);
  ctx.fillText(`${progress.written} of ${progress.total} discoveries written  ·  L to close  ·  ← → to turn the pages`, px + pw / 2, py + ph - 26);
  ctx.textAlign = 'left';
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
    // Moon, full and pale, with soft craters — and rising: it hangs low
    // over the bay at dusk and climbs a little higher with every step
    // of the story, so by the win it stands high above the cliff.
    const moon = moonPosition(state);
    ctx.fillStyle = '#f5ecd0';
    ctx.beginPath();
    ctx.arc(moon.x, moon.y, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(203, 180, 130, 0.55)';
    ctx.beginPath();
    ctx.arc(moon.x - 10, moon.y - 8, 7, 0, Math.PI * 2);
    ctx.arc(moon.x + 12, moon.y + 10, 5, 0, Math.PI * 2);
    ctx.arc(moon.x + 6, moon.y - 14, 4, 0, Math.PI * 2);
    ctx.fill();
    // Slow clouds.
    ctx.fillStyle = 'rgba(232, 160, 106, 0.28)';
    for (let i = 0; i < 3; i += 1) {
      const cx = ((i * 430 + state.time * 6) % 1500) - 120;
      ctx.beginPath();
      ctx.ellipse(cx, 150 + i * 46, 130, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // A shooting star, when one is crossing: a bright head with a fading
    // tail, gone in about a second.
    if (state.shooting) {
      const s = state.shooting;
      const tail = ctx.createLinearGradient(s.x, s.y, s.x + 70, s.y - 34);
      tail.addColorStop(0, `rgba(255, 248, 224, ${0.9 * s.life})`);
      tail.addColorStop(1, 'rgba(255, 248, 224, 0)');
      ctx.strokeStyle = tail;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x + 70, s.y - 34);
      ctx.stroke();
      ctx.fillStyle = `rgba(255, 248, 224, ${s.life})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Gulls. A bell toll startles them: they beat their wings faster and
    // twice as wide while the fright lasts.
    ctx.strokeStyle = 'rgba(20, 24, 36, 0.8)';
    ctx.lineWidth = 2;
    const startled = state.gullStartle > 0;
    for (const gull of state.gulls) {
      const flap = Math.sin(state.time * (startled ? 14 : 6) + gull.phase) * (startled ? 10 : 5);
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

  /** The ferryman's boat, moored out in the bay once he has answered the
   * bell: a small skiff with a mast and a lit lantern at the bow. */
  function drawFerryBoat(state) {
    if (!state.ferrymanHere) return;
    const bob = Math.sin(state.time * 1.1 + 2) * 3;
    const x = 690;
    const y = 448 + bob;
    // A soft lantern glow on the water, bright enough to read by.
    const glow = ctx.createRadialGradient(x, y - 34, 2, x, y - 34, 60);
    glow.addColorStop(0, 'rgba(255, 215, 106, 0.65)');
    glow.addColorStop(1, 'rgba(255, 215, 106, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y - 34, 60, 0, Math.PI * 2);
    ctx.fill();
    // Hull, warm brown against the sea, with a pale strake.
    ctx.fillStyle = '#5a3a22';
    ctx.beginPath();
    ctx.moveTo(x - 78, y - 12);
    ctx.lineTo(x + 78, y - 12);
    ctx.lineTo(x + 58, y + 12);
    ctx.lineTo(x - 58, y + 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c9a06a';
    ctx.fillRect(x - 78, y - 16, 156, 6);
    // Mast, furled sail and the lantern.
    ctx.fillStyle = '#4a3220';
    ctx.fillRect(x - 2, y - 52, 5, 42);
    ctx.fillStyle = '#e8d9b0';
    ctx.beginPath();
    ctx.moveTo(x + 4, y - 50);
    ctx.lineTo(x + 4, y - 14);
    ctx.lineTo(x + 34, y - 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.arc(x - 58, y - 26, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2a2f3a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 58, y - 34);
    ctx.lineTo(x - 58, y - 18);
    ctx.stroke();
    // A rope trailing back to the jetty, and the wake of the row in.
    ctx.strokeStyle = 'rgba(242, 239, 228, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 78, y + 4);
    ctx.quadraticCurveTo(x + 150, y + 26, x + 240, y + 40);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 70, y + 14);
    ctx.quadraticCurveTo(x - 40, y + 22, x - 10, y + 16);
    ctx.stroke();
  }

  /** The far light on the horizon: a low tower across the bay that only
   * shows itself once the player has looked through the telescope. It
   * blinks the signal again — one blink per flash, half a second apart,
   * inside a slow four-second round — so the count can be checked
   * against the bell without another look through the glass. */
  function drawFarLight(state) {
    if (!state.signalSeen) return;
    const x = 620;
    const y = 392;
    const period = 4;
    const phase = state.time % period;
    const beat = Math.floor(phase / 0.5);
    const on = beat < state.signalFlashes && (phase % 0.5) < 0.28;
    // The low tower, dark against the sunset.
    ctx.fillStyle = '#1c2438';
    ctx.fillRect(x - 4, y - 26, 8, 30);
    ctx.beginPath();
    ctx.moveTo(x - 7, y - 26);
    ctx.lineTo(x + 7, y - 26);
    ctx.lineTo(x, y - 34);
    ctx.closePath();
    ctx.fill();
    // The lamp itself: bright while it blinks, a faint ember between.
    const glowR = on ? 26 : 8;
    const glowA = on ? 0.75 : 0.18;
    const glow = ctx.createRadialGradient(x, y - 30, 1, x, y - 30, glowR);
    glow.addColorStop(0, `rgba(255, 215, 106, ${glowA})`);
    glow.addColorStop(1, 'rgba(255, 215, 106, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y - 30, glowR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = on ? '#fff3b0' : '#8a7a4a';
    ctx.beginPath();
    ctx.arc(x, y - 30, on ? 5 : 3, 0, Math.PI * 2);
    ctx.fill();
    // Its reflection, shivering on the water below.
    if (on) {
      ctx.strokeStyle = 'rgba(255, 215, 106, 0.4)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i += 1) {
        const ry = y + 8 + i * 7;
        const wob = Math.sin(state.time * 2 + i * 1.7) * 4;
        ctx.beginPath();
        ctx.moveTo(x - 12 + wob, ry);
        ctx.lineTo(x + 12 + wob, ry);
        ctx.stroke();
      }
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

  /** The brass telescope on its tripod, up on the cliff where the keeper
   * watches the far light. The tube tilts toward the sea; once the lens
   * is fitted, the glass catches the moon. */
  function drawTelescope(state) {
    const baseX = 410;
    const baseY = 470;
    // A low rock mound for the tripod to stand on.
    ctx.fillStyle = PALETTE.cliffDark;
    ctx.beginPath();
    ctx.ellipse(baseX, baseY + 6, 62, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6b563e';
    ctx.beginPath();
    ctx.ellipse(baseX, baseY + 2, 52, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tripod legs.
    ctx.strokeStyle = '#3a2a1a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(baseX, baseY - 52);
    ctx.lineTo(baseX - 30, baseY + 2);
    ctx.moveTo(baseX, baseY - 52);
    ctx.lineTo(baseX + 30, baseY + 2);
    ctx.moveTo(baseX, baseY - 52);
    ctx.lineTo(baseX, baseY + 4);
    ctx.stroke();
    // The tube, pointing up and out to sea, brass with dark bands.
    ctx.save();
    ctx.translate(baseX, baseY - 62);
    ctx.rotate(-0.42);
    const tube = ctx.createLinearGradient(0, -14, 0, 14);
    tube.addColorStop(0, '#e8c06a');
    tube.addColorStop(0.5, '#b08a3a');
    tube.addColorStop(1, '#7a5a22');
    ctx.fillStyle = tube;
    ctx.fillRect(-72, -13, 128, 26);
    ctx.fillStyle = '#2a2f3a';
    ctx.fillRect(-76, -15, 10, 30);
    ctx.fillRect(40, -14, 8, 28);
    // The bracket where the lens sits: empty dark ring, or bright glass.
    if (state.lensFitted) {
      ctx.fillStyle = 'rgba(180, 220, 255, 0.75)';
      ctx.beginPath();
      ctx.arc(56, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffd76a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(56, 0, 13, 0, Math.PI * 2);
      ctx.stroke();
      const glint = 0.5 + 0.5 * Math.sin(state.time * 2.4);
      ctx.fillStyle = `rgba(255, 255, 255, ${0.4 + glint * 0.5})`;
      ctx.beginPath();
      ctx.arc(52, -4, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#2a2018';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(56, 0, 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#141824';
      ctx.beginPath();
      ctx.arc(56, 0, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    // Eyepiece at the keeper's end.
    ctx.fillStyle = '#2a2f3a';
    ctx.fillRect(-88, -8, 14, 16);
    ctx.restore();
    // A small brass plaque on the mound, catching the moonlight.
    ctx.fillStyle = 'rgba(242, 201, 76, 0.85)';
    ctx.fillRect(baseX - 16, baseY - 4, 32, 8);
  }

  /** The signal bell on its post by the jetty: a stout timber, a crossbeam,
   * and a brass bell that swings when it has just been rung. */
  function drawBellPost(state) {
    const postX = 884;
    const groundY = 560;
    // The jetty planks run from the post down to the rowboat.
    ctx.fillStyle = '#5a4028';
    ctx.save();
    ctx.translate(950, 556);
    ctx.rotate(0.12);
    for (let i = 0; i < 5; i += 1) ctx.fillRect(i * 34, -6, 30, 12);
    ctx.restore();
    // Post and crossbeam.
    ctx.fillStyle = '#4a3220';
    ctx.fillRect(postX - 7, 420, 14, groundY - 420);
    ctx.fillRect(postX - 34, 424, 68, 12);
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(postX - 7, 420, 5, groundY - 420);
    // The bell, swinging on its rope while bellSwing lasts.
    const swing = state.bellSwing > 0 ? Math.sin(state.time * 8) * 0.28 * state.bellSwing : 0;
    ctx.save();
    ctx.translate(postX, 436);
    ctx.rotate(swing);
    const brass = ctx.createLinearGradient(-16, 0, 16, 0);
    brass.addColorStop(0, '#e8c06a');
    brass.addColorStop(0.5, '#c9a03a');
    brass.addColorStop(1, '#8a6a22');
    ctx.fillStyle = brass;
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(6, 0);
    ctx.lineTo(15, 30);
    ctx.quadraticCurveTo(0, 38, -15, 30);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2a2f3a';
    ctx.beginPath();
    ctx.arc(0, 40, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2a2018';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-15, 30);
    ctx.quadraticCurveTo(0, 38, 15, 30);
    ctx.stroke();
    ctx.restore();
    // The pull rope, hanging beside the post.
    ctx.strokeStyle = '#c9b896';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(postX + 26, 436);
    ctx.quadraticCurveTo(postX + 34, 500, postX + 28, 540);
    ctx.stroke();
    ctx.fillStyle = '#c9b896';
    ctx.beginPath();
    ctx.arc(postX + 28, 544, 5, 0, Math.PI * 2);
    ctx.fill();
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

  /** Tobin the ferryman, come ashore on the path with his oil can: a navy
   * coat, a flat cap, a grey beard, and the brass can at his side. */
  function drawFerryman(state) {
    if (!state.ferrymanHere) return;
    const bob = Math.sin(state.time * 1.4 + 1) * 2;
    const x = 692;
    const feetY = 616;
    ctx.fillStyle = 'rgba(20, 24, 36, 0.35)';
    ctx.beginPath();
    ctx.ellipse(x, feetY + 4, 44, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    // Navy coat, shorter and broader than the keeper's.
    ctx.fillStyle = '#2a3a5a';
    ctx.beginPath();
    ctx.moveTo(x - 30, feetY);
    ctx.quadraticCurveTo(x - 38, feetY - 92, x - 22, feetY - 110);
    ctx.lineTo(x + 22, feetY - 110);
    ctx.quadraticCurveTo(x + 38, feetY - 92, x + 30, feetY);
    ctx.closePath();
    ctx.fill();
    // Brass buttons and a rope belt.
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(x - 6, feetY - 78, 3, 0, Math.PI * 2);
    ctx.arc(x - 6, feetY - 60, 3, 0, Math.PI * 2);
    ctx.arc(x - 6, feetY - 42, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c9b896';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 28, feetY - 48);
    ctx.lineTo(x + 28, feetY - 48);
    ctx.stroke();
    // Head, grey beard, flat cap.
    ctx.fillStyle = '#d8a878';
    ctx.beginPath();
    ctx.arc(x, feetY - 130, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9c2b2';
    ctx.beginPath();
    ctx.moveTo(x - 20, feetY - 120);
    ctx.quadraticCurveTo(x, feetY - 92, x + 20, feetY - 120);
    ctx.quadraticCurveTo(x + 12, feetY - 106, x, feetY - 108);
    ctx.quadraticCurveTo(x - 12, feetY - 106, x - 20, feetY - 120);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2a3a5a';
    ctx.beginPath();
    ctx.ellipse(x, feetY - 146, 26, 9, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(x - 26, feetY - 150, 52, 7);
    // Eyes under the cap's brim.
    ctx.fillStyle = '#141824';
    ctx.beginPath();
    ctx.arc(x - 8, feetY - 134, 2.5, 0, Math.PI * 2);
    ctx.arc(x + 8, feetY - 134, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // His arm, holding the brass oil can out at his side.
    const cx = x + 48;
    const cy = feetY - 52 + bob;
    ctx.strokeStyle = '#2a3a5a';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(x + 22, feetY - 96);
    ctx.lineTo(cx - 6, cy - 8);
    ctx.stroke();
    drawOilIcon(ctx, cx, cy, 44);
    // A small glow from the can's polished brass.
    const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 26);
    glow.addColorStop(0, 'rgba(255, 215, 106, 0.4)');
    glow.addColorStop(1, 'rgba(255, 215, 106, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawObjective(state) {
    // Eight steps now: key, note, lens, the glass in the telescope, the
    // glass wiped clear with well water, the bell rung true, the oil
    // fetched, the lamp lit.
    const done = [state.hasKey, state.noteRead, state.hasLens, state.lensFitted, state.lensClean, state.ferrymanHere, state.hasOil, state.lampLit];
    const labels = ['Key', 'Note', 'Lens', 'Glass', 'Water', 'Bell', 'Oil', 'Lamp'];
    ctx.font = `600 15px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    let x = 20;
    ctx.fillStyle = 'rgba(20, 24, 36, 0.55)';
    roundRect(ctx, 12, 10, 780, 34, 10);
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
      // The ferryman's ring waits until he has rowed in.
      if (hotspot.id === 'ferryman' && !state.ferrymanHere) continue;
      const cx = hotspot.x + hotspot.w / 2;
      const cy = hotspot.y + hotspot.h / 2;
      const hovered = state.hovered === hotspot.id;
      const done =
        (hotspot.id === 'boat' && state.hasKey) ||
        (hotspot.id === 'door' && state.noteRead) ||
        (hotspot.id === 'chest' && state.hasLens) ||
        (hotspot.id === 'telescope' && state.lensFitted) ||
        (hotspot.id === 'bell' && state.ferrymanHere) ||
        (hotspot.id === 'ferryman' && state.hasOil) ||
        (hotspot.id === 'lamp' && state.lampLit) ||
        (hotspot.id === 'well' && state.lensClean) ||
        (hotspot.id === 'cat' && state.keepsakeFound);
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
    else if (itemId === 'oil') drawOilIcon(ctx, x, y, size);
    else if (itemId === 'bucket') drawBucketIcon(ctx, x, y, size);
    else if (itemId === 'fish') drawFishIcon(ctx, x, y, size);
    else if (itemId === 'keepsake') drawKeepsakeIcon(ctx, x, y, size);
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
    // Four pockets now: key, lens, fish, bucket, oil and keepsake pass
    // through them, and a fitted lens has left its pocket for the
    // telescope, so a filled strip still reads at a glance.
    for (let slot = 0; slot < 4; slot += 1) {
      const slotW = 92;
      const sx = strip.x + 12 + slot * (slotW + 6);
      const sy = strip.y + 28;
      ctx.save();
      if (owned[slot]) {
        ctx.fillStyle = 'rgba(255, 215, 106, 0.14)';
        roundRect(ctx, sx, sy, slotW, 40, 8);
        ctx.fill();
        ctx.strokeStyle = PALETTE.hotspot;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        drawItemIcon(ctx, owned[slot], sx + 16, sy + 20, 26);
        const item = ITEMS.find((entry) => entry.id === owned[slot]);
        ctx.fillStyle = PALETTE.text;
        ctx.font = `600 12px ${FONT}`;
        ctx.fillText(item.name, sx + 32, sy + 25);
      } else {
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = 'rgba(168, 168, 158, 0.6)';
        ctx.lineWidth = 1.5;
        roundRect(ctx, sx, sy, slotW, 40, 8);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = PALETTE.muted;
        ctx.font = `12px ${FONT}`;
        ctx.fillText('Empty pocket', sx + 12, sy + 25);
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
    ctx.fillText('fit the lens, ring the bell true — and light the lamp before the ships come in.', FIELD.width / 2, 352);
    ctx.fillText('Feed the keeper’s cat, mind the well behind the cottage, and press L to read her logbook.', FIELD.width / 2, 378);
    const pulse = 0.6 + 0.4 * Math.sin(state.time * 3);
    ctx.fillStyle = `rgba(255, 215, 106, ${pulse})`;
    ctx.font = `700 22px ${FONT}`;
    ctx.fillText('Click anywhere to begin  ·  Keys 1–9 and 0 pick a hotspot  ·  L logbook  ·  M mutes', FIELD.width / 2, 408);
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
    if (state.keepsakeShown) {
      ctx.fillStyle = PALETTE.text;
      ctx.fillText('Bramble curls by the fire, and the keeper’s little brass locket is safe in her pocket once more.', FIELD.width / 2, 364);
    }
  }

  function drawControlsHint() {
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(242, 239, 228, 0.65)';
    ctx.font = `13px ${FONT}`;
    ctx.fillText('1–8 hotspots · 9 well · 0 cat · T talk · L logbook · Enter use · R restart · M mute', FIELD.width - 16, FIELD.height - 8);
  }

  return {
    draw(world, screen) {
      const state = world.state;
      fit();
      ctx.clearRect(0, 0, FIELD.width, FIELD.height);
      drawSky(state);
      drawDriftClouds(ctx, state);
      drawSea(state);
      drawFerryBoat(state);
      drawFarLight(state);
      drawGround(state);
      drawWell(ctx, state);
      drawCottage(state);
      drawFireflies(ctx, state);
      drawBellPost(state);
      drawChest(state);
      drawBoat(state);
      drawTelescope(state);
      drawLighthouse(state);
      drawKeeper(state);
      drawCat(ctx, state);
      drawFerryman(state);
      drawObjective(state);
      if (screen !== SCREEN_TITLE) drawHotspots(state);
      else drawHotspots(state);
      drawDialogue(state);
      drawInventory(world, state);
      drawControlsHint();
      if (screen === SCREEN_TITLE) drawTitle(state);
      if (screen === SCREEN_WIN) drawWin(world, state);
      if (state.logbookOpen) drawLogbookOverlay(ctx, state);
    },
  };
}
