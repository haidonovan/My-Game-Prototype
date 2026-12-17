import React from 'react';
import { Award, Crosshair, Package, Radio, ShieldAlert, Skull, Swords, X } from 'lucide-react';
import { OPERATION_CHAPTER, ZOMBIE_STATS, getItemDisplayName } from '../data/gameData';
import { OperationLootSummary, OwnedWeapon } from '../types/game';

interface OperationModalProps {
  activeStage: number | null;
  operationsCleared: number;
  maxHp: number;
  equippedWeapon: OwnedWeapon;
  equippedAp: number;
  reserveAmmo: number;
  lastSummary: OperationLootSummary | null;
  onStartOperation: () => void;
  onAbortOperation: () => void;
  onOpenShop: () => void;
  onClose: () => void;
}

export const OperationModal: React.FC<OperationModalProps> = ({
  activeStage,
  operationsCleared,
  maxHp,
  equippedWeapon,
  equippedAp,
  reserveAmmo,
  lastSummary,
  onStartOperation,
  onAbortOperation,
  onOpenShop,
  onClose,
}) => {
  const isToolOnly = equippedWeapon.mag === 0 && !equippedWeapon.isMelee;
  const lowAmmo = equippedWeapon.mag > 0 && equippedWeapon.ammo + reserveAmmo < 15;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 p-4">
      <div className="w-full max-w-5xl max-h-[92vh] bg-slate-950 border border-slate-800 rounded-xl flex flex-col overflow-hidden shadow-2xl">
        <div className="px-5 py-3.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="font-display text-lg font-bold text-rose-400 tracking-wide flex items-center gap-2">
              <Radio className="w-4 h-4 text-rose-400" />
              {OPERATION_CHAPTER.title}
            </h2>
            <span className="text-xs font-mono-num text-amber-400 font-semibold">
              Cleared: {operationsCleared}x
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenShop}
              className="px-3 py-1.5 text-xs font-semibold rounded-md bg-amber-400 hover:bg-amber-300 text-slate-950 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Gear &amp; Ammo Shop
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
          {/* Loot Report Banner after Victory or Evacuation */}
          {lastSummary && (
            <div
              className={`rounded-xl p-4 border space-y-3 ${
                lastSummary.victory
                  ? 'bg-emerald-950/35 border-emerald-500/60'
                  : 'bg-slate-900 border-amber-500/50'
              }`}
            >
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2 text-base font-bold text-slate-100">
                  <Award
                    className={`w-5 h-5 ${
                      lastSummary.victory ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  />
                  {lastSummary.victory
                    ? 'Operation Cleared! Bio-Vault Loot Secured'
                    : 'Evacuated to Camp — Field Loot Kept'}
                </div>
                <span className="text-xs font-mono-num text-slate-300">
                  Infected Eliminated: {lastSummary.kills}
                </span>
              </div>

              <div className="flex flex-wrap gap-4 text-xs font-mono-num">
                <span className="text-emerald-400 font-bold">
                  +{lastSummary.ndEarned.toLocaleString()} ND
                </span>
                <span className="text-amber-400 font-bold">
                  +{lastSummary.gbEarned.toLocaleString()} GB
                </span>
                <span className="text-sky-400 font-bold">
                  +{lastSummary.ammoEarned} Reserve Ammo
                </span>
              </div>

              {Object.keys(lastSummary.items).length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800/80 text-xs font-mono-num text-slate-200">
                  {Object.entries(lastSummary.items).map(([id, qty]) => (
                    <span
                      key={id}
                      className="bg-slate-950/90 border border-slate-800 px-2.5 py-1 rounded"
                    >
                      {getItemDisplayName(id)} x{qty}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Story Intro & Readiness Bar */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row justify-between gap-4">
            <div className="space-y-2 flex-1">
              <div className="text-xs font-bold uppercase tracking-wider text-rose-400">
                {OPERATION_CHAPTER.subtitle}
              </div>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {OPERATION_CHAPTER.lore}
              </p>

              {(isToolOnly || lowAmmo) && (
                <div className="flex items-center gap-2 text-xs text-amber-300 pt-1">
                  <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>
                    {isToolOnly
                      ? 'Tip: Equip a gun, bow, or melee weapon (or buy one in the Shop) before deploying!'
                      : 'Tip: Your reserve ammo is low — grab an Ammo Box in the Shop before fighting the Boss.'}
                  </span>
                </div>
              )}
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-lg p-3.5 min-w-[240px] flex flex-col justify-between gap-3 font-mono-num">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <div className="text-slate-400">Survivor HP</div>
                  <div className="text-emerald-400 font-bold text-sm">{maxHp}</div>
                </div>
                <div>
                  <div className="text-slate-400">Weapon AP</div>
                  <div className="text-orange-400 font-bold text-sm">{equippedAp}</div>
                </div>
                <div>
                  <div className="text-slate-400">Equipped</div>
                  <div className="text-slate-100 font-semibold truncate">{equippedWeapon.name}</div>
                </div>
                <div>
                  <div className="text-slate-400">Reserve Ammo</div>
                  <div className="text-sky-400 font-bold text-sm">{reserveAmmo}</div>
                </div>
              </div>

              {activeStage === null ? (
                <button
                  type="button"
                  onClick={onStartOperation}
                  className="w-full px-4 py-2.5 rounded-md text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Swords className="w-4 h-4" />
                  Deploy to Operation
                </button>
              ) : (
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full px-4 py-2 rounded-md text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                  >
                    Resume Stage {activeStage}/4
                  </button>
                  <button
                    type="button"
                    onClick={onAbortOperation}
                    className="w-full px-3 py-1.5 rounded-md text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                  >
                    Evacuate / Abort Run
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* 4-Stage Story Chapter Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {OPERATION_CHAPTER.stages.map((st) => {
              const isCurrent = activeStage === st.stage;
              const isDone = activeStage !== null && st.stage < activeStage;
              const isBossStage = st.enemies.some((e) => e.kind === 'boss');
              return (
                <div
                  key={st.stage}
                  className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                    isCurrent
                      ? 'bg-slate-900 border-rose-500'
                      : isDone
                      ? 'bg-slate-900/60 border-emerald-600/60'
                      : 'bg-slate-900 border-slate-800'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-sm font-bold flex items-center gap-1.5 ${
                          isBossStage ? 'text-rose-400' : 'text-amber-300'
                        }`}
                      >
                        {isBossStage ? (
                          <Skull className="w-4 h-4 text-rose-400" />
                        ) : (
                          <Crosshair className="w-4 h-4 text-amber-400" />
                        )}
                        {st.title}
                      </span>
                      {isCurrent && (
                        <span className="text-[11px] font-bold text-rose-400">ACTIVE</span>
                      )}
                      {isDone && (
                        <span className="text-[11px] font-bold text-emerald-400">CLEARED</span>
                      )}
                    </div>

                    <p className="text-xs text-slate-300 italic leading-relaxed">{st.radioMsg}</p>

                    <div className="text-[11px] text-slate-400 font-mono-num pt-1">
                      Hostiles:{' '}
                      {st.enemies
                        .map((e) => `${e.count}x ${ZOMBIE_STATS[e.kind].name}`)
                        .join(' + ')}
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-slate-800/80 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-mono-num">
                      <span className="text-slate-400 flex items-center gap-1">
                        <Package className="w-3.5 h-3.5 text-sky-400" />
                        Stage Rewards:
                      </span>
                      <span>
                        <span className="text-emerald-400 font-bold">+{st.clearNd} ND</span>
                        <span className="text-slate-600 mx-1.5">·</span>
                        <span className="text-amber-400 font-bold">+{st.clearGb} GB</span>
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 text-[11px] font-mono-num text-slate-300">
                      {st.clearDrops.map((d) => (
                        <span
                          key={d.id}
                          className="bg-slate-950 border border-slate-800 px-2 py-0.5 rounded"
                        >
                          {getItemDisplayName(d.id)} x{d.qty}
                        </span>
                      ))}
                    </div>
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
