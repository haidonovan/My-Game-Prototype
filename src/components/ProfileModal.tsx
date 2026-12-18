import React, { useState } from 'react';
import { Award, Crosshair, Database, Hammer, Home, Pickaxe, Shield, Sparkles, Trash2, X } from 'lucide-react';
import {
  getItemDisplayName,
  getManorRequirements,
  getSurvivorRankTitle,
} from '../data/gameData';
import { PROGRESSION_UNLOCKS } from '../data/fallForestData';
import { SurvivorProfile } from '../types/game';
import { LocalTestSaveSlot } from '../utils/localDb';

interface ProfileModalProps {
  profile: SurvivorProfile;
  nd: number;
  gb: number;
  inventory: Record<string, number>;
  ownedGunsCount: number;
  testSlots: LocalTestSaveSlot[];
  onRename: (name: string) => void;
  onUpgradeManor: () => void;
  onTrainMasteries: () => void;
  onBuyMissingManorMats: () => void;
  onSaveTestSlot: (label: string) => void;
  onLoadTestSlot: (slot: LocalTestSaveSlot) => void;
  onDeleteTestSlot: (id: string) => void;
  onGrantTestPack: () => void;
  onClose: () => void;
}

function getManorTierLabel(lv: number): string {
  if (lv >= 15) return 'Tier 5 Bio-Steel Citadel';
  if (lv >= 10) return 'Tier 4 Two-Story Fortress';
  if (lv >= 6) return 'Tier 3 Reinforced Watchtower';
  if (lv >= 3) return 'Tier 2 Timber Manor Cabin';
  return 'Tier 1 Outpost Shelter';
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  profile,
  nd,
  gb,
  inventory,
  ownedGunsCount,
  testSlots,
  onRename,
  onUpgradeManor,
  onTrainMasteries,
  onBuyMissingManorMats,
  onSaveTestSlot,
  onLoadTestSlot,
  onDeleteTestSlot,
  onGrantTestPack,
  onClose,
}) => {
  const [nameInput, setNameInput] = useState(profile.name);
  const [slotLabel, setSlotLabel] = useState('');

  const reqs = getManorRequirements(profile.manorLv);
  const isMaxManor = profile.manorLv >= 30;
  const avgMastery = Math.floor((profile.gatherLv + profile.craftLv + profile.combatLv) / 3);
  const minMastery = Math.min(profile.gatherLv, profile.craftLv, profile.combatLv);
  const masteryReady = minMastery >= reqs.reqMastery;

  const missingWood = Math.max(0, reqs.reqWood - (inventory.wood || 0));
  const missingStone = Math.max(0, reqs.reqStone - (inventory.stone || 0));
  const missingIron = Math.max(0, reqs.reqIron - (inventory.pig_iron || 0));
  const missingBlueprint = Math.max(0, reqs.reqBlueprint - (inventory.manor_blueprint || 0));
  const hasAllMats =
    missingWood === 0 &&
    missingStone === 0 &&
    missingIron === 0 &&
    missingBlueprint === 0;
  const ndReady = nd >= reqs.reqNd;

  const maxHp = 100 + profile.manorLv * 35 + profile.gatherLv * 5;
  const evoBonusPct = Math.max(0, profile.manorLv - 1) * 2;
  const gatherYieldBonus = Math.floor(profile.gatherLv / 3);
  const craftDiscount = Math.min(35, profile.craftLv * 2);
  const combatDmgBonus = profile.combatLv * 2;

  const masteryCards = [
    {
      title: 'Gather Mastery',
      lv: profile.gatherLv,
      xp: profile.gatherXp,
      icon: Pickaxe,
      color: 'bg-emerald-500',
      textColor: 'text-emerald-400',
      perk: `+${gatherYieldBonus} bonus drops from Tree, Rock & Hemp · +${profile.gatherLv * 5} Max HP`,
      source: 'Earn EXP by chopping the Tree, mining the Rock, or harvesting Hemp.',
    },
    {
      title: 'Craft Mastery',
      lv: profile.craftLv,
      xp: profile.craftXp,
      icon: Hammer,
      color: 'bg-orange-500',
      textColor: 'text-orange-400',
      perk: `${craftDiscount}% faster Workbench crafting · Higher firearm durability efficiency`,
      source: 'Earn EXP by crafting Workables, Firearms, and upgrading Gun Attachments.',
    },
    {
      title: 'Combat Mastery',
      lv: profile.combatLv,
      xp: profile.combatXp,
      icon: Crosshair,
      color: 'bg-red-500',
      textColor: 'text-red-400',
      perk: `+${combatDmgBonus}% bonus firearm damage · +${Math.min(25, profile.combatLv)}% Crit scaling`,
      source: 'Earn EXP by firing guns and hitting the Tactical Target Dummy on the beach.',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
      <div className="w-full max-w-4xl max-h-[92vh] bg-slate-950 border border-slate-800 rounded-xl flex flex-col overflow-hidden shadow-2xl">
        <div className="px-5 py-3.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-lg font-bold text-amber-400 tracking-wide">
              Manor Control &amp; Survivor Profile
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-xs font-semibold rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            Close
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Identity & Manor Banner */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1.5 flex-1">
              <div className="flex items-center gap-2 text-xs text-slate-400 flex-wrap">
                <Award className="w-4 h-4 text-amber-400" />
                <span>{getSurvivorRankTitle(profile.manorLv)}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num text-amber-400 font-semibold">
                  Manor Lv.{profile.manorLv}/30
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-sky-400 font-semibold">{getManorTierLabel(profile.manorLv)}</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={nameInput}
                  maxLength={24}
                  onChange={(e) => setNameInput(e.target.value)}
                  onBlur={() => {
                    const clean = nameInput.trim();
                    if (clean) onRename(clean);
                    else setNameInput(profile.name);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      const clean = nameInput.trim();
                      if (clean) onRename(clean);
                      (e.target as HTMLInputElement).blur();
                    }
                  }}
                  className="bg-slate-950 border border-slate-800 focus:border-amber-400 rounded-md px-3 py-1.5 text-base font-bold text-slate-100 outline-none w-56"
                />
                <button
                  type="button"
                  onClick={() => {
                    const clean = nameInput.trim();
                    if (clean) onRename(clean);
                  }}
                  className="px-3 py-1.5 rounded-md text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Save Name
                </button>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-3 text-center bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5 font-mono-num">
              <div>
                <div className="text-[11px] text-slate-400">Max HP</div>
                <div className="text-sm font-bold text-emerald-400">{maxHp}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Evo DMG</div>
                <div className="text-sm font-bold text-purple-400">+{evoBonusPct}%</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Guns Owned</div>
                <div className="text-sm font-bold text-sky-400">{ownedGunsCount}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Avg Mastery</div>
                <div className="text-sm font-bold text-amber-400">Lv.{avgMastery}</div>
              </div>
            </div>
          </div>

          {/* Manor Level Upgrade Panel */}
          <div className="bg-slate-900 border border-amber-500/40 rounded-xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-base font-bold text-amber-300">
                  <Home className="w-4 h-4 text-amber-400" />
                  {isMaxManor
                    ? 'Manor Lv.30 — Maximum Sovereign Citadel Reached'
                    : `Upgrade Island Manor: Lv.${profile.manorLv} -> Lv.${reqs.nextLv}`}
                </div>
                <p className="text-xs text-slate-300">
                  Upgrading your Manor evolves the 3D Island Building and permanently boosts all guns &amp; bows (+2% Evo DMG, +3 AP, +35 Max HP per level).
                </p>
              </div>
              {!isMaxManor && (
                <div className="flex items-center gap-2 flex-wrap shrink-0">
                  {!hasAllMats && (
                    <button
                      type="button"
                      onClick={onBuyMissingManorMats}
                      className="px-3 py-2 rounded-md text-xs font-semibold bg-sky-600 hover:bg-sky-500 text-white whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Buy Missing Mats
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={!masteryReady || !hasAllMats || !ndReady}
                    onClick={onUpgradeManor}
                    className="px-4 py-2 rounded-md text-xs font-bold bg-amber-400 hover:bg-amber-300 disabled:opacity-35 disabled:cursor-not-allowed text-slate-950 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Upgrade Manor to Lv.{reqs.nextLv}
                  </button>
                </div>
              )}
            </div>

            {!isMaxManor && (
              <div className="flex flex-wrap gap-3 text-xs font-mono-num pt-2 border-t border-slate-800">
                <span className={masteryReady ? 'text-emerald-400' : 'text-red-400'}>
                  All Masteries Lv.{reqs.reqMastery}+ ({minMastery}/{reqs.reqMastery})
                </span>
                <span className={missingWood === 0 ? 'text-emerald-400' : 'text-red-400'}>
                  {getItemDisplayName('wood')} {inventory.wood || 0}/{reqs.reqWood}
                </span>
                <span className={missingStone === 0 ? 'text-emerald-400' : 'text-red-400'}>
                  {getItemDisplayName('stone')} {inventory.stone || 0}/{reqs.reqStone}
                </span>
                {reqs.reqIron > 0 && (
                  <span className={missingIron === 0 ? 'text-emerald-400' : 'text-red-400'}>
                    {getItemDisplayName('pig_iron')} {inventory.pig_iron || 0}/{reqs.reqIron}
                  </span>
                )}
                {reqs.reqBlueprint > 0 && (
                  <span className={missingBlueprint === 0 ? 'text-emerald-400' : 'text-red-400'}>
                    {getItemDisplayName('manor_blueprint')} {inventory.manor_blueprint || 0}/{reqs.reqBlueprint}
                  </span>
                )}
                <span className={ndReady ? 'text-emerald-400' : 'text-red-400'}>
                  {reqs.reqNd.toLocaleString()} ND
                </span>
              </div>
            )}
          </div>

          {/* 3 Core LifeAfter Mastery Bars + Quick Training */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
                <Shield className="w-4 h-4 text-emerald-400" />
                Survivor Mastery Levels
              </div>
              <button
                type="button"
                disabled={nd < 500}
                onClick={onTrainMasteries}
                className="px-3 py-1.5 rounded-md text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Train All Masteries (+1 Lv · 500 ND)
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {masteryCards.map((m) => {
                const Icon = m.icon;
                return (
                  <div
                    key={m.title}
                    className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
                          <Icon className={`w-4 h-4 ${m.textColor}`} />
                          {m.title}
                        </div>
                        <span className={`font-mono-num text-sm font-bold ${m.textColor}`}>
                          Lv.{m.lv}
                        </span>
                      </div>
                      <div className="mt-2.5 h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                        <div className={`h-full ${m.color}`} style={{ width: `${m.xp}%` }} />
                      </div>
                      <div className="mt-1 flex justify-between text-[11px] font-mono-num text-slate-400">
                        <span>EXP Progress</span>
                        <span>{m.xp} / 100</span>
                      </div>
                      <p className="mt-3 text-xs text-slate-200 leading-relaxed">{m.perk}</p>
                    </div>
                    <p className="text-[11px] text-slate-400 pt-2 border-t border-slate-800/80">
                      {m.source}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Progression & Unlock Milestones */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="text-sm font-bold text-slate-100">
              Progression &amp; Unlock Milestones
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {PROGRESSION_UNLOCKS.map((m) => {
                const currentLv =
                  m.track === 'gather'
                    ? profile.gatherLv
                    : m.track === 'craft'
                    ? profile.craftLv
                    : m.track === 'combat'
                    ? profile.combatLv
                    : profile.manorLv;
                const unlocked = currentLv >= m.reqLv;
                return (
                  <div
                    key={m.id}
                    className={`rounded-lg border px-3 py-2 flex items-start justify-between gap-2 ${
                      unlocked
                        ? 'bg-emerald-950/25 border-emerald-700/50'
                        : 'bg-slate-950 border-slate-800'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-100 truncate">{m.title}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{m.rewardText}</div>
                    </div>
                    <span
                      className={`text-[10px] font-mono-num font-bold shrink-0 ${
                        unlocked ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {unlocked ? 'UNLOCKED' : m.reqLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Lifetime Stats */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 grid grid-cols-2 sm:grid-cols-4 gap-4 font-mono-num">
            <div>
              <div className="text-xs text-slate-400">Resources Gathered</div>
              <div className="text-base font-bold text-emerald-400 mt-0.5">
                {profile.totalGathered.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Items Crafted</div>
              <div className="text-base font-bold text-orange-400 mt-0.5">
                {profile.totalCrafted.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Shots Fired</div>
              <div className="text-base font-bold text-sky-400 mt-0.5">
                {profile.totalShots.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Target Damage Dealt</div>
              <div className="text-base font-bold text-red-400 mt-0.5">
                {profile.totalDamageDealt.toLocaleString()}
              </div>
            </div>
          </div>

          {/* Local Test Database (IndexedDB + localStorage) */}
          <div className="bg-slate-900 border border-sky-500/40 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <div className="flex items-center gap-2 text-sm font-bold text-sky-300">
                  <Database className="w-4 h-4 text-sky-400" />
                  Local Player Database (Testing &amp; Save Slots)
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Auto-saved locally in IndexedDB. Save snapshots to test guns, Horde waves, and upgrades without losing progress.
                </p>
              </div>
              <button
                type="button"
                onClick={onGrantTestPack}
                className="px-3 py-1.5 rounded-md text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                Grant Test Kit (+25k ND/GB, +500 Ammo, +10 Serums)
              </button>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <input
                type="text"
                value={slotLabel}
                maxLength={32}
                placeholder="Snapshot name (e.g. Horde Wave 10 Test)"
                onChange={(e) => setSlotLabel(e.target.value)}
                className="flex-1 min-w-[210px] bg-slate-950 border border-slate-800 focus:border-sky-400 rounded-md px-3 py-1.5 text-xs text-slate-100 outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  onSaveTestSlot(slotLabel || `Save Lv.${profile.manorLv} · ${profile.name}`);
                  setSlotLabel('');
                }}
                className="px-3.5 py-1.5 rounded-md text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                Save Snapshot
              </button>
            </div>

            {testSlots.length === 0 ? (
              <div className="text-xs text-slate-400 bg-slate-950 border border-slate-800 rounded-lg p-3">
                No manual test snapshots saved yet. Your active progress still auto-saves continuously.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {testSlots.map((slot) => (
                  <div
                    key={slot.id}
                    className="bg-slate-950 border border-slate-800 rounded-lg p-3 flex items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-100 truncate">
                        {slot.label}
                      </div>
                      <div className="text-[11px] font-mono-num text-slate-400 mt-0.5 truncate">
                        Manor Lv.{slot.manorLv} · Wave {slot.bestHordeWave} · {slot.gunsCount} Guns ·{' '}
                        {new Date(slot.savedAt).toLocaleTimeString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onLoadTestSlot(slot)}
                        className="px-2.5 py-1 rounded text-[11px] font-semibold bg-amber-400 hover:bg-amber-300 text-slate-950 whitespace-nowrap cursor-pointer"
                      >
                        Load
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTestSlot(slot.id)}
                        aria-label={`Delete ${slot.label}`}
                        className="p-1.5 rounded bg-slate-800 hover:bg-red-900/70 text-slate-300 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Current Currencies Footer */}
          <div className="flex items-center justify-between text-xs text-slate-400 font-mono-num px-1">
            <span>New Dollars: {nd.toLocaleString()} ND</span>
            <span>Gold Bars: {gb.toLocaleString()} GB</span>
          </div>
        </div>
      </div>
    </div>
  );
};
