// Gobble Getaway: every tuning number in one place, so the feel of a run can be adjusted without
// hunting through the rules. Distances are in metres of the run; screen sizes in canvas pixels.

/** The canvas is drawn at this logical size and scaled to fit the window. */
export const VIEW = { width: 1280, height: 720 };

/** Fixed simulation step, seconds: the world always advances in steps of this size. */
export const STEP = 1 / 60;

/** Top of the ground the turkey runs on. */
export const GROUND_Y = 604;

/** Pixels drawn per metre of the run: the world scrolls this many pixels for every metre run. */
export const PIXELS_PER_METRE = 22;

/** Where the turkey stands on screen, left edge of its body. */
export const TURKEY_SCREEN_X = 430;

export const TURKEY = {
  width: 70,
  height: 78,
  duckHeight: 44,
  jumpSpeed: 980,
  gravity: 2700,
  /** Holding jump while rising makes the jump this much floatier (variable jump height). */
  holdGravityScale: 0.55,
  /** A flap: one extra short hop in the air, at this fraction of a full jump. */
  flapSpeed: 660,
  /** Seconds the turkey cannot be hurt after a hit. */
  invulnerable: 1.4,
  lives: 3,
};

/** Running speed, metres a second, from the start of the run to its fastest. */
export const SPEED = { start: 15, max: 27, rampPerSecond: 0.18, dashBoost: 9, dashSeconds: 1.1 };

/** The dash meter fills with golden corn and drains while dashing. */
export const DASH = { cost: 1, perGoldenCorn: 0.5 };

/**
 * The farmer chases from behind. `gap` is how many metres back he is: a hit lets him close in, clean
 * running and dashing let the turkey pull away, and at a gap of 0 he grabs it.
 */
export const FARMER = {
  startGap: 16,
  maxGap: 26,
  /** Metres the gap grows a second while the turkey runs clean. */
  recoverPerSecond: 0.35,
  /** Metres the gap shrinks a second while the turkey is hidden or stunned... */
  closePerSecond: 0,
  /** ...and in one go when the turkey is hit. */
  closeOnHit: 6,
  /** Metres gained by a dash a second. */
  dashGainPerSecond: 3.2,
  /** He is drawn on screen once he is within this many metres. */
  visibleGap: 24,
  /** Seconds between thrown carving knives, at the start and once the run is fast. */
  throwEvery: { start: 4.2, fast: 2.1 },
  /** Seconds of warning before a knife leaves his hand. */
  throwWarning: 0.9,
  knifeSpeed: 30,
};

/** The three stages of the escape, in order. The run is won at the end of the last one. */
export const STAGES = [
  { key: 'farmyard', title: 'The Farmyard', from: 0, to: 520 },
  { key: 'barn', title: 'The Big Red Barn', from: 520, to: 1060 },
  { key: 'kitchen', title: "The Farmhouse Kitchen", from: 1060, to: 1600 },
];

/** Metres to the back door and the woods: the length of a full escape. */
export const ESCAPE_DISTANCE = STAGES[STAGES.length - 1].to;

export const SCORE = { perMetre: 10, corn: 50, goldenCorn: 150, nearMiss: 75, hideEscape: 300, escapeBonus: 5000 };

/** The autumn palette every drawing takes its colours from. */
export const PALETTE = {
  ink: '#2b1a12',
  cream: '#fff4dc',
  pumpkin: '#e8731c',
  rust: '#b5441b',
  maple: '#c8321e',
  mustard: '#e9b23a',
  corn: '#f4cf48',
  leaf: '#7a8c2e',
  moss: '#4f5f23',
  bark: '#6b3f22',
  wood: '#9c5a2c',
  plum: '#5b2d4a',
  dusk: '#3b2340',
  steel: '#c9d2da',
  steelDark: '#7d8894',
  fire: '#ff9a2e',
  ember: '#ff5a1f',
  sky: '#f7b267',
  skyTop: '#f4845f',
};
