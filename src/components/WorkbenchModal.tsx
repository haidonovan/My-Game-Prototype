import React, { useState } from 'react';
import { Search, X } from 'lucide-react';
import { GEAR_DB, GUNS_DB, RECIPES_DB, RESOURCES_DB, getItemDisplayName } from '../data/gameData';
import { getRecipeUnlockMeta } from '../data/fallForestData';
import { BenchTab, RecipeItem } from '../types/game';
import { GearArtwork, getRarityBorderClass, ResourceArtwork, WeaponArtwork } from './ItemArtwork';

interface WorkbenchModalProps {
  craftLv: number;
  craftXp: number;
  manorLv: number;
  inventory: Record<string, number>;
  isCrafting: boolean;
  craftProgress: number;
  craftingLabel: string;
  onStartCraft: (recipe: RecipeItem, mult: number) => void;
  onOpenShop: () => void;
  onClose: () => void;
}

const BENCH_TABS: { key: BenchTab; label: string }[] = [
  { key: 'workables', label: 'Make Workables' },
  { key: 'weapons', label: 'Make Firearms' },
  { key: 'gear', label: 'Armor, Drone & Bags' },
  { key: 'supplies', label: 'Ammo & Repair' },
];

export const WorkbenchModal: React.FC<WorkbenchModalProps> = ({
  craftLv,
  craftXp,
  manorLv,
  inventory,
  isCrafting,
  craftProgress,
  craftingLabel,
  onStartCraft,
  onOpenShop,
  onClose,
}) => {
  const [tab, setTab] = useState<BenchTab>('workables');
  const [search, setSearch] = useState('');
  const q = search.trim().toLowerCase();

  const canCraft = (recipe: RecipeItem, mult: number) => {
    const meta = getRecipeUnlockMeta(recipe.id);
    return (
      !isCrafting &&
      craftLv >= meta.reqCraftLv &&
      manorLv >= meta.reqManorLv &&
      Object.entries(recipe.ings).every(([id, req]) => (inventory[id] || 0) >= req * mult)
    );
  };

  const filtered = RECIPES_DB.filter((r) => {
    const name = getItemDisplayName(r.id).toLowerCase();
    return q ? name.includes(q) : r.cat === tab;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
      <div className="w-full max-w-5xl h-[min(740px,90vh)] bg-slate-950 border border-slate-800 rounded-xl flex flex-col overflow-hidden shadow-2xl">
        <div className="px-5 py-3.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="font-display text-lg font-bold text-orange-400 tracking-wide">
              Gear Workstation
            </h2>
            <span className="text-xs text-slate-400 font-mono-num">
              Mastery Lv.{craftLv} · {craftXp}/100 EXP
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenShop}
              className="px-3 py-1.5 text-xs font-semibold rounded-md bg-amber-400 hover:bg-amber-300 text-slate-950 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Shop
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-xs font-semibold rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Close
            </button>
          </div>
        </div>

        <div className="px-5 py-2.5 bg-slate-900/60 border-b border-slate-800 flex items-center gap-1.5 flex-wrap">
          {BENCH_TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === t.key
                  ? 'bg-orange-500 text-white'
                  : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {isCrafting && (
          <div className="px-5 py-2.5 bg-slate-900 border-b border-sky-700 flex items-center gap-4">
            <span className="text-xs font-semibold text-amber-300 whitespace-nowrap">
              {craftingLabel}
            </span>
            <div className="flex-1 h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-700">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-emerald-400"
                style={{ width: `${craftProgress}%` }}
              />
            </div>
          </div>
        )}

        <div className="px-5 py-2.5 border-b border-slate-800 bg-slate-950">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search recipes (Pig Iron, Steel Pipe, M416, UZI...)"
              className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-orange-500"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 content-start">
          {filtered.map((r) => {
            const name = getItemDisplayName(r.id);
            const resObj = RESOURCES_DB.find((x) => x.id === r.id);
            const gunObj = GUNS_DB.find((x) => x.id === r.id);
            const gearObj = GEAR_DB.find((x) => x.id === r.id);
            const rarityCls = gunObj
              ? getRarityBorderClass(gunObj.rarity)
              : gearObj
              ? getRarityBorderClass(gearObj.rarity)
              : resObj
              ? getRarityBorderClass(resObj.tier)
              : 'border-t-slate-400';
            const ownedQty = r.outType === 'resource' ? inventory[r.id] || 0 : null;
            const meta = getRecipeUnlockMeta(r.id);
            const isLocked = craftLv < meta.reqCraftLv || manorLv < meta.reqManorLv;
            const craft1 = canCraft(r, 1);
            const craft5 = canCraft(r, 5);

            return (
              <div
                key={r.id}
                className={`bg-slate-900 border border-slate-800 border-t-[3px] ${rarityCls} rounded-lg p-3 flex flex-col justify-between gap-2.5 ${
                  isLocked ? 'opacity-75' : ''
                }`}
              >
                <div>
                  <div className="h-20 rounded-md bg-slate-950 border border-slate-800 flex items-center justify-center p-2">
                    {gunObj ? (
                      <WeaponArtwork id={gunObj.id} uid="bench" />
                    ) : gearObj ? (
                      <GearArtwork gear={gearObj} />
                    ) : resObj ? (
                      <ResourceArtwork res={resObj} />
                    ) : null}
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400 font-mono-num gap-1">
                    <span>+{r.xp} EXP</span>
                    <span className={meta.statSource === 'verified' ? 'text-emerald-400' : 'text-amber-400'}>
                      {meta.statSource === 'verified' ? 'Verified' : 'Prototype'}
                    </span>
                    {ownedQty !== null && <span>x{ownedQty}</span>}
                  </div>
                  <div className="text-sm font-bold text-slate-100 mt-0.5">{name}</div>
                  {(meta.reqCraftLv > 1 || meta.reqManorLv > 1) && (
                    <div className={`text-[10px] font-mono-num mt-0.5 ${isLocked ? 'text-rose-400 font-semibold' : 'text-slate-400'}`}>
                      Req: Craft Lv.{meta.reqCraftLv} · Manor Lv.{meta.reqManorLv}
                    </div>
                  )}
                  <p className="text-xs text-slate-400 mt-1">{r.desc}</p>

                  <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex flex-col gap-1">
                    {Object.entries(r.ings).map(([ingId, req]) => {
                      const have = inventory[ingId] || 0;
                      const ok = have >= req;
                      return (
                        <div key={ingId} className="flex items-center justify-between text-xs">
                          <span className="text-slate-300 truncate pr-2">
                            {getItemDisplayName(ingId)}
                          </span>
                          <span
                            className={`font-mono-num font-semibold shrink-0 ${
                              ok ? 'text-emerald-400' : 'text-red-400'
                            }`}
                          >
                            {have} / {req}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-800/80">
                  <button
                    type="button"
                    disabled={!craft1}
                    onClick={() => onStartCraft(r, 1)}
                    className="flex-1 px-3 py-1.5 rounded-md text-xs font-semibold bg-orange-600 hover:bg-orange-500 disabled:opacity-35 disabled:cursor-not-allowed text-white cursor-pointer"
                  >
                    Craft x1
                  </button>
                  {r.outType !== 'weapon' && r.outType !== 'gear' && (
                    <button
                      type="button"
                      disabled={!craft5}
                      onClick={() => onStartCraft(r, 5)}
                      className="px-3 py-1.5 rounded-md text-xs font-semibold bg-amber-400 hover:bg-amber-300 disabled:opacity-35 disabled:cursor-not-allowed text-slate-950 cursor-pointer"
                    >
                      x5
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
