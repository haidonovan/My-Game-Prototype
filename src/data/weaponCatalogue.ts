import {
  AmmoType,
  FiringMode,
  GunItem,
  OwnedWeapon,
  StatSource,
  WeaponDetailedStats,
} from '../types/game';
import { GUNS_DB } from './gameData';

export const AMMO_TYPE_LABELS: Record<AmmoType, string> = {
  light_9mm: '9mm Light',
  rifle_556: '5.56mm Rifle',
  heavy_762: '7.62mm Heavy',
  buckshot_12g: '12G Buckshot',
  sniper_magnum: '.338 / .50 Mag',
  arrow_bolt: 'Arrow / Bolt',
  fuel_cell: 'Napalm Fuel',
  explosive_shell: '40mm / Rocket',
  energy_cell: 'Bio / Arc Cell',
  none: 'No Ammo',
};

// Verified core LifeAfter reference weapon profiles vs prototype estimates
const WEAPON_OVERRIDES: Record<string, Partial<WeaponDetailedStats>> = {
  // Starter Tools
  axe: { range: 3.4, accuracy: 92, recoil: 12, reloadTime: 0, durabilityMax: 100, ammoType: 'none', firingModes: ['tool'], defaultMode: 'tool', adsFov: 70, statSource: 'verified', category: 'Gathering Tool' },
  pickaxe: { range: 3.4, accuracy: 92, recoil: 12, reloadTime: 0, durabilityMax: 100, ammoType: 'none', firingModes: ['tool'], defaultMode: 'tool', adsFov: 70, statSource: 'verified', category: 'Gathering Tool' },

  // Verified LifeAfter Classics
  mondragon: { range: 52, accuracy: 82, recoil: 36, reloadTime: 2.1, durabilityMax: 120, ammoType: 'heavy_762', firingModes: ['semi'], defaultMode: 'semi', adsFov: 52, statSource: 'verified' },
  ak47: { range: 48, accuracy: 68, recoil: 54, reloadTime: 2.2, durabilityMax: 150, ammoType: 'heavy_762', firingModes: ['auto', 'semi'], defaultMode: 'auto', adsFov: 54, statSource: 'verified' },
  m416: { range: 54, accuracy: 78, recoil: 38, reloadTime: 1.9, durabilityMax: 160, ammoType: 'rifle_556', firingModes: ['auto', 'burst', 'semi'], defaultMode: 'auto', adsFov: 52, statSource: 'verified' },
  type95: { range: 52, accuracy: 76, recoil: 40, reloadTime: 2.0, durabilityMax: 160, ammoType: 'rifle_556', firingModes: ['auto', 'burst', 'semi'], defaultMode: 'auto', adsFov: 52, statSource: 'verified' },
  tavor: { range: 50, accuracy: 77, recoil: 39, reloadTime: 1.95, durabilityMax: 160, ammoType: 'rifle_556', firingModes: ['auto', 'semi'], defaultMode: 'auto', adsFov: 52, statSource: 'verified' },
  an94: { range: 56, accuracy: 81, recoil: 34, reloadTime: 2.05, durabilityMax: 165, ammoType: 'rifle_556', firingModes: ['burst', 'auto', 'semi'], defaultMode: 'auto', adsFov: 50, statSource: 'verified' },
  famas: { range: 46, accuracy: 73, recoil: 42, reloadTime: 2.15, durabilityMax: 160, ammoType: 'rifle_556', firingModes: ['auto', 'burst'], defaultMode: 'auto', adsFov: 52, statSource: 'verified' },
  aug: { range: 58, accuracy: 84, recoil: 30, reloadTime: 2.1, durabilityMax: 170, ammoType: 'rifle_556', firingModes: ['auto', 'semi'], defaultMode: 'auto', adsFov: 44, statSource: 'verified' },
  scarl: { range: 55, accuracy: 80, recoil: 33, reloadTime: 2.0, durabilityMax: 175, ammoType: 'rifle_556', firingModes: ['auto', 'semi'], defaultMode: 'auto', adsFov: 52, statSource: 'verified' },
  electric_arc: { range: 56, accuracy: 82, recoil: 29, reloadTime: 1.85, durabilityMax: 185, ammoType: 'energy_cell', firingModes: ['auto', 'burst'], defaultMode: 'auto', adsFov: 50, statSource: 'verified' },
  uzi: { range: 26, accuracy: 54, recoil: 46, reloadTime: 1.5, durabilityMax: 110, ammoType: 'light_9mm', firingModes: ['auto', 'semi'], defaultMode: 'auto', adsFov: 60, statSource: 'verified' },
  ump9: { range: 32, accuracy: 66, recoil: 34, reloadTime: 1.75, durabilityMax: 130, ammoType: 'light_9mm', firingModes: ['auto', 'burst', 'semi'], defaultMode: 'auto', adsFov: 58, statSource: 'verified' },
  thompson: { range: 30, accuracy: 60, recoil: 44, reloadTime: 2.25, durabilityMax: 140, ammoType: 'light_9mm', firingModes: ['auto', 'semi'], defaultMode: 'auto', adsFov: 58, statSource: 'verified' },
  mp5: { range: 34, accuracy: 72, recoil: 30, reloadTime: 1.7, durabilityMax: 145, ammoType: 'light_9mm', firingModes: ['auto', 'burst', 'semi'], defaultMode: 'auto', adsFov: 56, statSource: 'verified' },
  m870: { range: 18, accuracy: 46, recoil: 74, reloadTime: 2.4, durabilityMax: 130, ammoType: 'buckshot_12g', firingModes: ['semi'], defaultMode: 'semi', adsFov: 62, statSource: 'verified' },
  m590: { range: 20, accuracy: 50, recoil: 68, reloadTime: 2.0, durabilityMax: 145, ammoType: 'buckshot_12g', firingModes: ['semi'], defaultMode: 'semi', adsFov: 62, statSource: 'verified' },
  ksg: { range: 22, accuracy: 56, recoil: 66, reloadTime: 2.45, durabilityMax: 170, ammoType: 'buckshot_12g', firingModes: ['semi'], defaultMode: 'semi', adsFov: 60, statSource: 'verified' },
  rds: { range: 24, accuracy: 60, recoil: 62, reloadTime: 2.1, durabilityMax: 180, ammoType: 'buckshot_12g', firingModes: ['semi'], defaultMode: 'semi', adsFov: 58, statSource: 'verified' },
  lss: { range: 23, accuracy: 62, recoil: 64, reloadTime: 2.2, durabilityMax: 200, ammoType: 'buckshot_12g', firingModes: ['semi'], defaultMode: 'semi', adsFov: 58, statSource: 'verified' },
  mosin: { range: 86, accuracy: 92, recoil: 72, reloadTime: 2.55, durabilityMax: 135, ammoType: 'sniper_magnum', firingModes: ['semi'], defaultMode: 'semi', adsFov: 32, statSource: 'verified' },
  kar98k: { range: 88, accuracy: 93, recoil: 70, reloadTime: 2.5, durabilityMax: 140, ammoType: 'sniper_magnum', firingModes: ['semi'], defaultMode: 'semi', adsFov: 30, statSource: 'verified' },
  m24: { range: 94, accuracy: 95, recoil: 68, reloadTime: 2.35, durabilityMax: 155, ammoType: 'sniper_magnum', firingModes: ['semi'], defaultMode: 'semi', adsFov: 28, statSource: 'verified' },
  awm: { range: 108, accuracy: 97, recoil: 78, reloadTime: 2.6, durabilityMax: 165, ammoType: 'sniper_magnum', firingModes: ['semi'], defaultMode: 'semi', adsFov: 24, statSource: 'verified' },
  as50: { range: 112, accuracy: 96, recoil: 82, reloadTime: 2.7, durabilityMax: 180, ammoType: 'sniper_magnum', firingModes: ['semi'], defaultMode: 'semi', adsFov: 24, statSource: 'verified' },
  barrett: { range: 120, accuracy: 98, recoil: 88, reloadTime: 2.9, durabilityMax: 195, ammoType: 'sniper_magnum', firingModes: ['semi'], defaultMode: 'semi', adsFov: 22, statSource: 'verified' },
  simple_bow: { range: 44, accuracy: 82, recoil: 14, reloadTime: 0.95, durabilityMax: 90, ammoType: 'arrow_bolt', firingModes: ['semi'], defaultMode: 'semi', adsFov: 56, statSource: 'verified' },
  compound_bow: { range: 60, accuracy: 90, recoil: 16, reloadTime: 1.05, durabilityMax: 140, ammoType: 'arrow_bolt', firingModes: ['semi'], defaultMode: 'semi', adsFov: 48, statSource: 'verified' },
  carbon_crossbow: { range: 58, accuracy: 92, recoil: 18, reloadTime: 1.75, durabilityMax: 155, ammoType: 'arrow_bolt', firingModes: ['semi'], defaultMode: 'semi', adsFov: 48, statSource: 'verified' },
  howitzer: { range: 46, accuracy: 66, recoil: 84, reloadTime: 2.8, durabilityMax: 165, ammoType: 'explosive_shell', firingModes: ['semi'], defaultMode: 'semi', adsFov: 60, statSource: 'verified' },
  flamethrower: { range: 16, accuracy: 48, recoil: 16, reloadTime: 2.6, durabilityMax: 180, ammoType: 'fuel_cell', firingModes: ['auto'], defaultMode: 'auto', adsFov: 66, statSource: 'verified' },
  bazooka: { range: 68, accuracy: 74, recoil: 92, reloadTime: 3.1, durabilityMax: 160, ammoType: 'explosive_shell', firingModes: ['semi'], defaultMode: 'semi', adsFov: 52, statSource: 'verified' },
  stun_baton: { range: 3.8, accuracy: 94, recoil: 10, reloadTime: 0, durabilityMax: 140, ammoType: 'none', firingModes: ['melee'], defaultMode: 'melee', adsFov: 70, statSource: 'verified' },
  sawblade: { range: 4.1, accuracy: 92, recoil: 14, reloadTime: 0, durabilityMax: 160, ammoType: 'none', firingModes: ['melee'], defaultMode: 'melee', adsFov: 70, statSource: 'verified' },
  katana: { range: 4.3, accuracy: 94, recoil: 12, reloadTime: 0, durabilityMax: 170, ammoType: 'none', firingModes: ['melee'], defaultMode: 'melee', adsFov: 70, statSource: 'verified' },
  zanbato: { range: 4.8, accuracy: 90, recoil: 22, reloadTime: 0, durabilityMax: 190, ammoType: 'none', firingModes: ['melee'], defaultMode: 'melee', adsFov: 70, statSource: 'verified' },
  steel_shield: { range: 3.4, accuracy: 95, recoil: 18, reloadTime: 0, durabilityMax: 220, ammoType: 'none', firingModes: ['melee'], defaultMode: 'melee', adsFov: 68, statSource: 'verified' },

  // Newly Audited Prototype Entries
  double_barrel: { range: 15, accuracy: 42, recoil: 82, reloadTime: 1.9, durabilityMax: 105, ammoType: 'buckshot_12g', firingModes: ['semi', 'burst'], defaultMode: 'semi', adsFov: 64, statSource: 'prototype' },
  aa12: { range: 20, accuracy: 48, recoil: 62, reloadTime: 2.65, durabilityMax: 180, ammoType: 'buckshot_12g', firingModes: ['auto', 'semi'], defaultMode: 'auto', adsFov: 62, statSource: 'prototype' },
  svd: { range: 84, accuracy: 89, recoil: 54, reloadTime: 2.2, durabilityMax: 155, ammoType: 'sniper_magnum', firingModes: ['semi'], defaultMode: 'semi', adsFov: 34, statSource: 'prototype' },
  mp7: { range: 34, accuracy: 70, recoil: 28, reloadTime: 1.65, durabilityMax: 150, ammoType: 'light_9mm', firingModes: ['auto', 'burst', 'semi'], defaultMode: 'auto', adsFov: 56, statSource: 'prototype' },
  m9: { range: 28, accuracy: 74, recoil: 24, reloadTime: 1.35, durabilityMax: 110, ammoType: 'light_9mm', firingModes: ['semi'], defaultMode: 'semi', adsFov: 60, statSource: 'prototype' },
  usp45: { range: 30, accuracy: 78, recoil: 28, reloadTime: 1.45, durabilityMax: 130, ammoType: 'light_9mm', firingModes: ['semi'], defaultMode: 'semi', adsFov: 58, statSource: 'prototype' },
  recurve_bow: { range: 50, accuracy: 86, recoil: 14, reloadTime: 1.0, durabilityMax: 115, ammoType: 'arrow_bolt', firingModes: ['semi'], defaultMode: 'semi', adsFov: 52, statSource: 'prototype' },
  m249: { range: 52, accuracy: 66, recoil: 56, reloadTime: 3.4, durabilityMax: 210, ammoType: 'rifle_556', firingModes: ['auto'], defaultMode: 'auto', adsFov: 56, statSource: 'prototype' },
  baseball_bat: { range: 3.6, accuracy: 92, recoil: 12, reloadTime: 0, durabilityMax: 100, ammoType: 'none', firingModes: ['melee'], defaultMode: 'melee', adsFov: 70, statSource: 'prototype' },
  kukri: { range: 3.6, accuracy: 94, recoil: 10, reloadTime: 0, durabilityMax: 120, ammoType: 'none', firingModes: ['melee'], defaultMode: 'melee', adsFov: 70, statSource: 'prototype' },
};

function deriveDefaultStats(gun: Pick<GunItem, 'id' | 'type' | 'subType' | 'spread' | 'isMelee' | 'rate' | 'mag'>): WeaponDetailedStats {
  const isTool = gun.id === 'axe' || gun.id === 'pickaxe';
  const isMelee = Boolean(gun.isMelee);
  const spread = gun.spread ?? 0.02;

  let ammoType: AmmoType = 'rifle_556';
  let range = 52;
  let recoil = 36;
  let reloadTime = 2.0;
  let durabilityMax = 155;
  let firingModes: FiringMode[] = ['auto', 'semi'];
  let adsFov = 54;
  let category = gun.subType || gun.type;

  if (isTool) {
    ammoType = 'none'; range = 3.4; recoil = 12; reloadTime = 0; durabilityMax = 100; firingModes = ['tool']; adsFov = 70; category = 'Gathering Tool';
  } else if (isMelee) {
    ammoType = 'none'; range = 4.2; recoil = 14; reloadTime = 0; durabilityMax = 160; firingModes = ['melee']; adsFov = 70; category = 'Melee & Shields';
  } else if (gun.type === 'SMG') {
    ammoType = 'light_9mm'; range = 32; recoil = 34; reloadTime = 1.75; durabilityMax = 145; firingModes = ['auto', 'burst', 'semi']; adsFov = 56;
  } else if (gun.type === 'Shotgun') {
    ammoType = 'buckshot_12g'; range = 21; recoil = 66; reloadTime = 2.25; durabilityMax = 175; firingModes = ['semi']; adsFov = 60;
  } else if (gun.type === 'Sniper') {
    ammoType = 'sniper_magnum'; range = 102; recoil = 76; reloadTime = 2.55; durabilityMax = 175; firingModes = ['semi']; adsFov = 26;
  } else if (gun.type === 'Pistol' || gun.type === 'Special') {
    ammoType = 'light_9mm'; range = 30; recoil = gun.id === 'desert_eagle' ? 58 : 26; reloadTime = 1.45; durabilityMax = 140;
    firingModes = gun.id === 'g18' || gun.id === 'shadowfly' || gun.id === 'crimson_dualies' ? ['auto', 'semi'] : ['semi'];
    adsFov = 58;
  } else if (gun.type === 'Bow') {
    ammoType = 'arrow_bolt'; range = 56; recoil = 15; reloadTime = 1.1; durabilityMax = 145; firingModes = ['semi']; adsFov = 50;
  } else if (gun.type === 'Heavy / Evo') {
    const isFlame = gun.id.includes('flame');
    const isExplosive = gun.id === 'howitzer' || gun.id === 'assault_gl' || gun.id === 'bazooka';
    ammoType = isFlame ? 'fuel_cell' : isExplosive ? 'explosive_shell' : 'energy_cell';
    range = isFlame ? 18 : isExplosive ? 58 : 54;
    recoil = isFlame ? 16 : isExplosive ? 82 : 34;
    reloadTime = isExplosive ? 2.75 : 2.3;
    durabilityMax = 185;
    firingModes = isExplosive ? ['semi'] : ['auto', 'burst'];
    adsFov = isExplosive ? 56 : 58;
  }

  const accuracy = Math.max(25, Math.min(99, Math.round(100 - spread * 780)));
  const statSource: StatSource = 'prototype';

  return {
    range,
    accuracy,
    recoil,
    reloadTime,
    durabilityMax,
    ammoType,
    ammoLabel: AMMO_TYPE_LABELS[ammoType],
    firingModes,
    defaultMode: firingModes[0],
    adsFov,
    statSource,
    category,
  };
}

// Structured catalogue keyed by weapon ID (zero duplicates)
export const WEAPON_CATALOGUE: Record<string, WeaponDetailedStats> = (() => {
  const map: Record<string, WeaponDetailedStats> = {};
  GUNS_DB.forEach((g) => {
    if (g.subType === 'Ammo & Kits') return;
    const base = deriveDefaultStats(g);
    const over = WEAPON_OVERRIDES[g.id];
    const merged: WeaponDetailedStats = over ? { ...base, ...over } : base;
    merged.ammoLabel = AMMO_TYPE_LABELS[merged.ammoType];
    merged.category = over?.category || g.subType || g.type;
    map[g.id] = merged;
  });
  (['axe', 'pickaxe'] as const).forEach((toolId) => {
    const over = WEAPON_OVERRIDES[toolId];
    map[toolId] = {
      ...deriveDefaultStats({ id: toolId, type: 'Tool', subType: 'Gathering Tool', isMelee: true }),
      ...over,
      ammoLabel: AMMO_TYPE_LABELS['none'],
    };
  });
  return map;
})();

export function getWeaponFullStats(
  idOrWeapon: string | Pick<OwnedWeapon, 'id' | 'type' | 'spread' | 'isMelee' | 'rate' | 'mag'>,
): WeaponDetailedStats {
  const id = typeof idOrWeapon === 'string' ? idOrWeapon : idOrWeapon.id;
  if (WEAPON_CATALOGUE[id]) return WEAPON_CATALOGUE[id];
  if (typeof idOrWeapon === 'string') {
    return deriveDefaultStats({ id, type: 'Assault Rifle', subType: 'Assault Rifles' });
  }
  return deriveDefaultStats({ ...idOrWeapon, subType: idOrWeapon.type });
}

export function getCatalogueSummary() {
  const entries = Object.values(WEAPON_CATALOGUE);
  const verifiedCount = entries.filter((e) => e.statSource === 'verified').length;
  const prototypeCount = entries.filter((e) => e.statSource === 'prototype').length;
  return { total: entries.length, verifiedCount, prototypeCount };
}
