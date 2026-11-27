// Farmer Hollis, who wants a turkey for Thanksgiving dinner: how close he is, when he winds up and
// throws a carving knife, and how he searches when the turkey hides. Knives fly in world pixels.
import { FARMER, GROUND_Y, PIXELS_PER_METRE, SPEED, TURKEY_SCREEN_X } from './config.js';
import { between } from './random.js';

export const FARMER_CHASE = 'chase';
export const FARMER_WINDUP = 'windup';
export const FARMER_SEARCH = 'search';
export const FARMER_GRAB = 'grab';

/** Knife heights: a low one is jumped, a high one is ducked under. */
export const KNIFE_LOW = 'low';
export const KNIFE_HIGH = 'high';
export const KNIFE_SIZE = { w: 64, h: 16 };

/** Top of a knife's box above the ground, by its height. */
export function knifeTop(height) {
  return height === KNIFE_LOW ? GROUND_Y - 38 : GROUND_Y - 80;
}

export function createFarmer() {
  return { gap: FARMER.startGap, mode: FARMER_CHASE, throwTimer: 2.6, windup: 0, nextHeight: KNIFE_LOW, searchTime: 0, stride: 0 };
}

/** Seconds until the next throw, shorter as the run gets faster and in the kitchen. */
function throwInterval(speed, random, stageKey) {
  const fastness = Math.min(1, (speed - SPEED.start) / (SPEED.max - SPEED.start));
  const base = FARMER.throwEvery.start + (FARMER.throwEvery.fast - FARMER.throwEvery.start) * fastness;
  return base * (stageKey === 'kitchen' ? 0.8 : 1) * between(random, 0.85, 1.25);
}

/**
 * Advances the farmer one step. Returns 'warn' when he starts winding up a throw, 'throw' when a
 * knife leaves his hand (pushed to `knives`), or '' otherwise.
 */
export function stepFarmer(farmer, dt, ctx) {
  const { random, speed, hidden, cameraX, knives, stageKey, roadClear } = ctx;
  farmer.stride += dt * (speed / 3.2);
  if (hidden) {
    farmer.mode = FARMER_SEARCH;
    farmer.searchTime += dt;
    return '';
  }
  if (farmer.mode === FARMER_SEARCH) {
    farmer.mode = FARMER_CHASE;
    farmer.throwTimer = Math.max(farmer.throwTimer, 1.6);
  }
  if (farmer.mode === FARMER_GRAB) return '';
  if (farmer.mode === FARMER_WINDUP) {
    farmer.windup -= dt;
    if (farmer.windup <= 0) {
      farmer.mode = FARMER_CHASE;
      farmer.throwTimer = throwInterval(speed, random, stageKey);
      const fromX = cameraX + farmerScreenX(farmer.gap) + 40;
      knives.push({ x: fromX, height: farmer.nextHeight, spin: 0, passed: false, alive: true });
      return 'throw';
    }
    return '';
  }
  farmer.throwTimer -= dt;
  // He only throws when the knife would reach Tom on a clear stretch of road, so a knife never
  // arrives together with a hazard that needs the opposite move.
  if (farmer.throwTimer <= 0 && farmer.gap < FARMER.visibleGap + 4 && !roadClear(knifeArrival(farmer.gap))) {
    farmer.throwTimer = 0.25;
    return '';
  }
  if (farmer.throwTimer <= 0 && farmer.gap < FARMER.visibleGap + 4) {
    farmer.mode = FARMER_WINDUP;
    farmer.windup = FARMER.throwWarning;
    farmer.nextHeight = random() < 0.5 ? KNIFE_LOW : KNIFE_HIGH;
    return 'warn';
  }
  return '';
}

/** Seconds from the start of a wind-up until a knife thrown at this gap reaches Tom. */
export function knifeArrival(gap) {
  const travel = (TURKEY_SCREEN_X - farmerScreenX(gap) - 40) / (FARMER.knifeSpeed * PIXELS_PER_METRE);
  return FARMER.throwWarning + Math.max(0, travel);
}

/** Moves every flying knife: they overtake the turkey and fly off the right of the screen. */
export function stepKnives(knives, dt, runPixelsPerSecond, cameraX) {
  for (const knife of knives) {
    knife.x += (runPixelsPerSecond + FARMER.knifeSpeed * PIXELS_PER_METRE) * dt;
    knife.spin += dt * 18;
    if (knife.x > cameraX + 1500) knife.alive = false;
  }
}

/** Where the farmer is drawn, as a screen x, for a gap in metres: nearer the turkey as he closes in. */
export function farmerScreenX(gap) {
  return 340 - gap * 20;
}
