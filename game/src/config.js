// Telaga Senja (Dusk Lake): shared tuning for the fishing game.
// All numbers live here so the rules can be read in one place.
export const FIELD = { width: 1280, height: 720 };
export const WATER_TOP = 300; // y of the waterline; sky above, lake below.
export const DOCK_X = 150; // angler stands at the end of the wooden dock.
export const DOCK_Y = 292;

/** A fishing day, in seconds of real play. */
export const DAY_LENGTH_SECONDS = 150;
/** Catches or coins that mark the day a success on the summary screen. */
export const DAY_TARGET_CATCHES = 8;
export const DAY_TARGET_COINS = 150;

/** How far the rod can throw, in pixels from the dock, before upgrades. */
export const CAST_RANGE = { min: 140, max: 620 };
/** Tension: reeling raises it, the fish pulling raises it, resting lowers it. */
export const TENSION = {
  reelPerSecond: 46,
  restPerSecond: 34,
  pullPerSecond: 26,
  snapAt: 100,
  escapeBelow: 4,
  escapeSeconds: 2.5,
};
/** Reeling closes the distance to the fish this fast (px/s, scaled by fish weight). */
export const REEL_SPEED = 95;
/** Seconds a hooked fish may rest near zero tension before it slips off. */
export const BITE_WAIT_MAX = 14;

export const STEP = 1 / 60;

/** Fishing spots along the lake: each has its own depth band and fish mix. */
export const SPOTS = [
  { id: 'dermaga', name: 'Dermaga', label: '1 Dermaga', depthMin: 330, depthMax: 560, xMin: 320, xMax: 700 },
  { id: 'karang', name: 'Batu Karang', label: '2 Karang', depthMin: 380, depthMax: 640, xMin: 700, xMax: 1020 },
  { id: 'teratai', name: 'Rawa Teratai', label: '3 Teratai', depthMin: 330, depthMax: 520, xMin: 1000, xMax: 1240 },
];

/** Shop stock: gear that changes the cast, the line and the bite. */
export const SHOP = [
  { id: 'rod', name: 'Joran Bambu Panjang', desc: '+160 px jarak lempar', price: 40, apply: 'castRange' },
  { id: 'line', name: 'Senar Nilon Kuat', desc: 'senar putus di 130, bukan 100', price: 55, apply: 'strongLine' },
  { id: 'bait', name: 'Umpan Cacing Emas', desc: 'ikan langka lebih sering gigit', price: 35, apply: 'goldenBait' },
  { id: 'reel', name: 'Katrol Cepat', desc: '+45% kecepatan gulung', price: 60, apply: 'fastReel' },
];
