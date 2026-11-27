// A simple autopilot that plays Gobble Getaway by the same rules a player does: it looks at the
// hazards and knives ahead and jumps, ducks, brakes for ovens and hides in haystacks. The screenshot
// scenes use it to play real runs forward, and the title screen uses it for its attract demo.
import { PIXELS_PER_METRE } from './config.js';
import { KNIFE_LOW, KNIFE_SIZE } from './farmer.js';
import { HAZARD_KINDS, ovenBlasting } from './hazards.js';
import { noControls } from './world.js';

/** Controls for this step. `skill` 0..1: lower skill reacts late and gets hit more. */
export function autopilot(world, skill = 1) {
  const s = world.state;
  const controls = noControls();
  const box = world.turkeyBox();
  const front = box.x + box.w;
  const speedPx = s.speed * PIXELS_PER_METRE;
  const late = (1 - skill) * 40;

  for (const hazard of s.hazards) {
    const ahead = hazard.x - front;
    if (ahead < -hazard.width - box.w || ahead > speedPx * 0.9) continue;
    const answer = HAZARD_KINDS[hazard.kind].answer;
    if (hazard.kind === 'haystack') {
      if (s.farmer.gap < 14 && ahead < -40 && ahead > -hazard.width + 10) controls.duckHeld = true;
    } else if (answer === 'duck') {
      if (ahead < speedPx * 0.25) controls.duckHeld = true;
    } else if (hazard.kind === 'oven') {
      // Would the flames be up while Tom is over the oven? Sample the crossing; brake to wait it out.
      const jumpAt = speedPx * 0.15 + 6 - late;
      const reach = (ahead - jumpAt - 20) / speedPx;
      const leave = (ahead + hazard.width + box.w + 30) / speedPx;
      let blastAhead = false;
      for (let t = reach; t <= leave; t += 0.04) if (ovenBlasting(hazard, s.time + Math.max(0, t))) blastAhead = true;
      if (blastAhead && ahead > jumpAt) controls.brakeHeld = true;
      else if (ahead < jumpAt && ahead > -12 && s.turkey.onGround) controls.jumpPressed = true;
    } else if (ahead < speedPx * 0.1 + 6 - late && ahead > -12 && s.turkey.onGround) {
      controls.jumpPressed = true;
    }
  }

  for (const knife of s.knives) {
    const behind = box.x - (knife.x + KNIFE_SIZE.w);
    if (behind > 260 || knife.x > box.x + box.w) continue;
    if (knife.height === KNIFE_LOW) {
      if (behind < 60 + late && s.turkey.onGround) controls.jumpPressed = true;
    } else {
      controls.duckHeld = true;
      controls.jumpPressed = false;
    }
  }

  if (s.dashMeter >= 1 && s.farmer.gap < 7 && skill > 0.5) controls.dashPressed = true;
  controls.jumpHeld = !s.turkey.onGround && s.turkey.vy < 0;
  return controls;
}
