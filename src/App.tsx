import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { BackpackModal } from './components/BackpackModal';
import { IslandCanvas } from './components/IslandCanvas';
import { WeaponArtwork } from './components/ItemArtwork';
import { ProfileModal } from './components/ProfileModal';
import { ShopModal } from './components/ShopModal';
import { UpgradeModal } from './components/UpgradeModal';
import { WorkbenchModal } from './components/WorkbenchModal';
import {
  AFFIX_LIST,
  EDITION_INFO,
  ENERGIZE_LIST,
  GUNS_DB,
  MUTATION_CORES,
  RESOURCES_DB,
  getEffectiveWeaponStats,
  getItemDisplayName,
  getManorRequirements,
} from './data/gameData';
import {
  EnergizeType,
  ModalType,
  MutationCore,
  OwnedWeapon,
  PlayerState,
  RecipeItem,
  ToastMessage,
  WeaponEdition,
} from './types/game';
import {
  playBuySound,
  playCraftClank,
  playCraftDone,
  playReloadSound,
} from './utils/audio';

const STORAGE_KEY = 'outpost_island_save_v2';

const DEFAULT_STATE: PlayerState = {
  nd: 5000,
  gb: 5000,
  reserveAmmo: 120,
  profile: {
    name: 'Survivor-101',
    manorLv: 1,
    gatherLv: 1,
    gatherXp: 0,
    craftLv: 1,
    craftXp: 0,
    combatLv: 1,
    combatXp: 0,
    totalGathered: 0,
    totalCrafted: 0,
    totalShots: 0,
    totalDamageDealt: 0,
  },
  inventory: {
    wood: 12,
    twig: 8,
    iron_ore: 8,
    sulfur: 4,
    flint: 2,
    stone: 6,
    hemp: 6,
    formula_shard: 10,
    mech_material: 10,
    weapon_part: 6,
    polymer_coating: 4,
    film_fabric: 4,
  },
  ownedWeapons: [
    {
      id: 'axe',
      name: 'Stone Axe',
      type: 'Wood Tool',
      rarity: 'common',
      mag: 0,
      ammo: 0,
      dur: 100,
      color: 0x94a3b8,
      stars: 1,
      enhanceLv: 0,
      researchLv: 1,
      edition: 'standard',
      affix: 'None',
      mutationCore: 'None',
      energize: 'None',
      attachments: { muzzle: 1, stock: 1, sight: 1 },
    },
    {
      id: 'pickaxe',
      name: 'Stone Pickaxe',
      type: 'Mining Tool',
      rarity: 'common',
      mag: 0,
      ammo: 0,
      dur: 100,
      color: 0x64748b,
      stars: 1,
      enhanceLv: 0,
      researchLv: 1,
      edition: 'standard',
      affix: 'None',
      mutationCore: 'None',
      energize: 'None',
      attachments: { muzzle: 1, stock: 1, sight: 1 },
    },
  ],
  equippedIdx: 0,
};

function normalizeWeapon(w: Partial<OwnedWeapon>): OwnedWeapon {
  return {
    id: w.id || 'axe',
    name: w.name || 'Weapon',
    type: w.type || 'Tool',
    rarity: w.rarity || 'common',
    mag: w.mag || 0,
    ammo: w.ammo || 0,
    dur: w.dur ?? 100,
    dmg: w.dmg,
    pellets: w.pellets,
    rate: w.rate,
    spread: w.spread,
    color: w.color ?? 0x334155,
    stars: w.stars ?? 1,
    enhanceLv: w.enhanceLv ?? 0,
    researchLv: w.researchLv ?? 1,
    edition: w.edition || 'standard',
    unlockedEditions: w.unlockedEditions || ['standard', w.edition || 'standard'],
    paintHex: w.paintHex,
    isMelee: w.isMelee,
    affix: w.affix || 'None',
    mutationCore: w.mutationCore || 'None',
    energize: w.energize || 'None',
    attachments: w.attachments || { muzzle: 1, stock: 1, sight: 1 },
  };
}

function loadSavedState(): PlayerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PlayerState>;
    if (!parsed.ownedWeapons || parsed.ownedWeapons.length === 0) return DEFAULT_STATE;
    const normalizedWeapons = parsed.ownedWeapons.map(normalizeWeapon);
    return {
      ...DEFAULT_STATE,
      ...parsed,
      profile: {
        ...DEFAULT_STATE.profile,
        ...(parsed.profile || {}),
      },
      inventory: parsed.inventory || DEFAULT_STATE.inventory,
      ownedWeapons: normalizedWeapons,
      equippedIdx: Math.min(parsed.equippedIdx ?? 0, normalizedWeapons.length - 1),
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function applyMasteryXp(lv: number, xp: number, gain: number): { lv: number; xp: number; leveledUp: boolean } {
  let nextLv = lv;
  let nextXp = xp + gain;
  let leveledUp = false;
  while (nextXp >= 100 && nextLv < 100) {
    nextXp -= 100;
    nextLv += 1;
    leveledUp = true;
  }
  return { lv: nextLv, xp: nextXp, leveledUp };
}

export default function App() {
  const [player, setPlayer] = useState<PlayerState>(loadSavedState);
  const [activeModal, setActiveModal] = useState<ModalType>(null);
  const [promptText, setPromptText] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [showControls, setShowControls] = useState(true);

  const [isCrafting, setIsCrafting] = useState(false);
  const [craftProgress, setCraftProgress] = useState(0);
  const [craftingLabel, setCraftingLabel] = useState('');

  const toastIdRef = useRef(1);
  const playerRef = useRef(player);
  playerRef.current = player;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(player));
    } catch {
      // Ignore storage quota errors
    }
  }, [player]);

  const addToast = useCallback((text: string) => {
    const id = toastIdRef.current++;
    setToasts((prev) => [...prev.slice(-4), { id, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2600);
  }, []);

  const equippedWeapon =
    player.ownedWeapons[player.equippedIdx] || player.ownedWeapons[0];

  const handleChopTree = useCallback(
    (felled: boolean) => {
      const woodDrops = [
        'wood',
        'wood',
        'twig',
        'hardwood_vine',
        'sapling',
        'resin',
        'wood_core',
        'old_cypress',
        'boxwood',
        'bamboo',
      ];
      const dropId = woodDrops[Math.floor(Math.random() * woodDrops.length)];
      const yieldBonus = Math.floor(playerRef.current.profile.gatherLv / 3);
      const qty = (dropId === 'wood' ? 5 : 2) + yieldBonus;
      const xpGain = felled ? 26 : 14;

      let leveled = 0;
      setPlayer((prev) => {
        const nextInv = { ...prev.inventory };
        nextInv[dropId] = (nextInv[dropId] || 0) + qty;
        if (felled) nextInv.boxwood = (nextInv.boxwood || 0) + 1;
        const gRes = applyMasteryXp(prev.profile.gatherLv, prev.profile.gatherXp, xpGain);
        if (gRes.leveledUp) leveled = gRes.lv;
        return {
          ...prev,
          inventory: nextInv,
          profile: {
            ...prev.profile,
            gatherLv: gRes.lv,
            gatherXp: gRes.xp,
            totalGathered: prev.profile.totalGathered + qty + (felled ? 1 : 0),
          },
        };
      });
      addToast(`+${qty} ${getItemDisplayName(dropId)} · +${xpGain} Gather EXP`);
      if (felled) addToast('Tree felled · +1 Boxwood bonus (regrowing in 2s)');
      if (leveled > 0) addToast(`Gather Mastery leveled up to Lv.${leveled}`);
    },
    [addToast],
  );

  const handleMineRock = useCallback(
    (depleted: boolean) => {
      const oreDrops = [
        'stone',
        'iron_ore',
        'iron_ore',
        'flint',
        'tin_ore',
        'sulfur',
        'aluminum_ore',
        'copper_ore',
        'silicon',
        'coal',
        'quartz',
      ];
      const dropId = oreDrops[Math.floor(Math.random() * oreDrops.length)];
      const yieldBonus = Math.floor(playerRef.current.profile.gatherLv / 3);
      const qty = (dropId === 'stone' ? 5 : 2) + yieldBonus;
      const xpGain = depleted ? 28 : 16;

      let leveled = 0;
      setPlayer((prev) => {
        const nextInv = { ...prev.inventory };
        nextInv[dropId] = (nextInv[dropId] || 0) + qty;
        if (depleted) nextInv.silver_ore = (nextInv.silver_ore || 0) + 1;
        const gRes = applyMasteryXp(prev.profile.gatherLv, prev.profile.gatherXp, xpGain);
        if (gRes.leveledUp) leveled = gRes.lv;
        return {
          ...prev,
          inventory: nextInv,
          profile: {
            ...prev.profile,
            gatherLv: gRes.lv,
            gatherXp: gRes.xp,
            totalGathered: prev.profile.totalGathered + qty + (depleted ? 1 : 0),
          },
        };
      });
      addToast(`+${qty} ${getItemDisplayName(dropId)} · +${xpGain} Gather EXP`);
      if (depleted) addToast('Ore vein depleted · +1 Silver Ore bonus (respawning in 2s)');
      if (leveled > 0) addToast(`Gather Mastery leveled up to Lv.${leveled}`);
    },
    [addToast],
  );

  const handleHarvestBush = useCallback(
    (depleted: boolean) => {
      const hempDrops = [
        'hemp',
        'hemp',
        'plant_root',
        'hemp_stem',
        'hemp_bast',
        'flax_leaf',
        'kenaf_bast',
        'dogbane_stalk',
        'cotton',
      ];
      const dropId = hempDrops[Math.floor(Math.random() * hempDrops.length)];
      const yieldBonus = Math.floor(playerRef.current.profile.gatherLv / 3);
      const qty = (dropId === 'hemp' ? 4 : 2) + yieldBonus;
      const xpGain = depleted ? 24 : 15;

      let leveled = 0;
      setPlayer((prev) => {
        const nextInv = { ...prev.inventory };
        nextInv[dropId] = (nextInv[dropId] || 0) + qty;
        if (depleted) nextInv.flax_petal = (nextInv.flax_petal || 0) + 1;
        const gRes = applyMasteryXp(prev.profile.gatherLv, prev.profile.gatherXp, xpGain);
        if (gRes.leveledUp) leveled = gRes.lv;
        return {
          ...prev,
          inventory: nextInv,
          profile: {
            ...prev.profile,
            gatherLv: gRes.lv,
            gatherXp: gRes.xp,
            totalGathered: prev.profile.totalGathered + qty + (depleted ? 1 : 0),
          },
        };
      });
      addToast(`+${qty} ${getItemDisplayName(dropId)} · +${xpGain} Gather EXP`);
      if (depleted) addToast('Hemp bush harvested · +1 Flax Petal bonus (regrowing in 2s)');
      if (leveled > 0) addToast(`Gather Mastery leveled up to Lv.${leveled}`);
    },
    [addToast],
  );

  const handleHitTarget = useCallback(
    (rawDamage: number, isCrit: boolean, isHeadshot: boolean) => {
      const combatBonusMult = 1 + playerRef.current.profile.combatLv * 0.02;
      const finalDamage = Math.round(rawDamage * combatBonusMult);
      const xpGain = isHeadshot ? 22 : isCrit ? 16 : 12;
      let leveled = 0;

      setPlayer((prev) => {
        const cRes = applyMasteryXp(prev.profile.combatLv, prev.profile.combatXp, xpGain);
        if (cRes.leveledUp) leveled = cRes.lv;
        return {
          ...prev,
          profile: {
            ...prev.profile,
            combatLv: cRes.lv,
            combatXp: cRes.xp,
            totalDamageDealt: prev.profile.totalDamageDealt + finalDamage,
          },
        };
      });

      const tag = isHeadshot ? 'HEADSHOT' : isCrit ? 'CRIT' : 'HIT';
      addToast(`${tag} ${finalDamage} DMG · +${xpGain} Combat EXP`);
      if (leveled > 0) addToast(`Combat Mastery leveled up to Lv.${leveled}`);
    },
    [addToast],
  );

  const handleConsumeShot = useCallback((): boolean => {
    const curr = playerRef.current;
    const w = curr.ownedWeapons[curr.equippedIdx];
    if (!w || !w.mag) return false;
    if (w.dur <= 0) {
      addToast('Weapon broken — buy or craft a Repair Kit');
      return false;
    }
    if (w.ammo <= 0) {
      addToast('Out of ammo — press [R] to reload');
      return false;
    }
    const durWear = Math.max(0.2, 0.5 - curr.profile.craftLv * 0.015);
    setPlayer((prev) => {
      const cRes = applyMasteryXp(prev.profile.combatLv, prev.profile.combatXp, 2);
      const nextWeapons = prev.ownedWeapons.map((item, idx) =>
        idx === prev.equippedIdx
          ? {
              ...item,
              ammo: Math.max(0, item.ammo - 1),
              dur: Math.max(0, +(item.dur - durWear).toFixed(1)),
            }
          : item,
      );
      return {
        ...prev,
        ownedWeapons: nextWeapons,
        profile: {
          ...prev.profile,
          combatLv: cRes.lv,
          combatXp: cRes.xp,
          totalShots: prev.profile.totalShots + 1,
        },
      };
    });
    return true;
  }, [addToast]);

  const handleReload = useCallback(() => {
    const curr = playerRef.current;
    const w = curr.ownedWeapons[curr.equippedIdx];
    if (!w || !w.mag) return;
    const effMag = getEffectiveWeaponStats(w, curr.profile.manorLv).effectiveMag;
    const needed = effMag - w.ammo;
    if (needed <= 0) return;
    if (curr.reserveAmmo <= 0) {
      addToast('No reserve ammo — buy or craft an Ammo Box');
      return;
    }
    const load = Math.min(needed, curr.reserveAmmo);
    setPlayer((prev) => ({
      ...prev,
      reserveAmmo: prev.reserveAmmo - load,
      ownedWeapons: prev.ownedWeapons.map((item, idx) =>
        idx === prev.equippedIdx ? { ...item, ammo: item.ammo + load } : item,
      ),
    }));
    playReloadSound();
    addToast(`Reloaded ${w.name} (+${load})`);
  }, [addToast]);

  const handleSelectSlot = useCallback((idx: number) => {
    setPlayer((prev) => {
      if (idx < 0 || idx >= prev.ownedWeapons.length) return prev;
      return { ...prev, equippedIdx: idx };
    });
  }, []);

  const handleBuyGunOrSupply = (
    id: string,
    selectedEdition: WeaponEdition = 'standard',
    selectedPaint?: string,
  ) => {
    const item = GUNS_DB.find((g) => g.id === id);
    if (!item) return;

    const isSupply = item.subType === 'Ammo & Kits';
    const edMeta = EDITION_INFO[selectedEdition] || EDITION_INFO.standard;
    const finalPrice = isSupply ? item.price : Math.round(item.price * edMeta.priceMult);

    if (item.currency === 'ND' && player.nd < finalPrice) {
      addToast('Not enough New Dollars');
      return;
    }
    if (item.currency === 'GB' && player.gb < finalPrice) {
      addToast('Not enough Gold Bars');
      return;
    }

    if (item.id === 'ammo_box' || item.id === 'fine_ammo_box') {
      const addRounds = item.id === 'fine_ammo_box' ? 240 : 60;
      setPlayer((prev) => ({
        ...prev,
        nd: prev.nd - finalPrice,
        reserveAmmo: prev.reserveAmmo + addRounds,
      }));
      playBuySound();
      addToast(`Purchased +${addRounds} Reserve Ammo`);
      return;
    }

    if (item.id === 'repair_kit' || item.id === 'adv_repair_kit') {
      const allWeapons = item.id === 'adv_repair_kit';
      setPlayer((prev) => ({
        ...prev,
        nd: item.currency === 'ND' ? prev.nd - finalPrice : prev.nd,
        gb: item.currency === 'GB' ? prev.gb - finalPrice : prev.gb,
        ownedWeapons: prev.ownedWeapons.map((w, idx) =>
          allWeapons || idx === prev.equippedIdx ? { ...w, dur: 100 } : w,
        ),
      }));
      playBuySound();
      addToast(allWeapons ? 'Repaired all weapons to 100%' : 'Repaired equipped weapon to 100%');
      return;
    }

    if (player.ownedWeapons.some((w) => w.id === item.id)) {
      addToast('You already own this weapon — customize its color/edition in Upgrade Station (U)');
      return;
    }

    setPlayer((prev) => {
      const newWeapon: OwnedWeapon = {
        id: item.id,
        name: item.name,
        type: item.type,
        rarity: item.rarity,
        mag: item.mag || 0,
        ammo: (item.mag || 0) + (item.mag ? edMeta.magBonus : 0),
        dur: 100,
        dmg: item.dmg,
        pellets: item.pellets,
        rate: item.rate,
        spread: item.spread,
        color: item.color || 0x334155,
        isMelee: item.isMelee,
        stars: 1,
        enhanceLv: 0,
        researchLv: 1,
        edition: selectedEdition,
        unlockedEditions:
          selectedEdition === 'standard' ? ['standard'] : ['standard', selectedEdition],
        paintHex: selectedPaint,
        affix: 'None',
        mutationCore: 'None',
        energize: 'None',
        attachments: { muzzle: 1, stock: 1, sight: 1 },
      };
      const nextWeapons: OwnedWeapon[] = [...prev.ownedWeapons, newWeapon];
      return {
        ...prev,
        nd: item.currency === 'ND' ? prev.nd - finalPrice : prev.nd,
        gb: item.currency === 'GB' ? prev.gb - finalPrice : prev.gb,
        ownedWeapons: nextWeapons,
        equippedIdx: nextWeapons.length - 1,
      };
    });
    playBuySound();
    addToast(`Purchased & equipped ${item.name} (${edMeta.shortLabel})`);
  };

  const handleBuyResource = (id: string, amount: number) => {
    const res = RESOURCES_DB.find((r) => r.id === id);
    if (!res) return;
    const cost = res.price * amount;
    if (res.currency === 'ND' && player.nd < cost) {
      addToast('Not enough New Dollars');
      return;
    }
    if (res.currency === 'GB' && player.gb < cost) {
      addToast('Not enough Gold Bars');
      return;
    }
    setPlayer((prev) => ({
      ...prev,
      nd: res.currency === 'ND' ? prev.nd - cost : prev.nd,
      gb: res.currency === 'GB' ? prev.gb - cost : prev.gb,
      inventory: {
        ...prev.inventory,
        [id]: (prev.inventory[id] || 0) + amount,
      },
    }));
    playBuySound();
    addToast(`Bought ${amount}x ${res.name}`);
  };

  const handleSellResource = (id: string, amount: number) => {
    const owned = player.inventory[id] || 0;
    if (owned <= 0) return;
    const qty = Math.min(owned, amount);
    const res = RESOURCES_DB.find((r) => r.id === id);
    if (!res) return;
    const earn = res.price * qty;

    setPlayer((prev) => {
      const nextInv = { ...prev.inventory };
      const rem = (nextInv[id] || 0) - qty;
      if (rem <= 0) delete nextInv[id];
      else nextInv[id] = rem;
      return {
        ...prev,
        nd: res.currency === 'ND' ? prev.nd + earn : prev.nd,
        gb: res.currency === 'GB' ? prev.gb + earn : prev.gb,
        inventory: nextInv,
      };
    });
    playBuySound();
    addToast(`Sold ${qty}x ${res.name} for ${earn} ${res.currency}`);
  };

  const handleAddSandboxFunds = () => {
    setPlayer((prev) => ({
      ...prev,
      nd: prev.nd + 50000,
      gb: prev.gb + 50000,
    }));
    playBuySound();
    addToast('+50,000 New Dollars & +50,000 Gold Bars added');
  };

  const handleStartCraft = (recipe: RecipeItem, mult: number) => {
    if (isCrafting) return;
    const hasAll = Object.entries(recipe.ings).every(
      ([id, req]) => (player.inventory[id] || 0) >= req * mult,
    );
    if (!hasAll) {
      addToast('Missing required materials');
      return;
    }

    setPlayer((prev) => {
      const nextInv = { ...prev.inventory };
      Object.entries(recipe.ings).forEach(([id, req]) => {
        const rem = (nextInv[id] || 0) - req * mult;
        if (rem <= 0) delete nextInv[id];
        else nextInv[id] = rem;
      });
      return { ...prev, inventory: nextInv };
    });

    const itemName = getItemDisplayName(recipe.id);
    const speedDiscount = Math.min(0.35, player.profile.craftLv * 0.02);
    const craftDuration = Math.max(350, Math.round(recipe.time * (1 - speedDiscount)));

    setIsCrafting(true);
    setCraftProgress(0);
    setCraftingLabel(`Crafting ${mult > 1 ? `${mult}x ` : ''}${itemName}...`);
    playCraftClank();

    const start = performance.now();
    const clankTimer = window.setInterval(() => playCraftClank(), 350);

    const step = () => {
      const elapsed = performance.now() - start;
      const pct = Math.min(100, (elapsed / craftDuration) * 100);
      setCraftProgress(pct);
      if (elapsed < craftDuration) {
        requestAnimationFrame(step);
      } else {
        window.clearInterval(clankTimer);
        setIsCrafting(false);
        setCraftProgress(0);

        let craftLeveled = 0;
        setPlayer((prev) => {
          const nextInv = { ...prev.inventory };
          let nextReserveAmmo = prev.reserveAmmo;
          let nextWeapons = [...prev.ownedWeapons];
          let nextEquippedIdx = prev.equippedIdx;

          if (recipe.outType === 'resource') {
            nextInv[recipe.id] =
              (nextInv[recipe.id] || 0) + (recipe.outQty || 1) * mult;
          } else if (recipe.outType === 'ammo') {
            nextReserveAmmo += (recipe.outQty || 60) * mult;
          } else if (recipe.outType === 'repair') {
            nextWeapons = nextWeapons.map((w, idx) =>
              idx === prev.equippedIdx ? { ...w, dur: 100 } : w,
            );
          } else if (recipe.outType === 'weapon') {
            const gunData = GUNS_DB.find((g) => g.id === recipe.id);
            if (gunData) {
              const existingIdx = nextWeapons.findIndex((w) => w.id === recipe.id);
              if (existingIdx >= 0) {
                nextWeapons = nextWeapons.map((w, idx) =>
                  idx === existingIdx
                    ? {
                        ...w,
                        dur: 100,
                        ammo: getEffectiveWeaponStats(w, prev.profile.manorLv).effectiveMag,
                      }
                    : w,
                );
                nextEquippedIdx = existingIdx;
              } else {
                nextWeapons.push({
                  id: gunData.id,
                  name: gunData.name,
                  type: gunData.type,
                  rarity: gunData.rarity,
                  mag: gunData.mag || 0,
                  ammo: gunData.mag || 0,
                  dur: 100,
                  dmg: gunData.dmg,
                  pellets: gunData.pellets,
                  rate: gunData.rate,
                  spread: gunData.spread,
                  color: gunData.color || 0x334155,
                  isMelee: gunData.isMelee,
                  stars: 1,
                  enhanceLv: 0,
                  researchLv: 1,
                  edition: 'standard',
                  unlockedEditions: ['standard'],
                  affix: 'None',
                  mutationCore: 'None',
                  energize: 'None',
                  attachments: { muzzle: 1, stock: 1, sight: 1 },
                });
                nextEquippedIdx = nextWeapons.length - 1;
              }
            }
          }

          const cRes = applyMasteryXp(
            prev.profile.craftLv,
            prev.profile.craftXp,
            recipe.xp * mult,
          );
          if (cRes.leveledUp) craftLeveled = cRes.lv;

          return {
            ...prev,
            inventory: nextInv,
            reserveAmmo: nextReserveAmmo,
            ownedWeapons: nextWeapons,
            equippedIdx: nextEquippedIdx,
            profile: {
              ...prev.profile,
              craftLv: cRes.lv,
              craftXp: cRes.xp,
              totalCrafted: prev.profile.totalCrafted + mult,
            },
          };
        });

        playCraftDone();
        addToast(`Crafted ${mult > 1 ? `${mult}x ` : ''}${itemName}`);
        if (craftLeveled > 0) addToast(`Craft Mastery leveled up to Lv.${craftLeveled}`);
      }
    };
    requestAnimationFrame(step);
  };

  // --- GUN UPGRADE HANDLERS ---
  const handleStarUp = (idx: number) => {
    const w = player.ownedWeapons[idx];
    if (!w || w.stars >= 5) return;
    const shardReq = w.stars * 5;
    const gbCost = w.stars * 400;
    if ((player.inventory.formula_shard || 0) < shardReq || player.gb < gbCost) return;

    setPlayer((prev) => {
      const nextInv = { ...prev.inventory };
      nextInv.formula_shard -= shardReq;
      if (nextInv.formula_shard <= 0) delete nextInv.formula_shard;
      const cRes = applyMasteryXp(prev.profile.craftLv, prev.profile.craftXp, 35);
      return {
        ...prev,
        gb: prev.gb - gbCost,
        inventory: nextInv,
        ownedWeapons: prev.ownedWeapons.map((item, i) =>
          i === idx ? { ...item, stars: item.stars + 1 } : item,
        ),
        profile: { ...prev.profile, craftLv: cRes.lv, craftXp: cRes.xp },
      };
    });
    playCraftDone();
    addToast(`${w.name} upgraded to ${w.stars + 1}★`);
  };

  const handleEnhanceUp = (idx: number) => {
    const w = player.ownedWeapons[idx];
    if (!w || w.enhanceLv >= 20) return;
    const mechReq = 2 + Math.floor(w.enhanceLv / 3);
    const partReq = 1 + Math.floor(w.enhanceLv / 4);
    const ndCost = (w.enhanceLv + 1) * 200;
    if (
      (player.inventory.mech_material || 0) < mechReq ||
      (player.inventory.weapon_part || 0) < partReq ||
      player.nd < ndCost
    ) {
      return;
    }

    setPlayer((prev) => {
      const nextInv = { ...prev.inventory };
      nextInv.mech_material -= mechReq;
      if (nextInv.mech_material <= 0) delete nextInv.mech_material;
      nextInv.weapon_part -= partReq;
      if (nextInv.weapon_part <= 0) delete nextInv.weapon_part;
      const cRes = applyMasteryXp(prev.profile.craftLv, prev.profile.craftXp, 25);
      return {
        ...prev,
        nd: prev.nd - ndCost,
        inventory: nextInv,
        ownedWeapons: prev.ownedWeapons.map((item, i) =>
          i === idx ? { ...item, enhanceLv: item.enhanceLv + 1 } : item,
        ),
        profile: { ...prev.profile, craftLv: cRes.lv, craftXp: cRes.xp },
      };
    });
    playCraftDone();
    addToast(`${w.name} enhanced to +${w.enhanceLv + 1}`);
  };

  const handleUpgradeAttachment = (idx: number, slot: 'muzzle' | 'stock' | 'sight') => {
    const w = player.ownedWeapons[idx];
    if (!w) return;
    const currLv = w.attachments[slot];
    if (currLv >= 10) return;
    const reqMat = currLv * 2;
    if ((player.inventory.mech_material || 0) < reqMat) return;

    setPlayer((prev) => {
      const nextInv = { ...prev.inventory };
      nextInv.mech_material -= reqMat;
      if (nextInv.mech_material <= 0) delete nextInv.mech_material;
      const cRes = applyMasteryXp(prev.profile.craftLv, prev.profile.craftXp, 22);
      return {
        ...prev,
        inventory: nextInv,
        ownedWeapons: prev.ownedWeapons.map((item, i) =>
          i === idx
            ? {
                ...item,
                attachments: {
                  ...item.attachments,
                  [slot]: currLv + 1,
                },
              }
            : item,
        ),
        profile: { ...prev.profile, craftLv: cRes.lv, craftXp: cRes.xp },
      };
    });
    playCraftDone();
    addToast(`${w.name} ${slot} upgraded to Lv.${currLv + 1}`);
  };

  const handleSwitchOrUnlockEdition = (idx: number, targetEdition: WeaponEdition) => {
    const w = player.ownedWeapons[idx];
    if (!w) return;
    const unlocked = w.unlockedEditions || ['standard', w.edition || 'standard'];
    if (unlocked.includes(targetEdition)) {
      setPlayer((prev) => ({
        ...prev,
        ownedWeapons: prev.ownedWeapons.map((item, i) =>
          i === idx ? { ...item, edition: targetEdition } : item,
        ),
      }));
      playBuySound();
      addToast(`${w.name} switched to ${EDITION_INFO[targetEdition].label}`);
      return;
    }

    if (
      (player.inventory.polymer_coating || 0) < 2 ||
      (player.inventory.film_fabric || 0) < 2 ||
      player.gb < 800
    ) {
      return;
    }

    setPlayer((prev) => {
      const nextInv = { ...prev.inventory };
      nextInv.polymer_coating -= 2;
      if (nextInv.polymer_coating <= 0) delete nextInv.polymer_coating;
      nextInv.film_fabric -= 2;
      if (nextInv.film_fabric <= 0) delete nextInv.film_fabric;
      const cRes = applyMasteryXp(prev.profile.craftLv, prev.profile.craftXp, 45);
      return {
        ...prev,
        gb: prev.gb - 800,
        inventory: nextInv,
        ownedWeapons: prev.ownedWeapons.map((item, i) =>
          i === idx
            ? {
                ...item,
                edition: targetEdition,
                unlockedEditions: [...(item.unlockedEditions || ['standard']), targetEdition],
              }
            : item,
        ),
        profile: { ...prev.profile, craftLv: cRes.lv, craftXp: cRes.xp },
      };
    });
    playCraftDone();
    addToast(`${w.name} unlocked ${EDITION_INFO[targetEdition].label}`);
  };

  const handleChangePaint = (idx: number, paintHex: string) => {
    const w = player.ownedWeapons[idx];
    if (!w) return;
    setPlayer((prev) => ({
      ...prev,
      ownedWeapons: prev.ownedWeapons.map((item, i) =>
        i === idx ? { ...item, paintHex: paintHex || undefined } : item,
      ),
    }));
    playBuySound();
  };

  const handleRerollAffix = (idx: number) => {
    const w = player.ownedWeapons[idx];
    if (!w) return;
    if ((player.inventory.formula_shard || 0) < 4 || player.nd < 300) return;

    const candidates = AFFIX_LIST.filter((a) => a.name !== w.affix);
    const picked = candidates[Math.floor(Math.random() * candidates.length)];

    setPlayer((prev) => {
      const nextInv = { ...prev.inventory };
      nextInv.formula_shard -= 4;
      if (nextInv.formula_shard <= 0) delete nextInv.formula_shard;
      return {
        ...prev,
        nd: prev.nd - 300,
        inventory: nextInv,
        ownedWeapons: prev.ownedWeapons.map((item, i) =>
          i === idx ? { ...item, affix: picked.name } : item,
        ),
      };
    });
    playBuySound();
    addToast(`${w.name} gained ${picked.name} (${picked.bonusDesc})`);
  };

  const handleResearchUp = (idx: number) => {
    const w = player.ownedWeapons[idx];
    if (!w) return;
    const resLv = w.researchLv || 1;
    if (resLv >= 50) return;
    const shardReq = 2 + Math.floor(resLv / 5);
    const gbCost = 180 + resLv * 40;
    if ((player.inventory.formula_shard || 0) < shardReq || player.gb < gbCost) return;

    setPlayer((prev) => {
      const nextInv = { ...prev.inventory };
      nextInv.formula_shard -= shardReq;
      if (nextInv.formula_shard <= 0) delete nextInv.formula_shard;
      const cRes = applyMasteryXp(prev.profile.craftLv, prev.profile.craftXp, 30);
      return {
        ...prev,
        gb: prev.gb - gbCost,
        inventory: nextInv,
        ownedWeapons: prev.ownedWeapons.map((item, i) =>
          i === idx ? { ...item, researchLv: (item.researchLv || 1) + 1 } : item,
        ),
        profile: { ...prev.profile, craftLv: cRes.lv, craftXp: cRes.xp },
      };
    });
    playCraftDone();
    addToast(`${w.name} Special Research reached Lv.${resLv + 1}`);
  };

  const handleSelectCore = (idx: number, core: MutationCore) => {
    const w = player.ownedWeapons[idx];
    if (!w || (w.mutationCore || 'None') === core) return;
    const cost = core === 'None' ? 0 : 500;
    if (player.nd < cost) {
      addToast('Need 500 ND to equip Mutation Core');
      return;
    }
    const coreMeta = MUTATION_CORES.find((c) => c.id === core);
    setPlayer((prev) => ({
      ...prev,
      nd: prev.nd - cost,
      ownedWeapons: prev.ownedWeapons.map((item, i) =>
        i === idx ? { ...item, mutationCore: core } : item,
      ),
    }));
    playBuySound();
    addToast(`${w.name}: ${coreMeta?.label || core}`);
  };

  const handleSelectEnergize = (idx: number, energize: EnergizeType) => {
    const w = player.ownedWeapons[idx];
    if (!w || (w.energize || 'None') === energize) return;
    const cost = energize === 'None' ? 0 : 400;
    if (player.nd < cost) {
      addToast('Need 400 ND to activate Energize');
      return;
    }
    const engMeta = ENERGIZE_LIST.find((e) => e.id === energize);
    setPlayer((prev) => ({
      ...prev,
      nd: prev.nd - cost,
      ownedWeapons: prev.ownedWeapons.map((item, i) =>
        i === idx ? { ...item, energize } : item,
      ),
    }));
    playBuySound();
    addToast(`${w.name} Energize: ${engMeta?.label || energize}`);
  };

  const handleApplyToAll = (
    action: 'skin' | 'core' | 'energize' | 'enhance' | 'repair',
    sourceIdx: number,
  ) => {
    const src = player.ownedWeapons[sourceIdx];
    if (!src) return;
    const combatIndices = player.ownedWeapons
      .map((w, i) => ({ w, i }))
      .filter(({ w }) => w.mag > 0 || w.isMelee)
      .map(({ i }) => i);

    if (action === 'skin') {
      const ed = src.edition || 'standard';
      setPlayer((prev) => ({
        ...prev,
        ownedWeapons: prev.ownedWeapons.map((w, i) =>
          combatIndices.includes(i)
            ? {
                ...w,
                edition: ed,
                paintHex: src.paintHex,
                unlockedEditions: Array.from(new Set([...(w.unlockedEditions || ['standard']), ed])),
              }
            : w,
        ),
      }));
      playCraftDone();
      addToast(`Synced ${EDITION_INFO[ed].shortLabel} & Paint across all ${combatIndices.length} weapons`);
      return;
    }

    if (action === 'core') {
      const core = src.mutationCore || 'None';
      setPlayer((prev) => ({
        ...prev,
        ownedWeapons: prev.ownedWeapons.map((w, i) =>
          combatIndices.includes(i) ? { ...w, mutationCore: core } : w,
        ),
      }));
      playCraftDone();
      addToast(`Applied ${core} Core across all ${combatIndices.length} weapons`);
      return;
    }

    if (action === 'energize') {
      const eng = src.energize || 'None';
      setPlayer((prev) => ({
        ...prev,
        ownedWeapons: prev.ownedWeapons.map((w, i) =>
          combatIndices.includes(i) ? { ...w, energize: eng } : w,
        ),
      }));
      playCraftDone();
      addToast(`Applied ${eng} Energize across all ${combatIndices.length} weapons`);
      return;
    }

    if (action === 'repair') {
      if (player.nd < 400) {
        addToast('Need 400 ND to repair all weapons');
        return;
      }
      setPlayer((prev) => ({
        ...prev,
        nd: prev.nd - 400,
        ownedWeapons: prev.ownedWeapons.map((w, i) =>
          combatIndices.includes(i) ? { ...w, dur: 100 } : w,
        ),
      }));
      playBuySound();
      addToast(`Repaired all ${combatIndices.length} weapons to 100%`);
      return;
    }

    if (action === 'enhance') {
      let totalMech = 0;
      let totalPart = 0;
      let totalNd = 0;
      let upgradable = 0;

      player.ownedWeapons.forEach((w, i) => {
        if (!combatIndices.includes(i)) return;
        const enh = w.enhanceLv || 0;
        if (enh < 20) {
          totalMech += 2 + Math.floor(enh / 3);
          totalPart += 1 + Math.floor(enh / 4);
          totalNd += (enh + 1) * 200;
          upgradable += 1;
        }
      });

      if (upgradable === 0) {
        addToast('All owned weapons are already +20');
        return;
      }
      if (
        (player.inventory.mech_material || 0) < totalMech ||
        (player.inventory.weapon_part || 0) < totalPart ||
        player.nd < totalNd
      ) {
        addToast(
          `Need ${totalMech} Mech Mats, ${totalPart} Weapon Parts & ${totalNd.toLocaleString()} ND to Enhance All +1`,
        );
        return;
      }

      setPlayer((prev) => {
        const nextInv = { ...prev.inventory };
        nextInv.mech_material -= totalMech;
        if (nextInv.mech_material <= 0) delete nextInv.mech_material;
        nextInv.weapon_part -= totalPart;
        if (nextInv.weapon_part <= 0) delete nextInv.weapon_part;
        return {
          ...prev,
          nd: prev.nd - totalNd,
          inventory: nextInv,
          ownedWeapons: prev.ownedWeapons.map((w, i) =>
            combatIndices.includes(i) && (w.enhanceLv || 0) < 20
              ? { ...w, enhanceLv: (w.enhanceLv || 0) + 1 }
              : w,
          ),
        };
      });
      playCraftDone();
      addToast(`Enhanced ${upgradable} weapons by +1`);
    }
  };

  // --- PROFILE / MANOR HANDLERS ---
  const handleRenameProfile = (name: string) => {
    setPlayer((prev) => ({
      ...prev,
      profile: { ...prev.profile, name },
    }));
    addToast(`Survivor name updated to ${name}`);
  };

  const handleTrainMasteries = () => {
    if (player.nd < 500) {
      addToast('Need 500 ND to train Masteries');
      return;
    }
    setPlayer((prev) => ({
      ...prev,
      nd: prev.nd - 500,
      profile: {
        ...prev.profile,
        gatherLv: Math.min(100, prev.profile.gatherLv + 1),
        craftLv: Math.min(100, prev.profile.craftLv + 1),
        combatLv: Math.min(100, prev.profile.combatLv + 1),
      },
    }));
    playCraftDone();
    addToast('All Masteries trained (+1 Lv each)');
  };

  const handleBuyMissingManorMats = () => {
    const reqs = getManorRequirements(player.profile.manorLv);
    const needWood = Math.max(0, reqs.reqWood - (player.inventory.wood || 0));
    const needStone = Math.max(0, reqs.reqStone - (player.inventory.stone || 0));
    const needIron = Math.max(0, reqs.reqIron - (player.inventory.pig_iron || 0));
    const needBp = Math.max(0, reqs.reqBlueprint - (player.inventory.manor_blueprint || 0));

    const ndCost = needWood * 8 + needStone * 6 + needBp * 500;
    const gbCost = needIron * 65;

    if (player.nd < ndCost || player.gb < gbCost) {
      addToast(
        `Need ${ndCost.toLocaleString()} ND & ${gbCost.toLocaleString()} GB to buy missing materials`,
      );
      return;
    }

    setPlayer((prev) => ({
      ...prev,
      nd: prev.nd - ndCost,
      gb: prev.gb - gbCost,
      inventory: {
        ...prev.inventory,
        ...(needWood > 0 ? { wood: (prev.inventory.wood || 0) + needWood } : {}),
        ...(needStone > 0 ? { stone: (prev.inventory.stone || 0) + needStone } : {}),
        ...(needIron > 0 ? { pig_iron: (prev.inventory.pig_iron || 0) + needIron } : {}),
        ...(needBp > 0
          ? { manor_blueprint: (prev.inventory.manor_blueprint || 0) + needBp }
          : {}),
      },
    }));
    playBuySound();
    addToast('Purchased all missing Manor construction materials');
  };

  const handleUpgradeManor = () => {
    const p = player.profile;
    if (p.manorLv >= 30) return;
    const reqs = getManorRequirements(p.manorLv);

    if (
      p.gatherLv < reqs.reqMastery ||
      p.craftLv < reqs.reqMastery ||
      p.combatLv < reqs.reqMastery ||
      (player.inventory.wood || 0) < reqs.reqWood ||
      (player.inventory.stone || 0) < reqs.reqStone ||
      (player.inventory.pig_iron || 0) < reqs.reqIron ||
      (player.inventory.manor_blueprint || 0) < reqs.reqBlueprint ||
      player.nd < reqs.reqNd
    ) {
      return;
    }

    setPlayer((prev) => {
      const nextInv = { ...prev.inventory };
      nextInv.wood = (nextInv.wood || 0) - reqs.reqWood;
      if (nextInv.wood <= 0) delete nextInv.wood;
      nextInv.stone = (nextInv.stone || 0) - reqs.reqStone;
      if (nextInv.stone <= 0) delete nextInv.stone;
      if (reqs.reqIron > 0) {
        nextInv.pig_iron = (nextInv.pig_iron || 0) - reqs.reqIron;
        if (nextInv.pig_iron <= 0) delete nextInv.pig_iron;
      }
      if (reqs.reqBlueprint > 0) {
        nextInv.manor_blueprint = (nextInv.manor_blueprint || 0) - reqs.reqBlueprint;
        if (nextInv.manor_blueprint <= 0) delete nextInv.manor_blueprint;
      }
      return {
        ...prev,
        nd: prev.nd - reqs.reqNd,
        inventory: nextInv,
        profile: { ...prev.profile, manorLv: prev.profile.manorLv + 1 },
      };
    });
    playCraftDone();
    addToast(`Manor evolved to Lv.${p.manorLv + 1} (+2% All Weapon Evo DMG)`);
  };

  const handleResetSandbox = () => {
    setPlayer(DEFAULT_STATE);
    localStorage.removeItem(STORAGE_KEY);
    addToast('Sandbox state reset to starter loadout');
  };

  const hotbarSlots = Array.from({ length: 8 }, (_, i) => player.ownedWeapons[i] || null);
  const equippedStats = getEffectiveWeaponStats(equippedWeapon, player.profile.manorLv);

  return (
    <div className="relative w-full h-full overflow-hidden select-none bg-slate-950">
      {/* Full-viewport 3D Island Canvas */}
      <IslandCanvas
        equippedWeapon={equippedWeapon}
        manorLv={player.profile.manorLv}
        modalOpen={activeModal !== null}
        reserveAmmo={player.reserveAmmo}
        onChopTree={handleChopTree}
        onMineRock={handleMineRock}
        onHarvestBush={handleHarvestBush}
        onHitTarget={handleHitTarget}
        onConsumeShot={handleConsumeShot}
        onOpenModal={setActiveModal}
        onCloseModals={() => setActiveModal(null)}
        onReload={handleReload}
        onSelectSlot={handleSelectSlot}
        onToast={addToast}
        onPromptChange={setPromptText}
      />

      {/* Center Crosshair */}
      {!activeModal && (
        <div className="pointer-events-none fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-4 h-4">
          <div className="absolute left-1/2 -translate-x-1/2 top-0 w-0.5 h-4 bg-white/90 shadow-sm" />
          <div className="absolute top-1/2 -translate-y-1/2 left-0 h-0.5 w-4 bg-white/90 shadow-sm" />
        </div>
      )}

      {/* Top HUD */}
      <header className="pointer-events-none fixed top-3.5 left-3.5 right-3.5 z-20 flex items-start justify-between gap-3 flex-wrap">
        <div className="pointer-events-auto bg-slate-950/90 border border-slate-800 rounded-lg px-3.5 py-2.5 shadow-lg max-w-2xl">
          <div className="flex items-center gap-2.5 flex-wrap text-xs sm:text-sm font-mono-num">
            <button
              type="button"
              onClick={() => setActiveModal('profile')}
              className="font-display font-bold text-amber-400 hover:text-amber-300 tracking-wide cursor-pointer"
            >
              {player.profile.name} · Manor Lv.{player.profile.manorLv}
            </button>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className="text-emerald-400 font-semibold">
              {player.nd.toLocaleString()} ND
            </span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className="text-amber-400 font-semibold">
              {player.gb.toLocaleString()} GB
            </span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className="text-sky-400 font-semibold">Ammo {player.reserveAmmo}</span>
          </div>

          <div className="mt-1 flex items-center gap-3 flex-wrap text-[11px] font-mono-num text-slate-300">
            <span className="text-emerald-400">
              Gather Lv.{player.profile.gatherLv} ({player.profile.gatherXp}/100)
            </span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className="text-orange-400">
              Craft Lv.{player.profile.craftLv} ({player.profile.craftXp}/100)
            </span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className="text-red-400">
              Combat Lv.{player.profile.combatLv} ({player.profile.combatXp}/100)
            </span>
          </div>

          {showControls && (
            <p className="mt-1.5 text-[11px] text-slate-400 leading-relaxed">
              Click or Right-Drag to Look · WASD Move · Space Jump · 1-8 Equip · E Shop · C
              Workbench · U Gun Skins &amp; Upgrade · M Manor &amp; Profile · B Bag · R Reload
            </p>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setShowControls((v) => !v)}
            className="px-2.5 py-2 rounded-md text-xs font-semibold bg-slate-950/90 hover:bg-slate-900 border border-slate-800 text-slate-300 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {showControls ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                Hide Help
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                Show Help
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveModal('profile')}
            className="px-3 py-2 rounded-md text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Manor Lv.{player.profile.manorLv} (M)
          </button>
          <button
            type="button"
            onClick={() => setActiveModal('upgrade')}
            className="px-3 py-2 rounded-md text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Upgrade Guns (U)
          </button>
          <button
            type="button"
            onClick={() => setActiveModal('shop')}
            className="px-3 py-2 rounded-md text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-slate-950 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Shop (E)
          </button>
          <button
            type="button"
            onClick={() => setActiveModal('bench')}
            className="px-3 py-2 rounded-md text-xs font-semibold bg-orange-600 hover:bg-orange-500 text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Workbench (C)
          </button>
          <button
            type="button"
            onClick={() => setActiveModal('bag')}
            className="px-3 py-2 rounded-md text-xs font-semibold bg-sky-600 hover:bg-sky-500 text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Bag (B)
          </button>
        </div>
      </header>

      {/* Contextual Interaction Prompt */}
      {promptText && !activeModal && (
        <div className="pointer-events-none fixed top-[58%] left-1/2 -translate-x-1/2 z-20 bg-slate-950/92 border border-amber-400/80 text-amber-200 px-4 py-2 rounded-md text-xs sm:text-sm font-semibold shadow-lg whitespace-nowrap">
          {promptText}
        </div>
      )}

      {/* Equipped Weapon HUD */}
      <div className="pointer-events-none fixed bottom-24 right-5 z-20 text-right bg-slate-950/88 border border-slate-800 rounded-lg px-3.5 py-2 shadow-lg">
        <div className="text-sm font-bold text-slate-100">
          {equippedWeapon.name}{' '}
          {equippedWeapon.enhanceLv > 0 ? `+${equippedWeapon.enhanceLv}` : ''}
        </div>
        {(equippedWeapon.mag > 0 || equippedWeapon.isMelee) && (
          <div className="text-[11px] font-mono-num text-amber-400">
            {'★'.repeat(equippedWeapon.stars)} ·{' '}
            {(EDITION_INFO[equippedWeapon.edition] || EDITION_INFO.standard).label}
          </div>
        )}
        <div className="text-xl font-bold font-mono-num text-sky-400">
          {equippedWeapon.mag
            ? `${equippedWeapon.ammo} / ${equippedStats.effectiveMag}`
            : equippedWeapon.type}
        </div>
        <div className="text-[11px] font-mono-num text-slate-400">
          Durability: {equippedWeapon.dur}%
          {equippedWeapon.mag > 0 || equippedWeapon.isMelee
            ? ` · AP ${equippedStats.attackPower}`
            : ''}
        </div>
      </div>

      {/* Bottom Hotbar Dock */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 max-w-[96vw] overflow-x-auto">
        {hotbarSlots.map((item, idx) => {
          const active = idx === player.equippedIdx;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => item && handleSelectSlot(idx)}
              className={`w-16 sm:w-20 h-16 rounded-lg border-2 px-1.5 py-1 flex flex-col items-center justify-between transition-colors shrink-0 cursor-pointer ${
                active
                  ? 'border-amber-400 bg-slate-900/95'
                  : 'border-slate-800 bg-slate-950/88 hover:border-slate-600'
              }`}
            >
              <span className="self-start text-[10px] font-mono-num text-slate-400 leading-none">
                {idx + 1}
              </span>
              <div className="h-7 w-full flex items-center justify-center">
                {item && (
                  <WeaponArtwork
                    id={item.id}
                    edition={item.edition}
                    paintHex={item.paintHex}
                    uid={`hb-${idx}`}
                  />
                )}
              </div>
              <span className="w-full truncate text-[10px] font-semibold text-slate-200 text-center">
                {item ? item.name : 'Empty'}
              </span>
            </button>
          );
        })}
      </div>

      {/* Toast Feed */}
      <div className="pointer-events-none fixed left-4 bottom-24 z-60 flex flex-col gap-1.5">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="bg-slate-950/92 border border-slate-800 text-emerald-300 px-3 py-1.5 rounded-md text-xs font-medium shadow-md"
          >
            {t.text}
          </div>
        ))}
      </div>

      {/* Modals */}
      {activeModal === 'shop' && (
        <ShopModal
          nd={player.nd}
          gb={player.gb}
          inventory={player.inventory}
          ownedWeapons={player.ownedWeapons}
          onBuyGunOrSupply={handleBuyGunOrSupply}
          onBuyResource={handleBuyResource}
          onSellResource={handleSellResource}
          onAddSandboxFunds={handleAddSandboxFunds}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'bench' && (
        <WorkbenchModal
          craftLv={player.profile.craftLv}
          craftXp={player.profile.craftXp}
          inventory={player.inventory}
          isCrafting={isCrafting}
          craftProgress={craftProgress}
          craftingLabel={craftingLabel}
          onStartCraft={handleStartCraft}
          onOpenShop={() => setActiveModal('shop')}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'upgrade' && (
        <UpgradeModal
          ownedWeapons={player.ownedWeapons}
          equippedIdx={player.equippedIdx}
          manorLv={player.profile.manorLv}
          nd={player.nd}
          gb={player.gb}
          inventory={player.inventory}
          onSelectWeapon={handleSelectSlot}
          onStarUp={handleStarUp}
          onEnhanceUp={handleEnhanceUp}
          onResearchUp={handleResearchUp}
          onUpgradeAttachment={handleUpgradeAttachment}
          onSwitchOrUnlockEdition={handleSwitchOrUnlockEdition}
          onChangePaint={handleChangePaint}
          onRerollAffix={handleRerollAffix}
          onSelectCore={handleSelectCore}
          onSelectEnergize={handleSelectEnergize}
          onApplyToAll={handleApplyToAll}
          onOpenShop={() => setActiveModal('shop')}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'profile' && (
        <ProfileModal
          profile={player.profile}
          nd={player.nd}
          gb={player.gb}
          inventory={player.inventory}
          ownedGunsCount={player.ownedWeapons.filter((w) => w.mag > 0).length}
          onRename={handleRenameProfile}
          onUpgradeManor={handleUpgradeManor}
          onTrainMasteries={handleTrainMasteries}
          onBuyMissingManorMats={handleBuyMissingManorMats}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'bag' && (
        <BackpackModal
          ownedWeapons={player.ownedWeapons}
          equippedIdx={player.equippedIdx}
          inventory={player.inventory}
          onEquipWeapon={handleSelectSlot}
          onResetSandbox={handleResetSandbox}
          onClose={() => setActiveModal(null)}
        />
      )}
    </div>
  );
}
