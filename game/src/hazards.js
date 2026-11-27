// The dangers and pickups of each stage, where they are placed and the boxes that hurt. Every hazard
// lives in world pixels (x grows as the turkey runs); the world module moves the camera past them.
import { GROUND_Y, STAGES } from './config.js';
import { between, pickWeighted } from './random.js';

/** What the turkey must do to get past a hazard: shown in the tutorial hints. */
export const HAZARD_KINDS = {
  hay: { width: 84, height: 58, answer: 'jump' },
  fence: { width: 34, height: 92, answer: 'jump' },
  mud: { width: 150, height: 10, answer: 'jump', slows: true },
  tire: { width: 120, height: 52, answer: 'jump' },
  pitchfork: { width: 46, height: 0, answer: 'duck' },
  pans: { width: 96, height: 0, answer: 'duck' },
  oven: { width: 116, height: 80, answer: 'time it' },
  butter: { width: 140, height: 10, answer: 'jump', slows: true },
  haystack: { width: 150, height: 120, answer: 'hide' },
};

/** Bottom edge, above the ground, of a hanging hazard: ducking slips under it, standing does not. */
export const HANG_CLEARANCE = 54;

/** Seconds of one oven's cycle and how long of it the flames roar out of the open door. */
export const OVEN_CYCLE = 2.6;
export const OVEN_BLAST = 1.0;
export const OVEN_FLAME_HEIGHT = 300;

/** Which hazards each stage draws, and how often. */
const STAGE_MIX = {
  farmyard: { kinds: ['hay', 'fence', 'mud', 'haystack'], weights: [5, 3, 2, 1.2] },
  barn: { kinds: ['hay', 'pitchfork', 'tire', 'haystack'], weights: [3, 4, 3, 1.6] },
  kitchen: { kinds: ['oven', 'pans', 'butter', 'hay'], weights: [5, 4, 2, 0] },
};

/** The stage a distance in metres falls in. */
export function stageAt(metres) {
  for (const stage of STAGES) if (metres < stage.to) return stage;
  return STAGES[STAGES.length - 1];
}

/** A new hazard of `kind` with its left edge at world pixel `x`. */
export function makeHazard(kind, x, random) {
  const size = HAZARD_KINDS[kind];
  return {
    kind,
    x,
    width: size.width,
    height: size.height,
    phase: kind === 'oven' ? between(random, 0, OVEN_CYCLE) : 0,
    passed: false,
    used: false,
    hit: false,
  };
}

/** True while an oven's door is open and its flames roar, at run time `time` seconds. */
export function ovenBlasting(hazard, time) {
  const t = (time + hazard.phase) % OVEN_CYCLE;
  return t > OVEN_CYCLE - OVEN_BLAST;
}

/** 0 to 1: how close an oven is to its next blast, for the glowing door that warns of it. */
export function ovenHeat(hazard, time) {
  const t = (time + hazard.phase) % OVEN_CYCLE;
  const warmFrom = OVEN_CYCLE - OVEN_BLAST - 0.8;
  if (t < warmFrom) return 0;
  return Math.min(1, (t - warmFrom) / 0.8);
}

/**
 * The boxes of a hazard that hurt the turkey, in world pixels as {x, y, w, h} (y down from the top of
 * the canvas). Mud, butter and haystacks hurt nobody: they are handled as slow patches and hiding spots.
 */
export function hurtBoxes(hazard, time) {
  const { kind, x, width } = hazard;
  switch (kind) {
    case 'hay':
    case 'fence':
    case 'tire':
      return [{ x: x + 6, y: GROUND_Y - hazard.height + 6, w: width - 12, h: hazard.height - 6 }];
    case 'pitchfork':
    case 'pans':
      return [{ x: x + 4, y: 0, w: width - 8, h: GROUND_Y - HANG_CLEARANCE }];
    case 'oven': {
      const boxes = [{ x: x + 8, y: GROUND_Y - hazard.height + 8, w: width - 16, h: hazard.height - 8 }];
      if (ovenBlasting(hazard, time)) boxes.push({ x: x + 10, y: GROUND_Y - hazard.height - OVEN_FLAME_HEIGHT, w: width - 20, h: OVEN_FLAME_HEIGHT });
      return boxes;
    }
    default:
      return [];
  }
}

/** A pickup: corn (score) or golden corn (score and dash). */
export function makeCorn(x, y, golden) {
  return { x, y, golden, taken: false, bob: x * 0.013 };
}

/**
 * Places hazards and corn ahead of the camera. Spacing grows with running speed so that every gap can
 * be cleared, and each stage boundary is kept clear for its doorway.
 */
export class Spawner {
  constructor(random) {
    this.random = random;
    this.nextX = 1500;
    this.lastKind = '';
  }

  /** Adds to `hazards` and `corn` until the world is filled to `untilX` world pixels. */
  fill(untilX, speedPx, metresPerPixel, hazards, corn, endX) {
    const random = this.random;
    while (this.nextX < untilX && this.nextX < endX - 500) {
      const metres = this.nextX * metresPerPixel;
      const stage = stageAt(metres);
      const boundary = stage.to / metresPerPixel;
      const start = stage.from / metresPerPixel;
      if (this.nextX > boundary - 420 || this.nextX < start + 380) {
        this.nextX = Math.max(this.nextX + 160, this.nextX < start + 380 ? start + 380 : boundary + 380);
        continue;
      }
      const mix = STAGE_MIX[stage.key];
      let kind = pickWeighted(random, mix.kinds, mix.weights);
      if (kind === 'haystack' && this.lastKind === 'haystack') kind = mix.kinds[0];
      const hazard = makeHazard(kind, this.nextX, random);
      hazards.push(hazard);
      this.lastKind = kind;
      // Corn: an arc over a jump, a line under a hanging hazard, a few on the ground before a haystack.
      const centre = hazard.x + hazard.width / 2;
      if (HAZARD_KINDS[kind].answer === 'jump' && random() < 0.75) {
        const golden = random() < 0.16;
        for (let i = -2; i <= 2; i += 1) corn.push(makeCorn(centre + i * 48, GROUND_Y - 150 - (2 - Math.abs(i)) * 34, golden && i === 0));
      } else if (HAZARD_KINDS[kind].answer === 'duck') {
        for (let i = -1; i <= 1; i += 1) corn.push(makeCorn(centre + i * 46, GROUND_Y - 26, false));
      } else if (kind === 'haystack') {
        corn.push(makeCorn(hazard.x - 90, GROUND_Y - 30, random() < 0.35));
      }
      const gapSeconds = between(random, 0.95, 1.75) * (stage.key === 'kitchen' ? 1.12 : 1);
      this.nextX += hazard.width + Math.max(300, speedPx * gapSeconds);
    }
  }
}
