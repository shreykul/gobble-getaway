// Draws one frame of a run, back to front: scenery, hazards, corn, flying knives, the farmer, Tom,
// floating score words, particles, then the HUD and warnings over everything.
import { GROUND_Y, TURKEY, TURKEY_SCREEN_X, VIEW } from '../config.js';
import { farmerScreenX, knifeTop } from '../farmer.js';
import { drawScenery } from './scenery.js';
import { drawCorn, drawFarmer, drawFlyingKnife, drawHazard, drawHiddenTurkey, drawTurkey } from './sprites.js';
import { drawDangerVignette, drawFarmerMarker, drawHints, drawHud, drawKnifeWarning } from './hud.js';
import { drawGroundShadow, drawSpeechBubble, drawSpottedTag, farmerLine } from './callouts.js';

export function drawRun(ctx, world, effects, best, { hints = true, actors = true, hud = true } = {}) {
  const s = world.state;
  const cameraX = world.cameraX;
  const [shakeX, shakeY] = effects.shakeOffset();
  ctx.save();
  ctx.translate(shakeX, shakeY);
  drawScenery(ctx, cameraX, s.time);

  for (const hazard of s.hazards) {
    const sx = hazard.x - cameraX;
    if (sx > VIEW.width + 200 || sx + hazard.width < -200) continue;
    drawHazard(ctx, hazard, sx, s.time);
  }
  for (const cob of s.corn) {
    const sx = cob.x - cameraX;
    if (sx > -40 && sx < VIEW.width + 40) drawCorn(ctx, sx, cob.y, cob.golden, s.time);
  }
  for (const knife of s.knives) drawFlyingKnife(ctx, knife.x - cameraX, knifeTop(knife.height), knife.spin);

  if (!actors) {
    ctx.restore();
    return;
  }
  // Farmer Hollis behind, Tom in front.
  const fx = farmerScreenX(s.farmer.gap);
  if (fx > -160) {
    drawGroundShadow(ctx, fx + 50, GROUND_Y, 110);
    drawFarmer(ctx, fx, { stride: s.farmer.stride, mode: s.farmer.mode, stageKey: world.stage.key, time: s.time });
  }
  const t = s.turkey;
  if (t.hidden > 0) {
    drawHiddenTurkey(ctx, TURKEY_SCREEN_X, s.time);
  } else {
    const blink = t.invulnerable > 0 && Math.floor(t.invulnerable * 12) % 2 === 0;
    if (!blink) {
      if (t.dash > 0) {
        ctx.save();
        ctx.globalAlpha = 0.25;
        drawTurkey(ctx, TURKEY_SCREEN_X - 40, t.y, { run: t.run, airborne: !t.onGround });
        ctx.globalAlpha = 0.12;
        drawTurkey(ctx, TURKEY_SCREEN_X - 80, t.y, { run: t.run, airborne: !t.onGround });
        ctx.restore();
      }
      drawTurkey(ctx, TURKEY_SCREEN_X, t.y, {
        run: t.run,
        airborne: !t.onGround,
        ducking: t.ducking,
        flapping: !t.onGround && t.flapsLeft === 0 && t.vy < 200,
        hurt: t.invulnerable > 0,
        scared: s.farmer.gap < 6,
      });
    }
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    const lift = Math.min(1, (GROUND_Y - TURKEY.height - t.y) / 200);
    ctx.beginPath();
    ctx.ellipse(TURKEY_SCREEN_X + 35, GROUND_Y + 4, 34 * (1 - lift * 0.5), 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // The farmer's shouting, and the alert once he is close.
  if (fx > -60) {
    const line = farmerLine(world.stage.key, s.farmer.mode, s.time);
    if (line) drawSpeechBubble(ctx, line, fx + 60, GROUND_Y - 290);
    else if (s.farmer.gap < 9) drawSpottedTag(ctx, fx + 56, GROUND_Y - 300, s.time);
  }

  for (const popup of s.popups) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - popup.age / 1.3);
    ctx.font = "bold 26px Georgia, 'Times New Roman', serif";
    ctx.textAlign = 'center';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#2b1a12';
    const px = popup.x - cameraX;
    const py = popup.y - popup.age * 50;
    ctx.strokeText(popup.text, px, py);
    ctx.fillStyle = popup.color;
    ctx.fillText(popup.text, px, py);
    ctx.restore();
  }
  effects.draw(ctx);
  ctx.restore();

  drawDangerVignette(ctx, s.farmer.gap, s.time);
  drawKnifeWarning(ctx, s.farmer, s.time);
  drawFarmerMarker(ctx, s.farmer.gap);
  if (hud) drawHud(ctx, s, best);
  if (hints) drawHints(ctx, s.time);
}
