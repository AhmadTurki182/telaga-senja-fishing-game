// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot (cast where a fish swims, hook the instant it bites, reel
// while the tension stays safe and rest when it climbs), so every frame is
// what a real game looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, EVENT_CAUGHT, EVENT_DAYOVER } from './world.js';

const START_SECONDS = 6;
const MAX_STEPS = 60000;

/** Where the autopilot casts: right where the nearest fish swims. */
function castTarget(world) {
  let best = null;
  for (const fish of world.fish) {
    if (!best || fish.x < best.x) best = fish;
  }
  if (!best) return { x: 560, y: 450 };
  return { x: best.x + 30, y: best.y };
}

/** Reel while the line is safe, rest when the tension climbs. */
function fightReel(world) {
  return world.tension < 72;
}

function autopilotStep(world) {
  const input = {};
  if (world.screen === SCREEN_TITLE) {
    input.start = true;
  } else if (world.phase === 'idle') {
    input.cast = castTarget(world);
  } else if (world.phase === 'bite') {
    input.hook = true;
  } else if (world.phase === 'fight') {
    input.reel = fightReel(world);
  }
  return world.step(STEP, input);
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, {});
    return { screen: SCREEN_TITLE };
  }
  if (name === 'play') {
    // One catch in the log first, then a second fish on the line mid-fight.
    let caught = 0;
    let steps = 0;
    while (steps < MAX_STEPS) {
      const events = autopilotStep(world);
      if (events & EVENT_CAUGHT) caught += 1;
      steps += 1;
      if (caught >= 1 && world.phase === 'fight' && world.tension > 45 && world.tension < 85) break;
      if (world.screen === SCREEN_OVER) break;
    }
    return { screen: SCREEN_PLAY };
  }
  // End: play the whole day out to the summary screen.
  let steps = 0;
  while (steps < MAX_STEPS) {
    const events = autopilotStep(world);
    steps += 1;
    if (events & EVENT_DAYOVER || world.screen === SCREEN_OVER) break;
  }
  return { screen: SCREEN_OVER };
}
