import React from 'react';
import { RotateCcw, X } from 'lucide-react';
import { RESOURCES_DB } from '../data/gameData';
import { OwnedWeapon } from '../types/game';
import { getRarityBorderClass, ResourceArtwork, WeaponArtwork } from './ItemArtwork';

interface BackpackModalProps {
  ownedWeapons: OwnedWeapon[];
  equippedIdx: number;
  inventory: Record<string, number>;
  onEquipWeapon: (idx: number) => void;
  onResetSandbox: () => void;
  onClose: () => void;
}

export const BackpackModal: React.FC<BackpackModalProps> = ({
  ownedWeapons,
  equippedIdx,
  inventory,
  onEquipWeapon,
  onResetSandbox,
  onClose,
}) => {
  const resourceIds = Object.keys(inventory);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
      <div className="w-full max-w-5xl h-[min(740px,90vh)] bg-slate-950 border border-slate-800 rounded-xl flex flex-col overflow-hidden shadow-2xl">
        <div className="px-5 py-3.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-3 flex-wrap">
          <h2 className="font-display text-lg font-bold text-amber-400 tracking-wide">
            Survivor Backpack &amp; Owned Arsenal
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onResetSandbox}
              className="px-3 py-1.5 text-xs font-semibold rounded-md bg-slate-800 hover:bg-red-900/60 text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Sandbox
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

        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 content-start">
          {ownedWeapons.map((w, idx) => (
            <div
              key={`${w.id}-${idx}`}
              className={`bg-slate-900 border border-slate-800 border-t-[3px] ${getRarityBorderClass(
                w.rarity,
              )} rounded-lg p-3 flex flex-col justify-between gap-2.5`}
            >
              <div>
                <div className="h-24 rounded-md bg-slate-950 border border-slate-800 flex items-center justify-center p-2">
                  <WeaponArtwork
                    id={w.id}
                    edition={w.edition}
                    paintHex={w.paintHex}
                    uid="bag"
                  />
                </div>
                <div className="mt-2.5 flex items-center justify-between text-xs text-slate-400">
                  <span>
                    Slot {idx + 1} · {w.type}
                  </span>
                  {idx === equippedIdx && (
                    <span className="text-amber-400 font-semibold">Equipped</span>
                  )}
                </div>
                <div className="text-sm font-bold text-slate-100 mt-0.5">
                  {w.name} {w.enhanceLv > 0 ? `+${w.enhanceLv}` : ''}
                </div>
                <p className="text-xs text-slate-400 mt-1 font-mono-num">
                  Durability: {w.dur}%
                  {w.mag || w.isMelee
                    ? ` · ${w.mag ? `Mag: ${w.ammo}/${w.mag} · ` : ''}${'★'.repeat(w.stars || 1)}`
                    : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onEquipWeapon(idx);
                  onClose();
                }}
                className="w-full px-3 py-1.5 rounded-md text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer"
              >
                Equip
              </button>
            </div>
          ))}

          {resourceIds.map((id) => {
            const res = RESOURCES_DB.find((r) => r.id === id);
            if (!res) return null;
            return (
              <div
                key={id}
                className={`bg-slate-900 border border-slate-800 border-t-[3px] ${getRarityBorderClass(
                  res.tier,
                )} rounded-lg p-3 flex flex-col justify-between gap-2`}
              >
                <div>
                  <div className="h-24 rounded-md bg-slate-950 border border-slate-800 flex items-center justify-center p-2">
                    <ResourceArtwork res={res} />
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-slate-400">
                    <span className="truncate">
                      {res.subCat} · T{res.tier}
                    </span>
                    <span className="text-emerald-400 font-mono-num font-semibold shrink-0">
                      x{inventory[id]}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-slate-100 mt-0.5">{res.name}</div>
                  <p className="text-xs text-slate-400 mt-1 font-mono-num">
                    Sell Value: {res.price} {res.currency}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
