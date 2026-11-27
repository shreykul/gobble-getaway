// The characters and props, drawn with canvas paths (no image files): Tom the turkey, Farmer Hollis,
// carving knives, corn cobs and every hazard of the farmyard, the barn and the kitchen.
import { GROUND_Y, PALETTE as P } from '../config.js';
import { HANG_CLEARANCE, OVEN_FLAME_HEIGHT, ovenBlasting, ovenHeat } from '../hazards.js';

function ellipse(ctx, x, y, rx, ry, fill, rotation = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

/** A filled ellipse with a dark ink outline, for the characters' main shapes. */
function inkEllipse(ctx, x, y, rx, ry, fill, width = 3) {
  ellipse(ctx, x, y, rx, ry, fill);
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = width;
  ctx.stroke();
}

function roundRect(ctx, x, y, w, h, r, fill, stroke) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
}

/**
 * Tom the turkey, facing right. (x, y) is the top-left of his 70 by 78 box; `pose` is
 * { run (metres run, for the leg cycle), airborne, ducking, flapping, hurt, scale, look }.
 */
export function drawTurkey(ctx, x, y, pose = {}) {
  const { run = 0, airborne = false, ducking = false, flapping = false, hurt = false, scale = 1, scared = false } = pose;
  ctx.save();
  ctx.translate(x + 35, y + 78);
  const drawScale = scale * 1.18;
  ctx.scale(drawScale, ducking ? drawScale * 0.62 : drawScale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const bob = airborne ? 0 : Math.abs(Math.sin(run * 0.9)) * -4;
  ctx.translate(0, bob);

  // Fan tail: banded feathers spread behind.
  const fan = ducking ? 0.5 : 1;
  const feathers = 9;
  for (let i = 0; i < feathers; i += 1) {
    const a = -Math.PI * 0.95 + (i / (feathers - 1)) * Math.PI * 0.85 * fan - (ducking ? 0.2 : 0);
    ctx.save();
    ctx.translate(-14, -40);
    ctx.rotate(a + Math.sin(run * 0.5 + i) * 0.03);
    const len = 52;
    const grad = ctx.createLinearGradient(0, 0, len, 0);
    grad.addColorStop(0, P.bark);
    grad.addColorStop(0.55, P.rust);
    grad.addColorStop(0.72, P.pumpkin);
    grad.addColorStop(0.86, P.ink);
    grad.addColorStop(0.9, P.cream);
    grad.addColorStop(1, P.mustard);
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.quadraticCurveTo(len * 0.6, -13, len, 0);
    ctx.quadraticCurveTo(len * 0.6, 13, 0, 7);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(43,26,18,0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  // Legs.
  ctx.strokeStyle = '#e88a1a';
  ctx.lineWidth = 5;
  const legs = airborne ? [[-0.5, 0.3], [0.4, 0.5]] : [[Math.sin(run * 0.9), 0], [Math.sin(run * 0.9 + Math.PI), 0]];
  for (const [swing] of legs) {
    ctx.beginPath();
    ctx.moveTo(4, -22);
    const footX = 4 + swing * 16;
    const footY = airborne ? -8 : -2 + Math.min(0, Math.cos(run * 0.9) * 4);
    ctx.lineTo(footX, footY);
    ctx.lineTo(footX + 9, footY + 1);
    ctx.stroke();
  }

  // Body: a plump bronze teardrop with feather scallops.
  const body = ctx.createRadialGradient(-2, -48, 6, 2, -40, 38);
  body.addColorStop(0, '#9a5a2e');
  body.addColorStop(1, '#4a2614');
  inkEllipse(ctx, 2, -42, 32, 26, body);
  // A sheen on the breast feathers.
  ellipse(ctx, 14, -50, 12, 8, 'rgba(255,214,150,0.22)', -0.4);
  ctx.strokeStyle = 'rgba(255,214,150,0.35)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      ctx.beginPath();
      ctx.arc(-16 + col * 10 + row * 4, -54 + row * 10, 5, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
  }

  // Wing: tucked, or flapping up.
  ctx.save();
  ctx.translate(-2, -46);
  ctx.rotate(flapping ? -1.0 + Math.sin(run * 3) * 0.3 : airborne ? -0.5 : 0.15);
  ellipse(ctx, 0, 0, 22, 11, '#6e3a1c');
  ctx.strokeStyle = P.cream;
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(-14 + i * 9, 5);
    ctx.lineTo(-10 + i * 9, 10);
    ctx.stroke();
  }
  ctx.restore();

  // Neck and head.
  ctx.strokeStyle = '#c7a28a';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(22, -56);
  ctx.quadraticCurveTo(30, -70, 28, -80);
  ctx.stroke();
  inkEllipse(ctx, 30, -84, 12, 11, '#d9b9a4', 2.5);
  // Snood draping over the beak, and the red wattle.
  ellipse(ctx, 35, -73, 5, 9, P.maple, 0.3);
  ctx.strokeStyle = P.maple;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(38, -88);
  ctx.quadraticCurveTo(48, -86, 45, -74);
  ctx.stroke();
  // Beak.
  ctx.beginPath();
  ctx.moveTo(39, -86);
  ctx.lineTo(51, -82);
  ctx.lineTo(39, -79);
  ctx.closePath();
  ctx.fillStyle = P.mustard;
  ctx.fill();
  // Eye: wide when scared or hurt.
  ellipse(ctx, 32, -88, scared || hurt ? 5 : 4, scared || hurt ? 5.5 : 4, '#fff');
  ellipse(ctx, 33.5, -88, 2.2, 2.4, P.ink);
  if (hurt) {
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(28, -95);
    ctx.lineTo(37, -93);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Farmer Hollis, running right, (x) his left edge on screen, standing on the ground. `pose` is
 * { stride, mode ('chase'|'windup'|'search'|'grab'), stageKey, time }.
 */
export function drawFarmer(ctx, x, pose = {}) {
  const { stride = 0, mode = 'chase', stageKey = 'farmyard', time = 0, scale = 1, groundY = GROUND_Y } = pose;
  ctx.save();
  ctx.translate(x + 50, groundY);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const running = mode === 'chase' || mode === 'windup';
  const step = running ? Math.sin(stride * 2.2) : 0;
  const bob = running ? -Math.abs(Math.cos(stride * 2.2)) * 5 : 0;
  ctx.translate(0, bob);

  // Legs in boots.
  ctx.lineWidth = 15;
  ctx.strokeStyle = '#2f4f7a';
  for (const s of [step, -step]) {
    ctx.beginPath();
    ctx.moveTo(0, -78);
    ctx.lineTo(s * 26, -18);
    ctx.stroke();
    roundRect(ctx, s * 26 - 9, -22, 30, 18, 6, '#3a2316');
  }

  // Overalls and plaid shirt.
  const lean = running ? 0.12 : 0;
  ctx.rotate(lean);
  ctx.lineWidth = 3;
  roundRect(ctx, -30, -168, 60, 96, 16, '#c43b2b', P.ink);
  ctx.strokeStyle = 'rgba(60,10,10,0.45)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath(); ctx.moveTo(-30 + i * 16, -168); ctx.lineTo(-30 + i * 16, -76); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-30, -160 + i * 22); ctx.lineTo(30, -160 + i * 22); ctx.stroke();
  }
  roundRect(ctx, -27, -122, 54, 56, 10, '#3d6496');
  roundRect(ctx, -14, -116, 28, 18, 4, '#335482');
  ctx.strokeStyle = '#3d6496';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(-18, -122); ctx.lineTo(-20, -164); ctx.moveTo(18, -122); ctx.lineTo(20, -164); ctx.stroke();
  ellipse(ctx, -18, -124, 3, 3, P.mustard);
  ellipse(ctx, 18, -124, 3, 3, P.mustard);
  if (stageKey === 'kitchen') {
    roundRect(ctx, -24, -128, 48, 66, 8, '#f4efe6');
    ctx.strokeStyle = '#d4c9b8';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Arms: the back arm pumps; the front arm holds the carving knife, raised high in a wind-up.
  ctx.strokeStyle = '#c43b2b';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(-20, -152);
  ctx.lineTo(-38 - step * 10, -112);
  ctx.stroke();
  const raise = mode === 'windup' ? 1 : mode === 'search' ? 0.3 : mode === 'grab' ? 0.6 : 0.15 + step * 0.1;
  const handX = mode === 'windup' ? 30 : 24 + 26 * Math.cos(-raise * 1.6);
  const handY = mode === 'windup' ? -240 : -150 + 46 * Math.sin(-raise * 1.6) + 30;
  ctx.beginPath();
  ctx.moveTo(18, -152);
  ctx.lineTo(handX, handY);
  ctx.stroke();
  ellipse(ctx, handX, handY, 8, 8, '#e9b48f');
  if (mode !== 'search' && mode !== 'grab') {
    ctx.save();
    ctx.translate(handX, handY);
    ctx.rotate(mode === 'windup' ? -1.0 : -0.4);
    drawKnifeShape(ctx, 0, 0, 1);
    ctx.restore();
  }
  if (mode === 'search') {
    // A lantern held up while he hunts around the haystack.
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(handX, handY); ctx.lineTo(handX, handY + 14); ctx.stroke();
    roundRect(ctx, handX - 9, handY + 14, 18, 22, 4, '#ffd36b', P.ink);
  }

  // Head: round, ruddy, bushy moustache, straw hat (a chef's toque in the kitchen).
  inkEllipse(ctx, 4, -188, 22, 24, '#e9b48f');
  // Rosy cheek.
  ellipse(ctx, 16, -180, 6, 4, 'rgba(220,90,70,0.45)');
  ellipse(ctx, 26, -186, 6, 7, '#e0a07c');
  ctx.fillStyle = '#7b4a26';
  ctx.beginPath();
  ctx.moveTo(-2, -178);
  ctx.quadraticCurveTo(14, -186, 30, -178);
  ctx.quadraticCurveTo(24, -170, 14, -174);
  ctx.quadraticCurveTo(4, -170, -2, -178);
  ctx.fill();
  const eyeY = -196;
  if (mode === 'search') {
    ellipse(ctx, 10, eyeY, 4, 4, '#fff');
    ellipse(ctx, 18, eyeY, 4, 4, '#fff');
    ellipse(ctx, 11 + Math.sin(time * 4) * 2, eyeY, 2, 2, P.ink);
    ellipse(ctx, 19 + Math.sin(time * 4) * 2, eyeY, 2, 2, P.ink);
  } else {
    ellipse(ctx, 14, eyeY, 3, 3, P.ink);
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(6, eyeY - 9); ctx.lineTo(20, eyeY - 5); ctx.stroke();
  }
  if (stageKey === 'kitchen') {
    roundRect(ctx, -16, -238, 40, 32, 10, '#fbf8f2', '#d4c9b8');
    ellipse(ctx, -6, -238, 13, 11, '#fbf8f2');
    ellipse(ctx, 14, -240, 13, 12, '#fbf8f2');
  } else {
    ellipse(ctx, 4, -206, 40, 8, '#e8c66a');
    roundRect(ctx, -18, -232, 44, 28, 10, '#e8c66a');
    ctx.fillStyle = P.maple;
    ctx.fillRect(-18, -212, 44, 6);
  }
  ctx.restore();

  if (mode === 'search') {
    // A question mark over his head.
    ctx.save();
    ctx.font = 'bold 44px Georgia, serif';
    ctx.fillStyle = P.cream;
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 5;
    ctx.strokeText('?', x + 48, groundY - 262 + Math.sin(time * 6) * 4);
    ctx.fillText('?', x + 48, groundY - 262 + Math.sin(time * 6) * 4);
    ctx.restore();
  }
}

function drawKnifeShape(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  roundRect(ctx, -6, -5, 22, 10, 3, '#4a2a18');
  ellipse(ctx, 0, 0, 1.6, 1.6, P.steel);
  ellipse(ctx, 9, 0, 1.6, 1.6, P.steel);
  ctx.beginPath();
  ctx.moveTo(16, -6);
  ctx.lineTo(58, -4);
  ctx.quadraticCurveTo(66, 2, 56, 6);
  ctx.lineTo(16, 6);
  ctx.closePath();
  const blade = ctx.createLinearGradient(0, -6, 0, 6);
  blade.addColorStop(0, '#f4f8fb');
  blade.addColorStop(1, P.steelDark);
  ctx.fillStyle = blade;
  ctx.fill();
  ctx.strokeStyle = '#5d6670';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
}

/** A carving knife in flight, spinning, at screen (x, top). */
export function drawFlyingKnife(ctx, x, top, spin) {
  ctx.save();
  ctx.translate(x + 32, top + 8);
  ctx.rotate(Math.sin(spin) * 0.25);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(-34 - i * 16, -4 + i * 3);
    ctx.lineTo(-40 - i * 26, -4 + i * 3);
    ctx.stroke();
  }
  drawKnifeShape(ctx, -30, 0, 1);
  ctx.restore();
}

/** A corn cob pickup; golden ones glow. */
export function drawCorn(ctx, x, y, golden, time) {
  ctx.save();
  ctx.translate(x, y + Math.sin(time * 4 + x * 0.01) * 4);
  ctx.rotate(0.5);
  if (golden) {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
    glow.addColorStop(0, 'rgba(255,230,120,0.8)');
    glow.addColorStop(1, 'rgba(255,230,120,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-30, -30, 60, 60);
  }
  ctx.fillStyle = P.leaf;
  ctx.beginPath();
  ctx.moveTo(0, 14);
  ctx.quadraticCurveTo(-14, 4, -6, -12);
  ctx.quadraticCurveTo(-4, 4, 0, 14);
  ctx.moveTo(0, 14);
  ctx.quadraticCurveTo(14, 4, 6, -12);
  ctx.quadraticCurveTo(4, 4, 0, 14);
  ctx.fill();
  ellipse(ctx, 0, -2, 7, 15, golden ? '#ffd23f' : P.corn);
  ctx.fillStyle = golden ? '#fff3a8' : '#e0a92a';
  for (let row = -3; row <= 3; row += 1) {
    for (let col = -1; col <= 1; col += 1) ellipse(ctx, col * 3.6, -2 + row * 4, 1.4, 1.6, ctx.fillStyle);
  }
  ctx.restore();
}

/** Every hazard, at screen x `sx`, run time `time`. */
export function drawHazard(ctx, hazard, sx, time) {
  switch (hazard.kind) {
    case 'hay': return drawHayBale(ctx, sx, hazard.width, hazard.height);
    case 'fence': return drawFence(ctx, sx, hazard.width, hazard.height);
    case 'mud': return drawPuddle(ctx, sx, hazard.width, '#5c3b22', '#7a5233');
    case 'butter': return drawPuddle(ctx, sx, hazard.width, '#f2d65c', '#fff0a0', true);
    case 'tire': return drawTire(ctx, sx, hazard.width, hazard.height);
    case 'pitchfork': return drawPitchfork(ctx, sx, hazard.width);
    case 'pans': return drawPans(ctx, sx, hazard.width, time);
    case 'oven': return drawOven(ctx, sx, hazard, time);
    case 'haystack': return drawHaystack(ctx, sx, hazard.width, hazard.height, hazard.used);
    default: return undefined;
  }
}

function drawHayBale(ctx, x, w, h) {
  const top = GROUND_Y - h;
  roundRect(ctx, x, top, w, h, 8, '#e2b34a');
  ctx.strokeStyle = '#b5862c';
  ctx.lineWidth = 2;
  for (let i = 6; i < w; i += 7) {
    ctx.beginPath();
    ctx.moveTo(x + i, top + 4);
    ctx.lineTo(x + i - 3, top + h - 4);
    ctx.stroke();
  }
  ctx.strokeStyle = P.rust;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.3, top); ctx.lineTo(x + w * 0.3, top + h);
  ctx.moveTo(x + w * 0.7, top); ctx.lineTo(x + w * 0.7, top + h);
  ctx.stroke();
}

function drawFence(ctx, x, w, h) {
  const top = GROUND_Y - h;
  roundRect(ctx, x - 26, top + 18, w + 52, 14, 3, '#cfa071');
  roundRect(ctx, x - 26, top + 56, w + 52, 14, 3, '#cfa071');
  ctx.fillStyle = '#e6c49c';
  ctx.beginPath();
  ctx.moveTo(x, GROUND_Y);
  ctx.lineTo(x, top + 12);
  ctx.lineTo(x + w / 2, top);
  ctx.lineTo(x + w, top + 12);
  ctx.lineTo(x + w, GROUND_Y);
  ctx.fill();
  ctx.strokeStyle = P.bark;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawPuddle(ctx, x, w, dark, light, shiny = false) {
  ellipse(ctx, x + w / 2, GROUND_Y + 4, w / 2, 10, dark);
  ellipse(ctx, x + w / 2 - 10, GROUND_Y + 2, w / 3, 5, light);
  if (shiny) ellipse(ctx, x + w / 2 + 20, GROUND_Y, 10, 3, '#ffffff');
}

function drawTire(ctx, x, w, h) {
  const cx = x + w / 2;
  ellipse(ctx, cx, GROUND_Y - h / 2, w / 2, h / 2, '#2a2420');
  ellipse(ctx, cx, GROUND_Y - h / 2 - 4, w / 2 - 14, h / 2 - 14, '#4a403a');
  ellipse(ctx, cx, GROUND_Y - h / 2 - 6, w / 2 - 30, h / 2 - 22, '#1b1714');
  ctx.strokeStyle = '#5a5048';
  ctx.lineWidth = 3;
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (w / 2 - 4), GROUND_Y - h / 2 + Math.sin(a) * (h / 2 - 4));
    ctx.lineTo(cx + Math.cos(a) * (w / 2 - 12), GROUND_Y - h / 2 + Math.sin(a) * (h / 2 - 12));
    ctx.stroke();
  }
}

function drawPitchfork(ctx, x, w) {
  const bottom = GROUND_Y - HANG_CLEARANCE;
  ctx.strokeStyle = '#8a5a32';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, 60);
  ctx.lineTo(x + w / 2, bottom - 46);
  ctx.stroke();
  ctx.strokeStyle = P.steelDark;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x + 4, bottom - 46);
  ctx.lineTo(x + w - 4, bottom - 46);
  for (let i = 0; i < 4; i += 1) {
    const tx = x + 4 + i * ((w - 8) / 3);
    ctx.moveTo(tx, bottom - 46);
    ctx.lineTo(tx, bottom);
  }
  ctx.stroke();
  // The rope it hangs from.
  ctx.strokeStyle = '#d8c08a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, 0);
  ctx.lineTo(x + w / 2, 64);
  ctx.stroke();
}

function drawPans(ctx, x, w, time) {
  const bottom = GROUND_Y - HANG_CLEARANCE;
  roundRect(ctx, x - 30, bottom - 150, w + 60, 10, 4, '#3b3b3b');
  ctx.strokeStyle = '#3b3b3b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 20, 0); ctx.lineTo(x - 20, bottom - 145);
  ctx.moveTo(x + w + 20, 0); ctx.lineTo(x + w + 20, bottom - 145);
  ctx.stroke();
  const pans = [[x + 4, 34, '#b8733a'], [x + w / 2, 42, '#6f7b86'], [x + w - 6, 30, '#b8733a']];
  pans.forEach(([px, r, color], i) => {
    const swing = Math.sin(time * 3 + i) * 0.12;
    ctx.save();
    ctx.translate(px, bottom - 140);
    ctx.rotate(swing);
    ctx.strokeStyle = '#2b2b2b';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 140 - 2 * r - 4); ctx.stroke();
    ellipse(ctx, 0, 140 - r, r, r, color);
    ellipse(ctx, -r * 0.3, 140 - r * 1.3, r * 0.3, r * 0.2, 'rgba(255,255,255,0.35)');
    ctx.restore();
  });
}

function drawOven(ctx, x, hazard, time) {
  const w = hazard.width;
  const h = hazard.height;
  const top = GROUND_Y - h;
  const blasting = ovenBlasting(hazard, time);
  const heat = blasting ? 1 : ovenHeat(hazard, time);
  if (blasting) {
    // A roaring column of flame out of the top vent.
    for (let i = 0; i < 7; i += 1) {
      const fx = x + 18 + ((i * 37) % (w - 36));
      const fh = OVEN_FLAME_HEIGHT * (0.7 + 0.3 * Math.sin(time * 20 + i * 2));
      const grad = ctx.createLinearGradient(0, top, 0, top - fh);
      grad.addColorStop(0, 'rgba(255,240,160,0.95)');
      grad.addColorStop(0.35, 'rgba(255,154,46,0.9)');
      grad.addColorStop(1, 'rgba(255,90,31,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(fx - 22, top);
      ctx.quadraticCurveTo(fx - 18 + Math.sin(time * 15 + i) * 10, top - fh * 0.6, fx, top - fh);
      ctx.quadraticCurveTo(fx + 18 + Math.cos(time * 13 + i) * 10, top - fh * 0.6, fx + 22, top);
      ctx.fill();
    }
  }
  roundRect(ctx, x, top, w, h, 8, '#2f3135');
  roundRect(ctx, x + 4, top + 4, w - 8, 18, 5, '#45484e');
  for (let i = 0; i < 4; i += 1) ellipse(ctx, x + 18 + i * 26, top + 13, 5, 5, i === 1 && heat > 0 ? P.ember : '#9aa1a8');
  const door = ctx.createLinearGradient(0, top + 30, 0, GROUND_Y - 8);
  const glow = Math.floor(80 + heat * 175);
  door.addColorStop(0, `rgb(${glow}, ${Math.floor(40 + heat * 90)}, 20)`);
  door.addColorStop(1, `rgb(${Math.floor(glow * 0.6)}, 20, 10)`);
  roundRect(ctx, x + 12, top + 30, w - 24, h - 40, 6, door, '#1b1c1f');
  roundRect(ctx, x + 22, top + 34, w - 44, 6, 3, P.steel);
  if (heat > 0.6) {
    ctx.save();
    ctx.font = 'bold 22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff4dc';
    ctx.fillText(blasting ? 'HOT!' : '...', x + w / 2, GROUND_Y - 22);
    ctx.restore();
  }
}

function drawHaystack(ctx, x, w, h, used) {
  const cx = x + w / 2;
  ctx.fillStyle = '#d9a63e';
  ctx.beginPath();
  ctx.moveTo(x, GROUND_Y);
  ctx.quadraticCurveTo(x + 4, GROUND_Y - h * 0.8, cx, GROUND_Y - h);
  ctx.quadraticCurveTo(x + w - 4, GROUND_Y - h * 0.8, x + w, GROUND_Y);
  ctx.fill();
  ctx.strokeStyle = '#a97a22';
  ctx.lineWidth = 2;
  for (let i = 0; i < 16; i += 1) {
    const sx = x + 14 + ((i * 53) % (w - 28));
    const sy = GROUND_Y - 10 - ((i * 31) % (h - 30));
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + 10, sy - 14);
    ctx.stroke();
  }
  if (!used) {
    ctx.save();
    ctx.font = 'bold 18px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = P.cream;
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 4;
    ctx.strokeText('HIDE ↓', cx, GROUND_Y - h - 12);
    ctx.fillText('HIDE ↓', cx, GROUND_Y - h - 12);
    ctx.restore();
  }
}

/** Tom's tail feathers poking out of a haystack while he hides. */
export function drawHiddenTurkey(ctx, x, time) {
  ctx.save();
  ctx.translate(x + 20, GROUND_Y - 96);
  for (let i = 0; i < 4; i += 1) {
    ctx.save();
    ctx.rotate(-0.6 + i * 0.35 + Math.sin(time * 8) * 0.04);
    ctx.fillStyle = i % 2 ? P.rust : P.pumpkin;
    ctx.beginPath();
    ctx.ellipse(0, -18, 6, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = P.cream;
    ctx.beginPath();
    ctx.ellipse(0, -32, 4, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
