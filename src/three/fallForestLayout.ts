export const FALL_FOREST_WORLD_SIZE = 168;
export const FALL_FOREST_PLAYABLE_RADIUS = 53.5;
export const RIVER_WATER_Y = -0.08;
export const CLEARING_Y = 0.2;

export interface LandmarkSpot {
  id: string;
  label: string;
  x: number;
  z: number;
  radius: number;
  flatY?: number;
  rotationY?: number;
}

export function riverCenterZ(x: number): number {
  return -22.2 + Math.sin(x * 0.055) * 4.2 + Math.cos(x * 0.025 + 0.8) * 1.6;
}

export function riverHalfWidth(x: number): number {
  return 3.55 + Math.sin(x * 0.09 + 1.2) * 0.6;
}

export const NORTH_BRIDGE_X = 0;
export const NORTH_BRIDGE_Z = riverCenterZ(NORTH_BRIDGE_X);
export const NORTH_BRIDGE_HALF_W = 2.05;
export const NORTH_BRIDGE_HALF_LEN = 6.2;

export const BROKEN_BRIDGE_X = 20;
export const BROKEN_BRIDGE_Z = riverCenterZ(BROKEN_BRIDGE_X);
export const BROKEN_BRIDGE_HALF_W = 2.3;
export const BROKEN_BRIDGE_HALF_LEN = 6.4;

export const LANDMARKS = {
  clearing: { id: 'clearing', label: 'Outpost Camp', x: 0, z: 0, radius: 14.2, flatY: CLEARING_Y },
  loggerCamp: { id: 'loggerCamp', label: 'Fall Forest Logger Camp', x: 0, z: -38.0, radius: 9.0, flatY: 0.9 },
  hiddenCave: { id: 'hiddenCave', label: 'Hidden Cave (Poacher Hideout)', x: -25.5, z: -36.5, radius: 8.5, flatY: 0.65, rotationY: 0.78 },
  riverCabin: { id: 'riverCabin', label: 'Abandoned Riverbank Cabin', x: -25.5, z: -6.5, radius: 6.2, flatY: 0.45, rotationY: 1.15 },
  overlookCabin: { id: 'overlookCabin', label: 'Overlook Hunter Cabin', x: 33.0, z: -3.0, radius: 5.8, flatY: 1.5, rotationY: -1.42 },
  watchtower: { id: 'watchtower', label: 'Fire Lookout Watchtower', x: -20.5, z: 23.0, radius: 5.5, flatY: 2.05, rotationY: 0.6 },
  southGrotto: { id: 'southGrotto', label: 'Mossy Cliff Grotto', x: 19.5, z: 27.5, radius: 6.0, flatY: 1.05, rotationY: -2.45 },
  caravanTent: { id: 'caravanTent', label: 'Caravan Evac Camp', x: 12.2, z: 10.6, radius: 3.6, flatY: CLEARING_Y, rotationY: -0.78 },
  northBridge: { id: 'northBridge', label: 'Timber Logging Bridge', x: NORTH_BRIDGE_X, z: NORTH_BRIDGE_Z, radius: 5.0 },
  brokenBridge: { id: 'brokenBridge', label: 'Broken Concrete Bridge', x: BROKEN_BRIDGE_X, z: BROKEN_BRIDGE_Z, radius: 6.0 },
} as const;

export interface ExplorationChestDef {
  id: string;
  landmarkName: string;
  chestTitle: string;
  x: number;
  z: number;
  yOffset?: number;
  drop: { nd: number; gb: number; ammo: number; itemId: string; qty: number };
}

export const EXPLORATION_CHESTS: ExplorationChestDef[] = [
  {
    id: 'bridge_remains',
    landmarkName: 'Broken Bridge',
    chestTitle: 'Bridge Remains',
    x: BROKEN_BRIDGE_X + 2.8,
    z: BROKEN_BRIDGE_Z + 3.4,
    drop: { nd: 650, gb: 450, ammo: 60, itemId: 'formula_shard', qty: 4 },
  },
  {
    id: 'poacher_stash',
    landmarkName: 'Hidden Cave',
    chestTitle: "Poacher's Stash",
    x: -27.2,
    z: -38.8,
    drop: { nd: 900, gb: 700, ammo: 75, itemId: 'polymer_coating', qty: 2 },
  },
  {
    id: 'cabin_legacy',
    landmarkName: 'Riverbank Cabin',
    chestTitle: 'Cabin Legacy',
    x: -23.1,
    z: -5.2,
    drop: { nd: 550, gb: 400, ammo: 45, itemId: 'mech_material', qty: 4 },
  },
  {
    id: 'watchtower_cache',
    landmarkName: 'Fire Lookout Watchtower',
    chestTitle: 'Watchtower Cache',
    x: -18.5,
    z: 21.8,
    drop: { nd: 750, gb: 550, ammo: 90, itemId: 'weapon_part', qty: 3 },
  },
];

// Existing core outpost stations that must stay free of scattered trees/grass
export const STATION_CLEAR_ZONES: [number, number, number][] = [
  [0, 0, 3.6], // Core
  [0.5, -7.2, 3.5], // Workbench
  [8.2, -3.8, 3.8], // Shop
  [4.8, -10.8, 3.1], // Target Dummy
  [-7.6, 6.2, 4.4], // Manor
  [7.6, 6.4, 4.2], // Helipad
  [-8.2, -1.8, 2.8], // Starter Pine
  [-5.2, -7.2, 2.8], // Starter Rock
  [5.4, 2.0, 2.5], // Starter Hemp
  [0, 9.0, 2.5], // Player Spawn
  [12.2, 10.6, 4.2], // Caravan Tent
];

// Dirt road polylines matching LifeAfter's Fall Forest camp-to-river-to-cave routes
export const ROAD_PATHS: [number, number][][] = [
  // Main North Road: Outpost -> Timber Bridge -> Logger Camp
  [
    [0, -3.8],
    [0.1, -9.8],
    [-0.1, -15.2],
    [0, NORTH_BRIDGE_Z],
    [0.1, -27.8],
    [0.2, -34.0],
    [0, -38.0],
  ],
  // Northern Logging Trail: Logger Camp -> Hidden Cave (northwest cliffside)
  [
    [-1.2, -37.2],
    [-8.5, -35.8],
    [-15.0, -34.2],
    [-20.8, -33.4],
    [-24.2, -35.0],
  ],
  // West Forest Trail: Outpost -> Manor -> Riverbank Cabin
  [
    [-3.6, 2.6],
    [-9.8, 2.4],
    [-15.8, -0.4],
    [-20.5, -4.0],
    [-24.0, -6.2],
  ],
  // Southwest Ridge Trail: Manor edge -> Fire Lookout Watchtower
  [
    [-5.8, 9.8],
    [-10.2, 14.5],
    [-14.8, 19.2],
    [-19.2, 22.4],
  ],
  // East Valley Trail: Outpost -> Trade Shop -> Broken Concrete Bridge
  [
    [4.2, -2.0],
    [11.5, -4.8],
    [16.8, -8.8],
    [19.4, -12.4],
    [BROKEN_BRIDGE_X, BROKEN_BRIDGE_Z],
    [20.2, -25.4],
    [14.5, -32.2],
    [5.8, -36.8],
    [0.4, -37.8],
  ],
  // East Overlook Spur: East Trail -> Overlook Hunter Cabin
  [
    [16.0, -6.2],
    [22.4, -5.2],
    [27.8, -4.0],
    [31.8, -3.2],
  ],
  // South Camp Trail: Spawn -> South Grotto
  [
    [2.6, 9.2],
    [8.2, 14.5],
    [13.4, 20.6],
    [18.2, 26.2],
  ],
];

// Deterministic smoothstep helper
function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Pure deterministic pseudo-noise for rolling Fall Forest hills
function fbmHills(x: number, z: number): number {
  const n1 = Math.sin(x * 0.062 + 0.4) * Math.cos(z * 0.058 - 0.3) * 1.15;
  const n2 = Math.sin((x + z) * 0.045 + 1.1) * 0.72;
  const n3 = Math.cos(x * 0.13 - z * 0.11) * 0.36;
  const n4 = Math.sin(x * 0.23 + z * 0.19) * 0.12;
  return n1 + n2 + n3 + n4;
}

const FLAT_LANDMARKS: LandmarkSpot[] = [
  LANDMARKS.loggerCamp,
  LANDMARKS.hiddenCave,
  LANDMARKS.riverCabin,
  LANDMARKS.overlookCabin,
  LANDMARKS.watchtower,
  LANDMARKS.southGrotto,
];

// Distance from point (px, pz) to segment (ax, az)-(bx, bz)
function distToSegment(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const abx = bx - ax;
  const abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  if (lenSq < 0.0001) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (pz - az) * abz) / lenSq));
  return Math.hypot(px - (ax + abx * t), pz - (az + abz * t));
}

export function distanceToNearestRoad(x: number, z: number): number {
  let best = Infinity;
  for (let p = 0; p < ROAD_PATHS.length; p++) {
    const pts = ROAD_PATHS[p];
    for (let i = 0; i < pts.length - 1; i++) {
      const d = distToSegment(x, z, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      if (d < best) best = d;
    }
  }
  return best;
}

export function isOnRoad(x: number, z: number, halfWidth = 1.95): boolean {
  return distanceToNearestRoad(x, z) < halfWidth;
}

export function isInRiver(x: number, z: number, padding = 0): boolean {
  const rz = riverCenterZ(x);
  const hw = riverHalfWidth(x) + padding;
  return Math.abs(z - rz) < hw;
}

export function getTerrainHeight(x: number, z: number): number {
  const r = Math.hypot(x, z);

  // Base rolling autumn forest elevation
  let h = 0.52 + fbmHills(x, z) * 0.65;

  // Gently rise toward the outer edges
  const outerRise = smoothstep(26, 56, r) * 2.15;
  h += outerRise;

  // Northwest & North ridge backing the Hidden Cave and Logger Camp
  if (z < -34) {
    h += smoothstep(-34, -56, z) * 2.4;
  }
  const caveBackDist = Math.hypot(x - -31, z - -43);
  if (caveBackDist < 18) {
    h += (1 - smoothstep(4, 18, caveBackDist)) * 5.2;
  }

  // East overlook ridge slightly elevated
  const eastDist = Math.hypot(x - 36, z - -2);
  if (eastDist < 16) {
    h += (1 - smoothstep(4, 16, eastDist)) * 1.1;
  }

  // Smoothly flatten key landmark pads
  for (let i = 0; i < FLAT_LANDMARKS.length; i++) {
    const lm = FLAT_LANDMARKS[i];
    if (lm.flatY === undefined) continue;
    const d = Math.hypot(x - lm.x, z - lm.z);
    if (d < lm.radius + 5.5) {
      const blend = 1 - smoothstep(lm.radius * 0.72, lm.radius + 5.5, d);
      h = h * (1 - blend) + lm.flatY * blend;
    }
  }

  // Carve winding Fall Forest river channel
  const rz = riverCenterZ(x);
  const rhw = riverHalfWidth(x);
  const riverDist = Math.abs(z - rz);
  if (riverDist < rhw + 5.2) {
    const bankBlend = 1 - smoothstep(rhw * 0.58, rhw + 5.2, riverDist);
    const channelDepth = -0.95 + 0.14 * Math.sin(x * 0.25);
    h = h * (1 - bankBlend) + channelDepth * bankBlend;
  }

  // Keep central outpost clearing perfectly flat at y = CLEARING_Y (0.2)
  if (r < 19.5) {
    const clearBlend = 1 - smoothstep(13.8, 19.5, r);
    h = h * (1 - clearBlend) + CLEARING_Y * clearBlend;
  }

  // Outer natural mountain / cliff amphitheater framing the valley horizon
  if (r > 52) {
    const cliffT = smoothstep(52, 74, r);
    const ridgeNoise =
      1 + 0.32 * Math.sin(Math.atan2(z, x) * 9 + 0.6) + 0.18 * Math.cos(Math.atan2(z, x) * 17);
    h += cliffT * 14.5 * ridgeNoise;
  }

  return h;
}

// Smooth deck height when walking across the Timber Bridge or Broken Concrete Bridge
export function getWalkableHeight(x: number, z: number): number {
  const ground = getTerrainHeight(x, z);

  // North Timber Logging Bridge arch
  const ndx = Math.abs(x - NORTH_BRIDGE_X);
  const ndz = z - NORTH_BRIDGE_Z;
  if (ndx <= NORTH_BRIDGE_HALF_W && Math.abs(ndz) <= NORTH_BRIDGE_HALF_LEN) {
    const t = Math.abs(ndz) / NORTH_BRIDGE_HALF_LEN;
    const archY = 0.22 + (1 - t * t) * 0.85;
    return Math.max(ground, archY);
  }

  // East Broken Concrete Bridge (intact ends + slumped middle slab)
  const bdx = Math.abs(x - BROKEN_BRIDGE_X);
  const bdz = z - BROKEN_BRIDGE_Z;
  if (bdx <= BROKEN_BRIDGE_HALF_W && Math.abs(bdz) <= BROKEN_BRIDGE_HALF_LEN) {
    const t = Math.abs(bdz) / BROKEN_BRIDGE_HALF_LEN;
    const bridgeDeckY = t < 0.28 ? 0.38 : 0.42 + (1 - t) * 0.58;
    return Math.max(ground, bridgeDeckY);
  }

  return ground;
}

export function isClearForVegetation(x: number, z: number, extraPad = 0): boolean {
  const r = Math.hypot(x, z);
  // Keep central outpost playable camp area open
  if (r < 14.2 + extraPad) return true;

  // Keep roads open
  if (distanceToNearestRoad(x, z) < 2.25 + extraPad) return true;

  // Keep river channel open
  if (isInRiver(x, z, 1.35 + extraPad)) return true;

  // Keep bridge approaches open
  if (
    Math.abs(x - NORTH_BRIDGE_X) < NORTH_BRIDGE_HALF_W + 2.2 + extraPad &&
    Math.abs(z - NORTH_BRIDGE_Z) < NORTH_BRIDGE_HALF_LEN + 2.5 + extraPad
  ) {
    return true;
  }
  if (
    Math.abs(x - BROKEN_BRIDGE_X) < BROKEN_BRIDGE_HALF_W + 2.4 + extraPad &&
    Math.abs(z - BROKEN_BRIDGE_Z) < BROKEN_BRIDGE_HALF_LEN + 2.8 + extraPad
  ) {
    return true;
  }

  // Keep station pads open
  for (let i = 0; i < STATION_CLEAR_ZONES.length; i++) {
    const [sx, sz, sr] = STATION_CLEAR_ZONES[i];
    if (Math.hypot(x - sx, z - sz) < sr + extraPad) return true;
  }

  // Keep landmarks open (cabins, cave mouth, logger camp, watchtower)
  for (let i = 0; i < FLAT_LANDMARKS.length; i++) {
    const lm = FLAT_LANDMARKS[i];
    if (Math.hypot(x - lm.x, z - lm.z) < lm.radius * 0.85 + extraPad) return true;
  }

  return false;
}

// Deterministic seeded PRNG so the forest layout is stable every load
export function createSeededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
