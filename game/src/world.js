// Telaga Senja: the rules. A day of fishing from the dock: cast, wait for the
// bite, set the hook, fight the fish on the line, land it, and see at dusk
// what the day was worth. The world steps in fixed ticks so a screenshot
// scene can replay it exactly.
import {
  FIELD, WATER_TOP, DOCK_X, CAST_RANGE, TENSION, REEL_SPEED,
  DAY_LENGTH_SECONDS, DAY_TARGET_CATCHES, DAY_TARGET_COINS, SPOTS, SHOP, STEP,
} from './config.js';
import { Fish, timeOfDay } from './fish.js';
import { makeRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'dayover';
export const EVENT_CAUGHT = 1;
export const EVENT_SNAPPED = 2;
export const EVENT_ESCAPED = 4;
export const EVENT_DAYOVER = 8;

const HOOK_WINDOW_SECONDS = 1.6;
const CAST_FLIGHT_SECONDS = 0.55;
const CATCH_CARD_SECONDS = 2.6;
const FISH_COUNT = 9;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function clockText(secondsLeft) {
  const elapsed = DAY_LENGTH_SECONDS - secondsLeft;
  const minutes = 16 * 60 + Math.floor(elapsed * 1.6); // 16:00 -> 20:00 across the day
  const hh = String(Math.floor(minutes / 60)).padStart(2, '0');
  const mm = String(minutes % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export class World {
  constructor(seed = 1) {
    this.seed = seed;
    this.reset();
  }

  reset() {
    this.random = makeRandom(this.seed);
    this.screen = SCREEN_TITLE;
    this.phase = 'title'; // title | idle | casting | waiting | bite | fight | caught | dayover
    this.dayLeft = DAY_LENGTH_SECONDS;
    this.spot = SPOTS[0];
    this.fish = [];
    for (let i = 0; i < FISH_COUNT; i += 1) this.fish.push(new Fish(this.random, this.spot, 'day', false));
    this.coins = 0;
    this.catches = 0;
    this.log = [];
    this.upgrades = { castRange: false, strongLine: false, goldenBait: false, fastReel: false };
    this.bobber = { x: 0, y: 0, visible: false };
    this.castTarget = { x: 0, y: 0 };
    this.castFlight = 0;
    this.biteTimer = 0;
    this.biteFish = null;
    this.hooked = null;
    this.distance = 0;
    this.tension = 0;
    this.lowTensionTime = 0;
    this.catchCard = 0;
    this.lastCatch = null;
    this.toast = '';
    this.toastTime = 0;
    this.shopOpen = false;
    this.daySuccess = false;
    this.ripples = [];
    this.splash = 0;
  }

  get light() {
    return timeOfDay(this.dayLeft, DAY_LENGTH_SECONDS);
  }

  get castMax() {
    return CAST_RANGE.max + (this.upgrades.castRange ? 160 : 0);
  }

  get snapAt() {
    return this.upgrades.strongLine ? 130 : TENSION.snapAt;
  }

  get reelSpeed() {
    return REEL_SPEED * (this.upgrades.fastReel ? 1.45 : 1);
  }

  get clock() {
    return clockText(this.dayLeft);
  }

  startDay() {
    this.screen = SCREEN_PLAY;
    this.phase = 'idle';
    this.toast = 'Klik air untuk melempar kail — ikan menunggu di bawah.';
    this.toastTime = 5;
  }

  changeSpot(spotId) {
    const spot = SPOTS.find((s) => s.id === spotId);
    if (!spot || spot === this.spot || this.phase === 'fight' || this.phase === 'bite') return;
    this.spot = spot;
    this.fish = [];
    for (let i = 0; i < FISH_COUNT; i += 1) this.fish.push(new Fish(this.random, this.spot, this.light, this.upgrades.goldenBait));
    this.bobber.visible = false;
    this.phase = 'idle';
    this.toast = `Pindah ke ${spot.name} — ikan di sini lain lagi.`;
    this.toastTime = 3;
  }

  buyUpgrade(id) {
    const item = SHOP.find((s) => s.id === id);
    if (!item || this.upgrades[item.apply] || this.coins < item.price) return false;
    this.coins -= item.price;
    this.upgrades[item.apply] = true;
    this.log.push(`${this.clock} — Beli ${item.name} (-${item.price} koin)`);
    this.toast = `${item.name} dibeli!`;
    this.toastTime = 3;
    return true;
  }

  castAt(x, y) {
    if (this.phase !== 'idle') return;
    const dx = clamp(x - DOCK_X, CAST_RANGE.min, this.castMax);
    const targetX = DOCK_X + dx;
    const targetY = clamp(y, WATER_TOP + 30, 660);
    this.castTarget = { x: targetX, y: targetY };
    this.phase = 'casting';
    this.castFlight = 0;
  }

  /** One fixed tick. `input` carries the frame's edges and held keys. */
  step(dt, input = {}) {
    if (this.toastTime > 0) this.toastTime -= dt;
    if (this.splash > 0) this.splash -= dt;
    for (const ripple of this.ripples) ripple.age += dt;
    this.ripples = this.ripples.filter((r) => r.age < 2.2);

    if (this.screen === SCREEN_TITLE) {
      this.swimFish(dt);
      if (input.start) this.startDay();
      return 0;
    }
    if (this.screen === SCREEN_OVER) return 0;
    if (this.shopOpen) {
      if (input.toggleShop) this.shopOpen = false;
      return 0;
    }
    if (input.toggleShop) {
      this.shopOpen = true;
      return 0;
    }
    if (input.spot) this.changeSpot(input.spot);

    this.dayLeft -= dt;
    if (this.dayLeft <= 0) {
      this.dayLeft = 0;
      return this.endDay();
    }

    this.swimFish(dt);
    let events = 0;

    if (this.phase === 'idle') {
      if (input.cast) this.castAt(input.cast.x, input.cast.y);
    } else if (this.phase === 'casting') {
      this.castFlight += dt;
      const t = clamp(this.castFlight / CAST_FLIGHT_SECONDS, 0, 1);
      this.bobber.x = DOCK_X + (this.castTarget.x - DOCK_X) * t;
      this.bobber.y = WATER_TOP - 40 + (this.castTarget.y - (WATER_TOP - 40)) * t + Math.sin(t * Math.PI) * -60;
      this.bobber.visible = true;
      if (t >= 1) {
        this.bobber.x = this.castTarget.x;
        this.bobber.y = this.castTarget.y;
        this.phase = 'waiting';
        this.biteTimer = 0;
        this.ripples.push({ x: this.bobber.x, y: this.bobber.y, age: 0 });
        this.splash = 0.5;
      }
    } else if (this.phase === 'waiting') {
      this.biteTimer += dt;
      const near = this.nearestFishToBobber();
      if (near && near.distance < 90) {
        near.fish.biteInterest += dt;
        if (near.fish.approach(this.bobber.x, this.bobber.y, dt) < 26) {
          this.phase = 'bite';
          this.biteFish = near.fish;
          this.biteTimer = 0;
        }
      } else if (this.biteTimer > 14) {
        // Nothing biting: reel in and try another cast.
        this.phase = 'idle';
        this.bobber.visible = false;
        this.toast = 'Sepi… lempar lagi, mungkin di tempat lain.';
        this.toastTime = 3;
      }
    } else if (this.phase === 'bite') {
      this.biteTimer += dt;
      if (input.hook) {
        this.hooked = this.biteFish;
        this.fish = this.fish.filter((f) => f !== this.hooked);
        this.phase = 'fight';
        this.distance = 130;
        this.tension = 35;
        this.lowTensionTime = 0;
        this.toast = 'Kena! Jaga tegangan senar di zona hijau.';
        this.toastTime = 3;
        return 0;
      }
      if (this.biteTimer > HOOK_WINDOW_SECONDS) {
        this.phase = 'waiting';
        this.biteFish = null;
        this.biteTimer = 0;
        this.toast = 'Lepas! Ikan itu kabur sebelum kail menancap.';
        this.toastTime = 2.5;
      }
    } else if (this.phase === 'fight') {
      events |= this.fightStep(dt, input.reel === true);
    } else if (this.phase === 'caught') {
      this.catchCard -= dt;
      if (this.catchCard <= 0) {
        this.phase = 'idle';
        this.bobber.visible = false;
        this.lastCatch = null;
      }
    }
    return events;
  }

  fightStep(dt, reeling) {
    const fish = this.hooked;
    // The fish pulls in bursts; reeling tires it out.
    const pullCycle = Math.sin(this.dayLeft * 2.1 + fish.wiggle * 7) > 0.2;
    if (pullCycle) {
      this.tension += TENSION.pullPerSecond * fish.strength * fish.stamina * dt;
      this.distance += 26 * fish.strength * fish.stamina * dt;
    }
    if (reeling) {
      this.tension += TENSION.reelPerSecond * dt;
      this.distance -= this.reelSpeed * dt * (0.55 + 0.45 * (1 - fish.stamina * 0.4));
      fish.stamina = Math.max(0.25, fish.stamina - dt * 0.11);
    } else {
      this.tension -= TENSION.restPerSecond * dt;
    }
    this.tension = clamp(this.tension, 0, 140);
    this.distance = clamp(this.distance, 0, 320);

    if (this.tension < TENSION.escapeBelow) {
      this.lowTensionTime += dt;
      if (this.lowTensionTime > TENSION.escapeSeconds) {
        this.phase = 'idle';
        this.bobber.visible = false;
        this.hooked = null;
        this.toast = 'Senar kendur — ikan lepas!';
        this.toastTime = 3;
        return EVENT_ESCAPED;
      }
    } else {
      this.lowTensionTime = 0;
    }
    if (this.tension >= this.snapAt) {
      this.phase = 'idle';
      this.bobber.visible = false;
      this.hooked = null;
      this.toast = 'Senar PUTUS! Tarikan terlalu kuat.';
      this.toastTime = 3;
      return EVENT_SNAPPED;
    }
    if (this.distance <= 0) {
      return this.landCatch(fish);
    }
    return 0;
  }

  landCatch(fish) {
    this.catches += 1;
    this.coins += fish.value;
    this.lastCatch = fish;
    this.catchCard = CATCH_CARD_SECONDS;
    this.phase = 'caught';
    this.hooked = null;
    this.bobber.visible = false;
    this.log.push(`${this.clock} — ${fish.species.name} ${fish.kg.toFixed(1)} kg — ${fish.value} koin`);
    this.fish.push(new Fish(this.random, this.spot, this.light, this.upgrades.goldenBait));
    return EVENT_CAUGHT;
  }

  endDay() {
    this.screen = SCREEN_OVER;
    this.phase = 'dayover';
    this.daySuccess = this.catches >= DAY_TARGET_CATCHES || this.coins >= DAY_TARGET_COINS;
    this.log.push(`${this.clock} — Hari selesai: ${this.catches} ikan, ${this.coins} koin`);
    return EVENT_DAYOVER;
  }

  swimFish(dt) {
    for (const fish of this.fish) fish.swim(dt, this.random);
  }

  nearestFishToBobber() {
    let best = null;
    for (const fish of this.fish) {
      const distance = Math.hypot(fish.x - this.bobber.x, fish.y - this.bobber.y);
      if (!best || distance < best.distance) best = { fish, distance };
    }
    return best;
  }

  /** Line shape from rod tip to bobber (or hooked fish) for the renderer. */
  linePoints() {
    const tipX = DOCK_X + 58;
    const tipY = 236;
    if (this.phase === 'fight' && this.hooked) {
      const fx = clamp(this.bobber.x + this.distance * 1.1, 300, FIELD.width - 40);
      const fy = clamp(this.bobber.y + 26 + Math.sin(this.dayLeft * 9) * 6, WATER_TOP + 24, 640);
      return { tipX, tipY, endX: fx, endY: fy, sag: 26 - this.tension * 0.2 };
    }
    if (!this.bobber.visible) return null;
    return { tipX, tipY, endX: this.bobber.x, endY: this.bobber.y, sag: 34 };
  }
}
