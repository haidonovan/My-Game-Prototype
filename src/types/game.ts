export type CurrencyType = 'ND' | 'GB';

export type RarityTier = 'common' | 'uncommon' | 'rare' | 'epic' | 'gold';

export type ResourceCategory =
  | 'wood'
  | 'mining'
  | 'hemp'
  | 'creature'
  | 'workables'
  | 'upgrades';

export type ShopTab = 'guns' | ResourceCategory | 'sell';

export type BenchTab = 'workables' | 'weapons' | 'supplies';

export type ModalType = 'shop' | 'bench' | 'bag' | 'upgrade' | 'profile' | null;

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

export interface RecipeItem {
  id: string;
  cat: BenchTab;
  outType: 'resource' | 'weapon' | 'ammo' | 'repair';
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
}

export interface PlayerState {
  nd: number;
  gb: number;
  reserveAmmo: number;
  profile: SurvivorProfile;
  inventory: Record<string, number>;
  ownedWeapons: OwnedWeapon[];
  equippedIdx: number;
}
