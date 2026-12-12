// Fish of Telaga Senja: each species has its own look, depth, weight, value and
// the time of day it feeds. Rarity 1 is common, 3 is the lake legend.
import { SPOTS } from './config.js';

export const SPECIES = [
  {
    id: 'mujair', name: 'Mujair', color: '#8fa8b8', belly: '#d7e2e6',
    minKg: 0.2, maxKg: 0.8, valuePerKg: 18, rarity: 1,
    depth: [330, 520], spots: ['dermaga', 'karang', 'teratai'], active: 'day',
  },
  {
    id: 'mas', name: 'Ikan Mas', color: '#e8a13a', belly: '#f6d488',
    minKg: 0.5, maxKg: 2.2, valuePerKg: 26, rarity: 1,
    depth: [350, 560], spots: ['dermaga', 'karang'], active: 'day',
  },
  {
    id: 'nila', name: 'Nila', color: '#5d7f8c', belly: '#b9cdd2',
    minKg: 0.4, maxKg: 1.6, valuePerKg: 22, rarity: 1,
    depth: [340, 540], spots: ['dermaga', 'teratai'], active: 'day',
  },
  {
    id: 'gabus', name: 'Gabus', color: '#4c5a3a', belly: '#a8b078',
    minKg: 0.8, maxKg: 3.0, valuePerKg: 30, rarity: 2,
    depth: [420, 620], spots: ['karang', 'teratai'], active: 'day',
  },
  {
    id: 'lele', name: 'Lele', color: '#3a3f4a', belly: '#8d94a3',
    minKg: 1.0, maxKg: 4.5, valuePerKg: 34, rarity: 2,
    depth: [460, 660], spots: ['karang'], active: 'night',
  },
  {
    id: 'patin', name: 'Patin', color: '#9aa5b1', belly: '#e3e8ec',
    minKg: 1.5, maxKg: 6.0, valuePerKg: 38, rarity: 2,
    depth: [480, 660], spots: ['karang', 'teratai'], active: 'dusk',
  },
  {
    id: 'arwana', name: 'Arwana Senja', color: '#c0392b', belly: '#f0a080',
    minKg: 2.0, maxKg: 5.0, valuePerKg: 90, rarity: 3,
    depth: [380, 520], spots: ['teratai'], active: 'dusk',
  },
];

/** The lake's light: day, dusk or night, from the seconds left in the day. */
export function timeOfDay(secondsLeft, dayLength) {
  const fraction = secondsLeft / dayLength;
  if (fraction > 0.55) return 'day';
  if (fraction > 0.22) return 'dusk';
  return 'night';
}

/** Pick a species that lives in this spot at this time of day. */
export function pickSpecies(random, spotId, light, goldenBait) {
  const pool = [];
  for (const species of SPECIES) {
    if (!species.spots.includes(spotId)) continue;
    if (species.active !== light && species.active !== 'day') continue;
    const weight = species.rarity === 3 ? (goldenBait ? 6 : 1.5) : species.rarity === 2 ? 4 : 8;
    pool.push([species, weight]);
  }
  let total = 0;
  for (const [, weight] of pool) total += weight;
  let roll = random.next() * total;
  for (const [species, weight] of pool) {
    roll -= weight;
    if (roll <= 0) return species;
  }
  return pool[0][0];
}

/** One fish swimming in the lake. */
export class Fish {
  constructor(random, spot, light, goldenBait) {
    this.species = pickSpecies(random, spot.id, light, goldenBait);
    this.spot = spot;
    const [dMin, dMax] = this.species.depth;
    this.x = random.range(spot.xMin, spot.xMax);
    this.y = random.range(Math.max(dMin, spot.depthMin), Math.min(dMax, spot.depthMax));
    this.direction = random.next() < 0.5 ? -1 : 1;
    this.speed = random.range(14, 34) * (this.species.rarity === 3 ? 1.4 : 1);
    this.kg = random.range(this.species.minKg, this.species.maxKg);
    this.value = Math.max(1, Math.round(this.kg * this.species.valuePerKg));
    // Fight strength: heavier, rarer fish pull harder and tire slower.
    this.strength = 0.7 + this.kg * 0.35 + (this.species.rarity - 1) * 0.4;
    this.stamina = 1;
    this.biteInterest = 0;
    this.wiggle = random.range(0, Math.PI * 2);
    this.turnTimer = random.range(2, 6);
  }

  get length() {
    return 26 + this.kg * 9;
  }

  swim(dt, random) {
    this.wiggle += dt * 6;
    this.turnTimer -= dt;
    if (this.turnTimer <= 0) {
      this.turnTimer = random.range(2, 6);
      if (random.next() < 0.4) this.direction *= -1;
    }
    this.x += this.direction * this.speed * dt;
    if (this.x < this.spot.xMin + 10) { this.x = this.spot.xMin + 10; this.direction = 1; }
    if (this.x > this.spot.xMax - 10) { this.x = this.spot.xMax - 10; this.direction = -1; }
    this.y += Math.sin(this.wiggle) * 6 * dt;
  }

  /** Drift toward the bobber while it looks interested. */
  approach(bobberX, bobberY, dt) {
    const dx = bobberX - this.x;
    const dy = bobberY - this.y;
    const distance = Math.hypot(dx, dy) || 1;
    const speed = 55 + this.strength * 12;
    this.x += (dx / distance) * speed * dt;
    this.y += (dy / distance) * speed * dt;
    this.direction = dx >= 0 ? 1 : -1;
    return distance;
  }
}
