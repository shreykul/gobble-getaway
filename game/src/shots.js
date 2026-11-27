// The screenshot scenes behind ?shot=title|farmyard|barn|kitchen|caught|escaped. Each one plays a real
// run forward from its seed with the autopilot, so the frame is what the game itself draws, and the
// same seed always gives the same frame.
import { PIXELS_PER_METRE, STAGES, STEP } from './config.js';
import { autopilot } from './autopilot.js';
import { FARMER_WINDUP, KNIFE_HIGH } from './farmer.js';

/** Plays the world forward until `metres`, steering with the autopilot. */
function runTo(world, metres, skill = 1) {
  for (let i = 0; i < 200000 && world.state.distance < metres && !world.state.outcome; i += 1) {
    world.step(STEP, autopilot(world, skill));
  }
}

/** Plays on until the next hazard of `kind` is just ahead of Tom, at most `metres` further. */
function runUntilNear(world, kind, gapPx, metres) {
  const limit = world.state.distance + metres;
  for (let i = 0; i < 100000 && world.state.distance < limit && !world.state.outcome; i += 1) {
    const front = world.turkeyBox().x + world.turkeyBox().w;
    if (world.state.hazards.some((h) => h.kind === kind && h.x - front > gapPx - 30 && h.x - front < gapPx)) return;
    world.step(STEP, autopilot(world, 1));
  }
}

/**
 * Sets `world` to the named scene and returns what main.js should draw over it:
 * { screen: 'title'|'play'|'over', hints }.
 */
export function stageShot(name, world) {
  world.reset(7);
  if (name === 'barn') {
    world.reset(4);
    runTo(world, STAGES[1].from + 120);
    // Tom ducks into a haystack; Farmer Hollis searches it with his lantern.
    for (let i = 0; i < 20000 && !world.state.outcome; i += 1) {
      const box = world.turkeyBox();
      const stack = world.state.hazards.find((h) => h.kind === 'haystack' && !h.used && h.x < box.x - 40 && h.x + h.width > box.x + box.w + 10);
      const controls = autopilot(world);
      if (stack && world.state.turkey.onGround) {
        world.step(STEP, { ...controls, duckHeld: true, jumpPressed: false });
        break;
      }
      world.step(STEP, controls);
    }
    world.state.farmer.gap = 4.2;
    for (let i = 0; i < 30; i += 1) world.step(STEP, autopilot(world));
    world.state.popups = world.state.popups.filter((p) => p.text.startsWith('Hiding'));
    return { screen: 'play', hints: false };
  }
  if (name === 'farmyard') {
    runTo(world, 150);
    runUntilNear(world, 'hay', 90, 120);
    // Tom leaps a hay bale as Farmer Hollis winds up a throw.
    for (let i = 0; i < 14; i += 1) world.step(STEP, { ...autopilot(world), jumpPressed: i === 0, jumpHeld: true });
    world.state.farmer.gap = 7.5;
    world.state.farmer.mode = FARMER_WINDUP;
    world.state.farmer.windup = 0.5;
    world.state.farmer.nextHeight = KNIFE_HIGH;
    world.popup('Close shave! +75', '#ffe08a');
    return { screen: 'play', hints: false };
  }
  if (name === 'kitchen') {
    world.reset(11);
    runTo(world, STAGES[2].from + 160);
    runUntilNear(world, 'oven', 260, 300);
    // An oven roars ahead while a thrown knife flies in low and Tom is mid-jump.
    const oven = world.state.hazards.find((h) => h.kind === 'oven' && h.x > world.cameraX);
    if (oven) oven.phase = (2.6 - (world.state.time % 2.6) - 0.3 + 2.6) % 2.6;
    world.state.knives.push({ x: world.cameraX + 250, height: 'low', spin: 1, passed: false, alive: true });
    for (let i = 0; i < 16; i += 1) world.step(STEP, { ...autopilot(world), jumpPressed: i === 0, jumpHeld: true, brakeHeld: false });
    // Farmer Hollis right behind, knife raised, shouting about the oven.
    world.state.farmer.gap = 5.5;
    world.state.farmer.mode = FARMER_WINDUP;
    world.state.farmer.windup = 0.6;
    world.state.farmer.nextHeight = KNIFE_HIGH;
    world.state.time = Math.floor(world.state.time / 5) * 5 + 0.4;
    // Keep the oven mid-blast at the moved clock (half a second into its roar).
    if (oven) oven.phase = (2.1 - (world.state.time % 2.6) + 5.2) % 2.6;
    world.state.popups = [];
    return { screen: 'play', hints: false };
  }
  if (name === 'caught') {
    // A run caught in the kitchen, a few hundred metres from the back door.
    world.reset(3);
    for (let i = 0; i < 200000 && !world.state.outcome; i += 1) world.step(STEP, autopilot(world, 1));
    return { screen: 'over', hints: false };
  }
  if (name === 'escaped') {
    world.reset(7);
    runTo(world, 1e9);
    return { screen: 'over', hints: false };
  }
  // Title: the farmyard behind the menu, a few seconds into an attract run.
  world.reset(5);
  runTo(world, 30);
  world.state.distance = 160 / PIXELS_PER_METRE;
  return { screen: 'title', hints: false };
}
