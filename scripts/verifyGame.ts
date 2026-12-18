import assert from 'node:assert/strict';
import {
  GEAR_DB,
  GUNS_DB,
  OPERATION_CHAPTER,
  OPERATION_FALL_FOREST,
  RECIPES_DB,
  RESOURCES_DB,
  ZOMBIE_STATS,
  getEffectiveWeaponStats,
  getLoadoutBonuses,
  rollZombieCrateDrop,
} from '../src/data/gameData';
import {
  FALL_FOREST_GATHER_SPOTS,
  FALL_FOREST_PATROL_SPOTS,
  FALL_FOREST_WILDLIFE_SPOTS,
  GATHER_NODE_DEFS,
  OPERATION_DIFFICULTIES,
  PROGRESSION_UNLOCKS,
  RECIPE_UNLOCKS,
  WILDLIFE_STATS,
  rollGatherDrops,
  rollWildlifeDrop,
} from '../src/data/fallForestData';
import { WEAPON_CATALOGUE, getWeaponFullStats } from '../src/data/weaponCatalogue';
import { WEAPON_MODEL_REGISTRY } from '../src/three/weaponModelRegistry';
import { EXPLORATION_CHESTS } from '../src/three/fallForestLayout';
import type { OwnedWeapon, ZombieKind } from '../src/types/game';

function checkUnique(label: string, ids: string[]) {
  const seen = new Set<string>();
  const dupes: string[] = [];
  for (const id of ids) {
    if (seen.has(id)) dupes.push(id);
    seen.add(id);
  }
  assert.equal(dupes.length, 0, `${label} has duplicate IDs: ${dupes.join(', ')}`);
}

// 1. Duplicate checks
checkUnique('GUNS_DB', GUNS_DB.map((g) => g.id));
checkUnique('GEAR_DB', GEAR_DB.map((g) => g.id));
checkUnique('RESOURCES_DB', RESOURCES_DB.map((r) => r.id));
checkUnique('RECIPES_DB', RECIPES_DB.map((r) => r.id));
checkUnique('EXPLORATION_CHESTS', EXPLORATION_CHESTS.map((c) => c.id));
checkUnique('PROGRESSION_UNLOCKS', PROGRESSION_UNLOCKS.map((p) => p.id));

const gunIds = new Set(GUNS_DB.map((g) => g.id));
const gearIds = new Set(GEAR_DB.map((g) => g.id));
const resIds = new Set(RESOURCES_DB.map((r) => r.id));
const knownItemIds = new Set<string>([...gunIds, ...gearIds, ...resIds]);

const combatWeapons = GUNS_DB.filter((g) => g.subType !== 'Ammo & Kits' && g.type !== 'Supply');

// 2. Weapon catalogue & GLB registry coverage
for (const g of combatWeapons) {
  assert.ok(WEAPON_CATALOGUE[g.id], `Missing weapon catalogue entry for ${g.id}`);
  assert.ok(WEAPON_MODEL_REGISTRY[g.id], `Missing GLB registry entry for ${g.id}`);
}

// 3. 100% weapon crafting formula coverage (excluding Ammo & Kits)
const craftedGunIds = new Set(
  RECIPES_DB.filter((r) => r.outType === 'weapon').map((r) => r.id),
);
const missingRecipes = combatWeapons
  .filter((g) => !craftedGunIds.has(g.id))
  .map((g) => g.id);
assert.equal(
  missingRecipes.length,
  0,
  `Guns missing crafting recipes: ${missingRecipes.join(', ')}`,
);

// 4. Recipe integrity (outputs + ingredients)
for (const r of RECIPES_DB) {
  if (r.outType === 'weapon') {
    assert.ok(gunIds.has(r.id), `Weapon recipe ${r.id} not in GUNS_DB`);
  } else if (r.outType === 'resource') {
    assert.ok(resIds.has(r.id), `Resource recipe ${r.id} not in RESOURCES_DB`);
  } else if (r.outType === 'gear') {
    assert.ok(gearIds.has(r.id), `Gear recipe ${r.id} not in GEAR_DB`);
  }
  for (const [matId, qty] of Object.entries(r.ings)) {
    assert.ok(resIds.has(matId), `Recipe ${r.id} references unknown material: ${matId}`);
    assert.ok(qty > 0, `Recipe ${r.id} has non-positive qty for ${matId}`);
  }
}

// 5. Gather node definitions (including fish_spot) & world spots
for (const [kind, def] of Object.entries(GATHER_NODE_DEFS)) {
  for (const drop of def.drops) {
    assert.ok(resIds.has(drop.id), `Gather node ${kind} drops unknown item: ${drop.id}`);
    assert.ok(drop.min >= 1 && drop.max >= drop.min, `Gather node ${kind} has invalid qty bounds for ${drop.id}`);
  }
  const res = rollGatherDrops(kind as keyof typeof GATHER_NODE_DEFS, 5, true);
  assert.ok(res.xp > 0, `rollGatherDrops(${kind}) returned non-positive XP`);
  for (const item of res.items) {
    assert.ok(resIds.has(item.id), `rollGatherDrops(${kind}) emitted unknown item ${item.id}`);
  }
}
for (const spot of FALL_FOREST_GATHER_SPOTS) {
  assert.ok(GATHER_NODE_DEFS[spot.kind], `World gather spot ${spot.id} has unknown kind ${spot.kind}`);
}

// 6. Wildlife & zombie drop tables & patrol spots
for (const [kind, def] of Object.entries(WILDLIFE_STATS)) {
  for (const drop of def.drops) {
    assert.ok(knownItemIds.has(drop.id), `Wildlife ${kind} drops unknown item: ${drop.id}`);
  }
  const smoke = rollWildlifeDrop(kind as keyof typeof WILDLIFE_STATS);
  assert.ok(knownItemIds.has(smoke.itemId), `rollWildlifeDrop(${kind}) emitted unknown item ${smoke.itemId}`);
}
for (const spot of FALL_FOREST_WILDLIFE_SPOTS) {
  assert.ok(WILDLIFE_STATS[spot.kind], `Wildlife spot ${spot.id} has unknown kind ${spot.kind}`);
}
for (const spot of FALL_FOREST_PATROL_SPOTS) {
  assert.ok(ZOMBIE_STATS[spot.kind], `Patrol spot ${spot.id} has unknown kind ${spot.kind}`);
}
for (const kind of Object.keys(ZOMBIE_STATS) as ZombieKind[]) {
  const crate = rollZombieCrateDrop(kind);
  assert.ok(knownItemIds.has(crate.itemId), `rollZombieCrateDrop(${kind}) emitted unknown item ${crate.itemId}`);
}

// 7. Operations & exploration chests
for (const ch of [OPERATION_CHAPTER, OPERATION_FALL_FOREST]) {
  assert.equal(ch.stages.length, 4, `${ch.title} must have 4 stages`);
  for (const st of ch.stages) {
    for (const e of st.enemies) {
      assert.ok(ZOMBIE_STATS[e.kind], `${ch.title} stage ${st.stage} references unknown enemy ${e.kind}`);
    }
    for (const d of st.clearDrops) {
      assert.ok(knownItemIds.has(d.id), `${ch.title} stage ${st.stage} drops unknown item ${d.id}`);
    }
  }
}
for (const chest of EXPLORATION_CHESTS) {
  assert.ok(knownItemIds.has(chest.drop.itemId), `Chest ${chest.id} drops unknown item ${chest.drop.itemId}`);
}
for (const recipeId of Object.keys(RECIPE_UNLOCKS)) {
  assert.ok(
    RECIPES_DB.some((r) => r.id === recipeId),
    `RECIPE_UNLOCKS references missing recipe ${recipeId}`,
  );
}

// 8. Weapon upgrade monotonic scaling checks
const sampleGun = combatWeapons.find((g) => (g.mag ?? 0) > 0) || combatWeapons[0];
const sampleFull = getWeaponFullStats(sampleGun.id);
const baseWeapon: OwnedWeapon = {
  id: sampleGun.id,
  name: sampleGun.name,
  type: sampleGun.type,
  rarity: sampleGun.rarity,
  mag: sampleGun.mag ?? 30,
  ammo: sampleGun.mag ?? 30,
  dur: 100,
  dmg: sampleGun.dmg,
  pellets: sampleGun.pellets,
  rate: sampleGun.rate,
  spread: sampleGun.spread,
  range: sampleFull.range,
  reloadTime: sampleFull.reloadTime,
  recoil: sampleFull.recoil,
  durabilityMax: sampleFull.durabilityMax,
  ammoType: sampleFull.ammoType,
  firingMode: sampleFull.defaultMode,
  color: sampleGun.color ?? 0x94a3b8,
  isMelee: sampleGun.isMelee,
  stars: 1,
  enhanceLv: 0,
  researchLv: 1,
  edition: 'standard',
  affix: 'None',
  mutationCore: 'None',
  energize: 'None',
  attachments: { muzzle: 1, stock: 1, sight: 1 },
};
const s0 = getEffectiveWeaponStats(baseWeapon, 1);
const sStar = getEffectiveWeaponStats({ ...baseWeapon, stars: 4 }, 1);
const sEnh = getEffectiveWeaponStats({ ...baseWeapon, enhanceLv: 5 }, 1);
const sRes = getEffectiveWeaponStats({ ...baseWeapon, researchLv: 5 }, 1);
const sAtt = getEffectiveWeaponStats({ ...baseWeapon, attachments: { muzzle: 5, stock: 5, sight: 5 } }, 1);
const sManor = getEffectiveWeaponStats(baseWeapon, 10);

assert.ok(sStar.attackPower > s0.attackPower, 'Star-Up must increase AP');
assert.ok(sEnh.attackPower > s0.attackPower, 'Enhancement must increase AP');
assert.ok(sRes.attackPower > s0.attackPower, 'Research must increase AP');
assert.ok(sAtt.attackPower > s0.attackPower, 'Muzzle attachment must increase AP');
assert.ok(sAtt.critChance > s0.critChance, 'Sight attachment must increase Crit');
assert.ok(sAtt.effectiveRecoil !== undefined && s0.effectiveRecoil !== undefined, 'effectiveRecoil must be defined');
assert.ok(sAtt.effectiveRecoil < s0.effectiveRecoil, 'Stock attachment must reduce recoil');
assert.ok(sAtt.effectiveRange !== undefined && s0.effectiveRange !== undefined, 'effectiveRange must be defined');
assert.ok(sAtt.effectiveRange > s0.effectiveRange, 'Sight attachment must increase range');
assert.ok(sManor.attackPower > s0.attackPower, 'Manor level must increase AP');

// 9. Support gear enhancement & broken armor durability checks
const armor = GEAR_DB.find((g) => g.slot === 'armor')!;
const drone = GEAR_DB.find((g) => g.slot === 'drone')!;
const pendant = GEAR_DB.find((g) => g.slot === 'pendant')!;
const bag = GEAR_DB.find((g) => g.slot === 'flying_bag')!;

const loadout = { armorId: armor.id, droneId: drone.id, pendantId: pendant.id, bagId: bag.id };
const gBase = getLoadoutBonuses(loadout, {}, {});
const gEnh = getLoadoutBonuses(
  loadout,
  { [armor.id]: 5, [drone.id]: 5, [pendant.id]: 5, [bag.id]: 5 },
  { [armor.id]: 100 },
);
const gBroken = getLoadoutBonuses(loadout, { [armor.id]: 5 }, { [armor.id]: 0 });

assert.ok(gEnh.hpBonus > gBase.hpBonus, 'Armor enhancement must increase HP bonus');
assert.ok(gEnh.armorDef > gBase.armorDef, 'Armor enhancement must increase DEF');
assert.ok(gEnh.droneDps > gBase.droneDps, 'Drone enhancement must increase drone DPS');
assert.ok(gEnh.dmgBonusPct > gBase.dmgBonusPct, 'Pendant enhancement must increase DMG%');
assert.ok(gEnh.speedMult > gBase.speedMult, 'Bag enhancement must increase move speed');
assert.ok(gBroken.armorDef < gEnh.armorDef, 'Broken armor (0% durability) must lose DEF');
assert.equal(gBroken.armorDur, 0, 'Broken armor durability must report 0');

// 10. Difficulty multipliers monotonic check
assert.ok(OPERATION_DIFFICULTIES.normal.hpMult < OPERATION_DIFFICULTIES.hard.hpMult);
assert.ok(OPERATION_DIFFICULTIES.hard.hpMult < OPERATION_DIFFICULTIES.nightmare.hpMult);
assert.ok(OPERATION_DIFFICULTIES.normal.rewardMult < OPERATION_DIFFICULTIES.hard.rewardMult);
assert.ok(OPERATION_DIFFICULTIES.hard.rewardMult < OPERATION_DIFFICULTIES.nightmare.rewardMult);

console.log(
  `VERIFY OK: ${combatWeapons.length} combat weapons (${craftedGunIds.size} crafted recipes), ${RESOURCES_DB.length} resources, ${GEAR_DB.length} gear, ${Object.keys(GATHER_NODE_DEFS).length} gather node types, ${Object.keys(WILDLIFE_STATS).length} wildlife, ${EXPLORATION_CHESTS.length} chests.`,
);
