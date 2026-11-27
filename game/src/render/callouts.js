// Farmer Hollis's shouted lines and the "SPOTTED!" alert over his head: comic timing for the chase,
// chosen from the run's clock so the same moment always says the same thing.
import { PALETTE as P } from '../config.js';

const LINES = {
  farmyard: ['Come back here, dinner!', 'Nobody outruns Hollis!', 'Gravy\'s getting cold!'],
  barn: ['I know you\'re in here, bird!', 'Here, turkey turkey...', 'Can\'t hide forever!'],
  kitchen: ['Oven\'s preheated, Tom!', 'You\'re the main course!', 'Hold still for the stuffing!'],
};
const SEARCH_LINES = ['Where\'d that bird go?', 'Smells like turkey in here...'];

/** The line Farmer Hollis is shouting at run time `time`, or null between lines. */
export function farmerLine(stageKey, mode, time) {
  if (mode === 'search') return SEARCH_LINES[Math.floor(time / 3) % SEARCH_LINES.length];
  const beat = time % 5;
  if (beat > 2.6) return null;
  const lines = LINES[stageKey] ?? LINES.farmyard;
  return lines[Math.floor(time / 5) % lines.length];
}

/** A comic speech bubble whose tail points down-left at (x, y). */
export function drawSpeechBubble(ctx, words, x, y) {
  ctx.save();
  ctx.font = "bold 20px Georgia, 'Times New Roman', serif";
  const w = ctx.measureText(words).width + 32;
  const h = 44;
  const left = Math.max(8, x - 30);
  const top = y - h - 18;
  ctx.fillStyle = P.cream;
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(left, top, w, h, 18);
  ctx.moveTo(left + 34, top + h);
  ctx.lineTo(x, y);
  ctx.lineTo(left + 58, top + h);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = P.cream;
  ctx.fillRect(left + 36, top + h - 3, 20, 6);
  ctx.fillStyle = P.ink;
  ctx.textBaseline = 'middle';
  ctx.fillText(words, left + 16, top + h / 2 + 1);
  ctx.restore();
}

/** The red "SPOTTED!" tag that flashes over the farmer once he is close behind Tom. */
export function drawSpottedTag(ctx, x, y, time) {
  const pulse = 1 + Math.sin(time * 12) * 0.06;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = P.maple;
  ctx.strokeStyle = P.cream;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-62, -18, 124, 36, 18);
  ctx.fill();
  ctx.stroke();
  ctx.font = "bold 20px Georgia, 'Times New Roman', serif";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = P.cream;
  ctx.fillText('! SPOTTED !', 0, 1);
  ctx.restore();
}

/** A soft ground shadow under a character or a prop. */
export function drawGroundShadow(ctx, x, groundY, width, strength = 0.22) {
  ctx.fillStyle = `rgba(30,15,8,${strength})`;
  ctx.beginPath();
  ctx.ellipse(x, groundY + 4, width / 2, 8, 0, 0, Math.PI * 2);
  ctx.fill();
}
