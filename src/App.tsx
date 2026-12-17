import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { BackpackModal } from './components/BackpackModal';
import { IslandCanvas } from './components/IslandCanvas';
import { WeaponArtwork } from './components/ItemArtwork';
import { ShopModal } from './components/ShopModal';
import { WorkbenchModal } from './components/WorkbenchModal';
import { GUNS_DB, RESOURCES_DB, getItemDisplayName } from './data/gameData';
import { ModalType, PlayerState, RecipeItem, ToastMessage } from './types/game';
import {
  playBuySound,
  playCraftClank,
  playCraftDone,
  playReloadSound,
} from './utils/audio';

const STORAGE_KEY = 'outpost_island_save_v1';

const DEFAULT_STATE: PlayerState = {
  nd: 5000,
  gb: 5000,
  reserveAmmo: 120,
  craftLv: 1,
  craftXp: 0,
  inventory: { wood: 12, twig: 8, iron_ore: 8, sulfur: 4, flint: 2, stone: 6, hemp: 6 },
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
    },
  ],
  equippedIdx: 0,
};

function loadSavedState(): PlayerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PlayerState>;
    if (!parsed.ownedWeapons || parsed.ownedWeapons.length === 0) return DEFAULT_STATE;
    return {
      ...DEFAULT_STATE,
      ...parsed,
      inventory: parsed.inventory || DEFAULT_STATE.inventory,
      ownedWeapons: parsed.ownedWeapons,
      equippedIdx: Math.min(
        parsed.equippedIdx ?? 0,
        parsed.ownedWeapons.length - 1,
      ),
    };
  } catch {
    return DEFAULT_STATE;
  }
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
      ];
      const dropId = woodDrops[Math.floor(Math.random() * woodDrops.length)];
      const qty = dropId === 'wood' ? 5 : 2;

      setPlayer((prev) => {
        const nextInv = { ...prev.inventory };
        nextInv[dropId] = (nextInv[dropId] || 0) + qty;
        if (felled) nextInv.boxwood = (nextInv.boxwood || 0) + 1;
        return { ...prev, inventory: nextInv };
      });
      addToast(`+${qty} ${getItemDisplayName(dropId)} gathered`);
      if (felled) {
        addToast('Tree felled · +1 Boxwood bonus (regrowing in 2s)');
      }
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
      ];
      const dropId = oreDrops[Math.floor(Math.random() * oreDrops.length)];
      const qty = dropId === 'stone' ? 5 : 2;

      setPlayer((prev) => {
        const nextInv = { ...prev.inventory };
        nextInv[dropId] = (nextInv[dropId] || 0) + qty;
        if (depleted) nextInv.silver_ore = (nextInv.silver_ore || 0) + 1;
        return { ...prev, inventory: nextInv };
      });
      addToast(`+${qty} ${getItemDisplayName(dropId)} mined`);
      if (depleted) {
        addToast('Ore vein depleted · +1 Silver Ore bonus (respawning in 2s)');
      }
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
      ];
      const dropId = hempDrops[Math.floor(Math.random() * hempDrops.length)];
      const qty = dropId === 'hemp' ? 4 : 2;

      setPlayer((prev) => {
        const nextInv = { ...prev.inventory };
        nextInv[dropId] = (nextInv[dropId] || 0) + qty;
        if (depleted) nextInv.flax_petal = (nextInv.flax_petal || 0) + 1;
        return { ...prev, inventory: nextInv };
      });
      addToast(`+${qty} ${getItemDisplayName(dropId)} harvested`);
      if (depleted) {
        addToast('Hemp bush harvested · +1 Flax Petal bonus (regrowing in 2s)');
      }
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
    setPlayer((prev) => {
      const nextWeapons = prev.ownedWeapons.map((item, idx) =>
        idx === prev.equippedIdx
          ? {
              ...item,
              ammo: Math.max(0, item.ammo - 1),
              dur: Math.max(0, +(item.dur - 0.5).toFixed(1)),
            }
          : item,
      );
      return { ...prev, ownedWeapons: nextWeapons };
    });
    return true;
  }, [addToast]);

  const handleReload = useCallback(() => {
    const curr = playerRef.current;
    const w = curr.ownedWeapons[curr.equippedIdx];
    if (!w || !w.mag) return;
    const needed = w.mag - w.ammo;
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

  const handleBuyGunOrSupply = (id: string) => {
    const item = GUNS_DB.find((g) => g.id === id);
    if (!item) return;

    if (item.currency === 'ND' && player.nd < item.price) {
      addToast('Not enough New Dollars');
      return;
    }
    if (item.currency === 'GB' && player.gb < item.price) {
      addToast('Not enough Gold Bars');
      return;
    }

    if (item.id === 'ammo_box') {
      setPlayer((prev) => ({
        ...prev,
        nd: prev.nd - item.price,
        reserveAmmo: prev.reserveAmmo + 60,
      }));
      playBuySound();
      addToast('Purchased +60 Reserve Ammo');
      return;
    }

    if (item.id === 'repair_kit') {
      setPlayer((prev) => ({
        ...prev,
        nd: prev.nd - item.price,
        ownedWeapons: prev.ownedWeapons.map((w, idx) =>
          idx === prev.equippedIdx ? { ...w, dur: 100 } : w,
        ),
      }));
      playBuySound();
      addToast('Repaired equipped weapon to 100%');
      return;
    }

    if (player.ownedWeapons.some((w) => w.id === item.id)) {
      addToast('You already own this firearm');
      return;
    }

    setPlayer((prev) => {
      const nextWeapons = [
        ...prev.ownedWeapons,
        {
          id: item.id,
          name: item.name,
          type: item.type,
          rarity: item.rarity,
          mag: item.mag || 0,
          ammo: item.mag || 0,
          dur: 100,
          dmg: item.dmg,
          pellets: item.pellets,
          rate: item.rate,
          spread: item.spread,
          color: item.color || 0x334155,
        },
      ];
      return {
        ...prev,
        nd: item.currency === 'ND' ? prev.nd - item.price : prev.nd,
        gb: item.currency === 'GB' ? prev.gb - item.price : prev.gb,
        ownedWeapons: nextWeapons,
        equippedIdx: nextWeapons.length - 1,
      };
    });
    playBuySound();
    addToast(`Purchased & equipped ${item.name}`);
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
    setIsCrafting(true);
    setCraftProgress(0);
    setCraftingLabel(`Crafting ${mult > 1 ? `${mult}x ` : ''}${itemName}...`);
    playCraftClank();

    const start = performance.now();
    const clankTimer = window.setInterval(() => playCraftClank(), 350);

    const step = () => {
      const elapsed = performance.now() - start;
      const pct = Math.min(100, (elapsed / recipe.time) * 100);
      setCraftProgress(pct);
      if (elapsed < recipe.time) {
        requestAnimationFrame(step);
      } else {
        window.clearInterval(clankTimer);
        setIsCrafting(false);
        setCraftProgress(0);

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
                    ? { ...w, dur: 100, ammo: gunData.mag || 0 }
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
                });
                nextEquippedIdx = nextWeapons.length - 1;
              }
            }
          }

          let nextXp = prev.craftXp + recipe.xp * mult;
          let nextLv = prev.craftLv;
          while (nextXp >= 100) {
            nextXp -= 100;
            nextLv += 1;
          }

          return {
            ...prev,
            inventory: nextInv,
            reserveAmmo: nextReserveAmmo,
            ownedWeapons: nextWeapons,
            equippedIdx: nextEquippedIdx,
            craftLv: nextLv,
            craftXp: nextXp,
          };
        });

        playCraftDone();
        addToast(`Crafted ${mult > 1 ? `${mult}x ` : ''}${itemName}`);
      }
    };
    requestAnimationFrame(step);
  };

  const handleResetSandbox = () => {
    setPlayer(DEFAULT_STATE);
    localStorage.removeItem(STORAGE_KEY);
    addToast('Sandbox state reset to starter loadout');
  };

  const hotbarSlots = Array.from({ length: 6 }, (_, i) => player.ownedWeapons[i] || null);

  return (
    <div className="relative w-full h-full overflow-hidden select-none bg-slate-950">
      {/* Full-viewport 3D Island Canvas */}
      <IslandCanvas
        equippedWeapon={equippedWeapon}
        modalOpen={activeModal !== null}
        reserveAmmo={player.reserveAmmo}
        onChopTree={handleChopTree}
        onMineRock={handleMineRock}
        onHarvestBush={handleHarvestBush}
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
        <div className="bg-slate-950/88 border border-slate-800 rounded-lg px-3.5 py-2.5 shadow-lg max-w-xl">
          <div className="flex items-center gap-3 flex-wrap text-xs sm:text-sm font-mono-num">
            <span className="font-display font-bold text-slate-100 tracking-wide">
              Outpost Island
            </span>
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
            <span className="text-orange-400 font-semibold">Craft Lv.{player.craftLv}</span>
          </div>

          {showControls && (
            <p className="mt-1.5 text-[11.5px] text-slate-300 leading-relaxed">
              Click screen or Right-Drag to Look · WASD Move · Space Jump · 1-6 Equip · Left-Click
              Chop [1] / Mine [2] / Harvest Hemp / Shoot · E Shop · C Workbench · R Reload · B Bag
            </p>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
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
            Backpack (B)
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
      <div className="pointer-events-none fixed bottom-24 right-5 z-20 text-right bg-slate-950/85 border border-slate-800 rounded-lg px-3.5 py-2 shadow-lg">
        <div className="text-sm font-bold text-slate-100">{equippedWeapon.name}</div>
        <div className="text-xl font-bold font-mono-num text-sky-400">
          {equippedWeapon.mag
            ? `${equippedWeapon.ammo} / ${equippedWeapon.mag}`
            : equippedWeapon.type}
        </div>
        <div className="text-[11px] font-mono-num text-slate-400">
          Durability: {equippedWeapon.dur}%
        </div>
      </div>

      {/* Bottom Hotbar Dock */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
        {hotbarSlots.map((item, idx) => {
          const active = idx === player.equippedIdx;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => item && handleSelectSlot(idx)}
              className={`w-20 sm:w-22 h-16 rounded-lg border-2 px-1.5 py-1 flex flex-col items-center justify-between transition-colors cursor-pointer ${
                active
                  ? 'border-amber-400 bg-slate-900/95'
                  : 'border-slate-800 bg-slate-950/88 hover:border-slate-600'
              }`}
            >
              <span className="self-start text-[10px] font-mono-num text-slate-400 leading-none">
                {idx + 1}
              </span>
              <div className="h-7 w-full flex items-center justify-center">
                {item && <WeaponArtwork id={item.id} uid={`hb-${idx}`} />}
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
          craftLv={player.craftLv}
          craftXp={player.craftXp}
          inventory={player.inventory}
          isCrafting={isCrafting}
          craftProgress={craftProgress}
          craftingLabel={craftingLabel}
          onStartCraft={handleStartCraft}
          onOpenShop={() => setActiveModal('shop')}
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
