// The three backdrops of the escape, with parallax layers: the farmyard at sunset, the inside of the
// big red barn, and the farmhouse kitchen set for Thanksgiving. Where a stage ends, a doorway stands
// in the world and the next backdrop shows through it, so the run moves from one place to the next.
import { GROUND_Y, PALETTE as P, PIXELS_PER_METRE, STAGES, VIEW } from '../config.js';

const W = VIEW.width;
const H = VIEW.height;

function wrap(value, period) {
  return ((value % period) + period) % period;
}

/** Draws the whole background of the visible stretch, splitting the screen at stage doorways. */
export function drawScenery(ctx, cameraX, time) {
  let left = 0;
  for (const stage of STAGES) {
    const endScreen = stage.to * PIXELS_PER_METRE - cameraX;
    const startScreen = stage.from * PIXELS_PER_METRE - cameraX;
    if (endScreen <= 0 || startScreen >= W) continue;
    const from = Math.max(left, startScreen, 0);
    const to = Math.min(W, endScreen);
    ctx.save();
    ctx.beginPath();
    ctx.rect(from, 0, to - from, H);
    ctx.clip();
    BACKDROPS[stage.key](ctx, cameraX, time);
    ctx.restore();
    left = to;
  }
  if (left < W) {
    // Past the back door: the woods and freedom.
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, 0, W - left, H);
    ctx.clip();
    drawWoods(ctx, cameraX, time);
    ctx.restore();
  }
  drawDoorways(ctx, cameraX);
}

function drawFarmyard(ctx, cameraX, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, P.skyTop);
  sky.addColorStop(0.55, P.sky);
  sky.addColorStop(1, '#ffe0a3');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, GROUND_Y);
  // Low autumn sun.
  const sun = ctx.createRadialGradient(980, 250, 10, 980, 250, 160);
  sun.addColorStop(0, 'rgba(255,248,214,1)');
  sun.addColorStop(0.3, 'rgba(255,220,150,0.8)');
  sun.addColorStop(1, 'rgba(255,200,120,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(820, 90, 320, 320);
  // Clouds.
  ctx.fillStyle = 'rgba(255,240,220,0.75)';
  for (let i = 0; i < 4; i += 1) {
    const cx = wrap(i * 420 - cameraX * 0.05 - time * 8, W + 400) - 200;
    const cy = 90 + (i % 2) * 70;
    for (let j = 0; j < 4; j += 1) {
      ctx.beginPath();
      ctx.ellipse(cx + j * 34, cy - (j % 2) * 14, 42, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Far hills.
  hills(ctx, cameraX * 0.12, 420, 70, '#c98a5a', 0.004);
  hills(ctx, cameraX * 0.22, 470, 60, '#a8683e', 0.006);
  // Barn, silo and farmhouse on the hill.
  const farX = wrap(-cameraX * 0.3, 1800) - 300;
  for (const base of [farX, farX + 1800]) {
    drawBarnSilhouette(ctx, base + 80, 470);
    drawSilo(ctx, base + 260, 470);
    drawFarmhouse(ctx, base + 820, 480);
    drawWindmill(ctx, base + 1350, 480, time);
  }
  // Autumn trees.
  for (let i = 0; i < 8; i += 1) {
    const tx = wrap(i * 260 - cameraX * 0.5, 2080) - 200;
    drawAutumnTree(ctx, tx, 560, 0.7 + (i % 3) * 0.15, i);
  }
  // Fence line and pumpkins just behind the path.
  ctx.fillStyle = '#b07a48';
  const fx = wrap(-cameraX * 0.85, 120);
  for (let x = fx - 120; x < W + 120; x += 120) {
    ctx.fillRect(x, 520, 14, 84);
  }
  ctx.fillRect(0, 540, W, 9);
  ctx.fillRect(0, 568, W, 9);
  for (let i = 0; i < 7; i += 1) {
    const px = wrap(i * 330 + 90 - cameraX * 0.85, 2310) - 150;
    drawPumpkin(ctx, px, 598, 18 + (i % 3) * 5);
  }
  ground(ctx, cameraX, '#8a5a32', '#6f9a3a', '#5d7f2f');
  drawCornStalks(ctx, cameraX);
  drawFallingLeaves(ctx, cameraX, time, 26);
}

/** Tall corn stalks along the path's near edge, scrolling fastest of all. */
function drawCornStalks(ctx, cameraX) {
  const period = 380;
  const sx = wrap(-cameraX * 1.15, period);
  for (let x = sx - period; x < W + period; x += period) {
    for (let i = 0; i < 3; i += 1) {
      const bx = x + i * 22;
      ctx.strokeStyle = '#a0812e';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(bx, H); ctx.quadraticCurveTo(bx + 8, H - 70, bx + 4, H - 112 - i * 10); ctx.stroke();
      ctx.fillStyle = '#c9a23a';
      ctx.beginPath(); ctx.ellipse(bx + 14, H - 70 - i * 8, 18, 5, -0.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(bx - 10, H - 50 - i * 6, 16, 4, 0.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = P.corn;
      ctx.beginPath(); ctx.ellipse(bx + 8, H - 88 - i * 8, 5, 12, 0.3, 0, Math.PI * 2); ctx.fill();
    }
  }
}

/** Autumn leaves drifting across the screen. */
function drawFallingLeaves(ctx, cameraX, time, count) {
  const colors = [P.pumpkin, P.maple, P.mustard, P.rust];
  for (let i = 0; i < count; i += 1) {
    const lx = wrap(i * 173 - cameraX * 0.7 - time * 40 + Math.sin(time * 1.3 + i) * 30, W + 120) - 60;
    const ly = wrap(time * (38 + (i % 5) * 9) + i * 97, GROUND_Y + 60) - 40;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(time * 2 + i);
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** Specks of dust or embers floating up through the light. */
function drawMotes(ctx, cameraX, time, count, color, rise) {
  ctx.fillStyle = color;
  for (let i = 0; i < count; i += 1) {
    const mx = wrap(i * 211 - cameraX * 0.6 + Math.sin(time + i * 2) * 20, W + 40) - 20;
    const my = GROUND_Y - wrap(time * rise + i * 53, GROUND_Y - 60);
    ctx.beginPath();
    ctx.arc(mx, my, 1.5 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBarn(ctx, cameraX, time) {
  // Plank walls in warm lantern light.
  ctx.fillStyle = '#5a2b1d';
  ctx.fillRect(0, 0, W, GROUND_Y);
  const plank = 64;
  const offset = wrap(-cameraX * 0.5, plank);
  for (let x = offset - plank; x < W + plank; x += plank) {
    ctx.fillStyle = (Math.floor((x - offset + cameraX * 0.5) / plank) % 2) ? '#6d3522' : '#7a3d27';
    ctx.fillRect(x, 0, plank - 4, GROUND_Y);
  }
  // Hay loft and stalls.
  ctx.fillStyle = '#3e1f15';
  ctx.fillRect(0, 190, W, 20);
  const loftX = wrap(-cameraX * 0.5, 700) - 700;
  for (let x = loftX; x < W + 700; x += 700) {
    ctx.fillStyle = '#d9a63e';
    ctx.beginPath();
    ctx.moveTo(x + 40, 190);
    ctx.quadraticCurveTo(x + 160, 120, x + 300, 190);
    ctx.fill();
    // Stall doors with the white cross brace.
    ctx.fillStyle = '#8e2f1f';
    ctx.fillRect(x + 380, 360, 200, 244);
    ctx.strokeStyle = '#f1e3c6';
    ctx.lineWidth = 8;
    ctx.strokeRect(x + 384, 364, 192, 236);
    ctx.beginPath();
    ctx.moveTo(x + 384, 364); ctx.lineTo(x + 576, 600);
    ctx.moveTo(x + 576, 364); ctx.lineTo(x + 384, 600);
    ctx.stroke();
    // A cow peeking over the stall.
    ctx.fillStyle = '#f4efe6';
    ctx.beginPath(); ctx.ellipse(x + 480, 345, 38, 30, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2b1a12';
    ctx.beginPath(); ctx.ellipse(x + 462, 335, 12, 10, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e9a7a0';
    ctx.beginPath(); ctx.ellipse(x + 480, 362, 22, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2b1a12';
    ctx.beginPath(); ctx.arc(x + 468, 332, 4, 0, Math.PI * 2); ctx.arc(x + 494, 332, 4, 0, Math.PI * 2); ctx.fill();
  }
  // Roof beams.
  ctx.fillStyle = '#2e160f';
  ctx.fillRect(0, 0, W, 26);
  const beamX = wrap(-cameraX * 0.7, 420);
  for (let x = beamX - 420; x < W + 420; x += 420) {
    ctx.beginPath();
    ctx.moveTo(x, 26); ctx.lineTo(x + 30, 26); ctx.lineTo(x + 140, 120); ctx.lineTo(x + 110, 120);
    ctx.fill();
  }
  // Hanging lanterns and their pools of light.
  const lanternX = wrap(-cameraX * 0.7, 520);
  for (let x = lanternX - 520; x < W + 520; x += 520) {
    const lx = x + 260 + Math.sin(time * 1.5 + x) * 4;
    const glow = ctx.createRadialGradient(lx, 150, 4, lx, 150, 260);
    glow.addColorStop(0, 'rgba(255,214,120,0.45)');
    glow.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 260, 0, 520, GROUND_Y);
    ctx.strokeStyle = '#2b1a12';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(lx, 26); ctx.lineTo(lx, 130); ctx.stroke();
    ctx.fillStyle = '#ffd36b';
    ctx.fillRect(lx - 10, 130, 20, 28);
    ctx.strokeRect(lx - 10, 130, 20, 28);
  }
  ground(ctx, cameraX, '#7b5530', '#d9a63e', '#b8862c');
  drawMotes(ctx, cameraX, time, 30, 'rgba(255,226,150,0.55)', 14);
}

function drawKitchen(ctx, cameraX, time) {
  // Warm wallpaper with a stripe.
  ctx.fillStyle = '#f1dcb4';
  ctx.fillRect(0, 0, W, GROUND_Y);
  const stripe = wrap(-cameraX * 0.5, 48);
  ctx.fillStyle = 'rgba(200,120,60,0.18)';
  for (let x = stripe - 48; x < W + 48; x += 48) ctx.fillRect(x, 0, 18, 330);
  ctx.fillStyle = '#7a3d27';
  ctx.fillRect(0, 330, W, 12);
  // Tiled splashback.
  ctx.fillStyle = '#e8e2d2';
  ctx.fillRect(0, 342, W, 120);
  ctx.strokeStyle = '#c9bfa8';
  ctx.lineWidth = 2;
  const tile = wrap(-cameraX * 0.5, 40);
  for (let x = tile - 40; x < W + 40; x += 40) { ctx.beginPath(); ctx.moveTo(x, 342); ctx.lineTo(x, 462); ctx.stroke(); }
  for (let y = 342; y < 462; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  const unit = wrap(-cameraX * 0.5, 900) - 900;
  for (let x = unit; x < W + 900; x += 900) {
    // A window on the dusk outside.
    const sky = ctx.createLinearGradient(0, 60, 0, 280);
    sky.addColorStop(0, '#5b2d4a');
    sky.addColorStop(1, '#f4845f');
    ctx.fillStyle = sky;
    ctx.fillRect(x + 80, 70, 220, 200);
    ctx.fillStyle = '#3b2340';
    ctx.beginPath(); ctx.moveTo(x + 80, 230); ctx.quadraticCurveTo(x + 190, 190, x + 300, 225); ctx.lineTo(x + 300, 270); ctx.lineTo(x + 80, 270); ctx.fill();
    ctx.strokeStyle = '#fbf8f2';
    ctx.lineWidth = 10;
    ctx.strokeRect(x + 80, 70, 220, 200);
    ctx.beginPath(); ctx.moveTo(x + 190, 70); ctx.lineTo(x + 190, 270); ctx.moveTo(x + 80, 170); ctx.lineTo(x + 300, 170); ctx.stroke();
    // Gingham curtains.
    ctx.fillStyle = '#c8321e';
    ctx.fillRect(x + 60, 60, 40, 140);
    ctx.fillRect(x + 280, 60, 40, 140);
    // Upper cabinets.
    roundRect(ctx, x + 400, 60, 380, 170, 8, '#a9663a');
    ctx.fillStyle = '#8c5230';
    for (let i = 0; i < 4; i += 1) ctx.fillRect(x + 412 + i * 92, 74, 80, 142);
    // The roasting pan waiting on the counter, with a sign.
    drawCounter(ctx, x + 380, 462, 460);
    drawRoastingPan(ctx, x + 470, 455);
    drawPie(ctx, x + 690, 452);
    // A calendar on the wall.
    roundRect(ctx, x + 820, 120, 70, 90, 4, '#fbf8f2', '#7a3d27');
    ctx.fillStyle = P.maple;
    ctx.fillRect(x + 820, 120, 70, 22);
    ctx.fillStyle = P.ink;
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('NOV', x + 855, 136);
    ctx.font = 'bold 30px Georgia, serif';
    ctx.fillText('27', x + 855, 182);
    ctx.textAlign = 'start';
  }
  // Steam drifting from the stove side.
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  for (let i = 0; i < 6; i += 1) {
    const sx = wrap(i * 230 - cameraX * 0.5, W + 200) - 100;
    const sy = 300 - wrap(time * 40 + i * 50, 200);
    ctx.beginPath(); ctx.ellipse(sx, sy, 26, 16, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Checkerboard floor.
  const floorTop = GROUND_Y;
  ctx.fillStyle = '#efe7d6';
  ctx.fillRect(0, floorTop, W, H - floorTop);
  const size = 58;
  const fx = wrap(-cameraX, size * 2);
  ctx.fillStyle = '#7a3d27';
  for (let row = 0; row < 3; row += 1) {
    for (let x = fx - size * 2 + (row % 2) * size; x < W + size; x += size * 2) ctx.fillRect(x, floorTop + row * 40, size, 40);
  }
  ctx.fillStyle = '#5a2b1d';
  ctx.fillRect(0, floorTop - 6, W, 8);
  drawMotes(ctx, cameraX, time, 22, 'rgba(255,140,50,0.6)', 60);
  // Warm light from the ovens along the floor.
  const glow = ctx.createLinearGradient(0, GROUND_Y - 120, 0, H);
  glow.addColorStop(0, 'rgba(255,120,40,0)');
  glow.addColorStop(1, 'rgba(255,120,40,0.16)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, GROUND_Y - 120, W, H - GROUND_Y + 120);
}

function drawWoods(ctx, cameraX, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#3b2340');
  sky.addColorStop(0.6, '#b5441b');
  sky.addColorStop(1, '#f7b267');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, GROUND_Y);
  ctx.fillStyle = '#fff4dc';
  ctx.beginPath(); ctx.arc(1050, 140, 40, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 12; i += 1) {
    const tx = wrap(i * 150 - cameraX * 0.6, 1800) - 200;
    drawAutumnTree(ctx, tx, 600, 0.9 + (i % 3) * 0.2, i + 3);
  }
  ground(ctx, cameraX, '#6b3f22', '#c8321e', '#e8731c');
  for (let i = 0; i < 20; i += 1) {
    const lx = wrap(i * 97 - cameraX * 0.9 + Math.sin(time + i) * 30, W + 100) - 50;
    const ly = wrap(time * 50 + i * 61, GROUND_Y);
    ctx.fillStyle = i % 2 ? P.pumpkin : P.maple;
    ctx.beginPath(); ctx.ellipse(lx, ly, 6, 3, time + i, 0, Math.PI * 2); ctx.fill();
  }
}

const BACKDROPS = { farmyard: drawFarmyard, barn: drawBarn, kitchen: drawKitchen };

/** The doorways between stages: the barn door, the kitchen door, and the back door to the woods. */
function drawDoorways(ctx, cameraX) {
  STAGES.forEach((stage, index) => {
    const x = stage.to * PIXELS_PER_METRE - cameraX;
    if (x < -260 || x > W + 260) return;
    const label = index === 0 ? 'BARN' : index === 1 ? 'KITCHEN' : 'THE WOODS →';
    const frame = index === 0 ? '#8e2f1f' : index === 1 ? '#a9663a' : '#4f5f23';
    ctx.fillStyle = frame;
    ctx.fillRect(x - 40, 140, 40, GROUND_Y - 140);
    ctx.fillRect(x - 40, 120, 260, 40);
    ctx.fillStyle = '#fff4dc';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + 90, 150);
    ctx.textAlign = 'start';
    if (index === 0) {
      // The barn door swung open, cross-braced.
      ctx.fillStyle = '#b5441b';
      ctx.fillRect(x - 150, 160, 110, GROUND_Y - 160);
      ctx.strokeStyle = '#f1e3c6';
      ctx.lineWidth = 6;
      ctx.strokeRect(x - 146, 164, 102, GROUND_Y - 168);
      ctx.beginPath(); ctx.moveTo(x - 146, 164); ctx.lineTo(x - 44, GROUND_Y - 4); ctx.stroke();
    }
  });
}

// --- small props -----------------------------------------------------------------------------------

function roundRect(ctx, x, y, w, h, r, fill, stroke) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}

function hills(ctx, offset, base, amplitude, color, frequency) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= W; x += 16) {
    const y = base - amplitude * (0.5 + 0.5 * Math.sin((x + offset) * frequency) * Math.cos((x + offset) * frequency * 0.37));
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, GROUND_Y);
  ctx.fill();
}

function ground(ctx, cameraX, dirt, grass, grassDark) {
  ctx.fillStyle = dirt;
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  ctx.fillStyle = grass;
  ctx.fillRect(0, GROUND_Y - 4, W, 14);
  ctx.fillStyle = grassDark;
  const step = 26;
  const gx = wrap(-cameraX, step);
  for (let x = gx - step; x < W + step; x += step) {
    ctx.beginPath(); ctx.moveTo(x, GROUND_Y + 10); ctx.lineTo(x + 6, GROUND_Y - 8); ctx.lineTo(x + 12, GROUND_Y + 10); ctx.fill();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  const sx = wrap(-cameraX, 90);
  for (let x = sx - 90; x < W + 90; x += 90) ctx.fillRect(x, GROUND_Y + 40, 30, 6);
}

function drawBarnSilhouette(ctx, x, base) {
  ctx.fillStyle = '#9c2f1f';
  ctx.beginPath();
  ctx.moveTo(x, base); ctx.lineTo(x, base - 90); ctx.lineTo(x + 40, base - 140); ctx.lineTo(x + 120, base - 140); ctx.lineTo(x + 160, base - 90); ctx.lineTo(x + 160, base);
  ctx.fill();
  ctx.strokeStyle = '#f1e3c6';
  ctx.lineWidth = 4;
  ctx.strokeRect(x + 55, base - 70, 50, 70);
  ctx.beginPath(); ctx.moveTo(x + 55, base - 70); ctx.lineTo(x + 105, base); ctx.moveTo(x + 105, base - 70); ctx.lineTo(x + 55, base); ctx.stroke();
}

function drawSilo(ctx, x, base) {
  ctx.fillStyle = '#c9b8a0';
  ctx.fillRect(x, base - 170, 50, 170);
  ctx.beginPath(); ctx.arc(x + 25, base - 170, 25, Math.PI, 0); ctx.fill();
}

function drawFarmhouse(ctx, x, base) {
  ctx.fillStyle = '#f1e3c6';
  ctx.fillRect(x, base - 90, 150, 90);
  ctx.fillStyle = '#6b3f22';
  ctx.beginPath(); ctx.moveTo(x - 14, base - 90); ctx.lineTo(x + 75, base - 150); ctx.lineTo(x + 164, base - 90); ctx.fill();
  ctx.fillStyle = '#ffd36b';
  ctx.fillRect(x + 20, base - 70, 26, 24);
  ctx.fillRect(x + 100, base - 70, 26, 24);
  ctx.fillStyle = '#7a3d27';
  ctx.fillRect(x + 62, base - 48, 26, 48);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath(); ctx.ellipse(x + 124, base - 172, 10, 8, 0, 0, Math.PI * 2); ctx.ellipse(x + 136, base - 192, 14, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a2b1d';
  ctx.fillRect(x + 112, base - 150, 16, 34);
}

function drawWindmill(ctx, x, base, time) {
  ctx.strokeStyle = '#6b3f22';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x - 20, base); ctx.lineTo(x, base - 150); ctx.lineTo(x + 20, base); ctx.stroke();
  ctx.save();
  ctx.translate(x, base - 150);
  ctx.rotate(time * 0.8);
  ctx.fillStyle = '#e6d5b8';
  for (let i = 0; i < 8; i += 1) {
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(0, -4, 44, 8);
  }
  ctx.restore();
}

function drawAutumnTree(ctx, x, base, scale, seed) {
  const colors = [P.pumpkin, P.maple, P.mustard, P.rust];
  ctx.fillStyle = '#5a3420';
  ctx.fillRect(x - 8 * scale, base - 110 * scale, 16 * scale, 110 * scale);
  for (let i = 0; i < 5; i += 1) {
    ctx.fillStyle = colors[(seed + i) % colors.length];
    ctx.beginPath();
    ctx.arc(x + Math.cos(i * 1.3 + seed) * 34 * scale, base - 140 * scale + Math.sin(i * 1.7 + seed) * 26 * scale, 46 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPumpkin(ctx, x, y, r) {
  ctx.fillStyle = P.pumpkin;
  for (let i = -1; i <= 1; i += 1) { ctx.beginPath(); ctx.ellipse(x + i * r * 0.45, y - r * 0.7, r * 0.6, r * 0.75, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = P.moss;
  ctx.fillRect(x - 2, y - r * 1.6, 5, r * 0.5);
}

function drawCounter(ctx, x, y, w) {
  ctx.fillStyle = '#8c5230';
  ctx.fillRect(x, y, w, GROUND_Y - y);
  ctx.fillStyle = '#c9b8a0';
  ctx.fillRect(x - 8, y - 10, w + 16, 14);
  ctx.fillStyle = '#7a4527';
  for (let i = 0; i < 3; i += 1) ctx.fillRect(x + 14 + i * (w / 3), y + 22, w / 3 - 28, GROUND_Y - y - 34);
}

function drawRoastingPan(ctx, x, y) {
  ctx.fillStyle = '#3b3b3b';
  ctx.beginPath(); ctx.moveTo(x, y - 40); ctx.lineTo(x + 170, y - 40); ctx.lineTo(x + 155, y); ctx.lineTo(x + 15, y); ctx.fill();
  ctx.fillStyle = '#5a5a5a';
  ctx.fillRect(x - 12, y - 44, 194, 8);
  // The sign stuck in it.
  ctx.strokeStyle = '#6b3f22';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x + 85, y - 44); ctx.lineTo(x + 85, y - 100); ctx.stroke();
  ctx.fillStyle = '#fff4dc';
  ctx.fillRect(x + 20, y - 140, 130, 46);
  ctx.strokeRect(x + 20, y - 140, 130, 46);
  ctx.fillStyle = P.maple;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('RESERVED', x + 85, y - 120);
  ctx.fillText('for TOM', x + 85, y - 102);
  ctx.textAlign = 'start';
}

function drawPie(ctx, x, y) {
  ctx.fillStyle = '#c98a3a';
  ctx.beginPath(); ctx.ellipse(x, y - 10, 46, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = P.pumpkin;
  ctx.beginPath(); ctx.ellipse(x, y - 14, 38, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff4dc';
  ctx.beginPath(); ctx.arc(x, y - 18, 8, 0, Math.PI * 2); ctx.fill();
}
