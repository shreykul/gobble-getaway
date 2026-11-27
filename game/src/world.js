// The rules of a run: the turkey's running, jumping, flapping, ducking, dashing and hiding, the
// farmer closing in, hits, corn, scoring, the three stages and the two ways a run ends. It draws
// nothing and plays no sound: step() reports what happened as event bits for the screen and speakers.
import {
  DASH, ESCAPE_DISTANCE, FARMER, GROUND_Y, PIXELS_PER_METRE, SCORE, SPEED, STAGES, STEP, TURKEY, TURKEY_SCREEN_X,
} from './config.js';
import { FARMER_GRAB, KNIFE_SIZE, createFarmer, knifeTop, stepFarmer, stepKnives } from './farmer.js';
import { HAZARD_KINDS, Spawner, hurtBoxes, stageAt } from './hazards.js';
import { createRandom } from './random.js';

export const EVENT_JUMP = 1;
export const EVENT_FLAP = 2;
export const EVENT_LAND = 4;
export const EVENT_HIT = 8;
export const EVENT_CORN = 16;
export const EVENT_GOLD = 32;
export const EVENT_WARN = 64;
export const EVENT_THROW = 128;
export const EVENT_NEAR_MISS = 256;
export const EVENT_HIDE = 512;
export const EVENT_UNHIDE = 1024;
export const EVENT_STAGE = 2048;
export const EVENT_CAUGHT = 4096;
export const EVENT_ESCAPED = 8192;
export const EVENT_DASH = 16384;
export const EVENT_SLIP = 32768;

export const OUTCOME_CAUGHT = 'caught';
export const OUTCOME_ESCAPED = 'escaped';

/** Seconds the turkey stays tucked in a haystack, and the metres the farmer loses searching it. */
const HIDE_SECONDS = 1.3;
const HIDE_GAIN = 7;

/** Controls for one step: held buttons and buttons pressed since the last step. */
export function noControls() {
  return { jumpHeld: false, jumpPressed: false, duckHeld: false, dashPressed: false, brakeHeld: false };
}

export class World {
  constructor(seed = 1) {
    this.seed = seed;
    this.reset();
  }

  reset(seed = this.seed) {
    this.seed = seed;
    this.random = createRandom(seed);
    this.spawner = new Spawner(this.random);
    this.state = {
      time: 0,
      distance: 0,
      speed: SPEED.start,
      score: 0,
      lives: TURKEY.lives,
      stageIndex: 0,
      turkey: { y: GROUND_Y - TURKEY.height, vy: 0, onGround: true, ducking: false, flapsLeft: 1, invulnerable: 0, hidden: 0, slowed: 0, dash: 0, run: 0 },
      dashMeter: 0.5,
      farmer: createFarmer(),
      hazards: [],
      corn: [],
      knives: [],
      popups: [],
      outcome: null,
      nearMisses: 0,
      hides: 0,
      hitsTaken: 0,
      cornCount: 0,
      extraBonus: 0,
    };
  }

  /** World pixel at the left edge of the screen. */
  get cameraX() {
    return this.state.distance * PIXELS_PER_METRE - TURKEY_SCREEN_X;
  }

  /** The turkey's box in world pixels. */
  turkeyBox() {
    const t = this.state.turkey;
    const h = t.ducking ? TURKEY.duckHeight : TURKEY.height;
    const x = this.state.distance * PIXELS_PER_METRE;
    const top = t.y + (TURKEY.height - h);
    return { x: x + 12, y: top + 8, w: TURKEY.width - 22, h: h - 10 };
  }

  get stage() {
    return STAGES[this.state.stageIndex];
  }

  /** Advances the run by `dt` seconds under `controls`; returns the events that happened as bits. */
  step(dt, controls) {
    const s = this.state;
    if (s.outcome) return 0;
    let events = 0;
    const t = s.turkey;
    s.time += dt;

    // Hiding in a haystack: the turkey holds still, the farmer searches, nothing can hit it.
    if (t.hidden > 0) {
      t.hidden -= dt;
      stepFarmer(s.farmer, dt, this.farmerContext(true));
      if (t.hidden <= 0) {
        s.farmer.gap = Math.min(FARMER.maxGap, s.farmer.gap + HIDE_GAIN);
        // The bonus goes into extraBonus: score is rebuilt from distance and bonuses every step.
        s.extraBonus += SCORE.hideEscape;
        s.score = Math.floor(s.distance * SCORE.perMetre) + s.extraBonus;
        // A moment of grace popping out of the hay, so a hazard right after it is fair to react to.
        t.invulnerable = Math.max(t.invulnerable, 0.5);
        t.ducking = false;
        s.hides += 1;
        this.popup('Lost him!', '#fff4dc');
        events |= EVENT_UNHIDE;
      }
      this.tickPopups(dt);
      return events;
    }

    // Speed: ramps up over the run; a dash bursts ahead, braking eases off, mud and butter slow.
    const base = Math.min(SPEED.max, SPEED.start + s.time * SPEED.rampPerSecond);
    if (controls.dashPressed && t.dash <= 0 && s.dashMeter >= DASH.cost) {
      s.dashMeter -= DASH.cost;
      t.dash = SPEED.dashSeconds;
      events |= EVENT_DASH;
    }
    t.dash = Math.max(0, t.dash - dt);
    t.slowed = Math.max(0, t.slowed - dt);
    let speed = base;
    if (t.dash > 0) speed += SPEED.dashBoost;
    if (controls.brakeHeld) speed *= 0.55;
    if (t.slowed > 0) speed *= 0.6;
    s.speed = speed;
    s.distance += speed * dt;
    t.run += dt * speed;

    // The farmer: clean running and dashing pull away; braking, mud and hits let him close in.
    const farmer = s.farmer;
    let gapChange = FARMER.recoverPerSecond;
    if (t.dash > 0) gapChange += FARMER.dashGainPerSecond;
    if (controls.brakeHeld) gapChange -= base * 0.45 * 0.42;
    if (t.slowed > 0) gapChange -= 2.2;
    farmer.gap = Math.min(FARMER.maxGap, farmer.gap + gapChange * dt);

    // Jumping, a mid-air flap, ducking.
    const wasOnGround = t.onGround;
    if (controls.jumpPressed) {
      if (t.onGround) {
        t.vy = -TURKEY.jumpSpeed;
        t.onGround = false;
        events |= EVENT_JUMP;
      } else if (t.flapsLeft > 0) {
        t.vy = -TURKEY.flapSpeed;
        t.flapsLeft -= 1;
        events |= EVENT_FLAP;
      }
    }
    t.ducking = t.onGround && controls.duckHeld;
    if (!t.onGround) {
      const rising = t.vy < 0;
      const gravity = TURKEY.gravity * (rising && controls.jumpHeld ? TURKEY.holdGravityScale : 1) * (controls.duckHeld ? 1.8 : 1);
      t.vy += gravity * dt;
      t.y += t.vy * dt;
      if (t.y >= GROUND_Y - TURKEY.height) {
        t.y = GROUND_Y - TURKEY.height;
        t.vy = 0;
        t.onGround = true;
        t.flapsLeft = 1;
      }
    }
    if (t.onGround && !wasOnGround) events |= EVENT_LAND;
    t.invulnerable = Math.max(0, t.invulnerable - dt);

    // Fill the road ahead.
    const speedPx = base * PIXELS_PER_METRE;
    const endX = ESCAPE_DISTANCE * PIXELS_PER_METRE;
    this.spawner.fill(this.cameraX + 2200, speedPx, 1 / PIXELS_PER_METRE, s.hazards, s.corn, endX);

    // The farmer winds up and throws.
    const farmerEvent = stepFarmer(farmer, dt, this.farmerContext(false));
    if (farmerEvent === 'warn') events |= EVENT_WARN;
    if (farmerEvent === 'throw') events |= EVENT_THROW;
    stepKnives(s.knives, dt, speed * PIXELS_PER_METRE, this.cameraX);

    events |= this.collide(controls);
    events |= this.collectCorn();

    // Stage changes.
    const stage = stageAt(s.distance);
    const index = STAGES.indexOf(stage);
    if (index !== s.stageIndex) {
      s.stageIndex = index;
      events |= EVENT_STAGE;
    }

    s.score = Math.floor(s.distance * SCORE.perMetre) + s.extraBonus;
    this.prune();
    this.tickPopups(dt);

    // How a run ends.
    if (farmer.gap <= 0 || s.lives <= 0) {
      farmer.gap = 0;
      farmer.mode = FARMER_GRAB;
      s.outcome = OUTCOME_CAUGHT;
      events |= EVENT_CAUGHT;
    } else if (s.distance >= ESCAPE_DISTANCE) {
      s.outcome = OUTCOME_ESCAPED;
      s.extraBonus += SCORE.escapeBonus + s.lives * 1000;
      s.score = Math.floor(s.distance * SCORE.perMetre) + s.extraBonus;
      events |= EVENT_ESCAPED;
    }
    return events;
  }

  farmerContext(hidden) {
    const s = this.state;
    return {
      random: this.random,
      speed: s.speed,
      hidden,
      cameraX: this.cameraX,
      knives: s.knives,
      stageKey: this.stage.key,
      roadClear: (seconds) => this.roadClear(seconds),
    };
  }

  /** True when no jump, duck or oven hazard lies where Tom will be around `seconds` from now. */
  roadClear(seconds) {
    const s = this.state;
    const box = this.turkeyBox();
    const speedPx = s.speed * PIXELS_PER_METRE;
    const from = box.x - 60 + speedPx * Math.max(0, seconds - 0.9);
    const to = box.x + box.w + speedPx * (seconds + 0.6);
    return !s.hazards.some((h) => {
      if (h.kind === 'haystack' || HAZARD_KINDS[h.kind].slows) return false;
      return h.x < to && h.x + h.width > from;
    });
  }

  /** Hits, near misses, slow patches and hiding spots. */
  collide(controls) {
    const s = this.state;
    const t = s.turkey;
    const box = this.turkeyBox();
    let events = 0;
    for (const hazard of s.hazards) {
      if (hazard.x > box.x + box.w + 10 || hazard.x + hazard.width < box.x - 10) {
        if (!hazard.passed && hazard.x + hazard.width < box.x) events |= this.passHazard(hazard, box);
        continue;
      }
      const kind = HAZARD_KINDS[hazard.kind];
      if (hazard.kind === 'haystack') {
        if (!hazard.used && t.onGround && controls.duckHeld) {
          hazard.used = true;
          t.hidden = HIDE_SECONDS;
          t.ducking = true;
          s.knives.length = 0;
          this.popup('Hiding...', '#fff4dc');
          events |= EVENT_HIDE;
        }
        continue;
      }
      if (kind.slows) {
        if (t.onGround && !hazard.hit) {
          hazard.hit = true;
          t.slowed = 0.9;
          this.popup(hazard.kind === 'mud' ? 'Splat!' : 'Slippery!', '#fff4dc');
          events |= EVENT_SLIP;
        }
        continue;
      }
      if (t.invulnerable > 0 || hazard.hit) continue;
      for (const hurt of hurtBoxes(hazard, s.time)) {
        if (overlaps(box, hurt)) {
          hazard.hit = true;
          events |= this.takeHit(hazard.kind === 'oven' ? 'Too hot!' : 'Ouch!');
          break;
        }
      }
    }
    for (const knife of s.knives) {
      if (!knife.alive) continue;
      const kb = { x: knife.x, y: knifeTop(knife.height), w: KNIFE_SIZE.w, h: KNIFE_SIZE.h };
      if (t.invulnerable <= 0 && overlaps(box, kb)) {
        knife.alive = false;
        events |= this.takeHit('Carved!');
      } else if (!knife.passed && knife.x > box.x + box.w) {
        knife.passed = true;
        const margin = knife.height === 'low' ? kb.y - (box.y + box.h) : box.y - (kb.y + kb.h);
        if (margin >= 0 && margin < 30) events |= this.nearMiss();
      }
    }
    return events;
  }

  /** A hazard the turkey got past: a close shave scores a near miss. */
  passHazard(hazard, box) {
    hazard.passed = true;
    if (hazard.hit || hazard.kind === 'haystack' || HAZARD_KINDS[hazard.kind].slows) return 0;
    const hurt = hurtBoxes(hazard, this.state.time);
    if (hurt.length === 0) return 0;
    const top = Math.min(...hurt.map((b) => b.y));
    const bottom = Math.max(...hurt.map((b) => b.y + b.h));
    const above = top - (box.y + box.h);
    const below = box.y - bottom;
    if ((above >= 0 && above < 26) || (below >= 0 && below < 22)) return this.nearMiss();
    return 0;
  }

  nearMiss() {
    this.state.nearMisses += 1;
    this.state.extraBonus += SCORE.nearMiss;
    this.popup('Close shave! +' + SCORE.nearMiss, '#ffe08a');
    return EVENT_NEAR_MISS;
  }

  takeHit(words) {
    const s = this.state;
    s.lives -= 1;
    s.hitsTaken += 1;
    s.turkey.invulnerable = 1.4;
    s.farmer.gap -= FARMER.closeOnHit;
    this.popup(words, '#ff6b4a');
    return EVENT_HIT;
  }

  collectCorn() {
    const s = this.state;
    const box = this.turkeyBox();
    let events = 0;
    for (const cob of s.corn) {
      if (cob.taken) continue;
      if (cob.x > box.x - 18 && cob.x < box.x + box.w + 18 && cob.y > box.y - 22 && cob.y < box.y + box.h + 22) {
        cob.taken = true;
        s.cornCount += 1;
        if (cob.golden) {
          s.dashMeter = Math.min(2, s.dashMeter + DASH.perGoldenCorn);
          s.extraBonus += SCORE.goldenCorn;
          this.popup('Golden corn! +' + SCORE.goldenCorn, '#ffd34a');
          events |= EVENT_GOLD;
        } else {
          s.extraBonus += SCORE.corn;
          s.dashMeter = Math.min(2, s.dashMeter + 0.08);
          events |= EVENT_CORN;
        }
      }
    }
    return events;
  }

  popup(text, color) {
    const s = this.state;
    s.popups.push({ text, color, age: 0, x: s.distance * PIXELS_PER_METRE + 20, y: s.turkey.y - 30 - (s.popups.length % 3) * 26 });
  }

  tickPopups(dt) {
    for (const popup of this.state.popups) popup.age += dt;
    this.state.popups = this.state.popups.filter((p) => p.age < 1.3);
  }

  prune() {
    const s = this.state;
    const left = this.cameraX - 400;
    s.hazards = s.hazards.filter((h) => h.x + h.width > left);
    s.corn = s.corn.filter((c) => c.x > left && !c.taken);
    s.knives = s.knives.filter((k) => k.alive);
  }

  /** Runs the world forward `seconds` with a fixed step under a controls function (used by screenshots). */
  simulate(seconds, controlsFor) {
    let events = 0;
    for (let i = 0; i < seconds / STEP; i += 1) {
      events = this.step(STEP, controlsFor(this));
      if (this.state.outcome) break;
    }
    return events;
  }
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
