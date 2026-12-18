import React from 'react';
import { RotateCcw, Shield, X } from 'lucide-react';
import { GEAR_DB, RESOURCES_DB } from '../data/gameData';
import { EquippedLoadout, GearItem, GearSlot, OwnedWeapon } from '../types/game';
import { GearArtwork, getRarityBorderClass, ResourceArtwork, WeaponArtwork } from './ItemArtwork';

interface BackpackModalProps {
  ownedWeapons: OwnedWeapon[];
  equippedIdx: number;
  inventory: Record<string, number>;
  ownedGearIds: string[];
  equippedLoadout: EquippedLoadout;
  gearEnhances?: Record<string, number>;
  gearDurability?: Record<string, number>;
  nd?: number;
  onEquipWeapon: (idx: number) => void;
  onEquipGear: (gear: GearItem) => void;
  onUnequipGearSlot: (slot: GearSlot) => void;
  onEnhanceGear?: (gear: GearItem) => void;
  onRepairGear?: (gear: GearItem) => void;
  onResetSandbox: () => void;
  onClose: () => void;
}

const GEAR_SLOTS: { slot: GearSlot; label: string }[] = [
  { slot: 'armor', label: 'Body Armor' },
  { slot: 'drone', label: 'Tactical Drone' },
  { slot: 'pendant', label: 'Pendant / Charm' },
  { slot: 'flying_bag', label: 'Flying Bag / Jetpack' },
];

export const BackpackModal: React.FC<BackpackModalProps> = ({
  ownedWeapons,
  equippedIdx,
  inventory,
  ownedGearIds,
  equippedLoadout,
  gearEnhances = {},
  gearDurability = {},
  nd = 0,
  onEquipWeapon,
  onEquipGear,
  onUnequipGearSlot,
  onEnhanceGear,
  onRepairGear,
  onResetSandbox,
  onClose,
}) => {
  const resourceIds = Object.keys(inventory);
  const ownedGear = ownedGearIds
    .map((id) => GEAR_DB.find((g) => g.id === id))
    .filter((g): g is GearItem => Boolean(g));

  const getEquippedForSlot = (slot: GearSlot): GearItem | undefined => {
    const id =
      slot === 'armor'
        ? equippedLoadout.armorId
        : slot === 'drone'
        ? equippedLoadout.droneId
        : slot === 'pendant'
        ? equippedLoadout.pendantId
        : equippedLoadout.bagId;
    return id ? GEAR_DB.find((g) => g.id === id) : undefined;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
      <div className="w-full max-w-5xl h-[min(740px,90vh)] bg-slate-950 border border-slate-800 rounded-xl flex flex-col overflow-hidden shadow-2xl">
        <div className="px-5 py-3.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-3 flex-wrap">
          <h2 className="font-display text-lg font-bold text-amber-400 tracking-wide">
            Survivor Backpack &amp; Tactical Gear Loadout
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

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Active 4-Slot Gear Loadout */}
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-sky-400 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" />
              Equipped Support Gear (Enhance +0..+10 &amp; Durability Repair)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {GEAR_SLOTS.map(({ slot, label }) => {
                const eq = getEquippedForSlot(slot);
                const enh = eq ? gearEnhances[eq.id] || 0 : 0;
                const dur = eq ? gearDurability[eq.id] ?? 100 : 100;
                const matId = slot === 'armor' ? 'armor_material' : 'mech_material';
                const matReq = 1 + Math.floor(enh / 2);
                const ndCost = (enh + 1) * 180;
                const canEnh = eq && enh < 10 && (inventory[matId] || 0) >= matReq && nd >= ndCost;
                return (
                  <div
                    key={slot}
                    className={`bg-slate-900 border border-slate-800 rounded-lg p-3 flex flex-col gap-2 ${
                      eq ? `border-t-[3px] ${getRarityBorderClass(eq.rarity)}` : ''
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-14 h-12 rounded bg-slate-950 border border-slate-800 flex items-center justify-center p-1 shrink-0">
                        {eq ? (
                          <GearArtwork gear={eq} />
                        ) : (
                          <span className="text-[10px] text-slate-600">Empty</span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-[10px] text-slate-400 uppercase">{label}</div>
                        <div className="text-xs font-bold text-slate-100 truncate">
                          {eq ? `${eq.name}${enh > 0 ? ` +${enh}` : ''}` : 'None Equipped'}
                        </div>
                        {eq && slot === 'armor' && (
                          <div className="mt-0.5 text-[10px] font-mono-num text-slate-300">
                            Dur: <span className={dur <= 20 ? 'text-rose-400 font-bold' : 'text-emerald-400'}>{Math.round(dur)}%</span>
                          </div>
                        )}
                      </div>
                    </div>
                    {eq && (
                      <div className="flex items-center justify-between gap-1.5 pt-1.5 border-t border-slate-800">
                        {onEnhanceGear && (
                          <button
                            type="button"
                            disabled={!canEnh}
                            onClick={() => onEnhanceGear(eq)}
                            title={`${matReq} ${slot === 'armor' ? 'Armor Mat' : 'Mech Mat'} + ${ndCost} ND`}
                            className="flex-1 px-2 py-1 rounded text-[10px] font-semibold bg-sky-700 hover:bg-sky-600 disabled:opacity-35 disabled:cursor-not-allowed text-white cursor-pointer"
                          >
                            {enh >= 10 ? 'MAX' : `+1 (${matReq}M/${ndCost})`}
                          </button>
                        )}
                        {slot === 'armor' && onRepairGear && dur < 100 && (
                          <button
                            type="button"
                            onClick={() => onRepairGear(eq)}
                            className="px-2 py-1 rounded text-[10px] font-semibold bg-emerald-700 hover:bg-emerald-600 text-white cursor-pointer"
                          >
                            Repair
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onUnequipGearSlot(slot)}
                          className="text-[10px] font-semibold text-rose-400 hover:text-rose-300 cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Owned Gear, Weapons & Resources Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 content-start">
            {ownedGear.map((g) => {
              const eq = getEquippedForSlot(g.slot)?.id === g.id;
              return (
                <div
                  key={g.id}
                  className={`bg-slate-900 border border-slate-800 border-t-[3px] ${getRarityBorderClass(
                    g.rarity,
                  )} rounded-lg p-3 flex flex-col justify-between gap-2.5`}
                >
                  <div>
                    <div className="h-24 rounded-md bg-slate-950 border border-slate-800 flex items-center justify-center p-2">
                      <GearArtwork gear={g} />
                    </div>
                    <div className="mt-2.5 flex items-center justify-between text-xs text-slate-400">
                      <span className="truncate">{g.subType}</span>
                      {eq && <span className="text-amber-400 font-semibold shrink-0">Equipped</span>}
                    </div>
                    <div className="text-sm font-bold text-slate-100 mt-0.5">{g.name}</div>
                    <p className="text-xs text-slate-400 mt-1 line-clamp-2">{g.desc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => (eq ? onUnequipGearSlot(g.slot) : onEquipGear(g))}
                    className={`w-full px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                      eq
                        ? 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                        : 'bg-sky-600 hover:bg-sky-500 text-white'
                    }`}
                  >
                    {eq ? 'Unequip' : 'Equip Gear'}
                  </button>
                </div>
              );
            })}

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
    </div>
  );
};

