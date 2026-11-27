// Gobble Getaway: the game loop and screens. Title → run → caught or escaped → run again. The world
// advances in fixed steps; events from each step become sounds, particles and screen shake.
import { ESCAPE_DISTANCE, PIXELS_PER_METRE, STEP, TURKEY_SCREEN_X, VIEW } from './config.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import {
  EVENT_CAUGHT, EVENT_CORN, EVENT_DASH, EVENT_ESCAPED, EVENT_FLAP, EVENT_GOLD, EVENT_HIDE, EVENT_HIT, EVENT_JUMP,
  EVENT_LAND, EVENT_NEAR_MISS, EVENT_SLIP, EVENT_STAGE, EVENT_THROW, EVENT_UNHIDE, EVENT_WARN, OUTCOME_CAUGHT, World,
} from './world.js';
import { ovenBlasting } from './hazards.js';
import { Effects } from './render/effects.js';
import { drawRun } from './render/renderer.js';
import { drawScenery } from './render/scenery.js';
import { drawCaught, drawEscaped, drawHelp, drawPause, drawStageBanner, drawTitle } from './render/screens.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

/** Window pixels to canvas pixels, through the letterboxed scale. */
function toCanvas(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return { x: ((clientX - rect.left) / rect.width) * VIEW.width, y: ((clientY - rect.top) / rect.height) * VIEW.height };
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${VIEW.width * scale}px`;
  canvas.style.height = `${VIEW.height * scale}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const BEST_KEY = 'gobble-getaway-best';
function loadBest() {
  try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch { return 0; }
}
function saveBest(score) {
  try { localStorage.setItem(BEST_KEY, String(score)); } catch { /* private mode: keep it for this visit */ }
}

const game = {
  screen: 'title',
  world: new World(Date.now() % 100000),
  effects: new Effects(),
  sound: new Sound(),
  best: loadBest(),
  stageAge: 99,
  buttons: [],
  titleTime: 0,
  overTime: 0,
};

function announce(words) {
  status.textContent = words;
}

function startRun() {
  game.world.reset(Math.floor(Math.random() * 1e9));
  game.effects = new Effects();
  game.screen = 'play';
  game.stageAge = 0;
  game.sound.unlock();
  game.sound.gobble();
  game.sound.startMusic();
  announce('Run! Farmer Hollis is right behind you.');
}

function endRun() {
  const s = game.world.state;
  game.screen = 'over';
  game.overTime = 0;
  game.sound.stopMusic();
  if (s.outcome === OUTCOME_CAUGHT) {
    game.sound.caught();
    announce(`Caught! Score ${s.score}. Press Enter to run again.`);
  } else {
    game.sound.escaped();
    announce(`Escaped to the woods! Score ${s.score}. Press Enter to run again.`);
  }
  if (s.score > game.best) {
    game.best = s.score;
    saveBest(s.score);
  }
}

/** Sounds and particles for what happened this step. */
function react(events) {
  const { sound, effects, world } = game;
  const t = world.state.turkey;
  const tx = TURKEY_SCREEN_X + 35;
  const ty = t.y + 40;
  if (events & EVENT_JUMP) sound.jump();
  if (events & EVENT_FLAP) { sound.flap(); effects.burst('feather', tx - 20, ty, 3); }
  if (events & EVENT_LAND) effects.dust(tx, ty + 36);
  if (events & EVENT_HIT) { sound.hit(); effects.feathers(tx, ty); announce(`Hit! ${world.state.lives} feathers left.`); }
  if (events & EVENT_CORN) { sound.corn(); effects.sparkle(tx + 20, ty - 20); }
  if (events & EVENT_GOLD) { sound.goldenCorn(); effects.sparkle(tx + 20, ty - 20); effects.sparkle(tx, ty); }
  if (events & EVENT_WARN) { sound.warn(); announce(`Knife coming ${world.state.farmer.nextHeight === 'low' ? 'low: jump' : 'high: duck'}!`); }
  if (events & EVENT_THROW) sound.knifeThrow();
  if (events & EVENT_NEAR_MISS) sound.nearMiss();
  if (events & EVENT_SLIP) sound.slip();
  if (events & EVENT_DASH) sound.dash();
  if (events & EVENT_HIDE) { sound.hide(); effects.straw(tx, ty); }
  if (events & EVENT_UNHIDE) { sound.unhide(); effects.straw(tx, ty); announce('The farmer lost track of you.'); }
  if (events & EVENT_STAGE) { sound.stage(); game.stageAge = 0; announce(world.stage.title); }
  if (events & (EVENT_CAUGHT | EVENT_ESCAPED)) endRun();
}

let ovenWasRoaring = false;
function ovenSounds() {
  const s = game.world.state;
  const roaring = s.hazards.some((h) => h.kind === 'oven' && Math.abs(h.x - game.world.cameraX - 640) < 700 && ovenBlasting(h, s.time));
  if (roaring && !ovenWasRoaring) game.sound.ovenRoar();
  ovenWasRoaring = roaring;
}

function handleButtons(clicks) {
  for (const click of clicks) {
    const hit = game.buttons.find((b) => click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h);
    if (hit) return hit.action;
  }
  return null;
}

function doAction(action) {
  if (action === 'start' || action === 'restart') startRun();
  else if (action === 'mute') { game.sound.unlock(); game.sound.toggleMute(); }
  else if (action === 'help') game.screen = 'help';
  else if (action === 'back' || action === 'title') { game.screen = 'title'; game.sound.stopMusic(); }
  else if (action === 'resume') game.screen = 'play';
}

function update(dt) {
  const { input } = game;
  const clicks = input.takeClicks();
  const action = handleButtons(clicks);
  if (input.wasPressed('KeyM')) { game.sound.unlock(); game.sound.toggleMute(); }

  if (game.screen === 'title') {
    game.titleTime += dt;
    if (action) doAction(action);
    else if (input.wasPressed('Enter') || input.wasPressed('Space')) startRun();
    else if (input.wasPressed('KeyH')) game.screen = 'help';
  } else if (game.screen === 'help') {
    if (action) doAction(action);
    else if (input.wasPressed('Escape') || input.wasPressed('Enter') || input.wasPressed('Space')) game.screen = 'title';
  } else if (game.screen === 'paused') {
    if (action) doAction(action);
    else if (input.wasPressed('KeyP') || input.wasPressed('Escape')) game.screen = 'play';
  } else if (game.screen === 'play') {
    if (input.wasPressed('KeyP') || input.wasPressed('Escape')) {
      game.screen = 'paused';
    } else {
      react(game.world.step(dt, input.controls()));
      game.stageAge += dt;
      ovenSounds();
    }
  } else if (game.screen === 'over') {
    game.overTime += dt;
    if (action) doAction(action);
    else if (game.overTime > 0.6 && (input.wasPressed('Enter') || input.wasPressed('Space'))) startRun();
    else if (input.wasPressed('KeyT')) doAction('title');
  }
  game.effects.update(dt);
  game.sound.update(game.world.state.stageIndex);
  input.endStep();
}

function draw() {
  const hover = game.input ? game.input.pointer : null;
  const s = game.world.state;
  if (game.screen === 'title' || game.screen === 'help') {
    drawScenery(ctx, game.titleTime * 120, game.titleTime);
    game.buttons = drawTitle(ctx, game.titleTime, game.best, game.sound.muted, hover);
    if (game.screen === 'help') game.buttons = drawHelp(ctx, hover);
    return;
  }
  const over = game.screen === 'over';
  if (over && s.outcome !== OUTCOME_CAUGHT) drawScenery(ctx, ESCAPE_DISTANCE * PIXELS_PER_METRE + 300 + game.overTime * 60, s.time + game.overTime);
  else drawRun(ctx, game.world, game.effects, game.best, { hints: game.screen === 'play', actors: !over, hud: !over });
  if (game.screen === 'play') {
    drawStageBanner(ctx, s.stageIndex, game.stageAge);
    game.buttons = [];
  } else if (game.screen === 'paused') {
    game.buttons = drawPause(ctx, hover);
  } else if (game.screen === 'over') {
    game.buttons = s.outcome === OUTCOME_CAUGHT
      ? drawCaught(ctx, s, game.best, game.overTime, hover)
      : drawEscaped(ctx, s, game.best, game.overTime, hover);
  }
}

// A screenshot scene (?shot=title|farmyard|kitchen|caught|escaped) draws one fixed frame and stops.
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  const scene = stageShot(shot, game.world);
  game.screen = scene.screen;
  game.titleTime = 2.2;
  game.overTime = 0.9;
  game.stageAge = 99;
  game.best = scene.screen === 'title' ? 12840 : Math.max(9650, game.world.state.score - 1);
  if (scene.screen === 'play') {
    drawRun(ctx, game.world, game.effects, game.best, { hints: false });
  } else {
    draw();
  }
} else {
  game.input = new Input(canvas, toCanvas);
  window.addEventListener('pointerdown', () => game.sound.unlock(), { once: true });
  window.addEventListener('keydown', () => game.sound.unlock(), { once: true });
  let last = performance.now();
  let carry = 0;
  const frame = (now) => {
    carry = Math.min(0.25, carry + (now - last) / 1000);
    last = now;
    while (carry >= STEP) {
      update(STEP);
      carry -= STEP;
    }
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
