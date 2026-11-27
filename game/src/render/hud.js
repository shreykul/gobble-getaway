// The heads-up display during a run: score and corn, the escape progress track with the farmer
// behind, lives as tail feathers, the dash meter, the farmer's distance, knife warnings and hints.
import { DASH, ESCAPE_DISTANCE, FARMER, PALETTE as P, STAGES, VIEW } from '../config.js';
import { FARMER_WINDUP, KNIFE_LOW, knifeTop } from '../farmer.js';

const W = VIEW.width;

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(43,26,18,0.82)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(233,178,58,0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function text(ctx, words, x, y, size, color = P.cream, align = 'left') {
  ctx.font = `bold ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(words, x, y);
  ctx.textAlign = 'left';
}

function feather(ctx, x, y, full) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.5);
  ctx.globalAlpha = full ? 1 : 0.25;
  const grad = ctx.createLinearGradient(0, 18, 0, -18);
  grad.addColorStop(0, P.bark);
  grad.addColorStop(0.6, P.pumpkin);
  grad.addColorStop(0.8, P.ink);
  grad.addColorStop(0.86, P.cream);
  grad.addColorStop(1, P.mustard);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, 0, 8, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = P.cream;
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(0, 20); ctx.lineTo(0, -14); ctx.stroke();
  ctx.restore();
}

export function drawHud(ctx, state, best) {
  // Score and corn.
  panel(ctx, 16, 14, 226, 84);
  text(ctx, 'SCORE', 32, 38, 15, P.mustard);
  text(ctx, String(state.score).padStart(6, '0'), 32, 74, 32);
  text(ctx, `🌽 ${state.cornCount}`, 226, 38, 15, P.corn, 'right');
  text(ctx, `BEST ${best}`, 32, 92, 12, 'rgba(255,244,220,0.7)');

  // The escape track: stages, the turkey's place on it, the farmer behind.
  const tx = 270;
  const tw = 560;
  panel(ctx, tx - 14, 14, tw + 28, 84);
  STAGES.forEach((stage, i) => {
    const x0 = tx + (stage.from / ESCAPE_DISTANCE) * tw;
    const x1 = tx + (stage.to / ESCAPE_DISTANCE) * tw;
    ctx.fillStyle = ['#8a5a32', '#9c2f1f', '#c9b8a0'][i];
    ctx.fillRect(x0, 56, x1 - x0 - 2, 12);
    text(ctx, stage.title.replace('The ', ''), (x0 + x1) / 2, 46, 13, i === state.stageIndex ? P.mustard : 'rgba(255,244,220,0.6)', 'center');
  });
  text(ctx, '🌲', tx + tw + 2, 70, 18);
  const progress = Math.min(1, state.distance / ESCAPE_DISTANCE);
  const px = tx + progress * tw;
  const farmerMetres = Math.max(0, state.distance - state.farmer.gap * 3);
  const fx = tx + Math.min(1, farmerMetres / ESCAPE_DISTANCE) * tw;
  ctx.fillStyle = P.maple;
  ctx.beginPath(); ctx.arc(fx, 62, 7, 0, Math.PI * 2); ctx.fill();
  text(ctx, '👨‍🌾', fx - 10, 92, 15);
  ctx.fillStyle = P.mustard;
  ctx.beginPath(); ctx.arc(px, 62, 9, 0, Math.PI * 2); ctx.fill();
  text(ctx, '🦃', px - 11, 92, 17);
  text(ctx, `${Math.floor(state.distance)} m / ${ESCAPE_DISTANCE} m`, tx + tw, 92, 13, P.cream, 'right');

  // Lives and dash.
  panel(ctx, 868, 14, 396, 84);
  text(ctx, 'FEATHERS', 884, 40, 14, P.mustard);
  for (let i = 0; i < 3; i += 1) feather(ctx, 900 + i * 28, 70, i < state.lives);
  text(ctx, 'DASH', 1000, 40, 14, P.mustard);
  ctx.fillStyle = 'rgba(255,244,220,0.18)';
  ctx.fillRect(1000, 52, 110, 16);
  ctx.fillStyle = state.dashMeter >= DASH.cost ? P.corn : P.pumpkin;
  ctx.fillRect(1000, 52, 110 * Math.min(1, state.dashMeter / 2), 16);
  ctx.strokeStyle = P.cream;
  ctx.strokeRect(1000 + 55, 50, 1, 20);
  text(ctx, state.dashMeter >= DASH.cost ? 'SHIFT ready' : 'get golden corn', 1000, 88, 12, 'rgba(255,244,220,0.75)');
  // Farmer distance.
  const gap = state.farmer.gap;
  const danger = gap < 6;
  text(ctx, 'FARMER', 1130, 40, 14, danger ? '#ff6b4a' : P.mustard);
  text(ctx, `${gap.toFixed(0)} m`, 1130, 76, 30, danger ? '#ff6b4a' : P.cream);
  text(ctx, danger ? 'RUN!' : 'behind', 1200, 76, 14, danger ? '#ff6b4a' : 'rgba(255,244,220,0.7)');
}

/** A red edge vignette that grows as the farmer closes in. */
export function drawDangerVignette(ctx, gap, time) {
  const closeness = 1 - Math.min(1, gap / 9);
  if (closeness <= 0) return;
  const pulse = 0.75 + 0.25 * Math.sin(time * 10);
  const grad = ctx.createRadialGradient(W / 2, VIEW.height / 2, 300, W / 2, VIEW.height / 2, 760);
  grad.addColorStop(0, 'rgba(200,30,20,0)');
  grad.addColorStop(1, `rgba(200,30,20,${0.45 * closeness * pulse})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, VIEW.height);
}

/** While the farmer winds up, a flashing marker at the knife's height on the left: jump or duck. */
export function drawKnifeWarning(ctx, farmer, time) {
  if (farmer.mode !== FARMER_WINDUP) return;
  if (Math.floor(time * 8) % 2) return;
  const y = knifeTop(farmer.nextHeight) + 8;
  ctx.save();
  ctx.setLineDash([16, 12]);
  ctx.strokeStyle = 'rgba(255,90,60,0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(60, y); ctx.lineTo(560, y); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#ff5a3c';
  ctx.beginPath(); ctx.moveTo(14, y - 24); ctx.lineTo(54, y); ctx.lineTo(14, y + 24); ctx.fill();
  text(ctx, farmer.nextHeight === KNIFE_LOW ? 'KNIFE! JUMP' : 'KNIFE! DUCK', 64, y - 14, 20, '#fff4dc');
}

/** Short how-to-play lines in the first seconds of a run. */
export function drawHints(ctx, time) {
  if (time > 9) return;
  const alpha = Math.min(1, (9 - time) / 1.5);
  ctx.save();
  ctx.globalAlpha = alpha;
  panel(ctx, 380, 128, 520, 72);
  text(ctx, 'SPACE / click: jump (again in the air to flap)', 640, 156, 18, P.cream, 'center');
  text(ctx, '↓ / right-click: duck & hide    SHIFT: dash    ←: brake', 640, 184, 16, P.mustard, 'center');
  ctx.restore();
}

/** The farmer's arrow at the screen's left edge while he is out of sight. */
export function drawFarmerMarker(ctx, gap) {
  if (gap < FARMER.visibleGap - 7) return;
  ctx.fillStyle = 'rgba(43,26,18,0.75)';
  ctx.beginPath(); ctx.roundRect(8, 470, 120, 46, 10); ctx.fill();
  text(ctx, `◀ farmer ${gap.toFixed(0)} m`, 18, 500, 15, P.cream);
}
