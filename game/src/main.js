// Telaga Senja: the frame loop. Runs the world in fixed ticks, draws it, and
// stages a screenshot scene when the page opens with ?shot=start|play|end.
import { FIELD, STEP } from './config.js';
import { World, SCREEN_TITLE } from './world.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { makeSound } from './sound.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 1) || 1;
const shot = params.get('shot');

const world = new World(seed);
window.__world = world; // test hook: lets a play-test read the rules' state.
const sound = makeSound();
const { input, takePressed } = attachInput(canvas, world, sound);

function resize() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

if (shot) {
  const staged = stageShot(shot, world);
  document.title = `Telaga Senja — ${shot}`;
  window.__shotReady = true;
  void staged;
} else {
  window.__shotReady = true;
}

let last = performance.now();
let accumulator = 0;
let lastPhase = world.phase;
let lastCatches = 0;

function announce() {
  if (world.phase === 'bite' && lastPhase !== 'bite') {
    status.textContent = 'Ikan menggigit! Klik atau tekan Spasi untuk mengait.';
    sound.bite();
  }
  if (world.phase === 'fight' && lastPhase !== 'fight') status.textContent = 'Ikan terkait! Tahan klik untuk menggulung, lepas saat tegangan tinggi.';
  if (world.catches !== lastCatches) {
    const fish = world.lastCatch;
    if (fish) status.textContent = `Dapat ${fish.species.name} ${fish.kg.toFixed(1)} kilogram, ${fish.value} koin.`;
    sound.catch();
  }
  if (world.screen === 'dayover') status.textContent = `Hari selesai. ${world.catches} ikan, ${world.coins} koin.`;
  lastPhase = world.phase;
  lastCatches = world.catches;
}

function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  accumulator += elapsed;
  while (accumulator >= STEP) {
    accumulator -= STEP;
    const pressed = takePressed();
    const events = world.step(STEP, {
      start: pressed.start,
      cast: pressed.cast,
      hook: pressed.hook,
      reel: input.reelHeld,
      toggleShop: pressed.toggleShop,
      spot: pressed.spot,
    });
    void events;
    announce();
  }
  render(ctx, world, now / 1000);
  requestAnimationFrame(frame);
}

if (!shot) requestAnimationFrame(frame);
else render(ctx, world, 6.5);
