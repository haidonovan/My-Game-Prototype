import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Volume2, VolumeX } from 'lucide-react';
import { BackpackModal } from './components/BackpackModal';
import { HordeModal } from './components/HordeModal';
import { IslandCanvas } from './components/IslandCanvas';
import { WeaponArtwork } from './components/ItemArtwork';
import { OperationModal } from './components/OperationModal';
import { ProfileModal } from './components/ProfileModal';
import { ShopModal } from './components/ShopModal';
import { UpgradeModal } from './components/UpgradeModal';
import { WorkbenchModal } from './components/WorkbenchModal';
import {
  AFFIX_LIST,
  EDITION_INFO,
  ENERGIZE_LIST,
  GEAR_DB,
  GUNS_DB,
  MUTATION_CORES,
  OPERATION_CHAPTER,
  OPERATION_FALL_FOREST,
  RESOURCES_DB,
  ZOMBIE_STATS,
  generateHordeWave,
  getEffectiveWeaponStats,
  getItemDisplayName,
  getLoadoutBonuses,
  getManorRequirements,
} from './data/gameData';
import {
  GATHER_NODE_DEFS,
  GatherNodeKind,
  OPERATION_DIFFICULTIES,
  WILDLIFE_STATS,
  WildlifeKind,
  rollGatherDrops,
} from './data/fallForestData';
import {
  EnergizeType,
  FiringMode,
  GearItem,
  GearSlot,
  HordeHudState,
  HordeSummary,
  ModalType,
  MutationCore,
  OperationDifficulty,
  OperationHudState,
  OperationLootSummary,
  OwnedWeapon,
  PlayerState,
  RecipeItem,
  ToastMessage,
  WeaponEdition,
  ZombieKind,
} from './types/game';
import { getWeaponFullStats } from './data/weaponCatalogue';
import { soundEngine } from './utils/soundEngine';
import {
  playBuySound,
  playCraftClank,
  playCraftDone,
  playReloadSound,
} from './utils/audio';
import {
  LocalTestSaveSlot,
  createTestSaveSlot,
  deleteTestSaveSlot,
  listTestSaveSlots,
  loadActivePlayerFromLocalDb,
  saveActivePlayerToLocalDb,
} from './utils/localDb';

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
    operationsCleared: 0,
    bestHordeWave: 0,
    totalHordeKills: 0,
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
  ownedGearIds: [],
  equippedLoadout: {},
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

function normalizePlayerState(parsed: Partial<PlayerState>): PlayerState {
  if (!parsed.ownedWeapons || parsed.ownedWeapons.length === 0) return DEFAULT_STATE;
  const normalizedWeapons = parsed.ownedWeapons.map(normalizeWeapon);
  return {
    ...DEFAULT_STATE,
    ...parsed,
    profile: {
      ...DEFAULT_STATE.profile,
      ...(parsed.profile || {}),
      operationsCleared: parsed.profile?.operationsCleared ?? 0,
      bestHordeWave: parsed.profile?.bestHordeWave ?? 0,
      totalHordeKills: parsed.profile?.totalHordeKills ?? 0,
    },
    inventory: parsed.inventory || DEFAULT_STATE.inventory,
    ownedWeapons: normalizedWeapons,
    equippedIdx: Math.min(parsed.equippedIdx ?? 0, normalizedWeapons.length - 1),
    ownedGearIds: Array.isArray(parsed.ownedGearIds) ? parsed.ownedGearIds : [],
    equippedLoadout: parsed.equippedLoadout || {},
  };
}

function loadSavedState(): PlayerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PlayerState>;
    return normalizePlayerState(parsed);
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
  const [musicOn, setMusicOn] = useState(true);
  const [firingMode, setFiringMode] = useState<FiringMode>('auto');
  const [reloadProgress, setReloadProgress] = useState<number | null>(null);
  const [isAds, setIsAds] = useState(false);

  const [isCrafting, setIsCrafting] = useState(false);
  const [craftProgress, setCraftProgress] = useState(0);
  const [craftingLabel, setCraftingLabel] = useState('');

  const gearBonuses = getLoadoutBonuses(
    player.equippedLoadout,
    player.gearEnhances,
    player.gearDurability,
  );
  const gearDmgMult = 1 + gearBonuses.dmgBonusPct / 100;
  const maxHp = 100 + player.profile.manorLv * 35 + player.profile.gatherLv * 5 + gearBonuses.hpBonus;
  const coreMaxHp = 400 + player.profile.manorLv * 80;

  const [operationStage, setOperationStage] = useState<number | null>(null);
  const [operationChapterId, setOperationChapterId] = useState<string>('fall_forest_adventure');
  const [operationDifficulty, setOperationDifficulty] = useState<OperationDifficulty>('normal');
  const [chestsOpenedIds, setChestsOpenedIds] = useState<string[]>([]);
  const [forestGatheredCount, setForestGatheredCount] = useState<number>(0);
  const [extractReady, setExtractReady] = useState<boolean>(false);
  const [operationHud, setOperationHud] = useState<OperationHudState | null>(null);
  const [playerHp, setPlayerHp] = useState<number>(maxHp);
  const [operationSummary, setOperationSummary] = useState<OperationLootSummary | null>(null);

  const [hordeWave, setHordeWave] = useState<number | null>(null);
  const [hordeCountdown, setHordeCountdown] = useState<number | null>(null);
  const [hordeHud, setHordeHud] = useState<HordeHudState | null>(null);
  const [coreHp, setCoreHp] = useState<number>(coreMaxHp);
  const [hordeSummary, setHordeSummary] = useState<HordeSummary | null>(null);
  const [testSlots, setTestSlots] = useState<LocalTestSaveSlot[]>([]);

  const toastIdRef = useRef(1);
  const playerRef = useRef(player);
  playerRef.current = player;
  const gearBonusesRef = useRef(gearBonuses);
  gearBonusesRef.current = gearBonuses;
  const maxHpRef = useRef(maxHp);
  maxHpRef.current = maxHp;
  const coreMaxHpRef = useRef(coreMaxHp);
  coreMaxHpRef.current = coreMaxHp;
  const operationStageRef = useRef(operationStage);
  operationStageRef.current = operationStage;
  const hordeWaveRef = useRef(hordeWave);
  hordeWaveRef.current = hordeWave;
  const nextHordeWaveRef = useRef(1);
  const stageTimerRef = useRef<number | null>(null);
  const hordeCountdownTimerRef = useRef<number | null>(null);
  const dbReadyRef = useRef(false);

  const runLootRef = useRef<OperationLootSummary>({
    ndEarned: 0,
    gbEarned: 0,
    ammoEarned: 0,
    kills: 0,
    items: {},
    victory: false,
  });

  const hordeRunRef = useRef<{
    wavesCleared: number;
    highestWaveReached: number;
    kills: number;
    ndEarned: number;
    gbEarned: number;
    ammoEarned: number;
    items: Record<string, number>;
  }>({
    wavesCleared: 0,
    highestWaveReached: 1,
    kills: 0,
    ndEarned: 0,
    gbEarned: 0,
    ammoEarned: 0,
    items: {},
  });

  useEffect(() => {
    const inCombat = operationStage !== null || hordeWave !== null || hordeCountdown !== null;
    if (!inCombat) {
      setPlayerHp(maxHp);
      setCoreHp(coreMaxHp);
    } else {
      setPlayerHp((prev) => Math.min(maxHp, prev));
      setCoreHp((prev) => Math.min(coreMaxHp, prev));
    }
  }, [maxHp, coreMaxHp, operationStage, hordeWave, hordeCountdown]);

  useEffect(() => {
    return () => {
      if (stageTimerRef.current !== null) {
        window.clearTimeout(stageTimerRef.current);
      }
      if (hordeCountdownTimerRef.current !== null) {
        window.clearInterval(hordeCountdownTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const inCombat = operationStage !== null || hordeWave !== null;
    if (!inCombat || gearBonuses.droneHealPerTick <= 0) return;
    const timer = window.setInterval(() => {
      setPlayerHp((prev) => {
        if (prev <= 0 || prev >= maxHpRef.current) return prev;
        return Math.min(maxHpRef.current, prev + gearBonuses.droneHealPerTick);
      });
    }, 4000);
    return () => window.clearInterval(timer);
  }, [operationStage, hordeWave, gearBonuses.droneHealPerTick]);

  useEffect(() => {
    let active = true;
    const hadLocalStorage = Boolean(localStorage.getItem(STORAGE_KEY));
    Promise.all([listTestSaveSlots(), loadActivePlayerFromLocalDb()]).then(
      ([slots, dbPlayer]) => {
        if (!active) return;
        setTestSlots(slots);
        if (!hadLocalStorage && dbPlayer && dbPlayer.ownedWeapons?.length) {
          setPlayer(normalizePlayerState(dbPlayer));
        }
        dbReadyRef.current = true;
      },
    );
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(player));
    } catch {
      // Ignore storage quota errors
    }
    if (!dbReadyRef.current) return;
    const t = window.setTimeout(() => {
      saveActivePlayerToLocalDb(player);
    }, 450);
    return () => window.clearTimeout(t);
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

  const handleGatherNode = useCallback(
    (kind: GatherNodeKind, depleted: boolean) => {
      const def = GATHER_NODE_DEFS[kind];
      const currLv = playerRef.current.profile.gatherLv;
      if (currLv < def.reqGatherLv) {
        addToast(`Requires Gather Mastery Lv.${def.reqGatherLv} for ${def.name}`);
        return;
      }
      const { items, xp } = rollGatherDrops(kind, currLv, depleted);
      let leveled = 0;
      let totalQty = 0;
      setPlayer((prev) => {
        const nextInv = { ...prev.inventory };
        items.forEach((it) => {
          nextInv[it.id] = (nextInv[it.id] || 0) + it.qty;
          totalQty += it.qty;
        });
        const gRes = applyMasteryXp(prev.profile.gatherLv, prev.profile.gatherXp, xp);
        if (gRes.leveledUp) leveled = gRes.lv;
        return {
          ...prev,
          inventory: nextInv,
          profile: {
            ...prev.profile,
            gatherLv: gRes.lv,
            gatherXp: gRes.xp,
            totalGathered: prev.profile.totalGathered + totalQty,
          },
        };
      });
      setForestGatheredCount((c) => c + 1);
      const summary = items.map((it) => `+${it.qty} ${getItemDisplayName(it.id)}`).join(', ');
      addToast(`${summary} · +${xp} Gather EXP`);
      if (depleted) addToast(`${def.name} depleted (respawning in ${Math.round(def.respawnMs / 1000)}s)`);
      if (leveled > 0) addToast(`Gather Mastery leveled up to Lv.${leveled}`);
    },
    [addToast],
  );

  const handleWildlifeKilled = useCallback(
    (kind: WildlifeKind) => {
      const def = WILDLIFE_STATS[kind];
      let leveled = 0;
      setPlayer((prev) => {
        const cRes = applyMasteryXp(prev.profile.combatLv, prev.profile.combatXp, def.xp);
        if (cRes.leveledUp) leveled = cRes.lv;
        return {
          ...prev,
          profile: {
            ...prev.profile,
            combatLv: cRes.lv,
            combatXp: cRes.xp,
          },
        };
      });
      addToast(`Hunted ${def.name} · +${def.xp} Combat EXP (Loot crate dropped!)`);
      if (leveled > 0) addToast(`Combat Mastery leveled up to Lv.${leveled}`);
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

  // --- STORY AREA OPERATION HANDLERS ---
  const handleStartOperation = useCallback((chapterId?: string) => {
    if (hordeWaveRef.current !== null || hordeCountdownTimerRef.current !== null) {
      addToast('Finish or retreat from Horde Defense before deploying on an Area Operation');
      return;
    }
    const chId = chapterId || operationChapterId;
    if (chapterId) setOperationChapterId(chapterId);

    if (stageTimerRef.current !== null) {
      window.clearTimeout(stageTimerRef.current);
      stageTimerRef.current = null;
    }
    runLootRef.current = {
      ndEarned: 0,
      gbEarned: 0,
      ammoEarned: 0,
      kills: 0,
      items: {},
      victory: false,
    };
    setOperationSummary(null);
    setExtractReady(false);
    setPlayerHp(maxHpRef.current);
    setOperationStage(1);
    setActiveModal(null);
    playCraftDone();
    const ch = chId === 'fall_forest_adventure' ? OPERATION_FALL_FOREST : OPERATION_CHAPTER;
    addToast(`Deployed: ${ch.title} — Stage 1!`);
  }, [addToast, operationChapterId]);

  const handleAbortOperation = useCallback(() => {
    if (stageTimerRef.current !== null) {
      window.clearTimeout(stageTimerRef.current);
      stageTimerRef.current = null;
    }
    setOperationStage(null);
    setExtractReady(false);
    setOperationHud(null);
    setPlayerHp(maxHpRef.current);
    setOperationSummary({
      ...runLootRef.current,
      items: { ...runLootRef.current.items },
      victory: false,
    });
    addToast('Evacuated to Camp — field loot secured!');
  }, [addToast]);

  const handleExtractOperation = useCallback(() => {
    if (!extractReady) return;
    const rewardMult = OPERATION_DIFFICULTIES[operationDifficulty].rewardMult;
    const bonusNd = Math.round(800 * rewardMult);
    const bonusGb = Math.round(650 * rewardMult);
    const bonusItems = [
      { id: 'formula_shard', qty: 4 },
      { id: 'titanium_alloy', qty: 2 },
    ];
    runLootRef.current.ndEarned += bonusNd;
    runLootRef.current.gbEarned += bonusGb;
    bonusItems.forEach((b) => {
      runLootRef.current.items[b.id] = (runLootRef.current.items[b.id] || 0) + b.qty;
    });
    setPlayer((prev) => {
      const nextInv = { ...prev.inventory };
      bonusItems.forEach((b) => {
        nextInv[b.id] = (nextInv[b.id] || 0) + b.qty;
      });
      return {
        ...prev,
        nd: prev.nd + bonusNd,
        gb: prev.gb + bonusGb,
        inventory: nextInv,
        profile: {
          ...prev.profile,
          operationsCleared: (prev.profile.operationsCleared || 0) + 1,
        },
      };
    });
    setExtractReady(false);
    setOperationStage(null);
    setOperationHud(null);
    setPlayerHp(maxHpRef.current);
    setOperationSummary({
      ...runLootRef.current,
      items: { ...runLootRef.current.items },
      victory: true,
    });
    setActiveModal('operation');
    playCraftDone();
    addToast(`Helicopter Extracted! Bonus: +${bonusNd} ND, +${bonusGb} GB, +4 Formula Shards, +2 Titanium Alloy!`);
  }, [addToast, extractReady]);

  const handleHitZombie = useCallback(
    (damage: number, isCrit: boolean, isHeadshot: boolean) => {
      const xpGain = isHeadshot ? 20 : isCrit ? 15 : 10;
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
            totalDamageDealt: prev.profile.totalDamageDealt + damage,
          },
        };
      });
      const tag = isHeadshot ? 'HEADSHOT' : isCrit ? 'CRIT' : 'HIT';
      addToast(`${tag} ${damage} DMG`);
      if (leveled > 0) addToast(`Combat Mastery leveled up to Lv.${leveled}`);
    },
    [addToast],
  );

  const handleZombieKilled = useCallback(
    (kind: ZombieKind) => {
      const stats = ZOMBIE_STATS[kind];
      const inHorde = hordeWaveRef.current !== null || hordeCountdownTimerRef.current !== null;
      if (inHorde) {
        hordeRunRef.current.kills += 1;
      } else {
        runLootRef.current.kills += 1;
      }
      let leveled = 0;
      setPlayer((prev) => {
        const cRes = applyMasteryXp(prev.profile.combatLv, prev.profile.combatXp, stats.xp);
        if (cRes.leveledUp) leveled = cRes.lv;
        return {
          ...prev,
          profile: {
            ...prev.profile,
            combatLv: cRes.lv,
            combatXp: cRes.xp,
            totalHordeKills: inHorde
              ? (prev.profile.totalHordeKills || 0) + 1
              : prev.profile.totalHordeKills || 0,
          },
        };
      });
      addToast(`Eliminated ${stats.name} · +${stats.xp} Combat EXP (Crate dropped!)`);
      if (leveled > 0) addToast(`Combat Mastery leveled up to Lv.${leveled}`);
    },
    [addToast],
  );

  const handlePickupCrate = useCallback(
    (drop: { nd: number; gb: number; ammo: number; itemId: string; qty: number }) => {
      const bagMult = 1 + gearBonusesRef.current.backpackBonus / 100;
      const bonusNd = Math.round(drop.nd * bagMult);
      const bonusGb = Math.round(drop.gb * bagMult);

      if (hordeWaveRef.current !== null || hordeCountdownTimerRef.current !== null) {
        hordeRunRef.current.ndEarned += bonusNd;
        hordeRunRef.current.gbEarned += bonusGb;
        hordeRunRef.current.ammoEarned += drop.ammo;
        hordeRunRef.current.items[drop.itemId] =
          (hordeRunRef.current.items[drop.itemId] || 0) + drop.qty;
      } else {
        runLootRef.current.ndEarned += bonusNd;
        runLootRef.current.gbEarned += bonusGb;
        runLootRef.current.ammoEarned += drop.ammo;
        runLootRef.current.items[drop.itemId] =
          (runLootRef.current.items[drop.itemId] || 0) + drop.qty;
      }

      setPlayer((prev) => ({
        ...prev,
        nd: prev.nd + bonusNd,
        gb: prev.gb + bonusGb,
        reserveAmmo: prev.reserveAmmo + drop.ammo,
        inventory: {
          ...prev.inventory,
          [drop.itemId]: (prev.inventory[drop.itemId] || 0) + drop.qty,
        },
      }));
      playBuySound();
      addToast(
        `Supply Crate: +${drop.qty} ${getItemDisplayName(drop.itemId)}, +${bonusNd} ND, +${bonusGb} GB, +${drop.ammo} Ammo`,
      );
    },
    [addToast],
  );

  const handleStageCleared = useCallback(
    (clearedStage: number) => {
      const activeCh = operationChapterId === 'fall_forest_adventure' ? OPERATION_FALL_FOREST : OPERATION_CHAPTER;
      const stDef = activeCh.stages.find((s) => s.stage === clearedStage);
      if (!stDef) return;

      const rewardMult = OPERATION_DIFFICULTIES[operationDifficulty].rewardMult;
      const stageNd = Math.round(stDef.clearNd * rewardMult);
      const stageGb = Math.round(stDef.clearGb * rewardMult);

      runLootRef.current.ndEarned += stageNd;
      runLootRef.current.gbEarned += stageGb;
      stDef.clearDrops.forEach((d) => {
        runLootRef.current.items[d.id] = (runLootRef.current.items[d.id] || 0) + d.qty;
      });

      const isFinal = clearedStage >= activeCh.stages.length;

      setPlayer((prev) => {
        const nextInv = { ...prev.inventory };
        stDef.clearDrops.forEach((d) => {
          nextInv[d.id] = (nextInv[d.id] || 0) + d.qty;
        });
        const cRes = applyMasteryXp(
          prev.profile.combatLv,
          prev.profile.combatXp,
          isFinal ? 100 : 45,
        );
        return {
          ...prev,
          nd: prev.nd + stageNd,
          gb: prev.gb + stageGb,
          inventory: nextInv,
          profile: {
            ...prev.profile,
            combatLv: cRes.lv,
            combatXp: cRes.xp,
            operationsCleared: isFinal
              ? (prev.profile.operationsCleared || 0) + 1
              : prev.profile.operationsCleared || 0,
          },
        };
      });

      playCraftDone();

      if (isFinal) {
        if (operationChapterId === 'fall_forest_adventure') {
          setOperationStage(null);
          setOperationHud(null);
          setExtractReady(true);
          setPlayerHp(maxHpRef.current);
          addToast('Alpha Bear defeated! Run to the green Helicopter Extraction Beacon on the Helipad [E]!');
        } else {
          setOperationStage(null);
          setOperationHud(null);
          setPlayerHp(maxHpRef.current);
          setOperationSummary({
            ...runLootRef.current,
            items: { ...runLootRef.current.items },
            victory: true,
          });
          setActiveModal('operation');
          addToast('Operation Cleared! Rewards unlocked!');
        }
      } else {
        const nextStage = clearedStage + 1;
        setPlayerHp((hp) => Math.min(maxHpRef.current, hp + Math.round(maxHpRef.current * 0.25)));
        addToast(
          `Stage ${clearedStage} Cleared (+${stageNd} ND, +${stageGb} GB)! Advancing to Stage ${nextStage}...`,
        );
        if (stageTimerRef.current !== null) window.clearTimeout(stageTimerRef.current);
        stageTimerRef.current = window.setTimeout(() => {
          stageTimerRef.current = null;
          setOperationStage(nextStage);
          const nextDef = activeCh.stages.find((s) => s.stage === nextStage);
          if (nextDef) addToast(nextDef.title);
        }, 1200);
      }
    },
    [addToast, operationChapterId, operationDifficulty],
  );

  // --- HORDE OUTPOST DEFENSE HANDLERS ---
  const clearHordeCountdownTimer = useCallback(() => {
    if (hordeCountdownTimerRef.current !== null) {
      window.clearInterval(hordeCountdownTimerRef.current);
      hordeCountdownTimerRef.current = null;
    }
  }, []);

  const endHordeRun = useCallback(
    (reason: 'retreated' | 'core_destroyed' | 'player_down') => {
      clearHordeCountdownTimer();
      setHordeWave(null);
      setHordeCountdown(null);
      setHordeHud(null);
      setCoreHp(coreMaxHpRef.current);
      setPlayerHp(maxHpRef.current);
      setPlayer((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          bestHordeWave: Math.max(
            prev.profile.bestHordeWave || 0,
            hordeRunRef.current.wavesCleared,
          ),
        },
      }));
      setHordeSummary({
        ...hordeRunRef.current,
        items: { ...hordeRunRef.current.items },
        reason,
      });
      setActiveModal('horde');
    },
    [clearHordeCountdownTimer],
  );

  const handleStartHorde = useCallback(() => {
    if (operationStageRef.current !== null) {
      addToast('Finish or evacuate Story Operation before starting Horde Defense');
      return;
    }
    clearHordeCountdownTimer();
    hordeRunRef.current = {
      wavesCleared: 0,
      highestWaveReached: 1,
      kills: 0,
      ndEarned: 0,
      gbEarned: 0,
      ammoEarned: 0,
      items: {},
    };
    nextHordeWaveRef.current = 1;
    setHordeSummary(null);
    setHordeCountdown(null);
    setCoreHp(coreMaxHpRef.current);
    setPlayerHp(maxHpRef.current);
    setHordeWave(1);
    setActiveModal(null);
    playCraftDone();
    addToast('Horde Defense initiated! Protect the Outpost Core — Wave 1 incoming!');
  }, [addToast, clearHordeCountdownTimer]);

  const handleAbortHorde = useCallback(() => {
    endHordeRun('retreated');
    addToast('Retreated from Horde Siege — earned rewards kept!');
  }, [addToast, endHordeRun]);

  const handleLaunchNextWaveNow = useCallback(() => {
    clearHordeCountdownTimer();
    const nextWave = nextHordeWaveRef.current;
    hordeRunRef.current.highestWaveReached = Math.max(
      hordeRunRef.current.highestWaveReached,
      nextWave,
    );
    setHordeCountdown(null);
    setHordeWave(nextWave);
    playCraftDone();
    addToast(`${generateHordeWave(nextWave).title} incoming!`);
  }, [addToast, clearHordeCountdownTimer]);

  const handleHordeWaveCleared = useCallback(
    (clearedWave: number) => {
      const waveDef = generateHordeWave(clearedWave);
      hordeRunRef.current.wavesCleared = Math.max(
        hordeRunRef.current.wavesCleared,
        clearedWave,
      );
      hordeRunRef.current.ndEarned += waveDef.clearNd;
      hordeRunRef.current.gbEarned += waveDef.clearGb;
      waveDef.clearDrops.forEach((d) => {
        hordeRunRef.current.items[d.id] = (hordeRunRef.current.items[d.id] || 0) + d.qty;
      });

      const xpGain = 40 + clearedWave * 8;
      let leveled = 0;

      setPlayer((prev) => {
        const nextInv = { ...prev.inventory };
        waveDef.clearDrops.forEach((d) => {
          nextInv[d.id] = (nextInv[d.id] || 0) + d.qty;
        });
        const cRes = applyMasteryXp(prev.profile.combatLv, prev.profile.combatXp, xpGain);
        if (cRes.leveledUp) leveled = cRes.lv;
        return {
          ...prev,
          nd: prev.nd + waveDef.clearNd,
          gb: prev.gb + waveDef.clearGb,
          inventory: nextInv,
          profile: {
            ...prev.profile,
            combatLv: cRes.lv,
            combatXp: cRes.xp,
            bestHordeWave: Math.max(prev.profile.bestHordeWave || 0, clearedWave),
          },
        };
      });

      setCoreHp((hp) => Math.min(coreMaxHpRef.current, hp + Math.round(coreMaxHpRef.current * 0.1)));
      setPlayerHp((hp) => Math.min(maxHpRef.current, hp + Math.round(maxHpRef.current * 0.25)));
      playCraftDone();

      const nextWave = clearedWave + 1;
      nextHordeWaveRef.current = nextWave;
      setHordeWave(null);
      setHordeHud(null);
      setHordeCountdown(5);

      addToast(
        `Wave ${clearedWave} Cleared! +${waveDef.clearNd} ND, +${waveDef.clearGb} GB · Wave ${nextWave} in 5s`,
      );
      if (leveled > 0) addToast(`Combat Mastery leveled up to Lv.${leveled}`);

      clearHordeCountdownTimer();
      let secs = 5;
      hordeCountdownTimerRef.current = window.setInterval(() => {
        secs -= 1;
        if (secs <= 0) {
          clearHordeCountdownTimer();
          setHordeCountdown(null);
          hordeRunRef.current.highestWaveReached = Math.max(
            hordeRunRef.current.highestWaveReached,
            nextWave,
          );
          setHordeWave(nextWave);
          addToast(`${generateHordeWave(nextWave).title} incoming!`);
        } else {
          setHordeCountdown(secs);
        }
      }, 1000);
    },
    [addToast, clearHordeCountdownTimer],
  );

  const handleCoreDamaged = useCallback(
    (dmg: number) => {
      setCoreHp((prev) => {
        const next = prev - dmg;
        if (next <= 0) {
          window.setTimeout(() => {
            endHordeRun('core_destroyed');
            addToast('Outpost Core breached! Siege ended — wave rewards saved.');
          }, 0);
          return 0;
        }
        return next;
      });
    },
    [addToast, endHordeRun],
  );

  const handleRepairCore = useCallback(() => {
    const cap = coreMaxHpRef.current;
    const curr = playerRef.current;
    setCoreHp((prevHp) => {
      if (prevHp >= cap) {
        addToast('Outpost Core is already at 100% integrity!');
        return prevHp;
      }
      if ((curr.inventory.wood || 0) >= 2 && (curr.inventory.iron_ore || 0) >= 1) {
        setPlayer((p) => {
          const nextInv = { ...p.inventory };
          nextInv.wood -= 2;
          if (nextInv.wood <= 0) delete nextInv.wood;
          nextInv.iron_ore -= 1;
          if (nextInv.iron_ore <= 0) delete nextInv.iron_ore;
          return { ...p, inventory: nextInv };
        });
        playCraftClank();
        addToast('Reinforced Outpost Core (+150 HP · used 2 Wood, 1 Iron Ore)');
        return Math.min(cap, prevHp + 150);
      }
      if (curr.nd >= 150) {
        setPlayer((p) => ({ ...p, nd: p.nd - 150 }));
        playBuySound();
        addToast('Emergency Core Nano-Weld (+120 HP · -150 ND)');
        return Math.min(cap, prevHp + 120);
      }
      playCraftClank();
      addToast('Emergency Field Patch on Outpost Core (+65 HP)');
      return Math.min(cap, prevHp + 65);
    });
  }, [addToast]);

  const handlePlayerDamaged = useCallback(
    (dmg: number) => {
      const mitigatedDmg = Math.max(
        1,
        Math.round(dmg * (1 - gearBonusesRef.current.armorDef / 100)),
      );
      const armorId = playerRef.current.equippedLoadout?.armorId;
      if (armorId) {
        const wear = Math.max(0.4, 0.8 - playerRef.current.profile.craftLv * 0.04);
        setPlayer((prev) => {
          const prevDur = prev.gearDurability?.[armorId] ?? 100;
          if (prevDur <= 0) return prev;
          return {
            ...prev,
            gearDurability: {
              ...(prev.gearDurability || {}),
              [armorId]: Math.max(0, Number((prevDur - wear).toFixed(1))),
            },
          };
        });
      }
      setPlayerHp((prev) => {
        const next = prev - mitigatedDmg;
        if (next <= 0) {
          if (hordeWaveRef.current !== null) {
            window.setTimeout(() => {
              endHordeRun('player_down');
              addToast('Overwhelmed by the Horde! Earned rewards saved.');
            }, 0);
            return 0;
          }
          if (stageTimerRef.current !== null) {
            window.clearTimeout(stageTimerRef.current);
            stageTimerRef.current = null;
          }
          window.setTimeout(() => {
            setOperationStage(null);
            setOperationHud(null);
            setPlayerHp(maxHpRef.current);
            setOperationSummary({
              ...runLootRef.current,
              items: { ...runLootRef.current.items },
              victory: false,
            });
            setActiveModal('operation');
            addToast('Knocked down! Evacuated to Camp — field loot kept.');
          }, 0);
          return 0;
        }
        return next;
      });
    },
    [addToast, endHordeRun],
  );

  const handleHealPlayer = useCallback(() => {
    const curr = playerRef.current;
    const cap = maxHpRef.current;
    setPlayerHp((prevHp) => {
      if (prevHp >= cap) {
        addToast('HP is already full!');
        return prevHp;
      }
      if ((curr.inventory.med_serum || 0) >= 1) {
        setPlayer((p) => {
          const nextInv = { ...p.inventory };
          nextInv.med_serum -= 1;
          if (nextInv.med_serum <= 0) delete nextInv.med_serum;
          return { ...p, inventory: nextInv };
        });
        playBuySound();
        addToast('Used Healing Serum (+80 HP)');
        return Math.min(cap, prevHp + 80);
      }
      if ((curr.inventory.berries || 0) >= 2) {
        setPlayer((p) => {
          const nextInv = { ...p.inventory };
          nextInv.berries -= 2;
          if (nextInv.berries <= 0) delete nextInv.berries;
          return { ...p, inventory: nextInv };
        });
        playBuySound();
        addToast('Used 2x Berries (+50 HP)');
        return Math.min(cap, prevHp + 50);
      }
      playBuySound();
      addToast('Applied Emergency Camp Bandage (+45 HP)');
      return Math.min(cap, prevHp + 45);
    });
  }, [addToast]);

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
    const durMax = getWeaponFullStats(w).durabilityMax || 120;
    const baseWear = Math.max(0.18, 0.52 - curr.profile.craftLv * 0.015);
    const durWear = +(baseWear * (120 / durMax)).toFixed(2);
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

  const handleEquipGear = useCallback(
    (gear: GearItem) => {
      setPlayer((prev) => {
        const prevLoadout = prev.equippedLoadout || {};
        const nextLoadout = { ...prevLoadout };
        if (gear.slot === 'armor') nextLoadout.armorId = gear.id;
        else if (gear.slot === 'drone') nextLoadout.droneId = gear.id;
        else if (gear.slot === 'pendant') nextLoadout.pendantId = gear.id;
        else nextLoadout.bagId = gear.id;
        return {
          ...prev,
          ownedGearIds: (prev.ownedGearIds || []).includes(gear.id)
            ? prev.ownedGearIds
            : [...(prev.ownedGearIds || []), gear.id],
          equippedLoadout: nextLoadout,
        };
      });
      playBuySound();
      addToast(`Equipped ${gear.name}`);
    },
    [addToast],
  );

  const handleEnhanceGear = useCallback(
    (gear: GearItem) => {
      const curr = playerRef.current;
      const enh = curr.gearEnhances?.[gear.id] || 0;
      if (enh >= 10) {
        addToast(`${gear.name} is already at max enhancement (+10)!`);
        return;
      }
      const matId = gear.slot === 'armor' ? 'armor_material' : 'mech_material';
      const ndCost = (enh + 1) * 180;
      if ((curr.inventory[matId] || 0) < 1) {
        addToast(`Need 1 ${getItemDisplayName(matId)} to enhance ${gear.name}`);
        return;
      }
      if (curr.nd < ndCost) {
        addToast(`Need ${ndCost.toLocaleString()} ND to enhance ${gear.name}`);
        return;
      }
      let leveled = 0;
      setPlayer((prev) => {
        const cRes = applyMasteryXp(prev.profile.craftLv, prev.profile.craftXp, 20);
        if (cRes.leveledUp) leveled = cRes.lv;
        return {
          ...prev,
          nd: prev.nd - ndCost,
          inventory: {
            ...prev.inventory,
            [matId]: Math.max(0, (prev.inventory[matId] || 0) - 1),
          },
          gearEnhances: {
            ...(prev.gearEnhances || {}),
            [gear.id]: enh + 1,
          },
          profile: {
            ...prev.profile,
            craftLv: cRes.lv,
            craftXp: cRes.xp,
          },
        };
      });
      playCraftDone();
      addToast(`Enhanced ${gear.name} to +${enh + 1}! (+20 Craft EXP)`);
      if (leveled > 0) addToast(`Craft Mastery leveled up to Lv.${leveled}`);
    },
    [addToast],
  );

  const handleRepairGear = useCallback(
    (gear: GearItem) => {
      const curr = playerRef.current;
      const dur = curr.gearDurability?.[gear.id] ?? 100;
      if (dur >= 100) {
        addToast(`${gear.name} is already at 100% durability`);
        return;
      }
      if ((curr.inventory.armor_material || 0) >= 1) {
        setPlayer((prev) => ({
          ...prev,
          inventory: {
            ...prev.inventory,
            armor_material: Math.max(0, (prev.inventory.armor_material || 0) - 1),
          },
          gearDurability: {
            ...(prev.gearDurability || {}),
            [gear.id]: 100,
          },
        }));
        playCraftDone();
        addToast(`Repaired ${gear.name} to 100% (-1 Armor Material)`);
        return;
      }
      if (curr.nd >= 200) {
        setPlayer((prev) => ({
          ...prev,
          nd: prev.nd - 200,
          gearDurability: {
            ...(prev.gearDurability || {}),
            [gear.id]: 100,
          },
        }));
        playCraftDone();
        addToast(`Repaired ${gear.name} to 100% (-200 ND)`);
        return;
      }
      addToast('Need 1 Armor Material or 200 ND to repair armor');
    },
    [addToast],
  );

  const handleChestOpened = useCallback(
    (chestId: string) => {
      setChestsOpenedIds((prev) => {
        if (prev.includes(chestId)) return prev;
        const next = [...prev, chestId];
        if (next.length === 4) {
          setPlayer((p) => ({
            ...p,
            nd: p.nd + 1000,
            gb: p.gb + 800,
            inventory: {
              ...p.inventory,
              formula_shard: (p.inventory.formula_shard || 0) + 6,
            },
          }));
          playCraftDone();
          addToast('All 4 Fall Forest Chests Found! Explorer Bonus: +1000 ND, +800 GB, +6 Formula Shards!');
        }
        return next;
      });
    },
    [addToast],
  );

  const handleUnequipGearSlot = useCallback(
    (slot: GearSlot) => {
      setPlayer((prev) => {
        const nextLoadout = { ...(prev.equippedLoadout || {}) };
        if (slot === 'armor') delete nextLoadout.armorId;
        else if (slot === 'drone') delete nextLoadout.droneId;
        else if (slot === 'pendant') delete nextLoadout.pendantId;
        else delete nextLoadout.bagId;
        return { ...prev, equippedLoadout: nextLoadout };
      });
      addToast('Gear unequipped');
    },
    [addToast],
  );

  const handleBuyGear = (id: string) => {
    const gear = GEAR_DB.find((g) => g.id === id);
    if (!gear) return;
    if ((player.ownedGearIds || []).includes(gear.id)) {
      handleEquipGear(gear);
      return;
    }
    if (gear.currency === 'ND' && player.nd < gear.price) {
      addToast('Not enough New Dollars');
      return;
    }
    if (gear.currency === 'GB' && player.gb < gear.price) {
      addToast('Not enough Gold Bars');
      return;
    }
    setPlayer((prev) => {
      const nextLoadout = { ...(prev.equippedLoadout || {}) };
      if (gear.slot === 'armor') nextLoadout.armorId = gear.id;
      else if (gear.slot === 'drone') nextLoadout.droneId = gear.id;
      else if (gear.slot === 'pendant') nextLoadout.pendantId = gear.id;
      else nextLoadout.bagId = gear.id;
      return {
        ...prev,
        nd: gear.currency === 'ND' ? prev.nd - gear.price : prev.nd,
        gb: gear.currency === 'GB' ? prev.gb - gear.price : prev.gb,
        ownedGearIds: [...(prev.ownedGearIds || []), gear.id],
        equippedLoadout: nextLoadout,
      };
    });
    playBuySound();
    addToast(`Purchased & equipped ${gear.name}`);
  };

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
        range: getWeaponFullStats(item.id).range,
        recoil: getWeaponFullStats(item.id).recoil,
        reloadTime: getWeaponFullStats(item.id).reloadTime,
        durabilityMax: getWeaponFullStats(item.id).durabilityMax,
        ammoType: getWeaponFullStats(item.id).ammoType,
        firingMode: getWeaponFullStats(item.id).defaultMode,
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
          let nextOwnedGearIds = [...(prev.ownedGearIds || [])];
          const nextEquippedLoadout = { ...(prev.equippedLoadout || {}) };

          if (recipe.outType === 'resource') {
            nextInv[recipe.id] =
              (nextInv[recipe.id] || 0) + (recipe.outQty || 1) * mult;
          } else if (recipe.outType === 'ammo') {
            nextReserveAmmo += (recipe.outQty || 60) * mult;
          } else if (recipe.outType === 'repair') {
            nextWeapons = nextWeapons.map((w, idx) =>
              idx === prev.equippedIdx ? { ...w, dur: 100 } : w,
            );
          } else if (recipe.outType === 'gear') {
            const gearData = GEAR_DB.find((g) => g.id === recipe.id);
            if (gearData) {
              if (!nextOwnedGearIds.includes(gearData.id)) {
                nextOwnedGearIds = [...nextOwnedGearIds, gearData.id];
              }
              if (gearData.slot === 'armor') nextEquippedLoadout.armorId = gearData.id;
              else if (gearData.slot === 'drone') nextEquippedLoadout.droneId = gearData.id;
              else if (gearData.slot === 'pendant') nextEquippedLoadout.pendantId = gearData.id;
              else nextEquippedLoadout.bagId = gearData.id;
            }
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
                  range: getWeaponFullStats(gunData.id).range,
                  recoil: getWeaponFullStats(gunData.id).recoil,
                  reloadTime: getWeaponFullStats(gunData.id).reloadTime,
                  durabilityMax: getWeaponFullStats(gunData.id).durabilityMax,
                  ammoType: getWeaponFullStats(gunData.id).ammoType,
                  firingMode: getWeaponFullStats(gunData.id).defaultMode,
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
            ownedGearIds: nextOwnedGearIds,
            equippedLoadout: nextEquippedLoadout,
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

  const handleSaveTestSlot = async (label: string) => {
    await createTestSaveSlot(label, playerRef.current);
    const updated = await listTestSaveSlots();
    setTestSlots(updated);
    playCraftDone();
    addToast(`Saved "${label.trim() || 'Test Snapshot'}" to local database`);
  };

  const handleLoadTestSlot = (slot: LocalTestSaveSlot) => {
    if (stageTimerRef.current !== null) {
      window.clearTimeout(stageTimerRef.current);
      stageTimerRef.current = null;
    }
    clearHordeCountdownTimer();
    setOperationStage(null);
    setOperationHud(null);
    setHordeWave(null);
    setHordeCountdown(null);
    setHordeHud(null);
    const hydrated = normalizePlayerState(slot.data);
    setPlayer(hydrated);
    const loadedMaxHp =
      100 +
      hydrated.profile.manorLv * 35 +
      hydrated.profile.gatherLv * 5 +
      getLoadoutBonuses(
        hydrated.equippedLoadout,
        hydrated.gearEnhances,
        hydrated.gearDurability,
      ).hpBonus;
    const loadedCoreHp = 400 + hydrated.profile.manorLv * 80;
    setPlayerHp(loadedMaxHp);
    setCoreHp(loadedCoreHp);
    playBuySound();
    addToast(`Loaded local snapshot "${slot.label}"`);
  };

  const handleDeleteTestSlot = async (id: string) => {
    await deleteTestSaveSlot(id);
    const updated = await listTestSaveSlots();
    setTestSlots(updated);
    addToast('Deleted local snapshot');
  };

  const handleGrantTestPack = () => {
    setPlayer((prev) => ({
      ...prev,
      nd: prev.nd + 25000,
      gb: prev.gb + 25000,
      reserveAmmo: prev.reserveAmmo + 500,
      inventory: {
        ...prev.inventory,
        med_serum: (prev.inventory.med_serum || 0) + 10,
        formula_shard: (prev.inventory.formula_shard || 0) + 10,
        mech_material: (prev.inventory.mech_material || 0) + 10,
        manor_blueprint: (prev.inventory.manor_blueprint || 0) + 8,
        pig_iron: (prev.inventory.pig_iron || 0) + 20,
        wood: (prev.inventory.wood || 0) + 30,
        stone: (prev.inventory.stone || 0) + 30,
        ballistic_lining: (prev.inventory.ballistic_lining || 0) + 8,
        drone_chip: (prev.inventory.drone_chip || 0) + 6,
        drone_rotor: (prev.inventory.drone_rotor || 0) + 8,
        pendant_relic: (prev.inventory.pendant_relic || 0) + 6,
        jet_nozzle: (prev.inventory.jet_nozzle || 0) + 6,
        antigrav_cell: (prev.inventory.antigrav_cell || 0) + 4,
      },
    }));
    playBuySound();
    addToast('Test Kit granted (+25k ND/GB, +500 Ammo, Serums & Gear Mats)');
  };

  const handleResetSandbox = () => {
    if (stageTimerRef.current !== null) {
      window.clearTimeout(stageTimerRef.current);
      stageTimerRef.current = null;
    }
    clearHordeCountdownTimer();
    setOperationStage(null);
    setOperationHud(null);
    setOperationSummary(null);
    setHordeWave(null);
    setHordeCountdown(null);
    setHordeHud(null);
    setHordeSummary(null);
    setPlayer(DEFAULT_STATE);
    localStorage.removeItem(STORAGE_KEY);
    saveActivePlayerToLocalDb(DEFAULT_STATE);
    addToast('Sandbox state reset to starter loadout');
  };

  const hotbarSlots = Array.from({ length: 8 }, (_, i) => player.ownedWeapons[i] || null);
  const equippedStats = getEffectiveWeaponStats(equippedWeapon, player.profile.manorLv);
  const coreHpRatio = coreMaxHp > 0 ? Math.max(0, Math.min(1, coreHp / coreMaxHp)) : 1;

  return (
    <div className="relative w-full h-full overflow-hidden select-none bg-slate-950">
      {/* Full-viewport 3D Island Canvas */}
      <IslandCanvas
        equippedWeapon={equippedWeapon}
        manorLv={player.profile.manorLv}
        modalOpen={activeModal !== null}
        reserveAmmo={player.reserveAmmo}
        operationStage={operationStage}
        operationChapterId={operationChapterId}
        operationDifficulty={operationDifficulty}
        operationsCleared={player.profile.operationsCleared || 0}
        hordeWave={hordeWave}
        coreHpRatio={coreHpRatio}
        gearDmgMult={gearDmgMult}
        gearCritBonus={gearBonuses.critBonus}
        moveSpeedMult={gearBonuses.speedMult}
        jumpBonus={gearBonuses.jumpBonus}
        hasJetpack={gearBonuses.hasJetpack}
        droneDps={gearBonuses.droneDps}
        droneColor={gearBonuses.droneColor}
        onChopTree={handleChopTree}
        onMineRock={handleMineRock}
        onHarvestBush={handleHarvestBush}
        onHitTarget={handleHitTarget}
        onHitZombie={handleHitZombie}
        onZombieKilled={handleZombieKilled}
        onPickupCrate={handlePickupCrate}
        onStageCleared={handleStageCleared}
        onHordeWaveCleared={handleHordeWaveCleared}
        onPlayerDamaged={handlePlayerDamaged}
        onCoreDamaged={handleCoreDamaged}
        onOperationHudUpdate={setOperationHud}
        onHordeHudUpdate={setHordeHud}
        onHealPlayer={handleHealPlayer}
        onRepairCore={handleRepairCore}
        onConsumeShot={handleConsumeShot}
        onOpenModal={setActiveModal}
        onCloseModals={() => setActiveModal(null)}
        onReload={handleReload}
        onSelectSlot={handleSelectSlot}
        onFiringModeChange={setFiringMode}
        onReloadProgress={setReloadProgress}
        onAdsChange={setIsAds}
        onGatherNode={handleGatherNode}
        onWildlifeKilled={handleWildlifeKilled}
        extractReady={extractReady}
        onExtractOperation={handleExtractOperation}
        onChestOpened={handleChestOpened}
        onToast={addToast}
        onPromptChange={setPromptText}
      />

      {/* Center Crosshair + ADS tightening + Reload Bar */}
      {!activeModal && (
        <div className="pointer-events-none fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center">
          <div className={`relative transition-all duration-100 ${isAds ? 'w-3 h-3' : 'w-4 h-4'}`}>
            <div className={`absolute left-1/2 -translate-x-1/2 top-0 w-0.5 h-full shadow-sm ${isAds ? 'bg-amber-300' : 'bg-white/90'}`} />
            <div className={`absolute top-1/2 -translate-y-1/2 left-0 h-0.5 w-full shadow-sm ${isAds ? 'bg-amber-300' : 'bg-white/90'}`} />
          </div>
          {reloadProgress !== null && (
            <div className="mt-4 w-24 h-1.5 bg-slate-950/90 border border-slate-700 rounded overflow-hidden">
              <div
                className="h-full bg-amber-400 transition-[width] duration-75"
                style={{ width: `${Math.round(reloadProgress * 100)}%` }}
              />
            </div>
          )}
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
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className="text-rose-400 font-semibold">
              Ops {player.profile.operationsCleared || 0}x
            </span>
            {(player.profile.bestHordeWave || 0) > 0 && (
              <>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span className="text-orange-400 font-semibold">
                  Best Wave {player.profile.bestHordeWave}
                </span>
              </>
            )}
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
            {gearBonuses.armorDef > 0 && (
              <>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span className="text-sky-300">DEF {gearBonuses.armorDef}%</span>
              </>
            )}
            {gearBonuses.droneDps > 0 && (
              <>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span className="text-cyan-300">Drone {gearBonuses.droneDps} DPS</span>
              </>
            )}
            {gearBonuses.hasJetpack && (
              <>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span className="text-violet-300">Jetpack [Space]</span>
              </>
            )}
          </div>

          {showControls && (
            <p className="mt-1.5 text-[11px] text-slate-400 leading-relaxed">
              Click/Right-Drag Look · WASD Move · Space Jump · 1-8 Equip · Q/RMB ADS · X Mode · R
              Reload · E Shop · C Workbench · O Area Op · G Horde · V Repair · H Heal · U Upgrade ·
              M Manor · B Bag
            </p>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => {
              const on = soundEngine.toggleMusic();
              setMusicOn(on);
              addToast(on ? 'Fall Forest Music: On' : 'Fall Forest Music: Muted');
            }}
            className="px-2.5 py-2 rounded-md text-xs font-semibold bg-slate-950/90 hover:bg-slate-900 border border-slate-800 text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {musicOn ? (
              <>
                <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                Music
              </>
            ) : (
              <>
                <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                Muted
              </>
            )}
          </button>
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
            onClick={() => setActiveModal('horde')}
            className="px-3 py-2 rounded-md text-xs font-bold bg-orange-600 hover:bg-orange-500 border border-orange-400/60 text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            {hordeWave !== null
              ? `Horde W${hordeWave}`
              : hordeCountdown !== null
              ? `Horde (${hordeCountdown}s)`
              : 'Horde (G)'}
          </button>
          <button
            type="button"
            onClick={() => setActiveModal('operation')}
            className="px-3 py-2 rounded-md text-xs font-bold bg-rose-700 hover:bg-rose-600 border border-rose-500/60 text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            {operationStage !== null ? `Area Op (${operationStage}/4)` : 'Area Op (O)'}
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

      {/* Active Infected Horde Defense Banner */}
      {(hordeWave !== null || hordeCountdown !== null) && !activeModal && (() => {
        const displayWave = hordeWave ?? nextHordeWaveRef.current;
        const waveDef = generateHordeWave(displayWave);
        const hpPct = Math.max(0, Math.min(100, Math.round((playerHp / maxHp) * 100)));
        const corePct = Math.max(0, Math.min(100, Math.round((coreHp / coreMaxHp) * 100)));
        const bossPct =
          hordeHud?.bossMaxHp && hordeHud.bossHp !== undefined
            ? Math.max(0, Math.min(100, Math.round((hordeHud.bossHp / hordeHud.bossMaxHp) * 100)))
            : null;
        return (
          <div className="pointer-events-none fixed top-24 sm:top-20 left-1/2 -translate-x-1/2 z-20 w-[92vw] max-w-2xl bg-slate-950/92 border border-orange-500/70 rounded-lg px-4 py-2.5 shadow-xl space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs sm:text-sm font-bold text-orange-400">
                {hordeCountdown !== null
                  ? `Wave Cleared · Next Wave ${displayWave} in ${hordeCountdown}s`
                  : waveDef.title}
              </span>
              <div className="pointer-events-auto flex items-center gap-2">
                {hordeCountdown !== null ? (
                  <button
                    type="button"
                    onClick={handleLaunchNextWaveNow}
                    className="px-2.5 py-1 rounded text-[11px] font-bold bg-orange-600 hover:bg-orange-500 text-white whitespace-nowrap cursor-pointer"
                  >
                    Send Wave {displayWave} Now
                  </button>
                ) : (
                  <span className="text-xs font-mono-num text-amber-300 font-semibold">
                    Hostiles Left: {hordeHud ? hordeHud.aliveCount : 0} /{' '}
                    {hordeHud ? hordeHud.totalCount : 0}
                  </span>
                )}
              </div>
            </div>

            {bossPct !== null && hordeHud?.bossName && (
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-mono-num text-rose-300 font-bold">
                  <span>HORDE BOSS: {hordeHud.bossName}</span>
                  <span>
                    {hordeHud.bossHp} / {hordeHud.bossMaxHp}
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-900 rounded overflow-hidden border border-rose-900/70">
                  <div
                    className="h-full bg-rose-500 transition-all duration-150"
                    style={{ width: `${bossPct}%` }}
                  />
                </div>
              </div>
            )}

            <div className="pointer-events-auto grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-slate-800/80">
              <div className="flex items-center gap-2">
                <div className="flex-1 space-y-1">
                  <div className="flex justify-between text-[11px] font-mono-num">
                    <span className="text-sky-400 font-bold">
                      Outpost Core: {coreHp} / {coreMaxHp}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-900 rounded overflow-hidden">
                    <div
                      className={`h-full transition-all duration-150 ${
                        corePct > 50 ? 'bg-sky-400' : corePct > 25 ? 'bg-amber-400' : 'bg-rose-500'
                      }`}
                      style={{ width: `${corePct}%` }}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleRepairCore}
                  className="px-2.5 py-1 rounded text-[11px] font-bold bg-sky-700 hover:bg-sky-600 text-white whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Repair (V)
                </button>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex-1 space-y-1">
                  <div className="flex justify-between text-[11px] font-mono-num">
                    <span className="text-emerald-400 font-bold">
                      Survivor HP: {playerHp} / {maxHp}
                    </span>
                    <span className="text-slate-400">
                      Serums: {player.inventory.med_serum || 0}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-900 rounded overflow-hidden">
                    <div
                      className={`h-full transition-all duration-150 ${
                        hpPct > 45 ? 'bg-emerald-500' : hpPct > 20 ? 'bg-amber-400' : 'bg-rose-500'
                      }`}
                      style={{ width: `${hpPct}%` }}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleHealPlayer}
                  className="px-2.5 py-1 rounded text-[11px] font-bold bg-emerald-600 hover:bg-emerald-500 text-white whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Heal (H)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal('horde')}
                  className="px-2.5 py-1 rounded text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Defense (G)
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Extraction Ready Banner */}
      {extractReady && !activeModal && (
        <div className="pointer-events-none fixed top-24 sm:top-20 left-1/2 -translate-x-1/2 z-20 w-[92vw] max-w-md bg-emerald-950/92 border border-emerald-400 rounded-lg px-4 py-2.5 shadow-xl text-center">
          <div className="text-xs sm:text-sm font-bold text-emerald-300">
            Boss Eliminated — Helicopter Extraction Ready!
          </div>
          <p className="text-[11px] text-emerald-100/90 mt-0.5">
            Head to the flashing green beacon on the Helipad and press [E] to extract for bonus rewards.
          </p>
        </div>
      )}

      {/* Active Story Operation Banner */}
      {operationStage !== null && !activeModal && (() => {
        const activeCh = operationChapterId === 'fall_forest_adventure' ? OPERATION_FALL_FOREST : OPERATION_CHAPTER;
        const stDef = activeCh.stages.find((s) => s.stage === operationStage);
        if (!stDef) return null;
        const hpPct = Math.max(0, Math.min(100, Math.round((playerHp / maxHp) * 100)));
        const bossPct =
          operationHud?.bossMaxHp && operationHud.bossHp !== undefined
            ? Math.max(0, Math.min(100, Math.round((operationHud.bossHp / operationHud.bossMaxHp) * 100)))
            : null;
        return (
          <div className="pointer-events-none fixed top-24 sm:top-20 left-1/2 -translate-x-1/2 z-20 w-[92vw] max-w-xl bg-slate-950/92 border border-rose-500/70 rounded-lg px-4 py-2.5 shadow-xl space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs sm:text-sm font-bold text-rose-400">
                {stDef.title}
              </span>
              <span className="text-xs font-mono-num text-amber-300 font-semibold">
                Hostiles Left: {operationHud ? operationHud.aliveCount : 0} /{' '}
                {operationHud ? operationHud.totalCount : 0}
              </span>
            </div>

            <p className="text-[11px] sm:text-xs text-slate-300 italic leading-snug">
              {stDef.radioMsg}
            </p>
            {operationChapterId === 'fall_forest_adventure' && (
              <div className="flex items-center justify-between text-[11px] font-mono-num text-amber-200/90">
                <span>Mode: {OPERATION_DIFFICULTIES[operationDifficulty].label}</span>
                <span>
                  Chests: {Math.min(chestsOpenedIds.length, 4)}/4 · Gathered: {Math.min(forestGatheredCount, 5)}/5
                </span>
              </div>
            )}

            {bossPct !== null && operationHud?.bossName && (
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-mono-num text-rose-300 font-bold">
                  <span>BOSS: {operationHud.bossName}</span>
                  <span>
                    {operationHud.bossHp} / {operationHud.bossMaxHp}
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-900 rounded overflow-hidden border border-rose-900/70">
                  <div
                    className="h-full bg-rose-500 transition-all duration-150"
                    style={{ width: `${bossPct}%` }}
                  />
                </div>
              </div>
            )}

            <div className="pointer-events-auto flex items-center justify-between gap-3 pt-1 border-t border-slate-800/80">
              <div className="flex-1 space-y-1">
                <div className="flex justify-between text-[11px] font-mono-num">
                  <span className="text-emerald-400 font-bold">
                    Survivor HP: {playerHp} / {maxHp}
                  </span>
                  <span className="text-slate-400">
                    Serums: {player.inventory.med_serum || 0}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-900 rounded overflow-hidden">
                  <div
                    className={`h-full transition-all duration-150 ${
                      hpPct > 45 ? 'bg-emerald-500' : hpPct > 20 ? 'bg-amber-400' : 'bg-rose-500'
                    }`}
                    style={{ width: `${hpPct}%` }}
                  />
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleHealPlayer}
                  className="px-2.5 py-1 rounded text-[11px] font-bold bg-emerald-600 hover:bg-emerald-500 text-white whitespace-nowrap cursor-pointer"
                >
                  Heal (H)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal('operation')}
                  className="px-2.5 py-1 rounded text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 whitespace-nowrap cursor-pointer"
                >
                  Briefing (O)
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Contextual Interaction Prompt */}
      {promptText && !activeModal && (
        <div className="pointer-events-none fixed top-[58%] left-1/2 -translate-x-1/2 z-20 bg-slate-950/92 border border-amber-400/80 text-amber-200 px-4 py-2 rounded-md text-xs sm:text-sm font-semibold shadow-lg whitespace-nowrap">
          {promptText}
        </div>
      )}

      {/* Equipped Weapon HUD */}
      {(() => {
        const wFull = getWeaponFullStats(equippedWeapon);
        const durPct = Math.max(0, Math.min(100, Math.round(equippedWeapon.dur)));
        const durColor = durPct > 50 ? 'bg-emerald-400' : durPct > 20 ? 'bg-amber-400' : 'bg-rose-500';
        return (
          <div className="pointer-events-none fixed bottom-24 right-5 z-20 text-right bg-slate-950/88 border border-slate-800 rounded-lg px-3.5 py-2.5 shadow-lg min-w-[200px]">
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
            <div className="flex items-baseline justify-end gap-2 mt-0.5">
              {equippedWeapon.mag > 0 && (
                <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-sky-300">
                  {firingMode}
                </span>
              )}
              <span className="text-xl font-bold font-mono-num text-sky-400">
                {equippedWeapon.mag
                  ? `${equippedWeapon.ammo} / ${equippedStats.effectiveMag}`
                  : equippedWeapon.type}
              </span>
            </div>
            {equippedWeapon.mag > 0 && (
              <div className="text-[10px] font-mono-num text-slate-400">
                {wFull.ammoLabel} · {wFull.range}m · Rld {wFull.reloadTime}s
              </div>
            )}
            <div className="mt-1 flex items-center justify-end gap-2 text-[11px] font-mono-num text-slate-400">
              <div className="w-16 h-1.5 bg-slate-900 rounded overflow-hidden">
                <div className={`h-full ${durColor}`} style={{ width: `${durPct}%` }} />
              </div>
              <span>
                {durPct}%
                {equippedWeapon.mag > 0 || equippedWeapon.isMelee
                  ? ` · AP ${equippedStats.attackPower}`
                  : ''}
              </span>
            </div>
          </div>
        );
      })()}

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
          ownedGearIds={player.ownedGearIds || []}
          equippedLoadout={player.equippedLoadout || {}}
          onBuyGunOrSupply={handleBuyGunOrSupply}
          onBuyGear={handleBuyGear}
          onEquipGear={handleEquipGear}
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
          manorLv={player.profile.manorLv}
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
          testSlots={testSlots}
          onRename={handleRenameProfile}
          onUpgradeManor={handleUpgradeManor}
          onTrainMasteries={handleTrainMasteries}
          onBuyMissingManorMats={handleBuyMissingManorMats}
          onSaveTestSlot={handleSaveTestSlot}
          onLoadTestSlot={handleLoadTestSlot}
          onDeleteTestSlot={handleDeleteTestSlot}
          onGrantTestPack={handleGrantTestPack}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'bag' && (
        <BackpackModal
          ownedWeapons={player.ownedWeapons}
          equippedIdx={player.equippedIdx}
          inventory={player.inventory}
          ownedGearIds={player.ownedGearIds || []}
          equippedLoadout={player.equippedLoadout || {}}
          gearEnhances={player.gearEnhances || {}}
          gearDurability={player.gearDurability || {}}
          nd={player.nd}
          onEquipWeapon={handleSelectSlot}
          onEquipGear={handleEquipGear}
          onUnequipGearSlot={handleUnequipGearSlot}
          onEnhanceGear={handleEnhanceGear}
          onRepairGear={handleRepairGear}
          onResetSandbox={handleResetSandbox}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'operation' && (
        <OperationModal
          activeStage={operationStage}
          operationsCleared={player.profile.operationsCleared || 0}
          maxHp={maxHp}
          equippedWeapon={equippedWeapon}
          equippedAp={equippedStats.attackPower}
          reserveAmmo={player.reserveAmmo}
          lastSummary={operationSummary}
          operationChapterId={operationChapterId}
          difficulty={operationDifficulty}
          onSelectDifficulty={setOperationDifficulty}
          chestsOpenedCount={chestsOpenedIds.length}
          forestGatheredCount={forestGatheredCount}
          onSelectChapter={setOperationChapterId}
          onStartOperation={handleStartOperation}
          onAbortOperation={handleAbortOperation}
          onOpenShop={() => setActiveModal('shop')}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'horde' && (
        <HordeModal
          activeWave={hordeWave ?? (hordeCountdown !== null ? nextHordeWaveRef.current : null)}
          bestWave={player.profile.bestHordeWave || 0}
          totalHordeKills={player.profile.totalHordeKills || 0}
          coreHp={coreHp}
          coreMaxHp={coreMaxHp}
          maxHp={maxHp}
          equippedWeapon={equippedWeapon}
          equippedAp={equippedStats.attackPower}
          reserveAmmo={player.reserveAmmo}
          operationActive={operationStage !== null}
          lastSummary={hordeSummary}
          onStartHorde={handleStartHorde}
          onAbortHorde={handleAbortHorde}
          onRepairCore={handleRepairCore}
          onOpenShop={() => setActiveModal('shop')}
          onClose={() => setActiveModal(null)}
        />
      )}
    </div>
  );
}
