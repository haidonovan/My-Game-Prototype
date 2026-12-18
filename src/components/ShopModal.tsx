import React, { useState } from 'react';
import { Eye, Search, X } from 'lucide-react';
import {
  EDITION_INFO,
  EDITION_ORDER,
  GEAR_DB,
  GUNS_DB,
  PAINT_SWATCHES,
  RESOURCES_DB,
  SHOP_SUBCATEGORIES,
} from '../data/gameData';
import {
  EquippedLoadout,
  GearItem,
  GunItem,
  OwnedWeapon,
  ShopTab,
  WeaponEdition,
} from '../types/game';
import { getWeaponFullStats } from '../data/weaponCatalogue';
import { getWeaponRegistryEntry } from '../three/weaponModelRegistry';
import { GearArtwork, getRarityBorderClass, ResourceArtwork, WeaponArtwork } from './ItemArtwork';

interface ShopModalProps {
  nd: number;
  gb: number;
  inventory: Record<string, number>;
  ownedWeapons: OwnedWeapon[];
  ownedGearIds: string[];
  equippedLoadout: EquippedLoadout;
  onBuyGunOrSupply: (id: string, edition?: WeaponEdition, paintHex?: string) => void;
  onBuyGear: (id: string) => void;
  onEquipGear: (gear: GearItem) => void;
  onBuyResource: (id: string, qty: number) => void;
  onSellResource: (id: string, qty: number) => void;
  onAddSandboxFunds: () => void;
  onClose: () => void;
}

const SHOP_TABS: { key: ShopTab; label: string }[] = [
  { key: 'guns', label: 'Guns & Armory' },
  { key: 'gear', label: 'Armor, Drones & Bags' },
  { key: 'upgrades', label: 'Upgrades & Mods' },
  { key: 'wood', label: 'Wood / Logging' },
  { key: 'mining', label: 'Mining / Ores' },
  { key: 'hemp', label: 'Hemp & Plants' },
  { key: 'creature', label: 'Creature & Food' },
  { key: 'workables', label: 'Workables' },
  { key: 'sell', label: 'Sell Items' },
];

const WeaponStats: React.FC<{ gun: GunItem; edition: WeaponEdition }> = ({ gun, edition }) => {
  if (!gun.dmg) return null;
  const ed = EDITION_INFO[edition];
  const baseTotal = gun.dmg * (gun.pellets || 1);
  const totalDmg = Math.round(baseTotal * ed.dmgMult);
  const dmgPct = Math.min(100, Math.round((totalDmg / 280) * 100));

  if (gun.isMelee || !gun.mag || !gun.rate) {
    const ratePct = Math.min(100, Math.round((300 / (gun.rate || 450)) * 90));
    return (
      <div className="flex flex-col gap-1 mt-2">
        <div className="flex items-center gap-2 text-[11px] text-slate-300">
          <span className="w-8 font-semibold text-slate-400">DMG</span>
          <div className="flex-1 h-1.5 bg-slate-950 rounded overflow-hidden">
            <div className="h-full bg-red-500 rounded" style={{ width: `${dmgPct}%` }} />
          </div>
          <span className="w-8 text-right font-mono-num">{totalDmg}</span>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-slate-300">
          <span className="w-8 font-semibold text-slate-400">SPD</span>
          <div className="flex-1 h-1.5 bg-slate-950 rounded overflow-hidden">
            <div className="h-full bg-sky-400 rounded" style={{ width: `${ratePct}%` }} />
          </div>
          <span className="w-8 text-right font-mono-num">
            {((1000 / (gun.rate || 450))).toFixed(1)}/s
          </span>
        </div>
      </div>
    );
  }

  const ratePct = Math.min(100, Math.round((150 / gun.rate) * 85));
  const effMag = gun.mag + ed.magBonus;
  const magPct = Math.min(100, Math.round((effMag / 60) * 100));

  return (
    <div className="flex flex-col gap-1 mt-2">
      <div className="flex items-center gap-2 text-[11px] text-slate-300">
        <span className="w-8 font-semibold text-slate-400">DMG</span>
        <div className="flex-1 h-1.5 bg-slate-950 rounded overflow-hidden">
          <div className="h-full bg-red-500 rounded" style={{ width: `${dmgPct}%` }} />
        </div>
        <span className="w-8 text-right font-mono-num">{totalDmg}</span>
      </div>
      <div className="flex items-center gap-2 text-[11px] text-slate-300">
        <span className="w-8 font-semibold text-slate-400">RATE</span>
        <div className="flex-1 h-1.5 bg-slate-950 rounded overflow-hidden">
          <div className="h-full bg-sky-400 rounded" style={{ width: `${ratePct}%` }} />
        </div>
        <span className="w-8 text-right font-mono-num">{Math.round(1000 / gun.rate)}/s</span>
      </div>
      <div className="flex items-center gap-2 text-[11px] text-slate-300">
        <span className="w-8 font-semibold text-slate-400">MAG</span>
        <div className="flex-1 h-1.5 bg-slate-950 rounded overflow-hidden">
          <div className="h-full bg-amber-400 rounded" style={{ width: `${magPct}%` }} />
        </div>
        <span className="w-8 text-right font-mono-num">{effMag}</span>
      </div>
    </div>
  );
};

export const ShopModal: React.FC<ShopModalProps> = ({
  nd,
  gb,
  inventory,
  ownedWeapons,
  ownedGearIds,
  equippedLoadout,
  onBuyGunOrSupply,
  onBuyGear,
  onEquipGear,
  onBuyResource,
  onSellResource,
  onAddSandboxFunds,
  onClose,
}) => {
  const [tab, setTab] = useState<ShopTab>('guns');
  const [subTab, setSubTab] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [previewEdition, setPreviewEdition] = useState<WeaponEdition>('standard');
  const [previewPaint, setPreviewPaint] = useState<string>('');
  const [inspectedGun, setInspectedGun] = useState<GunItem | null>(null);

  const q = search.trim().toLowerCase();
  const inventoryKeys = Object.keys(inventory);
  const edMeta = EDITION_INFO[previewEdition];

  const sellSubCategories = [
    'All',
    ...Array.from(
      new Set(
        inventoryKeys
          .map((id) => RESOURCES_DB.find((r) => r.id === id)?.subCat)
          .filter((s): s is string => Boolean(s)),
      ),
    ),
  ];

  const subCategories = tab === 'sell' ? sellSubCategories : SHOP_SUBCATEGORIES[tab] || ['All'];
  const activeSubTab = subCategories.includes(subTab) ? subTab : 'All';

  const getSubCategoryCount = (sub: string): number => {
    if (tab === 'guns') {
      return GUNS_DB.filter((g) => sub === 'All' || g.subType === sub).length;
    }
    if (tab === 'gear') {
      return GEAR_DB.filter((g) => sub === 'All' || g.subType === sub).length;
    }
    if (tab === 'sell') {
      return inventoryKeys.filter((id) => {
        const res = RESOURCES_DB.find((r) => r.id === id);
        return res && (sub === 'All' || res.subCat === sub);
      }).length;
    }
    return RESOURCES_DB.filter(
      (r) => r.cat === tab && (sub === 'All' || r.subCat === sub),
    ).length;
  };

  const getEditionPrice = (g: GunItem, ed: WeaponEdition) => {
    if (g.subType === 'Ammo & Kits') return g.price;
    return Math.round(g.price * EDITION_INFO[ed].priceMult);
  };

  const activeTabLabel = SHOP_TABS.find((t) => t.key === tab)?.label || 'Categories';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
      <div className="w-full max-w-6xl h-[min(800px,92vh)] bg-slate-950 border border-slate-800 rounded-xl flex flex-col overflow-hidden shadow-2xl relative">
        <div className="px-5 py-3.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-3 flex-wrap">
          <h2 className="font-display text-lg font-bold text-amber-400 tracking-wide">
            Outpost Armory &amp; Resource Market
          </h2>
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-3 text-sm font-mono-num">
              <span className="text-emerald-400 font-semibold">ND: {nd.toLocaleString()}</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="text-amber-400 font-semibold">GB: {gb.toLocaleString()}</span>
            </div>
            <button
              type="button"
              onClick={onAddSandboxFunds}
              className="px-3 py-1.5 text-xs font-semibold rounded-md bg-emerald-600 hover:bg-emerald-500 text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              +50,000 Test Funds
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

        {/* Primary Category Tabs */}
        <div className="px-5 py-2.5 bg-slate-900/60 border-b border-slate-800 flex items-center gap-1.5 flex-wrap">
          {SHOP_TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => {
                setTab(t.key);
                setSubTab('All');
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === t.key
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Edition / Skin Color Preview Selector (for Guns & Armory) */}
        {tab === 'guns' && (
          <div className="px-5 py-2 bg-slate-900/40 border-b border-slate-800 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-semibold text-slate-400 mr-1">Skin Edition:</span>
              {EDITION_ORDER.map((edKey) => {
                const meta = EDITION_INFO[edKey];
                const active = previewEdition === edKey;
                return (
                  <button
                    key={edKey}
                    type="button"
                    onClick={() => setPreviewEdition(edKey)}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                      active
                        ? 'bg-slate-800 border-amber-400 text-amber-300'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-white/25"
                      style={{ backgroundColor: meta.swatchHex }}
                    />
                    {meta.shortLabel}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-semibold text-slate-400 mr-1">Paint:</span>
              {PAINT_SWATCHES.map((sw) => {
                const active = previewPaint === sw.hex;
                return (
                  <button
                    key={sw.name}
                    type="button"
                    title={sw.name}
                    onClick={() => setPreviewPaint(sw.hex)}
                    className={`w-5 h-5 rounded-full border-2 cursor-pointer transition-transform ${
                      active ? 'border-amber-400 scale-110' : 'border-slate-700 hover:border-slate-400'
                    }`}
                    style={{
                      background: sw.hex || 'linear-gradient(135deg, #475569 50%, #1e293b 50%)',
                    }}
                  />
                );
              })}
            </div>
          </div>
        )}

        {/* Search Input */}
        <div className="px-5 py-2.5 border-b border-slate-800 bg-slate-950">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search any gun, armor, drone, pendant, flying bag, ore, wood, hemp, or workable..."
              className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
            />
          </div>
        </div>

        {/* Body: Left Vertical Category Sidebar + Right Item Grid */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          <aside className="w-full md:w-56 max-h-48 md:max-h-none border-b md:border-b-0 md:border-r border-slate-800 bg-slate-900/50 overflow-y-auto p-3 flex flex-col gap-1.5 shrink-0">
            <div className="px-2 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-800/80">
              {activeTabLabel} Types
            </div>
            {subCategories.map((sub) => {
              const active = activeSubTab === sub;
              const count = getSubCategoryCount(sub);
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setSubTab(sub)}
                  className={`w-full px-3 py-2 rounded-md text-xs font-semibold flex items-center justify-between gap-2 text-left transition-colors cursor-pointer border ${
                    active
                      ? 'bg-slate-800 border-amber-400 text-amber-300'
                      : 'bg-slate-950/70 border-slate-800/80 text-slate-300 hover:text-white hover:border-slate-700'
                  }`}
                >
                  <span className="truncate">{sub === 'All' ? `All ${activeTabLabel}` : sub}</span>
                  <span
                    className={`font-mono-num text-[11px] shrink-0 ${
                      active ? 'text-amber-400' : 'text-slate-500'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </aside>

          {/* Item Grid */}
          <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 content-start">
            {tab === 'guns' &&
              GUNS_DB.filter(
                (g) =>
                  (activeSubTab === 'All' || g.subType === activeSubTab) &&
                  (!q ||
                    g.name.toLowerCase().includes(q) ||
                    g.type.toLowerCase().includes(q) ||
                    g.subType.toLowerCase().includes(q)),
              ).map((g) => {
                const owned = ownedWeapons.some((w) => w.id === g.id);
                const isSupply = g.subType === 'Ammo & Kits';
                const shownEdition = isSupply ? 'standard' : previewEdition;
                const shownPaint = isSupply ? '' : previewPaint;
                const finalPrice = getEditionPrice(g, shownEdition);

                return (
                  <div
                    key={g.id}
                    className={`bg-slate-900 border border-slate-800 border-t-[3px] ${getRarityBorderClass(
                      g.rarity,
                    )} rounded-lg p-3 flex flex-col justify-between gap-2.5`}
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => !isSupply && setInspectedGun(g)}
                        className={`w-full h-24 rounded-md bg-slate-950 border border-slate-800 flex items-center justify-center p-2 relative group ${
                          isSupply ? 'cursor-default' : 'cursor-pointer hover:border-sky-500/70'
                        }`}
                      >
                        <WeaponArtwork
                          id={g.id}
                          edition={shownEdition}
                          paintHex={shownPaint || undefined}
                          uid="shop"
                        />
                        {!isSupply && (
                          <span className="opacity-0 group-hover:opacity-100 transition-opacity absolute top-1.5 right-1.5 text-[10px] font-semibold bg-slate-900/90 border border-slate-700 text-sky-300 px-1.5 py-0.5 rounded flex items-center gap-1">
                            <Eye className="w-3 h-3" />
                            Inspect
                          </span>
                        )}
                      </button>
                      <div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-slate-400">
                        <span>{g.subType}</span>
                        {owned ? (
                          <span className="text-emerald-400 font-semibold">Owned</span>
                        ) : !isSupply && shownEdition !== 'standard' ? (
                          <span className={`font-semibold ${edMeta.badgeClass}`}>
                            {edMeta.shortLabel}
                          </span>
                        ) : null}
                      </div>
                      <div className="text-sm font-bold text-slate-100 mt-0.5">{g.name}</div>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">{g.desc}</p>
                      <WeaponStats gun={g} edition={shownEdition} />
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                      <span
                        className={`text-xs font-bold font-mono-num ${
                          g.currency === 'ND' ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      >
                        {finalPrice.toLocaleString()} {g.currency}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {!isSupply && (
                          <button
                            type="button"
                            onClick={() => setInspectedGun(g)}
                            className="px-2.5 py-1.5 rounded-md text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Colors
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onBuyGunOrSupply(g.id, shownEdition, shownPaint || undefined)}
                          className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                            owned
                              ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                              : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                          }`}
                        >
                          {owned ? 'Owned' : 'Buy'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}

            {tab === 'sell' &&
              (inventoryKeys.length === 0 ? (
                <div className="col-span-full text-sm text-slate-400 py-6">
                  Your backpack has no resources to sell yet. Chop the tree, mine the rock, or harvest hemp first.
                </div>
              ) : (
                inventoryKeys.map((id) => {
                  const res = RESOURCES_DB.find((r) => r.id === id);
                  if (
                    !res ||
                    (activeSubTab !== 'All' && res.subCat !== activeSubTab) ||
                    (q &&
                      !res.name.toLowerCase().includes(q) &&
                      !res.subCat.toLowerCase().includes(q))
                  ) {
                    return null;
                  }
                  const qty = inventory[id];
                  return (
                    <div
                      key={id}
                      className={`bg-slate-900 border border-slate-800 border-t-[3px] ${getRarityBorderClass(
                        res.tier,
                      )} rounded-lg p-3 flex flex-col justify-between gap-2.5`}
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
                            x{qty}
                          </span>
                        </div>
                        <div className="text-sm font-bold text-slate-100 mt-0.5">{res.name}</div>
                        <p className="text-xs text-slate-400 mt-1 font-mono-num">
                          Unit value: {res.price} {res.currency}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 pt-2 border-t border-slate-800/80">
                        <button
                          type="button"
                          onClick={() => onSellResource(id, 1)}
                          className="flex-1 px-2.5 py-1.5 rounded-md text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                        >
                          Sell 1
                        </button>
                        <button
                          type="button"
                          onClick={() => onSellResource(id, qty)}
                          className="flex-1 px-2.5 py-1.5 rounded-md text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer"
                        >
                          Sell All ({qty})
                        </button>
                      </div>
                    </div>
                  );
                })
              ))}

            {tab === 'gear' &&
              GEAR_DB.filter(
                (g) =>
                  (activeSubTab === 'All' || g.subType === activeSubTab) &&
                  (!q ||
                    g.name.toLowerCase().includes(q) ||
                    g.subType.toLowerCase().includes(q) ||
                    g.desc.toLowerCase().includes(q)),
              ).map((g) => {
                const owned = ownedGearIds.includes(g.id);
                const isEquipped =
                  (g.slot === 'armor' && equippedLoadout.armorId === g.id) ||
                  (g.slot === 'drone' && equippedLoadout.droneId === g.id) ||
                  (g.slot === 'pendant' && equippedLoadout.pendantId === g.id) ||
                  (g.slot === 'flying_bag' && equippedLoadout.bagId === g.id);

                const statLines: string[] = [];
                if (g.hpBonus) statLines.push(`+${g.hpBonus} Max HP`);
                if (g.armorDef) statLines.push(`${g.armorDef}% Damage Red.`);
                if (g.dmgBonusPct) statLines.push(`+${g.dmgBonusPct}% Weapon DMG`);
                if (g.critBonus) statLines.push(`+${g.critBonus}% Crit`);
                if (g.droneDps) statLines.push(`${g.droneDps} Drone Laser`);
                if (g.droneHealPerTick) statLines.push(`+${g.droneHealPerTick} HP/4s Heal`);
                if (g.speedMult && g.speedMult > 1)
                  statLines.push(`+${Math.round((g.speedMult - 1) * 100)}% Move Speed`);
                if (g.hasJetpack) statLines.push('Jetpack Flight [Space]');
                if (g.backpackBonus) statLines.push(`+${g.backpackBonus}% Crate Loot`);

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
                      <div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-slate-400">
                        <span className="truncate">{g.subType}</span>
                        {isEquipped ? (
                          <span className="text-amber-400 font-semibold shrink-0">Equipped</span>
                        ) : owned ? (
                          <span className="text-emerald-400 font-semibold shrink-0">Owned</span>
                        ) : null}
                      </div>
                      <div className="text-sm font-bold text-slate-100 mt-0.5">{g.name}</div>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">{g.desc}</p>
                      <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-mono-num">
                        {statLines.map((st) => (
                          <span
                            key={st}
                            className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-sky-300"
                          >
                            {st}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                      <span
                        className={`text-xs font-bold font-mono-num ${
                          g.currency === 'ND' ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      >
                        {g.price.toLocaleString()} {g.currency}
                      </span>
                      {owned ? (
                        <button
                          type="button"
                          onClick={() => onEquipGear(g)}
                          className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                            isEquipped
                              ? 'bg-emerald-700 text-white'
                              : 'bg-sky-600 hover:bg-sky-500 text-white'
                          }`}
                        >
                          {isEquipped ? 'Equipped' : 'Equip'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onBuyGear(g.id)}
                          className="px-3 py-1.5 rounded-md text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-slate-950 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Buy &amp; Equip
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

            {tab !== 'guns' &&
              tab !== 'gear' &&
              tab !== 'sell' &&
              RESOURCES_DB.filter((r) => {
                const matchesSearch =
                  !q ||
                  r.name.toLowerCase().includes(q) ||
                  r.subCat.toLowerCase().includes(q);
                if (q && activeSubTab === 'All') return matchesSearch;
                return r.cat === tab && (activeSubTab === 'All' || r.subCat === activeSubTab) && matchesSearch;
              }).map((r) => {
                const owned = inventory[r.id] || 0;
                return (
                  <div
                    key={r.id}
                    className={`bg-slate-900 border border-slate-800 border-t-[3px] ${getRarityBorderClass(
                      r.tier,
                    )} rounded-lg p-3 flex flex-col justify-between gap-2.5`}
                  >
                    <div>
                      <div className="h-24 rounded-md bg-slate-950 border border-slate-800 flex items-center justify-center p-2">
                        <ResourceArtwork res={r} />
                      </div>
                      <div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-slate-400">
                        <span className="truncate">
                          {r.subCat} · T{r.tier}
                        </span>
                        <span className="text-slate-300 font-mono-num shrink-0">Owned: {owned}</span>
                      </div>
                      <div className="text-sm font-bold text-slate-100 mt-0.5">{r.name}</div>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                      <span
                        className={`text-xs font-bold font-mono-num ${
                          r.currency === 'ND' ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      >
                        {r.price} {r.currency}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onBuyResource(r.id, 1)}
                          className="px-2.5 py-1.5 rounded-md text-xs font-semibold bg-sky-600 hover:bg-sky-500 text-white cursor-pointer"
                        >
                          x1
                        </button>
                        <button
                          type="button"
                          onClick={() => onBuyResource(r.id, 10)}
                          className="px-2.5 py-1.5 rounded-md text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer"
                        >
                          x10
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>

        {/* Live Weapon Skin & Color Detail Inspector Overlay */}
        {inspectedGun && (
          <div className="absolute inset-0 z-20 bg-slate-950/92 flex items-center justify-center p-5">
            <div className="w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-xl p-5 flex flex-col gap-4 shadow-2xl">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-sky-400">{inspectedGun.subType}</div>
                  <h3 className="text-lg font-bold text-slate-100">{inspectedGun.name}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectedGun(null)}
                  className="px-3 py-1.5 text-xs font-semibold rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  Back to Shop
                </button>
              </div>

              <div className="h-44 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-center p-4 relative">
                <WeaponArtwork
                  id={inspectedGun.id}
                  edition={previewEdition}
                  paintHex={previewPaint || undefined}
                  uid="inspect"
                />
                <span className={`absolute bottom-2.5 right-3 text-xs font-bold ${edMeta.badgeClass}`}>
                  {edMeta.label}
                </span>
              </div>

              <p className="text-xs text-slate-300">{edMeta.desc} · {inspectedGun.desc}</p>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-300">Select Skin Edition</div>
                <div className="flex flex-wrap gap-1.5">
                  {EDITION_ORDER.map((edKey) => {
                    const meta = EDITION_INFO[edKey];
                    const active = previewEdition === edKey;
                    return (
                      <button
                        key={edKey}
                        type="button"
                        onClick={() => setPreviewEdition(edKey)}
                        className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer border ${
                          active
                            ? 'bg-slate-800 border-amber-400 text-amber-300'
                            : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-full border border-white/25"
                          style={{ backgroundColor: meta.swatchHex }}
                        />
                        {meta.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-300">Custom Paint Finish</div>
                <div className="flex flex-wrap gap-2">
                  {PAINT_SWATCHES.map((sw) => {
                    const active = previewPaint === sw.hex;
                    return (
                      <button
                        key={sw.name}
                        type="button"
                        onClick={() => setPreviewPaint(sw.hex)}
                        className={`px-2.5 py-1 rounded text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer border ${
                          active
                            ? 'bg-slate-800 border-sky-400 text-sky-300'
                            : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-full border border-white/25"
                          style={{
                            background: sw.hex || 'linear-gradient(135deg, #475569 50%, #1e293b 50%)',
                          }}
                        />
                        {sw.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <WeaponStats gun={inspectedGun} edition={previewEdition} />

              {inspectedGun.dmg && (() => {
                const full = getWeaponFullStats(inspectedGun.id);
                const reg = getWeaponRegistryEntry(inspectedGun.id);
                return (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono-num bg-slate-950/80 border border-slate-800 rounded-lg p-2.5">
                    <div>
                      <span className="text-slate-500 block">Range</span>
                      <span className="text-slate-200 font-semibold">{full.range}m</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Accuracy</span>
                      <span className="text-slate-200 font-semibold">{full.accuracy}/100</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Recoil</span>
                      <span className="text-slate-200 font-semibold">{full.recoil}/100</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Reload</span>
                      <span className="text-slate-200 font-semibold">
                        {full.reloadTime > 0 ? `${full.reloadTime}s` : '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Durability</span>
                      <span className="text-slate-200 font-semibold">{full.durabilityMax}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Ammo</span>
                      <span className="text-slate-200 font-semibold">{full.ammoLabel}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Modes</span>
                      <span className="text-sky-300 font-semibold uppercase">
                        {full.firingModes.join(' / ')}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Stats / Model</span>
                      <span className={full.statSource === 'verified' ? 'text-emerald-400 font-semibold' : 'text-amber-300 font-semibold'}>
                        {full.statSource === 'verified' ? 'Verified' : 'Prototype'} · {reg.glbAvailable ? 'GLB' : 'CAD'}
                      </span>
                    </div>
                  </div>
                );
              })()}

              <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-800">
                <span
                  className={`text-sm font-bold font-mono-num ${
                    inspectedGun.currency === 'ND' ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  {getEditionPrice(inspectedGun, previewEdition).toLocaleString()} {inspectedGun.currency}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onBuyGunOrSupply(inspectedGun.id, previewEdition, previewPaint || undefined);
                    setInspectedGun(null);
                  }}
                  className="px-5 py-2 rounded-md text-xs font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer"
                >
                  Buy {edMeta.shortLabel}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
