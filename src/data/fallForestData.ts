import { StatSource, ZombieKind } from '../types/game';
import { getWalkableHeight } from '../three/fallForestLayout';

export type GatherNodeKind =
  | 'cypress_tree'
  | 'birch_tree'
  | 'iron_vein'
  | 'tin_vein'
  | 'wild_hemp'
  | 'berry_bush'
  | 'wild_mushroom'
  | 'fish_spot';

export type RequiredTool = 'axe' | 'pickaxe' | 'hand';

export interface GatherDropEntry {
  id: string;
  min: number;
  max: number;
  chance: number; // 0..1
  role: 'primary' | 'secondary' | 'rare';
  minGatherLv?: number;
}

export interface GatherNodeDef {
  kind: GatherNodeKind;
  name: string;
  tool: RequiredTool;
  reqGatherLv: number;
  maxHp: number;
  hitDmg: number;
  respawnMs: number;
  xpPerHit: number;
  xpOnDeplete: number;
  statSource: StatSource;
  drops: GatherDropEntry[];
}

// LifeAfter-referenced Fall Forest resource gathering tables
// Primary drops match verified Fall Forest basics (Wood, Stone, Iron Ore, Hemp, Berries, Mushroom)
export const GATHER_NODE_DEFS: Record<GatherNodeKind, GatherNodeDef> = {
  cypress_tree: {
    kind: 'cypress_tree',
    name: 'Fall Forest Pine / Cypress',
    tool: 'axe',
    reqGatherLv: 1,
    maxHp: 100,
    hitDmg: 34,
    respawnMs: 18000,
    xpPerHit: 14,
    xpOnDeplete: 28,
    statSource: 'verified',
    drops: [
      { id: 'wood', min: 4, max: 6, chance: 1.0, role: 'primary' },
      { id: 'twig', min: 1, max: 2, chance: 0.48, role: 'secondary' },
      { id: 'hardwood_vine', min: 1, max: 2, chance: 0.34, role: 'secondary' },
      { id: 'resin', min: 1, max: 1, chance: 0.28, role: 'secondary' },
      { id: 'sapling', min: 1, max: 1, chance: 0.2, role: 'rare' },
      { id: 'old_cypress', min: 1, max: 2, chance: 0.16, role: 'rare', minGatherLv: 2 },
      { id: 'wood_core', min: 1, max: 1, chance: 0.12, role: 'rare', minGatherLv: 3 },
    ],
  },
  birch_tree: {
    kind: 'birch_tree',
    name: 'Old Birch / Boxwood Tree',
    tool: 'axe',
    reqGatherLv: 2,
    maxHp: 120,
    hitDmg: 32,
    respawnMs: 24000,
    xpPerHit: 18,
    xpOnDeplete: 36,
    statSource: 'prototype',
    drops: [
      { id: 'wood', min: 5, max: 7, chance: 1.0, role: 'primary' },
      { id: 'boxwood', min: 1, max: 2, chance: 0.45, role: 'secondary' },
      { id: 'wood_core', min: 1, max: 2, chance: 0.32, role: 'secondary' },
      { id: 'birch_root', min: 1, max: 1, chance: 0.18, role: 'rare', minGatherLv: 3 },
      { id: 'cypress_leaf', min: 1, max: 2, chance: 0.24, role: 'secondary' },
    ],
  },
  iron_vein: {
    kind: 'iron_vein',
    name: 'Fall Forest Rock & Iron Vein',
    tool: 'pickaxe',
    reqGatherLv: 1,
    maxHp: 100,
    hitDmg: 34,
    respawnMs: 20000,
    xpPerHit: 16,
    xpOnDeplete: 30,
    statSource: 'verified',
    drops: [
      { id: 'stone', min: 4, max: 6, chance: 1.0, role: 'primary' },
      { id: 'iron_ore', min: 1, max: 3, chance: 0.65, role: 'secondary' },
      { id: 'flint', min: 1, max: 2, chance: 0.38, role: 'secondary' },
      { id: 'coal', min: 1, max: 1, chance: 0.26, role: 'secondary' },
      { id: 'sulfur', min: 1, max: 1, chance: 0.18, role: 'rare', minGatherLv: 2 },
    ],
  },
  tin_vein: {
    kind: 'tin_vein',
    name: 'Rich Tin & Silver Outcrop',
    tool: 'pickaxe',
    reqGatherLv: 2,
    maxHp: 120,
    hitDmg: 30,
    respawnMs: 26000,
    xpPerHit: 20,
    xpOnDeplete: 40,
    statSource: 'prototype',
    drops: [
      { id: 'stone', min: 4, max: 6, chance: 1.0, role: 'primary' },
      { id: 'tin_ore', min: 1, max: 2, chance: 0.55, role: 'secondary' },
      { id: 'aluminum_ore', min: 1, max: 2, chance: 0.3, role: 'secondary', minGatherLv: 3 },
      { id: 'copper_ore', min: 1, max: 1, chance: 0.22, role: 'rare', minGatherLv: 3 },
      { id: 'silver_ore', min: 1, max: 1, chance: 0.14, role: 'rare', minGatherLv: 4 },
      { id: 'quartz', min: 1, max: 1, chance: 0.16, role: 'rare', minGatherLv: 3 },
    ],
  },
  wild_hemp: {
    kind: 'wild_hemp',
    name: 'Wild Fall Forest Hemp',
    tool: 'hand',
    reqGatherLv: 1,
    maxHp: 70,
    hitDmg: 38,
    respawnMs: 14000,
    xpPerHit: 15,
    xpOnDeplete: 26,
    statSource: 'verified',
    drops: [
      { id: 'hemp', min: 3, max: 5, chance: 1.0, role: 'primary' },
      { id: 'plant_root', min: 1, max: 2, chance: 0.42, role: 'secondary' },
      { id: 'hemp_stem', min: 1, max: 2, chance: 0.35, role: 'secondary' },
      { id: 'hemp_bast', min: 1, max: 1, chance: 0.24, role: 'rare', minGatherLv: 2 },
      { id: 'flax_petal', min: 1, max: 1, chance: 0.18, role: 'rare', minGatherLv: 3 },
    ],
  },
  berry_bush: {
    kind: 'berry_bush',
    name: 'Wild Berry Shrub',
    tool: 'hand',
    reqGatherLv: 1,
    maxHp: 50,
    hitDmg: 50,
    respawnMs: 16000,
    xpPerHit: 12,
    xpOnDeplete: 20,
    statSource: 'verified',
    drops: [
      { id: 'berries', min: 3, max: 5, chance: 1.0, role: 'primary' },
      { id: 'strawberry', min: 1, max: 2, chance: 0.3, role: 'secondary' },
      { id: 'blueberry', min: 1, max: 2, chance: 0.26, role: 'secondary' },
      { id: 'honey', min: 1, max: 1, chance: 0.14, role: 'rare', minGatherLv: 2 },
    ],
  },
  wild_mushroom: {
    kind: 'wild_mushroom',
    name: 'Autumn Forest Mushroom Patch',
    tool: 'hand',
    reqGatherLv: 1,
    maxHp: 50,
    hitDmg: 50,
    respawnMs: 16000,
    xpPerHit: 12,
    xpOnDeplete: 22,
    statSource: 'verified',
    drops: [
      { id: 'mushroom', min: 2, max: 4, chance: 1.0, role: 'primary' },
      { id: 'matsutake', min: 1, max: 1, chance: 0.15, role: 'rare', minGatherLv: 3 },
    ],
  },
  fish_spot: {
    kind: 'fish_spot',
    name: 'Fall Forest Riverbank Fishing',
    tool: 'hand',
    reqGatherLv: 1,
    maxHp: 50,
    hitDmg: 50,
    respawnMs: 4000,
    xpPerHit: 16,
    xpOnDeplete: 24,
    statSource: 'verified',
    drops: [
      { id: 'salmon', min: 1, max: 2, chance: 0.72, role: 'primary' },
      { id: 'eel', min: 1, max: 2, chance: 0.45, role: 'secondary' },
      { id: 'shrimp', min: 1, max: 2, chance: 0.4, role: 'secondary' },
      { id: 'fish_oil', min: 1, max: 1, chance: 0.25, role: 'rare', minGatherLv: 2 },
    ],
  },
};

export function rollGatherDrops(
  kind: GatherNodeKind,
  gatherLv: number,
  isDepleted: boolean,
): { items: { id: string; qty: number }[]; xp: number } {
  const def = GATHER_NODE_DEFS[kind];
  const yieldBonus = Math.floor(Math.max(0, gatherLv - 1) / 3);
  const secondaryChanceBoost = Math.min(0.28, Math.max(0, gatherLv - 1) * 0.02);
  const items: { id: string; qty: number }[] = [];

  for (let i = 0; i < def.drops.length; i++) {
    const d = def.drops[i];
    if (d.minGatherLv && gatherLv < d.minGatherLv) continue;
    const chance = Math.min(
      1,
      d.chance + (d.role === 'primary' ? 0 : secondaryChanceBoost) + (isDepleted && d.role === 'rare' ? 0.15 : 0),
    );
    if (Math.random() <= chance) {
      const baseQty = d.min + Math.floor(Math.random() * (d.max - d.min + 1));
      const qty = baseQty + (d.role === 'primary' ? yieldBonus : isDepleted && d.role === 'secondary' ? 1 : 0);
      items.push({ id: d.id, qty });
    }
  }

  return {
    items,
    xp: isDepleted ? def.xpOnDeplete : def.xpPerHit,
  };
}

// Deterministic Fall Forest gatherable resource nodes placed across landmarks & trails
export interface WorldGatherSpot {
  id: string;
  kind: GatherNodeKind;
  x: number;
  z: number;
  scale?: number;
}

export const FALL_FOREST_GATHER_SPOTS: WorldGatherSpot[] = [
  // River Trail & North Logging Zone
  { id: 'ff_pine_1', kind: 'cypress_tree', x: -6.5, z: -16.8, scale: 1.05 },
  { id: 'ff_pine_2', kind: 'cypress_tree', x: 7.4, z: -15.4, scale: 0.96 },
  { id: 'ff_birch_1', kind: 'birch_tree', x: -5.2, z: -31.8, scale: 1.0 },
  { id: 'ff_birch_2', kind: 'birch_tree', x: 6.4, z: -33.2, scale: 1.08 },
  { id: 'ff_iron_1', kind: 'iron_vein', x: -11.5, z: -29.4, scale: 1.0 },
  { id: 'ff_tin_1', kind: 'tin_vein', x: -20.8, z: -37.8, scale: 1.08 }, // Hidden Cave rich vein
  // East Broken Bridge & Overlook Trail
  { id: 'ff_iron_2', kind: 'iron_vein', x: 15.8, z: -13.6, scale: 0.95 },
  { id: 'ff_tin_2', kind: 'tin_vein', x: 26.8, z: -8.6, scale: 1.0 },
  { id: 'ff_pine_3', kind: 'cypress_tree', x: 25.0, z: -28.0, scale: 1.1 },
  // West Riverbank Cabin & Watchtower Trail
  { id: 'ff_hemp_1', kind: 'wild_hemp', x: -16.8, z: -5.2, scale: 1.0 },
  { id: 'ff_hemp_2', kind: 'wild_hemp', x: -21.2, z: 12.2, scale: 1.05 },
  { id: 'ff_berry_1', kind: 'berry_bush', x: -13.4, z: 4.5, scale: 1.0 },
  { id: 'ff_berry_2', kind: 'berry_bush', x: 14.5, z: -1.8, scale: 1.0 },
  { id: 'ff_mush_1', kind: 'wild_mushroom', x: -24.2, z: -11.8, scale: 1.05 },
  { id: 'ff_mush_2', kind: 'wild_mushroom', x: 13.8, z: 18.2, scale: 1.0 },
  // South Grotto & Perimeter
  { id: 'ff_hemp_3', kind: 'wild_hemp', x: 10.6, z: 22.8, scale: 1.0 },
  { id: 'ff_iron_3', kind: 'iron_vein', x: 22.2, z: 22.4, scale: 1.05 },
  { id: 'ff_birch_3', kind: 'birch_tree', x: -12.6, z: 23.6, scale: 1.02 },
];

export type WildlifeKind = 'deer' | 'wolf' | 'bear';
export type EnemyBehavior = 'passive_flee' | 'territorial' | 'aggressive';

export interface WildlifeDef {
  kind: WildlifeKind;
  name: string;
  behavior: EnemyBehavior;
  hp: number;
  speed: number;
  fleeSpeed?: number;
  dmg: number;
  detectRange: number;
  leashRange: number;
  attackRange: number;
  attackCdMs: number;
  xp: number;
  ndDrop: number;
  gbDrop: number;
  statSource: StatSource;
  drops: { id: string; min: number; max: number; chance: number }[];
}

export const WILDLIFE_STATS: Record<WildlifeKind, WildlifeDef> = {
  deer: {
    kind: 'deer',
    name: 'Fall Forest Deer',
    behavior: 'passive_flee',
    hp: 95,
    speed: 2.1,
    fleeSpeed: 5.1,
    dmg: 0,
    detectRange: 11,
    leashRange: 26,
    attackRange: 0,
    attackCdMs: 1200,
    xp: 22,
    ndDrop: 60,
    gbDrop: 40,
    statSource: 'verified',
    drops: [
      { id: 'rib_meat', min: 1, max: 2, chance: 0.9 },
      { id: 'bone', min: 1, max: 2, chance: 0.7 },
      { id: 'hide', min: 1, max: 1, chance: 0.55 },
      { id: 'beast_tendon', min: 1, max: 1, chance: 0.25 },
    ],
  },
  wolf: {
    kind: 'wolf',
    name: 'Timber Wolf',
    behavior: 'territorial',
    hp: 165,
    speed: 4.1,
    dmg: 14,
    detectRange: 13.5,
    leashRange: 24,
    attackRange: 1.9,
    attackCdMs: 1100,
    xp: 36,
    ndDrop: 110,
    gbDrop: 75,
    statSource: 'verified',
    drops: [
      { id: 'wolf_fang', min: 1, max: 2, chance: 0.6 },
      { id: 'bone', min: 1, max: 3, chance: 0.85 },
      { id: 'hide', min: 1, max: 2, chance: 0.65 },
      { id: 'rib_meat', min: 1, max: 2, chance: 0.75 },
      { id: 'beast_tendon', min: 1, max: 1, chance: 0.35 },
    ],
  },
  bear: {
    kind: 'bear',
    name: 'Fall Forest Grizzly Bear',
    behavior: 'territorial',
    hp: 360,
    speed: 3.1,
    dmg: 26,
    detectRange: 12.5,
    leashRange: 22,
    attackRange: 2.35,
    attackCdMs: 1350,
    xp: 65,
    ndDrop: 210,
    gbDrop: 160,
    statSource: 'verified',
    drops: [
      { id: 'bear_claw', min: 1, max: 2, chance: 0.65 },
      { id: 'tenderloin', min: 1, max: 2, chance: 0.85 },
      { id: 'beast_fur', min: 1, max: 2, chance: 0.6 },
      { id: 'bone', min: 2, max: 3, chance: 0.9 },
      { id: 'beast_blood', min: 1, max: 1, chance: 0.35 },
    ],
  },
};

export function rollWildlifeDrop(kind: WildlifeKind): {
  nd: number;
  gb: number;
  ammo: number;
  itemId: string;
  qty: number;
} {
  const def = WILDLIFE_STATS[kind];
  const rolled = def.drops.filter((d) => Math.random() <= d.chance);
  const pick = rolled[Math.floor(Math.random() * rolled.length)] || def.drops[0];
  const qty = pick.min + Math.floor(Math.random() * (pick.max - pick.min + 1));
  return {
    nd: def.ndDrop,
    gb: def.gbDrop,
    ammo: 0,
    itemId: pick.id,
    qty,
  };
}

export interface WorldWildlifeSpot {
  id: string;
  kind: WildlifeKind;
  x: number;
  z: number;
}

export const FALL_FOREST_WILDLIFE_SPOTS: WorldWildlifeSpot[] = [
  { id: 'ff_deer_1', kind: 'deer', x: -16.5, z: -13.5 },
  { id: 'ff_deer_2', kind: 'deer', x: 16.2, z: 6.8 },
  { id: 'ff_deer_3', kind: 'deer', x: -6.2, z: 24.5 },
  { id: 'ff_wolf_1', kind: 'wolf', x: 11.2, z: -32.0 },
  { id: 'ff_wolf_2', kind: 'wolf', x: -16.5, z: -29.8 },
  { id: 'ff_wolf_3', kind: 'wolf', x: 24.5, z: 13.8 },
  { id: 'ff_bear_1', kind: 'bear', x: -24.5, z: -33.2 }, // Near Hidden Cave
  { id: 'ff_bear_2', kind: 'bear', x: 17.5, z: 24.0 }, // Near South Grotto
];

// Ambient patrolling infected around Fall Forest landmarks (outside safe Outpost camp)
export interface AmbientInfectedSpot {
  id: string;
  kind: ZombieKind;
  x: number;
  z: number;
}

export const FALL_FOREST_PATROL_SPOTS: AmbientInfectedSpot[] = [
  { id: 'ff_patrol_1', kind: 'walker', x: -2.8, z: -35.2 }, // Logger Camp
  { id: 'ff_patrol_2', kind: 'walker', x: 3.4, z: -39.0 }, // Logger Camp
  { id: 'ff_patrol_3', kind: 'sprinter', x: 19.5, z: -17.5 }, // Broken Bridge
  { id: 'ff_patrol_4', kind: 'walker', x: -22.8, z: -8.2 }, // Riverbank Cabin
  { id: 'ff_patrol_5', kind: 'armored', x: -22.6, z: -36.8 }, // Hidden Cave Guard
  { id: 'ff_patrol_6', kind: 'walker', x: -18.5, z: 19.5 }, // Watchtower Trail
];

// Recipe unlock requirements & verified/prototype source labels
export interface RecipeUnlockMeta {
  reqCraftLv: number;
  reqManorLv: number;
  statSource: StatSource;
}

export const RECIPE_UNLOCKS: Record<string, RecipeUnlockMeta> = {
  // Basic workables
  pig_iron: { reqCraftLv: 1, reqManorLv: 1, statSource: 'verified' },
  black_powder: { reqCraftLv: 1, reqManorLv: 1, statSource: 'verified' },
  rag: { reqCraftLv: 1, reqManorLv: 1, statSource: 'verified' },
  hex_nail: { reqCraftLv: 1, reqManorLv: 1, statSource: 'verified' },
  iron_casting: { reqCraftLv: 2, reqManorLv: 1, statSource: 'verified' },
  screw: { reqCraftLv: 2, reqManorLv: 2, statSource: 'verified' },
  hard_alu: { reqCraftLv: 3, reqManorLv: 2, statSource: 'verified' },
  smokeless_gp: { reqCraftLv: 3, reqManorLv: 2, statSource: 'verified' },
  nylon_cloth: { reqCraftLv: 3, reqManorLv: 2, statSource: 'verified' },
  steel_pipe: { reqCraftLv: 5, reqManorLv: 4, statSource: 'verified' },
  eng_plastic: { reqCraftLv: 5, reqManorLv: 4, statSource: 'verified' },
  titanium_alloy: { reqCraftLv: 8, reqManorLv: 6, statSource: 'verified' },
  // Weapons
  mondragon: { reqCraftLv: 1, reqManorLv: 1, statSource: 'verified' },
  baseball_bat: { reqCraftLv: 1, reqManorLv: 1, statSource: 'prototype' },
  double_barrel: { reqCraftLv: 1, reqManorLv: 1, statSource: 'prototype' },
  m9: { reqCraftLv: 1, reqManorLv: 1, statSource: 'prototype' },
  m870: { reqCraftLv: 2, reqManorLv: 1, statSource: 'verified' },
  recurve_bow: { reqCraftLv: 2, reqManorLv: 1, statSource: 'prototype' },
  kukri: { reqCraftLv: 2, reqManorLv: 1, statSource: 'prototype' },
  uzi: { reqCraftLv: 2, reqManorLv: 2, statSource: 'verified' },
  ump9: { reqCraftLv: 3, reqManorLv: 3, statSource: 'verified' },
  usp45: { reqCraftLv: 3, reqManorLv: 3, statSource: 'prototype' },
  thompson: { reqCraftLv: 4, reqManorLv: 3, statSource: 'verified' },
  kar98k: { reqCraftLv: 4, reqManorLv: 3, statSource: 'verified' },
  mp5: { reqCraftLv: 5, reqManorLv: 4, statSource: 'verified' },
  ak47: { reqCraftLv: 6, reqManorLv: 5, statSource: 'verified' },
  m416: { reqCraftLv: 7, reqManorLv: 5, statSource: 'verified' },
  mp7: { reqCraftLv: 7, reqManorLv: 5, statSource: 'prototype' },
  svd: { reqCraftLv: 8, reqManorLv: 6, statSource: 'prototype' },
  tavor: { reqCraftLv: 8, reqManorLv: 6, statSource: 'verified' },
  m24: { reqCraftLv: 9, reqManorLv: 7, statSource: 'verified' },
  ksg: { reqCraftLv: 10, reqManorLv: 8, statSource: 'verified' },
  aa12: { reqCraftLv: 11, reqManorLv: 9, statSource: 'prototype' },
  m249: { reqCraftLv: 12, reqManorLv: 10, statSource: 'prototype' },
  lss: { reqCraftLv: 14, reqManorLv: 11, statSource: 'verified' },
  steyr: { reqCraftLv: 18, reqManorLv: 15, statSource: 'verified' },
  donar: { reqCraftLv: 20, reqManorLv: 18, statSource: 'verified' },
  shadowfly: { reqCraftLv: 22, reqManorLv: 20, statSource: 'verified' },
};

export function getRecipeUnlockMeta(recipeId: string): RecipeUnlockMeta {
  return RECIPE_UNLOCKS[recipeId] || { reqCraftLv: 1, reqManorLv: 1, statSource: 'prototype' };
}

// Progression Unlock Milestones shown in ProfileModal
export interface ProgressionMilestone {
  id: string;
  title: string;
  reqLabel: string;
  track: 'gather' | 'craft' | 'combat' | 'manor';
  reqLv: number;
  rewardText: string;
}

export const PROGRESSION_UNLOCKS: ProgressionMilestone[] = [
  { id: 'm_gather_1', title: 'Fall Forest Basic Gathering', reqLabel: 'Gather Lv.1', track: 'gather', reqLv: 1, rewardText: 'Pine, Iron Vein, Hemp, Berries & Mushrooms' },
  { id: 'm_gather_2', title: 'Rich Veins & Birch Trees', reqLabel: 'Gather Lv.2', track: 'gather', reqLv: 2, rewardText: 'Old Birch, Tin Outcrop, Old Cypress, Sulfur & Honey' },
  { id: 'm_gather_3', title: 'Rare Forest Drops', reqLabel: 'Gather Lv.3', track: 'gather', reqLv: 3, rewardText: 'Wood Core, Birch Root, Copper Ore, Quartz & Matsutake' },
  { id: 'm_gather_4', title: 'Deep Silver Prospecting', reqLabel: 'Gather Lv.4', track: 'gather', reqLv: 4, rewardText: 'Silver Ore bonus drops & +1 Gather Yield' },
  { id: 'm_craft_2', title: 'Light Arms Crafting', reqLabel: 'Craft Lv.2', track: 'craft', reqLv: 2, rewardText: 'M870, UZI, Recurve Bow, Kukri & Iron Casting' },
  { id: 'm_craft_4', title: 'Marksman & SMG Formulas', reqLabel: 'Craft Lv.4', track: 'craft', reqLv: 4, rewardText: 'Thompson SMG & Kar98k Sniper Rifle' },
  { id: 'm_craft_6', title: 'Assault Rifle Tier', reqLabel: 'Craft Lv.6', track: 'craft', reqLv: 6, rewardText: 'AK-47, M416, Steel Pipe & Tactical Mods' },
  { id: 'm_combat_3', title: 'Fall Forest Predator Hunter', reqLabel: 'Combat Lv.3', track: 'combat', reqLv: 3, rewardText: '+6% DMG vs Wolves, Grizzly Bears & Infected' },
  { id: 'm_manor_5', title: 'Camp Veteran Fortification', reqLabel: 'Manor Lv.5', track: 'manor', reqLv: 5, rewardText: '+8% Evo DMG, +175 Max HP & High-Tier Formulas' },
  { id: 'm_manor_10', title: 'Watchtower Citadel Tier', reqLabel: 'Manor Lv.10', track: 'manor', reqLv: 10, rewardText: '+18% Evo DMG, M249 SAW & Elite Area Ops' },
];

export interface OperationDifficultySpec {
  id: 'normal' | 'hard' | 'nightmare';
  label: string;
  hpMult: number;
  dmgMult: number;
  speedMult: number;
  rewardMult: number;
  desc: string;
}

export const OPERATION_DIFFICULTIES: Record<'normal' | 'hard' | 'nightmare', OperationDifficultySpec> = {
  normal: {
    id: 'normal',
    label: 'Normal',
    hpMult: 1.0,
    dmgMult: 1.0,
    speedMult: 1.0,
    rewardMult: 1.0,
    desc: 'Standard Fall Forest Operation balance.',
  },
  hard: {
    id: 'hard',
    label: 'Hard',
    hpMult: 1.45,
    dmgMult: 1.3,
    speedMult: 1.08,
    rewardMult: 1.5,
    desc: '+45% enemy HP, +30% DMG, +50% ND/GB rewards.',
  },
  nightmare: {
    id: 'nightmare',
    label: 'Nightmare',
    hpMult: 2.1,
    dmgMult: 1.65,
    speedMult: 1.15,
    rewardMult: 2.2,
    desc: '+110% enemy HP, +65% DMG, +120% ND/GB rewards.',
  },
};

export function getTerrainSpotY(x: number, z: number): number {
  return getWalkableHeight(x, z);
}
