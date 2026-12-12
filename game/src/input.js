// Telaga Senja: mouse and keyboard. Clicks on the water cast, clicks (or
// Space) set the hook on a bite, holding reels in a fight; 1/2/3 change
// spot, B opens the shop, R starts a new day after the day ends.
import { FIELD, WATER_TOP, SPOTS } from './config.js';

function toGameCoords(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * FIELD.width,
    y: ((clientY - rect.top) / rect.height) * FIELD.height,
  };
}

export function attachInput(canvas, world, sound) {
  const input = { reelHeld: false, mouseX: FIELD.width / 2, mouseY: WATER_TOP + 120 };
  let pressed = { cast: null, hook: false, start: false, toggleShop: false, spot: null };

  function takePressed() {
    const out = pressed;
    pressed = { cast: null, hook: false, start: false, toggleShop: false, spot: null };
    return out;
  }

  canvas.addEventListener('mousemove', (event) => {
    const point = toGameCoords(canvas, event.clientX, event.clientY);
    input.mouseX = point.x;
    input.mouseY = point.y;
  });

  canvas.addEventListener('mousedown', (event) => {
    sound.unlock();
    const point = toGameCoords(canvas, event.clientX, event.clientY);
    input.mouseX = point.x;
    input.mouseY = point.y;
    if (world.screen === 'title') { pressed.start = true; return; }
    if (world.screen === 'dayover') return;
    // The shop button and the spot tabs sit above the water: they win over a cast.
    if (point.y < 54 && point.x > FIELD.width - 150) { pressed.toggleShop = true; return; }
    if (point.y >= 80 && point.y <= 110 && point.x < 410) {
      const index = Math.floor((point.x - 14) / 132);
      if (index >= 0 && index < 3) { pressed.spot = SPOTS[index].id; return; }
    }
    if (world.shopOpen) {
      const index = Math.floor((point.y - 220) / 62);
      if (index >= 0 && index < 4) world.buyUpgrade(['rod', 'line', 'bait', 'reel'][index]);
      return;
    }
    if (world.phase === 'bite') { pressed.hook = true; return; }
    if (world.phase === 'idle') { pressed.cast = point; return; }
    if (world.phase === 'fight') { input.reelHeld = true; return; }
  });

  window.addEventListener('mouseup', () => {
    input.reelHeld = false;
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    sound.unlock();
    const key = event.key.toLowerCase();
    if (key === ' ') {
      event.preventDefault();
      if (world.screen === 'title') { pressed.start = true; return; }
      if (world.phase === 'bite') { pressed.hook = true; return; }
      if (world.phase === 'fight') { input.reelHeld = true; return; }
      if (world.phase === 'idle') { pressed.cast = { x: input.mouseX, y: input.mouseY }; }
      return;
    }
    if (key === 'b') { pressed.toggleShop = true; return; }
    if (key === 'escape' && world.shopOpen) { pressed.toggleShop = true; return; }
    if (key === 'r' && world.screen === 'dayover') { world.reset(); world.startDay(); return; }
    if (world.shopOpen && ['1', '2', '3', '4'].includes(key)) {
      world.buyUpgrade(['rod', 'line', 'bait', 'reel'][Number(key) - 1]);
      return;
    }
    if (['1', '2', '3'].includes(key)) {
      pressed.spot = SPOTS[Number(key) - 1].id;
    }
  });

  window.addEventListener('keyup', (event) => {
    if (event.key === ' ') input.reelHeld = false;
  });

  return { input, takePressed };
}
