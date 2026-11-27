// The menus: the title screen, the stage banner, pause, and the two end screens (caught and served
// for dinner, or escaped to the woods), each with buttons the mouse can click.
import { ESCAPE_DISTANCE, GROUND_Y, PALETTE as P, STAGES, VIEW } from '../config.js';
import { drawCorn, drawFarmer, drawTurkey } from './sprites.js';

const W = VIEW.width;
const H = VIEW.height;

function text(ctx, words, x, y, size, color = P.cream, align = 'center', outline = 0) {
  ctx.font = `bold ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  if (outline) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = outline;
    ctx.strokeStyle = P.ink;
    ctx.strokeText(words, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(words, x, y);
  ctx.textAlign = 'left';
}

function card(ctx, x, y, w, h, fill = 'rgba(43,26,18,0.85)') {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = P.mustard;
  ctx.lineWidth = 3;
  ctx.stroke();
}

/** A clickable button; returns its box for hit-testing. */
function button(ctx, label, x, y, w, h, action, hover, primary) {
  const hot = hover && hover.x >= x && hover.x <= x + w && hover.y >= y && hover.y <= y + h;
  ctx.fillStyle = primary ? (hot ? '#ff8a3a' : P.pumpkin) : hot ? '#6b3f22' : 'rgba(43,26,18,0.9)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = P.cream;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 9, primary ? 26 : 20, P.cream);
  return { x, y, w, h, action };
}

/** The big wobbly game logo. */
function logo(ctx, x, y, time) {
  const words = ['GOBBLE', 'GETAWAY'];
  words.forEach((word, row) => {
    for (let i = 0; i < word.length; i += 1) {
      const lx = x + (i - (word.length - 1) / 2) * (row === 0 ? 74 : 66);
      const ly = y + row * 92 + Math.sin(time * 3 + i * 0.6) * 5;
      text(ctx, word[i], lx, ly, row === 0 ? 96 : 86, row === 0 ? P.pumpkin : P.mustard, 'center', 14);
    }
  });
}

export function drawTitle(ctx, time, best, muted, hover) {
  const shade = ctx.createLinearGradient(0, 0, 0, H);
  shade.addColorStop(0, 'rgba(59,35,64,0.55)');
  shade.addColorStop(1, 'rgba(43,26,18,0.25)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);

  logo(ctx, 840, 140, time);
  text(ctx, 'Tom the turkey has one day left before Thanksgiving dinner.', 840, 290, 22, P.cream, 'center', 5);
  text(ctx, 'Outrun Farmer Hollis from the farmyard, through the barn,', 840, 320, 20, P.cream, 'center', 5);
  text(ctx, 'past the kitchen ovens and out the back door to the woods!', 840, 346, 20, P.cream, 'center', 5);

  // The stage map.
  STAGES.forEach((stage, i) => {
    const x = 560 + i * 196;
    card(ctx, x, 372, 180, 58, 'rgba(43,26,18,0.78)');
    text(ctx, `${i + 1}. ${['Farmyard', 'The Barn', 'Kitchen'][i]}`, x + 90, 398, 17, P.mustard);
    text(ctx, ['hay, fences, mud', 'pitchforks, haystacks', 'ovens, pans, knives'][i], x + 90, 420, 13, P.cream);
  });
  text(ctx, '→ 🌲 freedom', 1210, 408, 16, P.cream, 'center', 4);

  // Tom in front, Farmer Hollis looming behind with the carving knife.
  drawFarmer(ctx, 0, { stride: time * 2, mode: 'windup', time, scale: 1.25, groundY: GROUND_Y + 6 });
  drawTurkey(ctx, 330, GROUND_Y - 170, { run: time * 10, scale: 2.0, scared: true });
  for (let i = 0; i < 3; i += 1) drawCorn(ctx, 470 + i * 40, 520 - i * 18, i === 1, time);

  const buttons = [
    button(ctx, '▶  RUN FOR IT!', 660, 452, 360, 66, 'start', hover, true),
    button(ctx, muted ? 'Sound: off (M)' : 'Sound: on (M)', 660, 530, 172, 50, 'mute', hover, false),
    button(ctx, 'How to play', 848, 530, 172, 50, 'help', hover, false),
  ];
  card(ctx, 1040, 452, 224, 128);
  text(ctx, 'CONTROLS', 1152, 478, 16, P.mustard);
  text(ctx, 'Space / click  jump, flap', 1152, 502, 14);
  text(ctx, '↓ / right-click  duck, hide', 1152, 524, 14);
  text(ctx, 'Shift  dash     ←  brake', 1152, 546, 14);
  text(ctx, 'P  pause     M  sound', 1152, 568, 14);
  text(ctx, `Best escape score: ${best}`, 840, 610, 18, P.cream, 'center', 5);
  text(ctx, 'Press SPACE or click to start', 840, 690, 18, Math.floor(time * 2) % 2 ? P.mustard : P.cream, 'center', 5);
  return buttons;
}

export function drawHelp(ctx, hover) {
  ctx.fillStyle = 'rgba(30,18,12,0.8)';
  ctx.fillRect(0, 0, W, H);
  card(ctx, 200, 80, 880, 540);
  text(ctx, 'HOW TO ESCAPE', 640, 140, 40, P.pumpkin, 'center', 8);
  const lines = [
    ['Jump', 'Space, W, ↑ or left-click. Hold for a higher jump; press again in the air to flap.'],
    ['Duck', '↓, S or right-click: slip under pitchforks, pans and high-thrown knives.'],
    ['Hide', 'Duck at a haystack: Farmer Hollis searches, loses you, and falls 7 m back.'],
    ['Dash', 'Shift or D: a burst of speed that pulls away. Golden corn fills the meter.'],
    ['Brake', '← or A: slow down to time an oven between blasts, but the farmer gains.'],
    ['Knives', 'A red line warns where his carving knife will fly: low, jump; high, duck.'],
    ['Ovens', 'Their doors glow before they roar. Jump them cold, never mid-blast.'],
    ['Lives', 'Three tail feathers. Each hit costs one and lets the farmer close 6 m.'],
  ];
  lines.forEach(([name, words], i) => {
    text(ctx, name, 330, 200 + i * 44, 22, P.mustard, 'right');
    text(ctx, words, 350, 200 + i * 44, 18, P.cream, 'left');
  });
  return [button(ctx, 'Back', 560, 556, 160, 50, 'back', hover, true)];
}

/** "Stage 2: The Big Red Barn" sliding in when a stage starts. */
export function drawStageBanner(ctx, stageIndex, age) {
  if (age > 2.4) return;
  const slide = Math.min(1, age * 4) - Math.max(0, (age - 2) * 4);
  ctx.save();
  ctx.globalAlpha = Math.max(0, slide);
  card(ctx, 400, 230, 480, 100);
  text(ctx, `STAGE ${stageIndex + 1} OF ${STAGES.length}`, 640, 268, 20, P.mustard);
  text(ctx, STAGES[stageIndex].title, 640, 310, 36, P.cream);
  ctx.restore();
}

export function drawPause(ctx, hover) {
  ctx.fillStyle = 'rgba(30,18,12,0.6)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'PAUSED', 640, 300, 72, P.mustard, 'center', 10);
  return [
    button(ctx, 'Resume (P)', 520, 350, 240, 60, 'resume', hover, true),
    button(ctx, 'Quit to title', 520, 424, 240, 50, 'title', hover, false),
  ];
}

function stats(ctx, state, best, x, y) {
  card(ctx, x, y, 420, 214);
  const rows = [
    ['Score', String(state.score)],
    ['Distance', `${Math.floor(state.distance)} m of ${ESCAPE_DISTANCE} m`],
    ['Corn', String(state.cornCount)],
    ['Close shaves', String(state.nearMisses)],
    ['Haystack hides', String(state.hides)],
    ['Best', (state.score >= best && state.score > 0 ? '★ NEW BEST  ' : '') + String(Math.max(best, state.score))],
  ];
  rows.forEach(([name, value], i) => {
    text(ctx, name, x + 30, y + 40 + i * 32, 20, P.mustard, 'left');
    text(ctx, value, x + 390, y + 40 + i * 32, 20, P.cream, 'right');
  });
}

/** Caught: Tom sits in the roasting pan while the farmer grins. */
export function drawCaught(ctx, state, best, time, hover) {
  ctx.fillStyle = 'rgba(40,10,8,0.62)';
  ctx.fillRect(0, 0, W, H);
  // The roasting pan and Tom in it, the farmer beside.
  drawFarmer(ctx, 70, { mode: 'grab', time, stageKey: state.stageIndex === 2 ? 'kitchen' : 'farmyard', scale: 1.15 });
  ctx.fillStyle = '#2e2e2e';
  ctx.beginPath(); ctx.moveTo(250, 520); ctx.lineTo(560, 520); ctx.lineTo(530, 600); ctx.lineTo(280, 600); ctx.fill();
  ctx.fillStyle = '#555';
  ctx.fillRect(232, 510, 346, 14);
  drawTurkey(ctx, 350, 470, { scale: 1.6, hurt: true, scared: true, run: 0 });
  ctx.fillStyle = '#2e2e2e';
  ctx.beginPath(); ctx.moveTo(250, 520); ctx.lineTo(560, 520); ctx.lineTo(548, 552); ctx.lineTo(262, 552); ctx.fill();
  // Sprigs of parsley for comic effect.
  ctx.fillStyle = P.leaf;
  for (let i = 0; i < 5; i += 1) { ctx.beginPath(); ctx.arc(270 + i * 66, 516, 10, 0, Math.PI * 2); ctx.fill(); }

  text(ctx, 'CAUGHT!', 900, 140, 96, '#ff6b4a', 'center', 14);
  text(ctx, 'Farmer Hollis grabbed Tom by the tail feathers.', 900, 196, 22, P.cream, 'center', 5);
  text(ctx, 'Dinner is served... unless you run again.', 900, 228, 22, P.mustard, 'center', 5);
  stats(ctx, state, best, 690, 262);
  return [
    button(ctx, '↻  RUN AGAIN (Enter)', 690, 500, 420, 66, 'restart', hover, true),
    button(ctx, 'Title (T)', 690, 578, 200, 48, 'title', hover, false),
    button(ctx, 'Sound (M)', 910, 578, 200, 48, 'mute', hover, false),
  ];
}

/** Escaped: Tom free in the autumn woods, the farmer a speck shaking his fist. */
export function drawEscaped(ctx, state, best, time, hover) {
  ctx.fillStyle = 'rgba(30,20,10,0.35)';
  ctx.fillRect(0, 0, W, H);
  drawFarmer(ctx, 40, { mode: 'search', time, scale: 0.55 });
  drawTurkey(ctx, 260, 300 + Math.abs(Math.sin(time * 5)) * -30, { scale: 2.4, run: time * 6, airborne: true, flapping: true });
  for (let i = 0; i < 8; i += 1) drawCorn(ctx, 140 + i * 60, 160 + Math.sin(time * 2 + i) * 20, i % 3 === 0, time);
  text(ctx, 'ESCAPED!', 900, 140, 96, P.corn, 'center', 14);
  text(ctx, 'Tom made it to the woods. Pass the pie, not the turkey!', 900, 196, 22, P.cream, 'center', 5);
  text(ctx, `Escape bonus +5000, +1000 for each feather kept`, 900, 228, 20, P.mustard, 'center', 5);
  stats(ctx, state, best, 690, 262);
  return [
    button(ctx, '↻  RUN AGAIN (Enter)', 690, 500, 420, 66, 'restart', hover, true),
    button(ctx, 'Title (T)', 690, 578, 200, 48, 'title', hover, false),
    button(ctx, 'Sound (M)', 910, 578, 200, 48, 'mute', hover, false),
  ];
}
