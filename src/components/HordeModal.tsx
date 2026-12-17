import React from 'react';
import { Award, Shield, ShieldAlert, Skull, Swords, Wrench, X } from 'lucide-react';
import { ZOMBIE_STATS, generateHordeWave, getItemDisplayName } from '../data/gameData';
import { HordeSummary, OwnedWeapon } from '../types/game';

interface HordeModalProps {
  activeWave: number | null;
  bestWave: number;
  totalHordeKills: number;
  coreHp: number;
  coreMaxHp: number;
  maxHp: number;
  equippedWeapon: OwnedWeapon;
  equippedAp: number;
  reserveAmmo: number;
  operationActive: boolean;
  lastSummary: HordeSummary | null;
  onStartHorde: () => void;
  onAbortHorde: () => void;
  onRepairCore: () => void;
  onOpenShop: () => void;
  onClose: () => void;
}

export const HordeModal: React.FC<HordeModalProps> = ({
  activeWave,
  bestWave,
  totalHordeKills,
  coreHp,
  coreMaxHp,
  maxHp,
  equippedWeapon,
  equippedAp,
  reserveAmmo,
  operationActive,
  lastSummary,
  onStartHorde,
  onAbortHorde,
  onRepairCore,
  onOpenShop,
  onClose,
}) => {
  const previewStartWave = activeWave ?? 1;
  const previewWaves = [0, 1, 2, 3, 4].map((offset) => generateHordeWave(previewStartWave + offset));
  const isToolOnly = equippedWeapon.mag === 0 && !equippedWeapon.isMelee;
  const lowAmmo = equippedWeapon.mag > 0 && equippedWeapon.ammo + reserveAmmo < 20;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 p-4">
      <div className="w-full max-w-5xl max-h-[92vh] bg-slate-950 border border-slate-800 rounded-xl flex flex-col overflow-hidden shadow-2xl">
        <div className="px-5 py-3.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="font-display text-lg font-bold text-orange-400 tracking-wide flex items-center gap-2">
              <Shield className="w-4 h-4 text-orange-400" />
              Infected Horde Outpost Defense
            </h2>
            <span className="text-xs font-mono-num text-amber-400 font-semibold">
              Best Wave: {bestWave} · Defeated: {totalHordeKills.toLocaleString()}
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
          {lastSummary && (
            <div className="rounded-xl p-4 border border-orange-500/50 bg-slate-900 space-y-3">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2 text-base font-bold text-slate-100">
                  <Award className="w-5 h-5 text-orange-400" />
                  {lastSummary.reason === 'core_destroyed'
                    ? `Outpost Core Breached on Wave ${lastSummary.highestWaveReached}`
                    : lastSummary.reason === 'player_down'
                    ? `Survivor Overwhelmed on Wave ${lastSummary.highestWaveReached}`
                    : `Retreated from Siege (Waves Cleared: ${lastSummary.wavesCleared})`}
                </div>
                <span className="text-xs font-mono-num text-slate-300">
                  Infected Defeated: {lastSummary.kills} · Waves Cleared: {lastSummary.wavesCleared}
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
                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800 text-xs font-mono-num text-slate-200">
                  {Object.entries(lastSummary.items).map(([id, qty]) => (
                    <span
                      key={id}
                      className="bg-slate-950 border border-slate-800 px-2.5 py-1 rounded"
                    >
                      {getItemDisplayName(id)} x{qty}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row justify-between gap-4">
            <div className="space-y-2 flex-1">
              <div className="text-xs font-bold uppercase tracking-wider text-orange-400">
                Endless Escalating Siege Mode
              </div>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Defend the central Outpost Generator Core from increasingly dangerous zombie waves.
                Shamblers and Riot Infected try to smash the Core while Screechers and Boss Tyrants
                hunt you directly. Repair the Core with [V] and heal with [H] between waves.
              </p>

              {(isToolOnly || lowAmmo || operationActive) && (
                <div className="flex items-center gap-2 text-xs text-amber-300 pt-1">
                  <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>
                    {operationActive
                      ? 'Story Area Operation is active right now — finish or evacuate it before starting Horde Defense.'
                      : isToolOnly
                      ? 'Tip: Equip a gun, bow, or melee weapon before starting Wave 1.'
                      : 'Tip: Reserve ammo is low — grab an Ammo Box in the Shop for longer waves.'}
                  </span>
                </div>
              )}
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-lg p-3.5 min-w-[260px] flex flex-col justify-between gap-3 font-mono-num">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <div className="text-slate-400">Outpost Core HP</div>
                  <div className="text-orange-400 font-bold text-sm">
                    {coreHp} / {coreMaxHp}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Survivor HP</div>
                  <div className="text-emerald-400 font-bold text-sm">{maxHp}</div>
                </div>
                <div>
                  <div className="text-slate-400">Weapon AP</div>
                  <div className="text-amber-400 font-bold text-sm">{equippedAp}</div>
                </div>
                <div>
                  <div className="text-slate-400">Reserve Ammo</div>
                  <div className="text-sky-400 font-bold text-sm">{reserveAmmo}</div>
                </div>
              </div>

              {activeWave === null ? (
                <button
                  type="button"
                  disabled={operationActive}
                  onClick={onStartHorde}
                  className="w-full px-4 py-2.5 rounded-md text-xs font-bold bg-orange-600 hover:bg-orange-500 disabled:opacity-40 disabled:cursor-not-allowed text-white flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <Swords className="w-4 h-4" />
                  Start Horde Wave 1
                </button>
              ) : (
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full px-4 py-2 rounded-md text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white whitespace-nowrap cursor-pointer"
                  >
                    Resume Wave {activeWave}
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={onRepairCore}
                      className="px-2.5 py-1.5 rounded-md text-xs font-semibold bg-sky-700 hover:bg-sky-600 text-white flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      Repair Core
                    </button>
                    <button
                      type="button"
                      onClick={onAbortHorde}
                      className="px-2.5 py-1.5 rounded-md text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 whitespace-nowrap cursor-pointer"
                    >
                      Retreat
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-slate-300">
              Upcoming Wave Escalation Preview (Boss Assault Every 5th Wave)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {previewWaves.map((w) => (
                <div
                  key={w.wave}
                  className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 ${
                    activeWave === w.wave
                      ? 'bg-slate-900 border-orange-500'
                      : 'bg-slate-900 border-slate-800'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-sm font-bold flex items-center gap-1.5 ${
                          w.isBossWave ? 'text-rose-400' : 'text-amber-300'
                        }`}
                      >
                        {w.isBossWave && <Skull className="w-4 h-4 text-rose-400" />}
                        {w.title}
                      </span>
                      <span className="text-[11px] font-mono-num text-slate-400">
                        {w.hpMult}x HP
                      </span>
                    </div>
                    <div className="text-xs text-slate-300 font-mono-num">
                      {w.enemies
                        .map((e) => `${e.count}x ${ZOMBIE_STATS[e.kind].name}`)
                        .join(' + ')}
                    </div>
                  </div>
                  <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] font-mono-num">
                    <span className="text-emerald-400 font-semibold">+{w.clearNd} ND</span>
                    <span className="text-amber-400 font-semibold">+{w.clearGb} GB</span>
                    <span className="text-sky-400">
                      {w.clearDrops.map((d) => `${d.qty}x ${getItemDisplayName(d.id)}`).slice(0, 2).join(', ')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
