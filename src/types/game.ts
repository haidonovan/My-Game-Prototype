export type CurrencyType = 'ND' | 'GB';

export type RarityTier = 'common' | 'uncommon' | 'rare' | 'epic' | 'gold';

export type ResourceCategory = 'wood' | 'mining' | 'hemp' | 'creature' | 'workables';

export type ShopTab = 'guns' | ResourceCategory | 'sell';

export type BenchTab = 'workables' | 'weapons' | 'supplies';

export type ModalType = 'shop' | 'bench' | 'bag' | null;

export interface GunItem {
  id: string;
  name: string;
  type: string;
  rarity: RarityTier;
  currency: CurrencyType;
  price: number;
  dmg?: number;
  pellets?: number;
  mag?: number;
  rate?: number;
  spread?: number;
  color?: number;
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
}

export interface ResourceItem {
  id: string;
  name: string;
  cat: ResourceCategory;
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

export interface PlayerState {
  nd: number;
  gb: number;
  reserveAmmo: number;
  craftLv: number;
  craftXp: number;
  inventory: Record<string, number>;
  ownedWeapons: OwnedWeapon[];
  equippedIdx: number;
}
