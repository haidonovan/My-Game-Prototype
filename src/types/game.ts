export type CurrencyType = 'ND' | 'GB';

export type RarityTier = 'common' | 'uncommon' | 'rare' | 'epic' | 'gold';

export type ResourceCategory =
  | 'wood'
  | 'mining'
  | 'hemp'
  | 'creature'
  | 'workables'
  | 'upgrades';

export type GearSlot = 'armor' | 'drone' | 'pendant' | 'flying_bag';

export type ShopTab = 'guns' | 'gear' | ResourceCategory | 'sell';

export type BenchTab = 'workables' | 'weapons' | 'gear' | 'supplies';

export type ModalType =
  | 'shop'
  | 'bench'
  | 'bag'
  | 'upgrade'
  | 'profile'
  | 'operation'
  | 'horde'
  | null;

export type WeaponEdition =
  | 'standard'
  | 'snow'
  | 'rain'
  | 'sand'
  | 'crimson'
  | 'cyber'
  | 'collector';

export type WeaponAffix =
  | 'None'
  | 'Devastate'
  | 'Bloodbath'
  | 'Unparalleled'
  | 'Infected Slayer'
  | 'Precision';

export type MutationCore =
  | 'None'
  | 'Acid Venom'
  | 'Blazing Fire'
  | 'Cryo Frost'
  | 'Arc Lightning'
  | 'Spore Fungus';

export type EnergizeType =
  | 'None'
  | 'Concentration'
  | 'Laceration'
  | 'Heraldic'
  | 'Chaos';

export type FiringMode = 'semi' | 'burst' | 'auto' | 'melee' | 'tool';

export type AmmoType =
  | 'light_9mm'
  | 'rifle_556'
  | 'heavy_762'
  | 'buckshot_12g'
  | 'sniper_magnum'
  | 'arrow_bolt'
  | 'fuel_cell'
  | 'explosive_shell'
  | 'energy_cell'
  | 'none';

export type StatSource = 'verified' | 'prototype';

export interface WeaponDetailedStats {
  range: number; // effective range in meters
  accuracy: number; // 0 - 100 precision index
  recoil: number; // 0 - 100 recoil kick index
  reloadTime: number; // seconds
  durabilityMax: number; // max durability points
  ammoType: AmmoType;
  ammoLabel: string;
  firingModes: FiringMode[];
  defaultMode: FiringMode;
  adsFov: number; // camera FOV while aiming down sights
  statSource: StatSource; // 'verified' LifeAfter reference vs 'prototype' estimate
  category: string;
}

export interface WeaponAttachments {
  muzzle: number; // Lv.1 - Lv.10
  stock: number; // Lv.1 - Lv.10
  sight: number; // Lv.1 - Lv.10
}

export interface GunItem {
  id: string;
  name: string;
  type: string;
  subType: string;
  rarity: RarityTier;
  currency: CurrencyType;
  price: number;
  dmg?: number;
  pellets?: number;
  mag?: number;
  rate?: number;
  spread?: number;
  range?: number;
  accuracy?: number;
  recoil?: number;
  reloadTime?: number;
  durabilityMax?: number;
  ammoType?: AmmoType;
  firingModes?: FiringMode[];
  statSource?: StatSource;
  color?: number;
  isMelee?: boolean;
  desc: string;
}

export interface OwnedWeapon {
  id: string;
  name: string;
  type: string;
  rarity: RarityTier;
  mag: number;
  ammo: number;
  dur: number;
  dmg?: number;
  pellets?: number;
  rate?: number;
  spread?: number;
  range?: number;
  reloadTime?: number;
  recoil?: number;
  durabilityMax?: number;
  ammoType?: AmmoType;
  firingMode?: FiringMode;
  color: number;
  isMelee?: boolean;
  stars: number; // 1 - 5
  enhanceLv: number; // 0 - 20
  researchLv: number; // 1 - 50 Special Research
  edition: WeaponEdition;
  unlockedEditions?: WeaponEdition[];
  paintHex?: string;
  affix: WeaponAffix;
  mutationCore: MutationCore;
  energize: EnergizeType;
  attachments: WeaponAttachments;
}

export interface ResourceItem {
  id: string;
  name: string;
  cat: ResourceCategory;
  subCat: string;
  tier: number;
  price: number;
  currency: CurrencyType;
  hex: string;
}

export interface GearItem {
  id: string;
  name: string;
  slot: GearSlot;
  subType: string;
  rarity: RarityTier;
  currency: CurrencyType;
  price: number;
  hpBonus?: number;
  armorDef?: number;
  dmgBonusPct?: number;
  critBonus?: number;
  droneDps?: number;
  droneHealPerTick?: number;
  droneColor?: string;
  speedMult?: number;
  jumpBonus?: number;
  hasJetpack?: boolean;
  backpackBonus?: number;
  desc: string;
}

export interface EquippedLoadout {
  armorId?: string;
  droneId?: string;
  pendantId?: string;
  bagId?: string;
}

export interface RecipeItem {
  id: string;
  cat: BenchTab;
  outType: 'resource' | 'weapon' | 'gear' | 'ammo' | 'repair';
  outQty?: number;
  xp: number;
  time: number;
  desc: string;
  ings: Record<string, number>;
}

export interface ToastMessage {
  id: number;
  text: string;
}

export interface SurvivorProfile {
  name: string;
  manorLv: number;
  gatherLv: number;
  gatherXp: number;
  craftLv: number;
  craftXp: number;
  combatLv: number;
  combatXp: number;
  totalGathered: number;
  totalCrafted: number;
  totalShots: number;
  totalDamageDealt: number;
  operationsCleared?: number;
  bestHordeWave?: number;
  totalHordeKills?: number;
}

export type ZombieKind = 'walker' | 'sprinter' | 'armored' | 'boss';

export interface OperationStageDef {
  stage: number;
  title: string;
  radioMsg: string;
  enemies: { kind: ZombieKind; count: number }[];
  clearNd: number;
  clearGb: number;
  clearDrops: { id: string; qty: number }[];
}

export interface OperationHudState {
  stage: number;
  aliveCount: number;
  totalCount: number;
  bossName?: string;
  bossHp?: number;
  bossMaxHp?: number;
}

export interface OperationLootSummary {
  ndEarned: number;
  gbEarned: number;
  ammoEarned: number;
  kills: number;
  items: Record<string, number>;
  victory: boolean;
}

export interface HordeWaveSpec {
  wave: number;
  title: string;
  isBossWave: boolean;
  hpMult: number;
  speedMult: number;
  dmgMult: number;
  enemies: { kind: ZombieKind; count: number }[];
  clearNd: number;
  clearGb: number;
  clearDrops: { id: string; qty: number }[];
}

export interface HordeHudState {
  wave: number;
  aliveCount: number;
  totalCount: number;
  isBossWave: boolean;
  bossName?: string;
  bossHp?: number;
  bossMaxHp?: number;
}

export interface HordeSummary {
  wavesCleared: number;
  highestWaveReached: number;
  kills: number;
  ndEarned: number;
  gbEarned: number;
  ammoEarned: number;
  items: Record<string, number>;
  reason: 'core_destroyed' | 'player_down' | 'retreated';
}

export type OperationDifficulty = 'normal' | 'hard' | 'nightmare';

export interface PlayerState {
  nd: number;
  gb: number;
  reserveAmmo: number;
  profile: SurvivorProfile;
  inventory: Record<string, number>;
  ownedWeapons: OwnedWeapon[];
  equippedIdx: number;
  ownedGearIds?: string[];
  equippedLoadout?: EquippedLoadout;
  gearEnhances?: Record<string, number>;
  gearDurability?: Record<string, number>;
}
