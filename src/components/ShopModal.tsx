import React, { useState } from 'react';
import { Search, X } from 'lucide-react';
import { GUNS_DB, RESOURCES_DB } from '../data/gameData';
import { GunItem, OwnedWeapon, ShopTab } from '../types/game';
import { getRarityBorderClass, ResourceArtwork, WeaponArtwork } from './ItemArtwork';

interface ShopModalProps {
  nd: number;
  gb: number;
  inventory: Record<string, number>;
  ownedWeapons: OwnedWeapon[];
  onBuyGunOrSupply: (id: string) => void;
  onBuyResource: (id: string, qty: number) => void;
  onSellResource: (id: string, qty: number) => void;
  onAddSandboxFunds: () => void;
  onClose: () => void;
}

const SHOP_TABS: { key: ShopTab; label: string }[] = [
  { key: 'guns', label: 'Guns & Ammo' },
  { key: 'wood', label: 'Wood / Logging' },
  { key: 'mining', label: 'Mining / Ores' },
  { key: 'hemp', label: 'Hemp & Plants' },
  { key: 'creature', label: 'Creature & Food' },
  { key: 'workables', label: 'Workables' },
  { key: 'sell', label: 'Sell Items' },
];

const WeaponStats: React.FC<{ gun: GunItem }> = ({ gun }) => {
  if (!gun.dmg || !gun.rate || !gun.mag) return null;
  const totalDmg = gun.dmg * (gun.pellets || 1);
  const dmgPct = Math.min(100, Math.round((totalDmg / 230) * 100));
  const ratePct = Math.min(100, Math.round((150 / gun.rate) * 85));
  const magPct = Math.min(100, Math.round((gun.mag / 50) * 100));

  return (
    <div className="flex flex-col gap-1 mt-2">
      <div className="flex items-center gap-2 text-[11px] text-slate-300">
        <span className="w-8 font-semibold text-slate-400">DMG</span>
        <div className="flex-1 h-1.5 bg-slate-950 rounded overflow-hidden">
          <div className="h-full bg-red-500 rounded" style={{ width: `${dmgPct}%` }} />
        </div>
        <span className="w-7 text-right font-mono-num">{totalDmg}</span>
      </div>
      <div className="flex items-center gap-2 text-[11px] text-slate-300">
        <span className="w-8 font-semibold text-slate-400">RATE</span>
        <div className="flex-1 h-1.5 bg-slate-950 rounded overflow-hidden">
          <div className="h-full bg-sky-400 rounded" style={{ width: `${ratePct}%` }} />
        </div>
        <span className="w-7 text-right font-mono-num">{Math.round(1000 / gun.rate)}/s</span>
      </div>
      <div className="flex items-center gap-2 text-[11px] text-slate-300">
        <span className="w-8 font-semibold text-slate-400">MAG</span>
        <div className="flex-1 h-1.5 bg-slate-950 rounded overflow-hidden">
          <div className="h-full bg-amber-400 rounded" style={{ width: `${magPct}%` }} />
        </div>
        <span className="w-7 text-right font-mono-num">{gun.mag}</span>
      </div>
    </div>
  );
};

export const ShopModal: React.FC<ShopModalProps> = ({
  nd,
  gb,
  inventory,
  ownedWeapons,
  onBuyGunOrSupply,
  onBuyResource,
  onSellResource,
  onAddSandboxFunds,
  onClose,
}) => {
  const [tab, setTab] = useState<ShopTab>('guns');
  const [search, setSearch] = useState('');
  const q = search.trim().toLowerCase();

  const inventoryKeys = Object.keys(inventory);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
      <div className="w-full max-w-5xl h-[min(740px,90vh)] bg-slate-950 border border-slate-800 rounded-xl flex flex-col overflow-hidden shadow-2xl">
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

        <div className="px-5 py-2.5 bg-slate-900/60 border-b border-slate-800 flex items-center gap-1.5 flex-wrap">
          {SHOP_TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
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

        <div className="px-5 py-2.5 border-b border-slate-800 bg-slate-950">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search any gun, ore, wood, hemp, creature drop, or workable..."
              className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 content-start">
          {tab === 'guns' &&
            GUNS_DB.filter(
              (g) => !q || g.name.toLowerCase().includes(q) || g.type.toLowerCase().includes(q),
            ).map((g) => {
              const owned = ownedWeapons.some((w) => w.id === g.id);
              return (
                <div
                  key={g.id}
                  className={`bg-slate-900 border border-slate-800 border-t-[3px] ${getRarityBorderClass(
                    g.rarity,
                  )} rounded-lg p-3 flex flex-col justify-between gap-2.5`}
                >
                  <div>
                    <div className="h-24 rounded-md bg-slate-950 border border-slate-800 flex items-center justify-center p-2">
                      <WeaponArtwork id={g.id} uid="shop" />
                    </div>
                    <div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-slate-400">
                      <span>{g.type}</span>
                      {owned && <span className="text-emerald-400 font-semibold">Owned</span>}
                    </div>
                    <div className="text-sm font-bold text-slate-100 mt-0.5">{g.name}</div>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">{g.desc}</p>
                    <WeaponStats gun={g} />
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                    <span
                      className={`text-xs font-bold font-mono-num ${
                        g.currency === 'ND' ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {g.price.toLocaleString()} {g.currency}
                    </span>
                    <button
                      type="button"
                      onClick={() => onBuyGunOrSupply(g.id)}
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
                if (!res || (q && !res.name.toLowerCase().includes(q))) return null;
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
                      <div className="mt-2.5 flex items-center justify-between text-xs text-slate-400">
                        <span className="capitalize">
                          {res.cat} · Tier {res.tier}
                        </span>
                        <span className="text-emerald-400 font-mono-num font-semibold">x{qty}</span>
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

          {tab !== 'guns' &&
            tab !== 'sell' &&
            RESOURCES_DB.filter((r) => (q ? r.name.toLowerCase().includes(q) : r.cat === tab)).map(
              (r) => {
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
                      <div className="mt-2.5 flex items-center justify-between text-xs text-slate-400">
                        <span className="capitalize">
                          {r.cat} · Tier {r.tier}
                        </span>
                        <span className="text-slate-300 font-mono-num">Owned: {owned}</span>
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
              },
            )}
        </div>
      </div>
    </div>
  );
};
