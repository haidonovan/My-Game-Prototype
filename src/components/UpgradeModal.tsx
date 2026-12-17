import React, { useState } from 'react';
import { Cpu, Flame, Layers, Palette, Shield, Sparkles, Star, Wrench, X, Zap } from 'lucide-react';
import {
  AFFIX_LIST,
  EDITION_INFO,
  EDITION_ORDER,
  ENERGIZE_LIST,
  MUTATION_CORES,
  PAINT_SWATCHES,
  getEffectiveWeaponStats,
  getItemDisplayName,
} from '../data/gameData';
import { EnergizeType, MutationCore, OwnedWeapon, WeaponEdition } from '../types/game';
import { getRarityBorderClass, WeaponArtwork } from './ItemArtwork';

interface UpgradeModalProps {
  ownedWeapons: OwnedWeapon[];
  equippedIdx: number;
  manorLv: number;
  nd: number;
  gb: number;
  inventory: Record<string, number>;
  onSelectWeapon: (idx: number) => void;
  onStarUp: (idx: number) => void;
  onEnhanceUp: (idx: number) => void;
  onResearchUp: (idx: number) => void;
  onUpgradeAttachment: (idx: number, slot: 'muzzle' | 'stock' | 'sight') => void;
  onSwitchOrUnlockEdition: (idx: number, targetEdition: WeaponEdition) => void;
  onChangePaint: (idx: number, paintHex: string) => void;
  onRerollAffix: (idx: number) => void;
  onSelectCore: (idx: number, core: MutationCore) => void;
  onSelectEnergize: (idx: number, energize: EnergizeType) => void;
  onApplyToAll: (
    action: 'skin' | 'core' | 'energize' | 'enhance' | 'repair',
    sourceIdx: number,
  ) => void;
  onOpenShop: () => void;
  onClose: () => void;
}

export const UpgradeModal: React.FC<UpgradeModalProps> = ({
  ownedWeapons,
  equippedIdx,
  manorLv,
  nd,
  gb,
  inventory,
  onSelectWeapon,
  onStarUp,
  onEnhanceUp,
  onResearchUp,
  onUpgradeAttachment,
  onSwitchOrUnlockEdition,
  onChangePaint,
  onRerollAffix,
  onSelectCore,
  onSelectEnergize,
  onApplyToAll,
  onOpenShop,
  onClose,
}) => {
  const combatGear = ownedWeapons
    .map((w, idx) => ({ w, idx }))
    .filter(({ w }) => w.mag > 0 || w.isMelee);

  const defaultIdx = combatGear.some((f) => f.idx === equippedIdx)
    ? equippedIdx
    : combatGear[0]?.idx ?? -1;

  const [selectedIdx, setSelectedIdx] = useState<number>(defaultIdx);
  const currentEntry = combatGear.find((f) => f.idx === selectedIdx) || combatGear[0];

  const renderMatRow = (id: string, req: number) => {
    const have = inventory[id] || 0;
    const ok = have >= req;
    return (
      <span key={id} className={`font-mono-num text-xs ${ok ? 'text-emerald-400' : 'text-red-400'}`}>
        {getItemDisplayName(id)} {have}/{req}
      </span>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
      <div className="w-full max-w-6xl h-[min(820px,94vh)] bg-slate-950 border border-slate-800 rounded-xl flex flex-col overflow-hidden shadow-2xl">
        <div className="px-5 py-3.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="font-display text-lg font-bold text-amber-400 tracking-wide">
              Formula, Cores, Skins &amp; Universal Gun Upgrade Station
            </h2>
            <span className="text-xs text-slate-400 font-mono-num">
              ND {nd.toLocaleString()} · GB {gb.toLocaleString()} · Manor Lv.{manorLv} (+{(manorLv - 1) * 2}% Evo)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenShop}
              className="px-3 py-1.5 text-xs font-semibold rounded-md bg-amber-400 hover:bg-amber-300 text-slate-950 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Buy Upgrade Mats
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

        {!currentEntry ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center gap-3">
            <p className="text-slate-300 text-sm">
              You do not own any firearms, bows, or melee weapons yet. Buy or craft one in the Shop or Workbench first.
            </p>
            <button
              type="button"
              onClick={onOpenShop}
              className="px-4 py-2 rounded-md text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer"
            >
              Open Trade Shop
            </button>
          </div>
        ) : (
          <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
            {/* Left Owned Gear List */}
            <aside className="w-full md:w-64 border-b md:border-b-0 md:border-r border-slate-800 bg-slate-900/50 overflow-y-auto p-3 flex md:flex-col gap-2 shrink-0">
              {combatGear.map(({ w, idx }) => {
                const active = idx === currentEntry.idx;
                const ed = EDITION_INFO[w.edition || 'standard'] || EDITION_INFO.standard;
                const wStats = getEffectiveWeaponStats(w, manorLv);
                return (
                  <button
                    key={`${w.id}-${idx}`}
                    type="button"
                    onClick={() => {
                      setSelectedIdx(idx);
                      onSelectWeapon(idx);
                    }}
                    className={`min-w-[185px] md:min-w-0 text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'bg-slate-800 border-amber-400'
                        : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className={ed.badgeClass}>{ed.shortLabel}</span>
                      <span className="text-amber-400 font-mono-num">
                        {'★'.repeat(w.stars || 1)}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-slate-100 mt-0.5 truncate">
                      {w.name} {w.enhanceLv ? `+${w.enhanceLv}` : ''}
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-mono-num text-slate-400 mt-0.5">
                      <span>GS {wStats.gearScore}</span>
                      <span>R.{w.researchLv || 1}</span>
                    </div>
                  </button>
                );
              })}
            </aside>

            {/* Right Upgrade & Skin Controls */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {(() => {
                const { w, idx } = currentEntry;
                const stats = getEffectiveWeaponStats(w, manorLv);
                const stars = w.stars || 1;
                const enh = w.enhanceLv || 0;
                const resLv = w.researchLv || 1;
                const att = w.attachments || { muzzle: 1, stock: 1, sight: 1 };
                const edition = w.edition || 'standard';
                const unlockedEditions = w.unlockedEditions || ['standard', edition];
                const edInfo = EDITION_INFO[edition] || EDITION_INFO.standard;
                const affixObj = AFFIX_LIST.find((a) => a.name === w.affix);
                const coreMeta = MUTATION_CORES.find((c) => c.id === (w.mutationCore || 'None')) || MUTATION_CORES[0];

                const shardReq = stars * 5;
                const starGbCost = stars * 400;
                const enhMechReq = 2 + Math.floor(enh / 3);
                const enhPartReq = 1 + Math.floor(enh / 4);
                const enhNdCost = (enh + 1) * 200;
                const resShardReq = 2 + Math.floor(resLv / 5);
                const resGbCost = 180 + resLv * 40;

                return (
                  <>
                    {/* Top Weapon Summary */}
                    <div
                      className={`bg-slate-900 border border-slate-800 border-t-[3px] ${getRarityBorderClass(
                        w.rarity,
                      )} rounded-lg p-4 flex flex-col sm:flex-row gap-4 items-center`}
                    >
                      <div className="w-48 h-26 rounded-md bg-slate-950 border border-slate-800 flex items-center justify-center p-2 shrink-0">
                        <WeaponArtwork
                          id={w.id}
                          edition={edition}
                          paintHex={w.paintHex}
                          uid="upg"
                        />
                      </div>
                      <div className="flex-1 w-full">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <h3 className="text-base font-bold text-slate-100">
                            {w.name} {enh > 0 ? `+${enh}` : ''}
                          </h3>
                          <div className="flex items-center gap-3 font-mono-num">
                            <span className="text-xs font-bold text-emerald-400">
                              GS {stats.gearScore}
                            </span>
                            <span className="text-amber-400 text-sm">
                              {'★'.repeat(stars)}
                              <span className="text-slate-600">{'★'.repeat(5 - stars)}</span>
                            </span>
                          </div>
                        </div>
                        <div className="mt-1 text-xs text-slate-400 flex items-center gap-2 flex-wrap">
                          <span className={edInfo.badgeClass}>{edInfo.label}</span>
                          <span aria-hidden="true">·</span>
                          <span className={coreMeta.badgeClass}>{coreMeta.label}</span>
                          <span aria-hidden="true">·</span>
                          <span>Energize: {w.energize || 'None'}</span>
                          <span aria-hidden="true">·</span>
                          <span>Affix: {w.affix || 'None'}</span>
                          {affixObj && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-sky-300">{affixObj.bonusDesc}</span>
                            </>
                          )}
                        </div>

                        <div className="mt-3 grid grid-cols-2 sm:grid-cols-5 gap-3 pt-3 border-t border-slate-800 text-xs font-mono-num">
                          <div>
                            <div className="text-slate-400">Damage</div>
                            <div className="text-red-400 font-bold text-sm">{stats.totalDmg}</div>
                          </div>
                          <div>
                            <div className="text-slate-400">Attack Power</div>
                            <div className="text-orange-400 font-bold text-sm">
                              {stats.attackPower}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-400">Crit Chance</div>
                            <div className="text-amber-400 font-bold text-sm">
                              {stats.critChance}%
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-400">Research</div>
                            <div className="text-purple-400 font-bold text-sm">Lv.{resLv}/50</div>
                          </div>
                          <div>
                            <div className="text-slate-400">{w.isMelee ? 'Class' : 'Magazine'}</div>
                            <div className="text-sky-400 font-bold text-sm">
                              {w.isMelee ? w.type : `${stats.effectiveMag} rds`}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Batch Apply to ALL Owned Guns */}
                    <div className="bg-slate-900 border border-slate-800 rounded-lg p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
                        <Layers className="w-4 h-4 text-amber-400 shrink-0" />
                        <span>Apply Features Across All {combatGear.length} Owned Weapons:</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => onApplyToAll('skin', idx)}
                          className="px-2.5 py-1.5 rounded text-[11px] font-semibold bg-purple-700 hover:bg-purple-600 text-white whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Sync Skin &amp; Paint to All
                        </button>
                        <button
                          type="button"
                          onClick={() => onApplyToAll('core', idx)}
                          className="px-2.5 py-1.5 rounded text-[11px] font-semibold bg-cyan-700 hover:bg-cyan-600 text-white whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Sync Core to All
                        </button>
                        <button
                          type="button"
                          onClick={() => onApplyToAll('energize', idx)}
                          className="px-2.5 py-1.5 rounded text-[11px] font-semibold bg-amber-600 hover:bg-amber-500 text-slate-950 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Sync Energize to All
                        </button>
                        <button
                          type="button"
                          onClick={() => onApplyToAll('enhance', idx)}
                          className="px-2.5 py-1.5 rounded text-[11px] font-semibold bg-sky-600 hover:bg-sky-500 text-white whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Enhance All +1
                        </button>
                        <button
                          type="button"
                          onClick={() => onApplyToAll('repair', idx)}
                          className="px-2.5 py-1.5 rounded text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-500 text-white whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Repair All (400 ND)
                        </button>
                      </div>
                    </div>

                    {/* 1. Skin Editions & Custom Color Finish */}
                    <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-4">
                      <div>
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
                            <Shield className="w-4 h-4 text-purple-400" />
                            LifeAfter Skin Editions &amp; Color Finishes
                          </div>
                          <span className="text-xs text-slate-400">
                            Unlock costs 2 Polymer + 2 Film Fabric + 800 GB (unlocked skins switch free)
                          </span>
                        </div>

                        <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                          {EDITION_ORDER.map((edKey) => {
                            const meta = EDITION_INFO[edKey];
                            const isUnlocked = unlockedEditions.includes(edKey);
                            const isEquipped = edition === edKey;
                            const canUnlock =
                              (inventory.polymer_coating || 0) >= 2 &&
                              (inventory.film_fabric || 0) >= 2 &&
                              gb >= 800;

                            return (
                              <button
                                key={edKey}
                                type="button"
                                disabled={!isUnlocked && !canUnlock}
                                onClick={() => onSwitchOrUnlockEdition(idx, edKey)}
                                className={`p-2 rounded-lg border text-left flex flex-col gap-1 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                                  isEquipped
                                    ? 'bg-slate-800 border-amber-400'
                                    : 'bg-slate-950 border-slate-800 hover:border-slate-600'
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <span
                                    className="w-3.5 h-3.5 rounded-full border border-white/30"
                                    style={{ backgroundColor: meta.swatchHex }}
                                  />
                                  <span className="text-[10px] font-semibold text-slate-400">
                                    {isEquipped ? 'Active' : isUnlocked ? 'Switch' : 'Unlock'}
                                  </span>
                                </div>
                                <div className={`text-[11px] font-bold truncate ${meta.badgeClass}`}>
                                  {meta.shortLabel}
                                </div>
                                <div className="text-[10px] text-slate-400 font-mono-num">
                                  +{Math.round((meta.dmgMult - 1) * 100)}% DMG
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-800">
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-200 mb-2">
                          <Palette className="w-3.5 h-3.5 text-sky-400" />
                          Custom Receiver Paint Detail (Instant 3D Viewmodel Preview)
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {PAINT_SWATCHES.map((sw) => {
                            const active = (w.paintHex || '') === sw.hex;
                            return (
                              <button
                                key={sw.name}
                                type="button"
                                onClick={() => onChangePaint(idx, sw.hex)}
                                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer border ${
                                  active
                                    ? 'bg-slate-800 border-sky-400 text-sky-300'
                                    : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                                }`}
                              >
                                <span
                                  className="w-3 h-3 rounded-full border border-white/30"
                                  style={{
                                    background:
                                      sw.hex || 'linear-gradient(135deg, #475569 50%, #1e293b 50%)',
                                  }}
                                />
                                {sw.name}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* 2. Mutation Core & Tactical Energize */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
                            <Flame className="w-4 h-4 text-cyan-400" />
                            Mutation Core (Elemental Rounds)
                          </div>
                          <span className="text-[11px] font-mono-num text-slate-400">
                            500 ND to equip
                          </span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {MUTATION_CORES.map((c) => {
                            const active = (w.mutationCore || 'None') === c.id;
                            return (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => onSelectCore(idx, c.id)}
                                className={`p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-slate-800 border-cyan-400'
                                    : 'bg-slate-950 border-slate-800 hover:border-slate-600'
                                }`}
                              >
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className="w-2.5 h-2.5 rounded-full shrink-0"
                                    style={{ backgroundColor: c.swatchHex }}
                                  />
                                  <span className={`text-[11px] font-bold truncate ${c.badgeClass}`}>
                                    {c.id}
                                  </span>
                                </div>
                                <div className="text-[10px] text-slate-400 font-mono-num mt-1">
                                  +{Math.round((c.dmgMult - 1) * 100)}% DMG · +{c.critBonus}% Crit
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
                            <Zap className="w-4 h-4 text-amber-400" />
                            Weapon Energize Buff
                          </div>
                          <span className="text-[11px] font-mono-num text-slate-400">
                            400 ND to activate
                          </span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {ENERGIZE_LIST.map((e) => {
                            const active = (w.energize || 'None') === e.id;
                            return (
                              <button
                                key={e.id}
                                type="button"
                                onClick={() => onSelectEnergize(idx, e.id)}
                                className={`p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-slate-800 border-amber-400'
                                    : 'bg-slate-950 border-slate-800 hover:border-slate-600'
                                }`}
                              >
                                <div className="text-[11px] font-bold text-slate-100 truncate">
                                  {e.label}
                                </div>
                                <div className="text-[10px] text-slate-400 mt-0.5 leading-tight">
                                  {e.desc}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* 3. Formula Star-Up, Enhancement & Special Research */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                      <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 flex flex-col justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
                            <Star className="w-4 h-4 text-amber-400" />
                            Formula Star-Up ({stars}★ / 5★)
                          </div>
                          <p className="text-xs text-slate-400 mt-1">
                            +10% Damage and +1 Mag capacity per star.
                          </p>
                          {stars < 5 ? (
                            <div className="mt-2.5 flex flex-wrap gap-3">
                              {renderMatRow('formula_shard', shardReq)}
                              <span
                                className={`font-mono-num text-xs ${
                                  gb >= starGbCost ? 'text-amber-400' : 'text-red-400'
                                }`}
                              >
                                {starGbCost} GB
                              </span>
                            </div>
                          ) : (
                            <p className="mt-2 text-xs font-semibold text-amber-400">
                              Maximum Formula Star Rating Reached
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          disabled={
                            stars >= 5 ||
                            (inventory.formula_shard || 0) < shardReq ||
                            gb < starGbCost
                          }
                          onClick={() => onStarUp(idx)}
                          className="w-full px-3 py-2 rounded-md text-xs font-semibold bg-amber-400 hover:bg-amber-300 disabled:opacity-35 disabled:cursor-not-allowed text-slate-950 cursor-pointer"
                        >
                          {stars >= 5 ? 'Maxed (5★)' : `Upgrade to ${stars + 1}★`}
                        </button>
                      </div>

                      <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 flex flex-col justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
                            <Wrench className="w-4 h-4 text-sky-400" />
                            Enhancement (+{enh} / +20)
                          </div>
                          <p className="text-xs text-slate-400 mt-1">
                            +4% Damage and +3 Attack Power per level.
                          </p>
                          {enh < 20 ? (
                            <div className="mt-2.5 flex flex-wrap gap-3">
                              {renderMatRow('mech_material', enhMechReq)}
                              {renderMatRow('weapon_part', enhPartReq)}
                              <span
                                className={`font-mono-num text-xs ${
                                  nd >= enhNdCost ? 'text-emerald-400' : 'text-red-400'
                                }`}
                              >
                                {enhNdCost} ND
                              </span>
                            </div>
                          ) : (
                            <p className="mt-2 text-xs font-semibold text-sky-400">
                              Maximum Enhancement Level (+20)
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          disabled={
                            enh >= 20 ||
                            (inventory.mech_material || 0) < enhMechReq ||
                            (inventory.weapon_part || 0) < enhPartReq ||
                            nd < enhNdCost
                          }
                          onClick={() => onEnhanceUp(idx)}
                          className="w-full px-3 py-2 rounded-md text-xs font-semibold bg-sky-600 hover:bg-sky-500 disabled:opacity-35 disabled:cursor-not-allowed text-white cursor-pointer"
                        >
                          {enh >= 20 ? 'Maxed (+20)' : `Enhance to +${enh + 1}`}
                        </button>
                      </div>

                      <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 flex flex-col justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
                            <Cpu className="w-4 h-4 text-purple-400" />
                            Special Research (Lv.{resLv}/50)
                          </div>
                          <p className="text-xs text-slate-400 mt-1">
                            +2.5% Damage &amp; +2 Attack Power per Research level.
                          </p>
                          {resLv < 50 ? (
                            <div className="mt-2.5 flex flex-wrap gap-3">
                              {renderMatRow('formula_shard', resShardReq)}
                              <span
                                className={`font-mono-num text-xs ${
                                  gb >= resGbCost ? 'text-amber-400' : 'text-red-400'
                                }`}
                              >
                                {resGbCost} GB
                              </span>
                            </div>
                          ) : (
                            <p className="mt-2 text-xs font-semibold text-purple-400">
                              Maximum Special Research (Lv.50)
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          disabled={
                            resLv >= 50 ||
                            (inventory.formula_shard || 0) < resShardReq ||
                            gb < resGbCost
                          }
                          onClick={() => onResearchUp(idx)}
                          className="w-full px-3 py-2 rounded-md text-xs font-semibold bg-purple-600 hover:bg-purple-500 disabled:opacity-35 disabled:cursor-not-allowed text-white cursor-pointer"
                        >
                          {resLv >= 50 ? 'Maxed (Lv.50)' : `Research Lv.${resLv + 1}`}
                        </button>
                      </div>
                    </div>

                    {/* 4. Weapon Attachments (Muzzle, Stock, Sight) */}
                    <div className="bg-slate-900 border border-slate-800 rounded-lg p-4">
                      <div className="text-sm font-bold text-slate-100">
                        Tactical Attachments (Muzzle · Stock · Sight)
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Upgrades up to Lv.10 using Mechanical Materials &amp; adds visible 3D barrel/optic parts.
                      </p>
                      <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {(
                          [
                            {
                              slot: 'muzzle' as const,
                              title: 'Precision Muzzle',
                              bonus: '+4% Damage / Lv',
                              lv: att.muzzle,
                            },
                            {
                              slot: 'stock' as const,
                              title: 'Light Stock',
                              bonus: '-6% Spread & +2% Crit / Lv',
                              lv: att.stock,
                            },
                            {
                              slot: 'sight' as const,
                              title: 'Tactical Sight',
                              bonus: '+2.5% Fire Rate & +2% Crit / Lv',
                              lv: att.sight,
                            },
                          ] as const
                        ).map((item) => {
                          const reqMat = item.lv * 2;
                          const maxLv = item.lv >= 10;
                          const enough = (inventory.mech_material || 0) >= reqMat;
                          return (
                            <div
                              key={item.slot}
                              className="bg-slate-950 border border-slate-800 rounded-lg p-3 flex flex-col justify-between gap-2.5"
                            >
                              <div>
                                <div className="flex items-center justify-between text-xs">
                                  <span className="font-bold text-slate-100">{item.title}</span>
                                  <span className="text-sky-400 font-mono-num">
                                    Lv.{item.lv}/10
                                  </span>
                                </div>
                                <div className="text-[11px] text-slate-400 mt-1">{item.bonus}</div>
                                {!maxLv && (
                                  <div className="mt-2">
                                    {renderMatRow('mech_material', reqMat)}
                                  </div>
                                )}
                              </div>
                              <button
                                type="button"
                                disabled={maxLv || !enough}
                                onClick={() => onUpgradeAttachment(idx, item.slot)}
                                className="w-full px-2.5 py-1.5 rounded-md text-xs font-semibold bg-slate-800 hover:bg-sky-600 disabled:opacity-35 disabled:cursor-not-allowed text-white cursor-pointer"
                              >
                                {maxLv ? 'Maxed' : 'Upgrade Part'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* 5. Formula Affix Modification */}
                    <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
                          <Sparkles className="w-4 h-4 text-rose-400" />
                          Formula Affix Modification ({w.affix || 'None'})
                        </div>
                        <p className="text-xs text-slate-400 mt-1">
                          Recalibrate weapon perk (Devastate, Bloodbath, Unparalleled, Infected Slayer, Precision).
                        </p>
                        <div className="mt-2 flex flex-wrap gap-3">
                          {renderMatRow('formula_shard', 4)}
                          <span
                            className={`font-mono-num text-xs ${
                              nd >= 300 ? 'text-emerald-400' : 'text-red-400'
                            }`}
                          >
                            300 ND
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={(inventory.formula_shard || 0) < 4 || nd < 300}
                        onClick={() => onRerollAffix(idx)}
                        className="px-4 py-2 rounded-md text-xs font-semibold bg-rose-600 hover:bg-rose-500 disabled:opacity-35 disabled:cursor-not-allowed text-white whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Modify / Reroll Perk
                      </button>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
