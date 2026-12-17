import React from 'react';
import { EDITION_INFO } from '../data/gameData';
import { GearItem, RarityTier, ResourceItem, WeaponEdition } from '../types/game';

export function getRarityBorderClass(tierOrRarity: RarityTier | number): string {
  if (typeof tierOrRarity === 'string') {
    switch (tierOrRarity) {
      case 'uncommon':
        return 'border-t-emerald-500';
      case 'rare':
        return 'border-t-sky-400';
      case 'epic':
        return 'border-t-purple-500';
      case 'gold':
        return 'border-t-amber-400';
      default:
        return 'border-t-slate-400';
    }
  }
  if (tierOrRarity >= 7) return 'border-t-amber-400';
  if (tierOrRarity >= 5) return 'border-t-purple-500';
  if (tierOrRarity >= 3) return 'border-t-sky-400';
  if (tierOrRarity >= 2) return 'border-t-emerald-500';
  return 'border-t-slate-400';
}

const SvgDefs: React.FC<{
  prefix: string;
  bodyHex?: string;
  accentHex?: string;
}> = ({ prefix, bodyHex, accentHex }) => (
  <defs>
    <linearGradient id={`${prefix}-st`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#94a3b8" />
      <stop offset="45%" stopColor="#334155" />
      <stop offset="100%" stopColor="#0f172a" />
    </linearGradient>
    <linearGradient id={`${prefix}-dk`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor={bodyHex || '#475569'} />
      <stop offset="100%" stopColor="#0f172a" />
    </linearGradient>
    <linearGradient id={`${prefix}-skin`} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor={bodyHex || '#475569'} />
      <stop offset="55%" stopColor={accentHex || bodyHex || '#334155'} />
      <stop offset="100%" stopColor="#0f172a" />
    </linearGradient>
    <linearGradient id={`${prefix}-wd`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#b45309" />
      <stop offset="50%" stopColor="#78350f" />
      <stop offset="100%" stopColor="#451a03" />
    </linearGradient>
    <linearGradient id={`${prefix}-gd`} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#fde047" />
      <stop offset="50%" stopColor="#ca8a04" />
      <stop offset="100%" stopColor="#713f12" />
    </linearGradient>
    <linearGradient id={`${prefix}-rd`} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#ef4444" />
      <stop offset="100%" stopColor="#7f1d1d" />
    </linearGradient>
    <linearGradient id={`${prefix}-cy`} x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#22d3ee" />
      <stop offset="100%" stopColor="#0284c7" />
    </linearGradient>
    <linearGradient id={`${prefix}-em`} x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#34d399" />
      <stop offset="100%" stopColor="#059669" />
    </linearGradient>
    <linearGradient id={`${prefix}-tn`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#eab308" />
      <stop offset="55%" stopColor="#a16207" />
      <stop offset="100%" stopColor="#713f12" />
    </linearGradient>
  </defs>
);

export const WeaponArtwork: React.FC<{
  id: string;
  edition?: WeaponEdition;
  paintHex?: string;
  className?: string;
  uid?: string;
}> = ({ id, edition = 'standard', paintHex, className = 'w-full h-full', uid = 'wpn' }) => {
  const edMeta = EDITION_INFO[edition] || EDITION_INFO.standard;
  const hasCustomSkin = edition !== 'standard' || Boolean(paintHex);
  const activeBodyHex = paintHex || (edition !== 'standard' ? edMeta.bodyHex : undefined);
  const activeAccentHex = edition !== 'standard' ? edMeta.accentHex : paintHex || '#94a3b8';
  const lensCol = edMeta.lensHex;

  const p = `${uid}-${id}-${edition}-${(paintHex || 'def').replace('#', '')}`;
  const st = `url(#${p}-st)`;
  const dk = `url(#${p}-dk)`;
  const skin = hasCustomSkin ? `url(#${p}-skin)` : dk;
  const wd = hasCustomSkin ? `url(#${p}-skin)` : `url(#${p}-wd)`;
  const gd = hasCustomSkin ? `url(#${p}-skin)` : `url(#${p}-gd)`;
  const rd = hasCustomSkin ? `url(#${p}-skin)` : `url(#${p}-rd)`;
  const cy = hasCustomSkin ? `url(#${p}-skin)` : `url(#${p}-cy)`;
  const em = hasCustomSkin ? `url(#${p}-skin)` : `url(#${p}-em)`;
  const tn = hasCustomSkin ? `url(#${p}-skin)` : `url(#${p}-tn)`;
  const trimStroke = hasCustomSkin ? activeAccentHex : '#64748b';

  return (
    <svg viewBox="0 0 180 90" className={className} aria-hidden="true">
      <SvgDefs prefix={p} bodyHex={activeBodyHex} accentHex={activeAccentHex} />

      {/* Optional skin pattern accent strip behind firearm */}
      {hasCustomSkin && id !== 'ammo_box' && id !== 'fine_ammo_box' && id !== 'repair_kit' && id !== 'adv_repair_kit' && (
        <g opacity="0.22">
          <line x1="16" y1="74" x2="54" y2="16" stroke={activeAccentHex} strokeWidth="6" />
          <line x1="36" y1="74" x2="74" y2="16" stroke={activeAccentHex} strokeWidth="3" />
        </g>
      )}

      {id === 'axe' && (
        <>
          <path d="M25,75 L135,20 L141,28 L32,82 Z" fill={wd} />
          <path d="M118,16 L146,10 C156,22 152,42 136,48 L120,30 Z" fill={st} stroke="#cbd5e1" strokeWidth="1.2" />
          <path d="M118,16 L128,32" stroke="#b45309" strokeWidth="4" />
        </>
      )}
      {id === 'pickaxe' && (
        <>
          <path d="M35,78 L125,22 L131,29 L42,84 Z" fill={wd} />
          <path d="M88,10 Q125,18 158,48 Q128,30 96,22 Q86,18 88,10 Z" fill={st} stroke="#e2e8f0" strokeWidth="1" />
          <rect x="116" y="18" width="14" height="12" rx="2" transform="rotate(-32 123 24)" fill={dk} />
        </>
      )}
      {(id === 'ammo_box' || id === 'fine_ammo_box') && (
        <>
          <rect
            x="36"
            y="22"
            width="108"
            height="54"
            rx="4"
            fill={id === 'fine_ammo_box' ? '#1e3a8a' : '#365314'}
            stroke={id === 'fine_ammo_box' ? '#38bdf8' : '#84cc16'}
            strokeWidth="1.5"
          />
          <rect
            x="32"
            y="16"
            width="116"
            height="12"
            rx="3"
            fill={id === 'fine_ammo_box' ? '#2563eb' : '#4d7c0f'}
            stroke={id === 'fine_ammo_box' ? '#7dd3fc' : '#a3e635'}
            strokeWidth="1"
          />
          <rect x="78" y="28" width="24" height="8" rx="2" fill="#eab308" />
          <g fill="#facc15">
            {[54, 66, 78, 90, 102, 114, 126].map((x) => (
              <React.Fragment key={x}>
                <rect x={x} y="44" width="6" height="20" rx="1" />
                <polygon points={`${x},44 ${x + 3},36 ${x + 6},44`} />
              </React.Fragment>
            ))}
          </g>
        </>
      )}
      {(id === 'repair_kit' || id === 'adv_repair_kit') && (
        <>
          <rect
            x="35"
            y="26"
            width="110"
            height="50"
            rx="5"
            fill={st}
            stroke={id === 'adv_repair_kit' ? '#a855f7' : '#94a3b8'}
            strokeWidth="1.5"
          />
          <path
            d="M68,26 L68,14 L112,14 L112,26"
            fill="none"
            stroke={id === 'adv_repair_kit' ? '#c084fc' : '#f97316'}
            strokeWidth="5"
          />
          <rect x="35" y="42" width="110" height="6" fill={id === 'adv_repair_kit' ? '#9333ea' : '#ea580c'} />
          <circle cx="90" cy="52" r="14" fill="#0f172a" stroke="#facc15" strokeWidth="2" />
          <path d="M84,52 L88,56 L97,46" fill="none" stroke="#4ade80" strokeWidth="3" />
        </>
      )}

      {/* ASSAULT RIFLES */}
      {id === 'mondragon' && (
        <>
          <path d="M12,56 L50,42 L118,40 L118,48 L52,55 L16,74 Z" fill={wd} stroke={trimStroke} strokeWidth="0.8" />
          <rect x="118" y="39" width="52" height="5" fill={st} />
          <rect x="64" y="36" width="44" height="8" rx="2" fill={skin} />
          <rect x="78" y="47" width="14" height="10" rx="2" fill="#334155" />
          <circle cx="62" cy="54" r="6" fill="none" stroke="#1e293b" strokeWidth="2" />
        </>
      )}
      {(id === 'ak47' || id === 'an94') && (
        <>
          <path d="M10,56 L46,38 L46,50 L14,68 Z" fill={id === 'an94' ? skin : wd} stroke={trimStroke} strokeWidth="0.8" />
          <rect x="46" y="34" width="58" height="14" rx="2" fill={skin} stroke={trimStroke} />
          <rect x="104" y="34" width="32" height="12" rx="2" fill={id === 'an94' ? skin : wd} />
          <rect x="104" y="30" width="28" height="4" fill={st} />
          <rect x="136" y="36" width="34" height="4" fill={st} />
          {id === 'an94' && <rect x="66" y="23" width="20" height="8" rx="1" fill="#0f172a" stroke={lensCol} />}
          <path d="M78,48 Q84,68 98,79 L109,73 Q96,62 91,48 Z" fill="#1e293b" stroke={trimStroke} />
          <path d="M52,48 L46,68 L58,68 L62,48 Z" fill={id === 'an94' ? '#0f172a' : wd} />
        </>
      )}
      {(id === 'm416' || id === 'g36c' || id === 'l25') && (
        <>
          <path d="M12,35 L42,35 L42,50 L12,56 Z" fill={skin} stroke={trimStroke} />
          <rect x="42" y="34" width="76" height="15" rx="2" fill={skin} stroke={trimStroke} strokeWidth="0.9" />
          <rect x="64" y="23" width="22" height="9" rx="2" fill="#0f172a" stroke={lensCol} />
          <rect x="86" y="33" width="44" height="13" fill={skin} stroke={trimStroke} />
          <rect x="130" y="37" width="40" height="4" fill={st} />
          <path d="M74,49 Q78,66 86,77 L98,74 Q91,63 88,49 Z" fill="#1e293b" stroke={trimStroke} />
          <path d="M50,49 L44,68 L56,68 L60,49 Z" fill="#0f172a" />
          <rect x="106" y="46" width="9" height="14" rx="2" fill="#0f172a" />
          {id === 'l25' && <rect x="164" y="34" width="10" height="9" rx="1" fill={activeAccentHex} />}
        </>
      )}
      {(id === 'type95' || id === 'famas' || id === 'aug') && (
        <>
          <path
            d="M22,38 L124,36 L130,52 L88,54 L22,58 Z"
            fill={id === 'aug' && !hasCustomSkin ? '#3f6212' : skin}
            stroke={trimStroke}
            strokeWidth="1"
          />
          <path d="M54,36 L62,24 L112,24 L116,36" fill="none" stroke={trimStroke} strokeWidth="5" />
          <rect x="74" y="18" width="22" height="6" rx="2" fill="#0f172a" stroke={lensCol} />
          <rect x="128" y="41" width="38" height="4" fill={st} />
          <path d="M36,56 Q34,70 40,78 L51,76 Q46,66 47,56 Z" fill="#0f172a" stroke={trimStroke} />
          <path d="M74,53 L69,71 L80,71 L84,53 Z" fill="#0f172a" />
        </>
      )}
      {id === 'tavor' && (
        <>
          <path
            d="M22,34 L126,32 L134,48 L88,52 L54,52 L22,58 Z"
            fill={hasCustomSkin ? skin : '#3f6212'}
            stroke={hasCustomSkin ? trimStroke : '#84cc16'}
            strokeWidth="1"
          />
          <rect x="128" y="37" width="38" height="5" fill={st} />
          <rect x="74" y="22" width="24" height="9" rx="2" fill="#0f172a" stroke={lensCol} />
          <path d="M36,54 L34,76 L46,76 L48,54 Z" fill="#1e293b" />
          <path d="M76,52 L72,72 L84,72 L88,52 Z" fill="#1e293b" />
        </>
      )}
      {id === 'scarl' && (
        <>
          <path d="M12,35 L42,35 L42,50 L12,56 Z" fill={tn} stroke={trimStroke} strokeWidth="1" />
          <rect x="42" y="32" width="88" height="17" rx="2" fill={tn} stroke={trimStroke} />
          <rect x="48" y="28" width="76" height="4" fill={activeAccentHex} />
          <rect x="66" y="20" width="24" height="8" rx="1" fill="#0f172a" stroke={lensCol} />
          <rect x="130" y="37" width="38" height="5" fill={st} />
          <rect x="78" y="49" width="13" height="26" rx="1" transform="rotate(6 78 49)" fill={tn} stroke={trimStroke} />
          <path d="M50,49 L44,69 L56,69 L60,49 Z" fill="#1e293b" />
        </>
      )}
      {(id === 'electric_arc' || id === 'spider_venom' || id === 'venomfang') && (
        <>
          <path
            d="M12,38 L44,34 L126,32 L134,50 L44,54 L12,60 Z"
            fill={skin}
            stroke={
              !hasCustomSkin
                ? id === 'spider_venom'
                  ? '#a855f7'
                  : id === 'venomfang'
                  ? '#10b981'
                  : activeAccentHex
                : activeAccentHex
            }
            strokeWidth="1.4"
          />
          <rect
            x="128"
            y="35"
            width="40"
            height="5"
            fill={
              !hasCustomSkin
                ? id === 'spider_venom'
                  ? '#c084fc'
                  : id === 'venomfang'
                  ? '#34d399'
                  : cy
                : cy
            }
          />
          <rect
            x="128"
            y="43"
            width="34"
            height="4"
            fill={
              !hasCustomSkin
                ? id === 'spider_venom'
                  ? '#7e22ce'
                  : id === 'venomfang'
                  ? '#059669'
                  : '#0284c7'
                : '#0284c7'
            }
          />
          <g
            fill={
              !hasCustomSkin
                ? id === 'spider_venom'
                  ? '#e879f9'
                  : id === 'venomfang'
                  ? '#6ee7b7'
                  : '#7dd3fc'
                : '#7dd3fc'
            }
          >
            {[134, 144, 154].map((x) => (
              <rect key={x} x={x} y="33" width="3" height="16" rx="1" />
            ))}
          </g>
          <rect x="66" y="22" width="26" height="8" rx="2" fill="#0f172a" stroke={lensCol} />
          <rect x="82" y="51" width="15" height="24" rx="2" fill="#0f172a" stroke={activeAccentHex} />
          <path d="M52,53 L46,72 L58,72 L62,53 Z" fill="#0f172a" />
        </>
      )}
      {(id === 'a2_grenade' || id === 'g3_auto') && (
        <>
          <path d="M10,36 L44,35 L44,50 L12,58 Z" fill={skin} stroke={trimStroke} />
          <rect x="44" y="33" width="84" height="15" rx="2" fill={skin} stroke={trimStroke} />
          <rect x="128" y="36" width="42" height="5" fill={st} />
          <rect x="66" y="22" width="24" height="9" rx="2" fill="#0f172a" stroke={lensCol} />
          {id === 'a2_grenade' && (
            <>
              <rect x="94" y="48" width="46" height="11" rx="3" fill="#1e293b" stroke={activeAccentHex} />
              <rect x="140" y="50" width="14" height="7" rx="1" fill={st} />
            </>
          )}
          <rect x="78" y="48" width="12" height="26" rx="2" transform="rotate(6 78 48)" fill="#0f172a" stroke={trimStroke} />
          <path d="M52,48 L46,69 L58,69 L62,48 Z" fill="#1e293b" />
        </>
      )}

      {/* SHOTGUNS */}
      {id === 'm870' && (
        <>
          <path d="M12,56 L48,40 L54,48 L20,72 Z" fill={wd} stroke={trimStroke} strokeWidth="0.8" />
          <rect x="48" y="35" width="42" height="15" rx="2" fill={skin} />
          <rect x="90" y="36" width="76" height="5" fill={st} />
          <rect x="90" y="43" width="60" height="4" fill="#475569" />
          <rect x="98" y="42" width="34" height="9" rx="2" fill={wd} stroke="#451a03" />
        </>
      )}
      {(id === 'm590' || id === 'spas12' || id === 'sam_tactical') && (
        <>
          <path d="M12,54 L48,38 L54,48 L20,70 Z" fill={skin} stroke={trimStroke} />
          <rect x="48" y="34" width="46" height="15" rx="2" fill={skin} stroke={trimStroke} />
          <rect x="94" y="35" width="72" height="5" fill={st} />
          <rect x="94" y="42" width="56" height="4" fill="#334155" />
          <rect x="102" y="41" width="32" height="9" rx="2" fill="#0f172a" stroke={trimStroke} />
          <rect x="74" y="49" width="14" height="22" rx="1" transform="rotate(6 74 49)" fill="#1e293b" stroke={trimStroke} />
          {id === 'sam_tactical' && <rect x="62" y="25" width="18" height="7" rx="1" fill="#0f172a" stroke={lensCol} />}
        </>
      )}
      {id === 'ksg' && (
        <>
          <path d="M18,34 L128,32 L132,50 L20,58 Z" fill={gd} stroke={trimStroke} strokeWidth="1.2" />
          <rect x="130" y="35" width="34" height="6" fill="#0f172a" />
          <rect x="130" y="43" width="28" height="5" fill="#1e293b" />
          <rect x="64" y="23" width="26" height="8" rx="1" fill="#0f172a" stroke={lensCol} />
          <path d="M76,50 L72,70 L84,70 L88,50 Z" fill="#0f172a" />
          <rect x="102" y="50" width="24" height="10" rx="2" fill="#0f172a" />
        </>
      )}
      {id === 'rds' && (
        <>
          <path d="M14,52 L48,38 L52,48 L20,68 Z" fill={skin} stroke={trimStroke} strokeWidth="1" />
          <rect x="48" y="34" width="50" height="15" rx="2" fill={skin} stroke={trimStroke} />
          <rect x="64" y="23" width="20" height="9" rx="2" fill="#0f172a" stroke="#ef4444" strokeWidth="1.5" />
          <circle cx="74" cy="27.5" r="2.5" fill="#ef4444" />
          <rect x="98" y="35" width="66" height="6" fill={st} />
          <rect x="98" y="43" width="54" height="5" fill="#334155" />
          <rect x="106" y="42" width="32" height="9" rx="2" fill={wd} stroke={trimStroke} />
        </>
      )}
      {(id === 'lss' || id === 'serpent_lss' || id === 'bionic_basilisk') && (
        <>
          <path d="M12,54 L46,38 L52,48 L20,70 Z" fill="#1e293b" />
          <rect
            x="46"
            y="34"
            width="54"
            height="16"
            rx="2"
            fill={
              hasCustomSkin
                ? skin
                : id === 'serpent_lss'
                ? em
                : id === 'bionic_basilisk'
                ? '#6d28d9'
                : rd
            }
            stroke={trimStroke}
          />
          <rect x="100" y="34" width="66" height="6" fill={st} />
          <rect
            x="100"
            y="42"
            width="54"
            height="5"
            fill={id === 'serpent_lss' ? '#047857' : id === 'bionic_basilisk' ? '#a855f7' : '#7f1d1d'}
          />
          <rect x="106" y="41" width="34" height="10" rx="2" fill="#0f172a" stroke={trimStroke} />
          <rect x="62" y="25" width="18" height="8" fill="#0f172a" stroke={lensCol} />
        </>
      )}

      {/* SMGs */}
      {id === 'uzi' && (
        <>
          <path d="M22,38 L52,38 L52,44 L26,56 Z" fill="none" stroke={trimStroke} strokeWidth="4" />
          <rect x="52" y="30" width="68" height="18" rx="3" fill={skin} stroke={trimStroke} />
          <rect x="120" y="35" width="38" height="6" fill={st} />
          <rect x="76" y="48" width="14" height="22" rx="2" transform="rotate(8 76 48)" fill="#1e293b" />
          <rect x="78" y="68" width="10" height="16" fill="#0f172a" stroke={trimStroke} />
        </>
      )}
      {id === 'ump9' && (
        <>
          <path d="M16,35 L48,34 L48,48 L16,56 Z" fill={skin} stroke={trimStroke} />
          <rect x="48" y="32" width="76" height="17" rx="2" fill={skin} stroke={trimStroke} />
          <rect x="58" y="28" width="58" height="4" fill={activeAccentHex} />
          <rect x="74" y="21" width="16" height="7" rx="1" fill="#0f172a" stroke={lensCol} />
          <rect x="124" y="36" width="38" height="6" fill={st} />
          <rect x="88" y="49" width="12" height="32" rx="1" transform="rotate(6 88 49)" fill="#111827" stroke={trimStroke} />
          <path d="M58,49 L52,68 L64,68 L68,49 Z" fill="#0f172a" />
        </>
      )}
      {id === 'thompson' && (
        <>
          <path d="M10,50 L46,38 L46,50 L14,68 Z" fill={wd} />
          <rect x="46" y="33" width="64" height="14" rx="2" fill={skin} stroke={trimStroke} />
          <rect x="110" y="35" width="54" height="5" fill={st} />
          <circle cx="88" cy="59" r="18" fill="#1e293b" stroke={trimStroke} strokeWidth="2" />
          <circle cx="88" cy="59" r="8" fill="#0f172a" stroke="#475569" />
          <path d="M52,47 L46,66 L58,66 L62,47 Z" fill={wd} />
          <rect x="116" y="40" width="10" height="18" rx="2" fill={wd} />
        </>
      )}
      {(id === 'mp5' || id === 'bizon') && (
        <>
          <path d="M16,38 L48,38 L48,46 L16,46 Z" fill={skin} stroke={trimStroke} />
          <rect x="48" y="32" width="74" height="15" rx="2" fill={skin} stroke={trimStroke} />
          <rect x="122" y="35" width="40" height="6" fill={st} />
          <rect x="92" y="34" width="30" height="12" rx="3" fill="#0f172a" />
          {id === 'bizon' ? (
            <rect x="86" y="47" width="42" height="12" rx="5" fill="#111827" stroke={trimStroke} />
          ) : (
            <path d="M84,47 Q88,68 98,79 L109,75 Q100,64 96,47 Z" fill="#111827" stroke={trimStroke} />
          )}
          <path d="M56,47 L50,67 L62,67 L66,47 Z" fill="#0f172a" />
        </>
      )}
      {(id === 'vector' || id === 'p90') && (
        <>
          <path d="M16,36 L48,36 L48,44 L18,52 Z" fill={skin} stroke={trimStroke} />
          <rect x="48" y="28" width="74" height="18" rx="2" fill={skin} stroke={trimStroke} />
          <polygon points="82,46 122,46 116,66 86,66" fill="#1e293b" stroke={trimStroke} />
          <rect x="122" y="33" width="30" height="6" fill={st} />
          <rect x="74" y="20" width="18" height="7" rx="1" fill="#0f172a" stroke={lensCol} />
          {id === 'vector' && (
            <rect x="90" y="64" width="11" height="22" rx="1" transform="rotate(-8 90 64)" fill="#0f172a" stroke={trimStroke} />
          )}
          <path d="M56,46 L50,66 L62,66 L66,46 Z" fill="#0f172a" />
        </>
      )}

      {/* SNIPER RIFLES */}
      {id === 'mosin' && (
        <>
          <path d="M8,56 L46,42 L134,40 L134,46 L50,53 L14,72 Z" fill={wd} stroke={trimStroke} />
          <rect x="134" y="39" width="38" height="4" fill={st} />
          <rect x="66" y="35" width="40" height="6" rx="2" fill={skin} />
          <rect x="72" y="25" width="36" height="7" rx="2" fill="#0f172a" stroke={lensCol} />
          <path d="M84,38 L92,46" stroke="#cbd5e1" strokeWidth="2.5" />
        </>
      )}
      {(id === 'm24' || id === 'sv98') && (
        <>
          <path
            d="M10,56 L48,40 L124,38 L124,46 L52,52 L16,72 Z"
            fill={hasCustomSkin ? skin : id === 'sv98' ? '#15803d' : '#365314'}
            stroke={trimStroke}
          />
          <rect x="124" y="37" width="48" height="4" fill={st} />
          <rect x="58" y="22" width="54" height="9" rx="3" fill="#0f172a" stroke={lensCol} />
          <circle cx="58" cy="26.5" r="5" fill={lensCol} />
          <circle cx="112" cy="26.5" r="6" fill={lensCol} />
          <path d="M126,46 L116,66 M126,46 L138,66" stroke="#64748b" strokeWidth="3" />
        </>
      )}
      {id === 'awm' && (
        <>
          <path
            d="M8,52 L44,38 L124,36 L124,47 L52,52 L14,68 Z"
            fill={hasCustomSkin ? skin : '#3f6212'}
            stroke={trimStroke}
          />
          <ellipse cx="32" cy="52" rx="8" ry="4" fill="#0f172a" />
          <rect x="124" y="36" width="44" height="5" fill={st} />
          <rect x="164" y="34" width="10" height="9" rx="1" fill="#334155" />
          <rect x="54" y="20" width="60" height="10" rx="3" fill="#0f172a" stroke={lensCol} />
          <rect x="78" y="47" width="15" height="14" rx="2" fill="#0f172a" stroke={trimStroke} />
          <path d="M128,47 L116,70 M128,47 L142,70" stroke="#94a3b8" strokeWidth="3" />
        </>
      )}
      {id === 'dsr1' && (
        <>
          <path d="M16,42 L48,36 L124,34 L124,52 L48,54 L16,60 Z" fill={skin} stroke={trimStroke} strokeWidth="1.2" />
          <rect x="124" y="35" width="44" height="5" fill={st} />
          <rect x="164" y="33" width="10" height="9" rx="1" fill="#475569" />
          <rect x="56" y="18" width="58" height="11" rx="3" fill="#0f172a" stroke={lensCol} />
          <rect x="38" y="54" width="12" height="18" rx="1" fill="#0f172a" stroke={trimStroke} />
          <rect x="92" y="52" width="12" height="18" rx="1" fill="#0f172a" stroke={trimStroke} />
          <path d="M126,52 L114,72 M126,52 L138,72" stroke="#94a3b8" strokeWidth="3" />
        </>
      )}
      {(id === 'steyr' || id === 'barrett' || id === 'as50' || id === 'heliconia') && (
        <>
          <path
            d="M8,52 L44,38 L126,36 L126,47 L52,52 L14,68 Z"
            fill={
              hasCustomSkin
                ? skin
                : id === 'barrett'
                ? '#1e293b'
                : id === 'as50'
                ? '#475569'
                : id === 'heliconia'
                ? em
                : '#1e3a8a'
            }
            stroke={trimStroke}
          />
          <rect x="126" y="36" width="44" height="5" fill={id === 'heliconia' && !hasCustomSkin ? em : st} />
          <rect x="164" y="33" width="12" height="11" rx="1" fill="#475569" />
          <rect x="54" y="19" width="62" height="11" rx="3" fill="#0f172a" stroke={lensCol} />
          <rect x="78" y="47" width="18" height="16" rx="2" fill="#0f172a" stroke={trimStroke} />
          {id === 'heliconia' && (
            <path d="M132,33 L152,33 L146,27 L136,27 Z" fill={lensCol} />
          )}
          <path d="M128,47 L116,70 M128,47 L142,70" stroke="#94a3b8" strokeWidth="3" />
        </>
      )}

      {/* PISTOLS & DUALIES */}
      {id === 'revolver' && (
        <>
          <path d="M46,52 L36,78 L54,78 L62,54 Z" fill={wd} />
          <rect x="56" y="34" width="64" height="16" rx="3" fill={skin} stroke={trimStroke} />
          <circle cx="80" cy="43" r="10" fill="#1e293b" stroke={trimStroke} strokeWidth="1.5" />
          <rect x="120" y="34" width="38" height="8" fill={st} />
        </>
      )}
      {(id === 'p226' || id === 'g18' || id === 'desert_eagle' || id === 'stroke_pistol') && (
        <>
          <rect
            x="48"
            y="28"
            width={id === 'desert_eagle' ? 86 : 74}
            height="14"
            rx="2"
            fill={id === 'desert_eagle' && !hasCustomSkin ? st : skin}
            stroke={trimStroke}
          />
          <rect x="54" y="42" width="56" height="8" fill="#1e293b" />
          <path d="M52,50 L42,78 L60,78 L68,50 Z" fill={skin} stroke={trimStroke} />
          {id === 'g18' && (
            <rect x="48" y="64" width="10" height="18" rx="1" transform="rotate(14 48 64)" fill="#0f172a" stroke={lensCol} />
          )}
        </>
      )}
      {(id === 'shadowfly' || id === 'crimson_dualies') && (
        <>
          <g transform="translate(-8,-6) rotate(-8 90 45)">
            <rect
              x="54"
              y="24"
              width="64"
              height="14"
              rx="2"
              fill={hasCustomSkin ? skin : id === 'crimson_dualies' ? '#991b1b' : '#1e1b4b'}
              stroke={hasCustomSkin ? trimStroke : id === 'crimson_dualies' ? '#fb7185' : '#c084fc'}
              strokeWidth="1.5"
            />
            <path d="M56,38 L48,64 L64,64 L70,38 Z" fill="#0f172a" stroke={trimStroke} />
            <rect x="92" y="27" width="20" height="4" fill={lensCol} />
          </g>
          <g transform="translate(20,10) rotate(8 90 45)">
            <rect
              x="54"
              y="24"
              width="64"
              height="14"
              rx="2"
              fill={hasCustomSkin ? skin : id === 'crimson_dualies' ? '#dc2626' : '#312e81'}
              stroke={hasCustomSkin ? trimStroke : id === 'crimson_dualies' ? '#fca5a5' : '#e879f9'}
              strokeWidth="1.5"
            />
            <path d="M56,38 L48,64 L64,64 L70,38 Z" fill="#0f172a" stroke={trimStroke} />
            <rect x="92" y="27" width="20" height="4" fill={lensCol} />
          </g>
        </>
      )}

      {/* BOWS & CROSSBOWS */}
      {(id === 'simple_bow' || id === 'compound_bow' || id === 'tidebreaker_bow') && (
        <>
          <path
            d="M72,10 C122,16 122,74 72,80"
            fill="none"
            stroke={
              id === 'simple_bow' && !hasCustomSkin
                ? wd
                : id === 'tidebreaker_bow' && !hasCustomSkin
                ? cy
                : skin
            }
            strokeWidth={id === 'simple_bow' ? 5 : 6}
            strokeLinecap="round"
          />
          <line x1="72" y1="10" x2="72" y2="80" stroke="#cbd5e1" strokeWidth="1.6" />
          <line x1="56" y1="45" x2="148" y2="45" stroke="#e2e8f0" strokeWidth="2.5" />
          <polygon points="148,41 162,45 148,49" fill={id === 'tidebreaker_bow' ? '#22d3ee' : '#94a3b8'} />
          {(id === 'compound_bow' || id === 'tidebreaker_bow') && (
            <>
              <circle cx="76" cy="14" r="6" fill="#0f172a" stroke={trimStroke} strokeWidth="2" />
              <circle cx="76" cy="76" r="6" fill="#0f172a" stroke={trimStroke} strokeWidth="2" />
              <rect x="104" y="37" width="10" height="16" rx="2" fill={skin} stroke={lensCol} />
            </>
          )}
        </>
      )}
      {id === 'carbon_crossbow' && (
        <>
          <path d="M18,52 L54,40 L132,40 L132,48 L56,52 L22,68 Z" fill={skin} stroke={trimStroke} />
          <path d="M108,16 Q134,44 108,72" fill="none" stroke={trimStroke} strokeWidth="5" />
          <line x1="108" y1="16" x2="86" y2="44" stroke="#cbd5e1" strokeWidth="1.5" />
          <line x1="108" y1="72" x2="86" y2="44" stroke="#cbd5e1" strokeWidth="1.5" />
          <rect x="74" y="26" width="22" height="9" rx="2" fill="#0f172a" stroke={lensCol} />
          <line x1="86" y1="44" x2="156" y2="44" stroke="#38bdf8" strokeWidth="2.5" />
          <polygon points="154,40 166,44 154,48" fill="#38bdf8" />
        </>
      )}

      {/* HEAVY & EVOLVED */}
      {(id === 'howitzer' || id === 'assault_gl') && (
        <>
          <path d="M12,44 L44,38 L46,50 L14,62 Z" fill={hasCustomSkin ? skin : id === 'assault_gl' ? '#1e293b' : '#3f6212'} stroke={trimStroke} />
          <rect x="46" y="32" width="54" height="14" rx="2" fill={hasCustomSkin ? skin : '#365314'} stroke={trimStroke} />
          <circle cx="84" cy="50" r={id === 'assault_gl' ? 20 : 18} fill="#1e293b" stroke={trimStroke} strokeWidth="2" />
          <circle cx="77" cy="46" r="4" fill="#0f172a" />
          <circle cx="91" cy="46" r="4" fill="#0f172a" />
          <circle cx="84" cy="57" r="4" fill="#0f172a" />
          <rect x="100" y="33" width="56" height="11" rx="2" fill={st} />
          <path d="M54,48 L48,68 L60,68 L64,48 Z" fill="#0f172a" />
          {id === 'assault_gl' && <rect x="64" y="22" width="22" height="8" rx="1" fill="#0f172a" stroke={lensCol} />}
        </>
      )}
      {(id === 'flamethrower' || id === 'bionic_flame' || id === 'fungus_flame') && (
        <>
          <rect
            x="16"
            y="36"
            width="38"
            height="28"
            rx="6"
            fill={hasCustomSkin ? skin : id === 'fungus_flame' ? '#9333ea' : id === 'bionic_flame' ? '#ea580c' : rd}
            stroke={trimStroke}
          />
          <rect x="54" y="38" width="66" height="16" rx="3" fill={skin} stroke={trimStroke} />
          <rect x="120" y="42" width="38" height="7" fill={st} />
          <polygon
            points="158,41 174,36 168,45 174,54 158,49"
            fill={id === 'fungus_flame' ? '#c084fc' : '#fb923c'}
          />
          <path d="M68,54 L62,72 L74,72 L78,54 Z" fill="#0f172a" />
        </>
      )}
      {id === 'bazooka' && (
        <>
          <rect x="14" y="35" width="144" height="18" rx="3" fill={hasCustomSkin ? skin : '#3f6212'} stroke={trimStroke} />
          <polygon points="158,36 174,44 158,52" fill="#dc2626" />
          <rect x="64" y="53" width="14" height="20" rx="2" fill="#0f172a" />
          <rect x="104" y="53" width="12" height="18" rx="2" fill="#0f172a" />
          <rect x="74" y="23" width="22" height="12" rx="2" fill="#0f172a" stroke={lensCol} />
        </>
      )}
      {(id === 'biot' || id === 'acid_gun') && (
        <>
          <path
            d="M14,42 L48,34 L126,32 L126,54 L48,54 L14,62 Z"
            fill={skin}
            stroke={hasCustomSkin ? trimStroke : '#10b981'}
            strokeWidth="1.5"
          />
          <rect x="126" y="34" width="44" height="6" fill={em} />
          <rect x="126" y="44" width="40" height="5" fill="#047857" />
          <g fill="#6ee7b7">
            {[132, 144, 156].map((x) => (
              <rect key={x} x={x} y="31" width="5" height="20" rx="1" />
            ))}
          </g>
          <circle cx="84" cy="43" r="9" fill={hasCustomSkin ? activeAccentHex : '#10b981'} stroke="#d1fae5" strokeWidth="2" />
          <rect x="72" y="54" width="32" height="18" rx="3" fill="#0f172a" stroke={trimStroke} />
        </>
      )}
      {(id === 'donar' || id === 'scorpion_tail') && (
        <>
          <path d="M14,42 L48,34 L126,32 L126,54 L48,54 L14,62 Z" fill={skin} stroke={trimStroke} strokeWidth="1.5" />
          <rect x="126" y="33" width="44" height="6" fill={id === 'scorpion_tail' && !hasCustomSkin ? gd : cy} />
          <rect x="126" y="43" width="44" height="6" fill={id === 'scorpion_tail' && !hasCustomSkin ? gd : cy} />
          <g fill={id === 'scorpion_tail' ? '#f59e0b' : lensCol}>
            {[132, 144, 156].map((x) => (
              <rect key={x} x={x} y="31" width="5" height="20" rx="1" />
            ))}
          </g>
          <circle cx="84" cy="43" r="8" fill={id === 'scorpion_tail' ? '#f59e0b' : lensCol} stroke="#cffafe" strokeWidth="2" />
          <rect x="72" y="54" width="32" height="18" rx="3" fill="#0f172a" stroke={trimStroke} />
        </>
      )}

      {/* MELEE & SHIELDS */}
      {id === 'stun_baton' && (
        <>
          <path d="M26,72 L70,46 L76,54 L34,80 Z" fill="#0f172a" stroke={trimStroke} />
          <path d="M70,46 L144,14 L150,24 L76,54 Z" fill={skin} stroke={lensCol} strokeWidth="1.5" />
          <circle cx="147" cy="19" r="6" fill={lensCol} opacity="0.85" />
        </>
      )}
      {(id === 'sawblade' || id === 'katana' || id === 'zanbato') && (
        <>
          <path d="M18,72 L52,52 L58,60 L24,80 Z" fill="#0f172a" stroke={trimStroke} />
          <rect x="48" y="46" width="14" height="20" rx="2" transform="rotate(-30 55 56)" fill={gd} />
          <path
            d={
              id === 'zanbato'
                ? 'M56,50 L152,8 L166,18 L66,62 Z'
                : 'M56,52 L156,14 L162,20 L62,58 Z'
            }
            fill={hasCustomSkin ? skin : st}
            stroke={hasCustomSkin ? activeAccentHex : '#e2e8f0'}
            strokeWidth="1.3"
          />
          {id === 'sawblade' && (
            <path d="M76,42 L86,32 L92,38 L104,26 L110,32 L124,20" fill="none" stroke="#f8fafc" strokeWidth="2.5" />
          )}
        </>
      )}
      {id === 'steel_shield' && (
        <>
          <path d="M58,14 L122,14 L128,54 L90,78 L52,54 Z" fill={skin} stroke={trimStroke} strokeWidth="2.2" />
          <rect x="74" y="24" width="32" height="10" rx="2" fill="#0f172a" stroke={lensCol} />
          <path d="M90,38 L90,70" stroke={trimStroke} strokeWidth="3" />
        </>
      )}
    </svg>
  );
};

export const ResourceArtwork: React.FC<{ res: ResourceItem; className?: string }> = ({
  res,
  className = 'w-full h-full',
}) => {
  const c = res.hex || '#94a3b8';

  if (res.subCat === 'Drill Bits') {
    return (
      <svg viewBox="0 0 120 80" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="drill-grad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="50%" stopColor="#94a3b8" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>
        </defs>
        <rect x="22" y="28" width="30" height="24" rx="4" fill="#334155" stroke={c} strokeWidth="2.5" />
        <polygon points="52,22 102,40 52,58" fill="url(#drill-grad)" stroke="#f8fafc" strokeWidth="1.5" />
        <path d="M58,26 L70,54 M72,30 L84,50 M86,34 L96,46" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
        <circle cx="37" cy="40" r="4" fill={c} />
      </svg>
    );
  }

  if (res.subCat === 'Wild Fruits & Veg') {
    return (
      <svg viewBox="0 0 120 80" className={className} aria-hidden="true">
        <circle cx="48" cy="48" r="18" fill={c} stroke="#1e293b" strokeWidth="2" />
        <circle cx="74" cy="50" r="15" fill={c} opacity="0.9" stroke="#1e293b" strokeWidth="2" />
        <path d="M48,28 C50,16 66,16 62,28 Z" fill="#22c55e" stroke="#14532d" strokeWidth="1.5" />
        <path d="M74,32 C75,22 88,22 86,32 Z" fill="#22c55e" stroke="#14532d" strokeWidth="1.5" />
        <circle cx="42" cy="42" r="5" fill="#ffffff" opacity="0.45" />
        <circle cx="70" cy="44" r="4" fill="#ffffff" opacity="0.45" />
      </svg>
    );
  }

  if (res.subCat === 'Meat, Dairy & Fish') {
    return (
      <svg viewBox="0 0 120 80" className={className} aria-hidden="true">
        <ellipse cx="60" cy="44" rx="36" ry="21" fill={c} stroke="#7f1d1d" strokeWidth="2" />
        <ellipse cx="50" cy="41" rx="16" ry="9" fill="#fca5a5" opacity="0.6" />
        <circle cx="82" cy="44" r="7" fill="#fef3c7" stroke="#78350f" strokeWidth="2" />
        <circle cx="82" cy="44" r="3" fill="#92400e" />
      </svg>
    );
  }

  if (res.subCat === 'Mushrooms, Honey & Spices') {
    return (
      <svg viewBox="0 0 120 80" className={className} aria-hidden="true">
        <rect x="52" y="44" width="16" height="24" rx="4" fill="#fef3c7" stroke="#78350f" strokeWidth="2" />
        <path d="M26,46 C26,16 94,16 94,46 Z" fill={c} stroke="#0f172a" strokeWidth="2" />
        <circle cx="46" cy="30" r="5" fill="#fef9c3" opacity="0.8" />
        <circle cx="72" cy="32" r="6" fill="#fef9c3" opacity="0.8" />
        <path d="M52,54 L68,54" stroke="#78350f" strokeWidth="2" />
      </svg>
    );
  }

  if (res.subCat === 'Hides, Fur & Scales') {
    return (
      <svg viewBox="0 0 120 80" className={className} aria-hidden="true">
        <path
          d="M26,20 L46,14 L62,20 L78,14 L98,20 L92,42 L100,64 L78,68 L62,60 L46,68 L24,64 L30,42 Z"
          fill={c}
          stroke="#0f172a"
          strokeWidth="2.5"
        />
        <path d="M42,30 L82,30 M40,46 L84,46" stroke="#0f172a" strokeWidth="2" strokeOpacity="0.5" />
        <circle cx="62" cy="38" r="4" fill="#f8fafc" />
      </svg>
    );
  }

  if (res.subCat === 'Leaves & Foliage' || res.subCat === 'Leaves & Herbs') {
    return (
      <svg viewBox="0 0 120 80" className={className} aria-hidden="true">
        <path d="M26,64 C34,18 78,12 98,20 C92,56 64,68 26,64 Z" fill={c} stroke="#14532d" strokeWidth="2.2" />
        <path d="M24,68 L88,24" stroke="#ecfccb" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M52,48 L72,36 M46,58 L68,44" stroke="#14532d" strokeWidth="1.5" strokeOpacity="0.7" />
      </svg>
    );
  }

  if (res.subCat === 'Sap, Resin & Seeds' || res.subCat === 'Roots & Seeds') {
    return (
      <svg viewBox="0 0 120 80" className={className} aria-hidden="true">
        <path d="M60,12 C80,34 88,54 60,70 C32,54 40,34 60,12 Z" fill={c} stroke="#451a03" strokeWidth="2.2" />
        <ellipse cx="52" cy="42" rx="7" ry="12" fill="#ffffff" opacity="0.45" />
        <ellipse cx="68" cy="52" rx="4" ry="7" fill="#ffffff" opacity="0.3" />
      </svg>
    );
  }

  if (res.subCat === 'Gunpowder & Hardware') {
    return (
      <svg viewBox="0 0 120 80" className={className} aria-hidden="true">
        <rect x="30" y="22" width="60" height="44" rx="6" fill="#1e293b" stroke={c} strokeWidth="2.5" />
        <rect x="26" y="16" width="68" height="12" rx="3" fill={c} stroke="#f8fafc" strokeWidth="1.2" />
        <polygon points="60,36 72,54 48,54" fill="#facc15" stroke="#ca8a04" strokeWidth="1" />
        <circle cx="60" cy="45" r="4" fill="#0f172a" />
      </svg>
    );
  }

  if (res.subCat === 'Armorer Fabrics') {
    return (
      <svg viewBox="0 0 120 80" className={className} aria-hidden="true">
        <rect x="22" y="20" width="74" height="42" rx="6" fill={c} stroke="#f8fafc" strokeWidth="2" />
        <ellipse cx="90" cy="41" rx="9" ry="21" fill="#0f172a" stroke={c} strokeWidth="2.2" />
        <path d="M34,30 L78,30 M34,41 L78,41 M34,52 L78,52" stroke="#0f172a" strokeWidth="2" strokeOpacity="0.5" />
        <circle cx="34" cy="41" r="3" fill="#facc15" />
      </svg>
    );
  }

  if (res.subCat === 'Armor & Medical') {
    return (
      <svg viewBox="0 0 120 80" className={className} aria-hidden="true">
        <path d="M36,14 L84,14 L92,44 L60,68 L28,44 Z" fill="#1e293b" stroke={c} strokeWidth="3" />
        <rect x="52" y="30" width="16" height="24" rx="2" fill={c} stroke="#f8fafc" strokeWidth="1.5" />
        <rect x="44" y="38" width="32" height="8" rx="2" fill={c} stroke="#f8fafc" strokeWidth="1.5" />
      </svg>
    );
  }

  if (res.cat === 'wood') {
    return (
      <svg viewBox="0 0 120 80" className={className} aria-hidden="true">
        <ellipse cx="30" cy="44" rx="14" ry="22" fill="#5c3a21" stroke="#78350f" strokeWidth="2" />
        <path d="M30,22 L90,18 C102,18 106,60 90,60 L30,66 Z" fill={c} stroke="#451a03" strokeWidth="2" />
        <ellipse cx="90" cy="39" rx="11" ry="21" fill="#fde68a" stroke="#78350f" strokeWidth="2.5" />
        <ellipse cx="90" cy="39" rx="6" ry="12" fill="none" stroke="#b45309" strokeWidth="2" />
        <ellipse cx="90" cy="39" rx="2" ry="4" fill="#451a03" />
        <path d="M44,30 L78,28 M40,52 L80,50" stroke="#451a03" strokeWidth="2.5" opacity="0.6" />
      </svg>
    );
  }
  if (res.cat === 'mining') {
    return (
      <svg viewBox="0 0 120 80" className={className} aria-hidden="true">
        <polygon points="22,64 36,22 70,12 100,34 92,68 42,72" fill="#334155" stroke="#94a3b8" strokeWidth="2.5" />
        <polygon points="46,20 70,12 82,34 50,40" fill={c} opacity="0.95" stroke="#f8fafc" strokeWidth="1.2" />
        <polygon points="60,38 88,30 96,54 70,62" fill={c} stroke="#f8fafc" strokeWidth="1.5" />
        <polygon points="32,40 56,36 50,62 28,58" fill={c} opacity="0.8" stroke="#cbd5e1" strokeWidth="1" />
        <circle cx="74" cy="46" r="4" fill="#ffffff" />
      </svg>
    );
  }
  if (res.cat === 'hemp') {
    return (
      <svg viewBox="0 0 120 80" className={className} aria-hidden="true">
        <path d="M60,72 L60,20" stroke="#15803d" strokeWidth="5" strokeLinecap="round" />
        <path d="M60,42 C38,18 18,22 20,36 C30,46 48,46 60,42 Z" fill={c} stroke="#14532d" strokeWidth="2" />
        <path d="M60,42 C82,18 102,22 100,36 C90,46 72,46 60,42 Z" fill={c} stroke="#14532d" strokeWidth="2" />
        <path d="M60,28 C48,8 72,8 60,28 Z" fill={c} stroke="#14532d" strokeWidth="2" />
        <path d="M60,56 C42,48 28,56 32,66 C44,68 54,64 60,56 Z" fill="#4ade80" stroke="#15803d" strokeWidth="1.5" />
      </svg>
    );
  }
  if (res.cat === 'creature') {
    return (
      <svg viewBox="0 0 120 80" className={className} aria-hidden="true">
        <circle cx="60" cy="40" r="26" fill="#1e293b" stroke={c} strokeWidth="2.5" />
        <path d="M38,58 L78,22 C88,16 94,26 84,36 L46,64 C38,68 34,62 38,58 Z" fill={c} stroke="#0f172a" strokeWidth="2" />
        <circle cx="40" cy="56" r="7" fill={c} stroke="#f8fafc" strokeWidth="1" />
        <circle cx="80" cy="24" r="7" fill={c} stroke="#f8fafc" strokeWidth="1" />
      </svg>
    );
  }
  if (res.cat === 'upgrades') {
    return (
      <svg viewBox="0 0 120 80" className={className} aria-hidden="true">
        <rect x="22" y="14" width="76" height="52" rx="7" fill="#0f172a" stroke={c} strokeWidth="3" />
        <polygon points="60,20 78,31 78,49 60,60 42,49 42,31" fill={c} fillOpacity="0.3" stroke={c} strokeWidth="2.5" />
        <circle cx="60" cy="40" r="9" fill={c} stroke="#f8fafc" strokeWidth="1.5" />
        <path d="M22,40 L42,40 M78,40 L98,40 M60,14 L60,20 M60,60 L60,66" stroke={c} strokeWidth="2.5" strokeOpacity="0.8" />
      </svg>
    );
  }
  if (res.subCat === 'Drone & Jetpack Tech') {
    return (
      <svg viewBox="0 0 120 80" className={className} aria-hidden="true">
        <rect x="26" y="18" width="68" height="44" rx="7" fill="#0f172a" stroke={c} strokeWidth="2.5" />
        <circle cx="60" cy="40" r="13" fill={c} fillOpacity="0.3" stroke={c} strokeWidth="2.2" />
        <circle cx="60" cy="40" r="5" fill={c} stroke="#ffffff" strokeWidth="1" />
        <path d="M18,30 L26,30 M18,50 L26,50 M94,30 L102,30 M94,50 L102,50" stroke={c} strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 120 80" className={className} aria-hidden="true">
      <rect x="24" y="18" width="72" height="44" rx="7" fill="#1e293b" stroke={c} strokeWidth="3" />
      <polygon points="42,28 78,28 86,40 78,52 42,52 34,40" fill={c} opacity="0.95" stroke="#f8fafc" strokeWidth="1.5" />
      <circle cx="60" cy="40" r="8" fill="#0f172a" stroke="#f8fafc" strokeWidth="2" />
    </svg>
  );
};

export const GearArtwork: React.FC<{ gear: GearItem; className?: string }> = ({
  gear,
  className = 'w-full h-full',
}) => {
  const accent =
    gear.droneColor ||
    (gear.id.includes('crimson')
      ? '#ef4444'
      : gear.id.includes('blue') || gear.id.includes('aero')
      ? '#38bdf8'
      : gear.id.includes('horizon') || gear.id.includes('bio')
      ? '#10b981'
      : gear.id.includes('flame') || gear.id.includes('thruster')
      ? '#f97316'
      : gear.id.includes('void') || gear.id.includes('black_devil')
      ? '#a855f7'
      : gear.id.includes('sovereign')
      ? '#facc15'
      : '#94a3b8');

  if (gear.slot === 'armor') {
    const vestBody =
      gear.id === 'crimson_armor'
        ? '#7f1d1d'
        : gear.id === 'blue_assault_armor'
        ? '#1e3a8a'
        : gear.id === 'horizon_armor'
        ? '#065f46'
        : gear.id === 'flame_shadow_armor'
        ? '#7c2d12'
        : gear.id === 'black_devil_armor'
        ? '#0f172a'
        : '#1e293b';
    return (
      <svg viewBox="0 0 140 90" className={className} aria-hidden="true">
        {/* Tactical Vest Silhouette */}
        <path
          d="M42,14 L56,14 L62,22 L78,22 L84,14 L98,14 L110,28 L102,42 L98,76 L42,76 L38,42 L30,28 Z"
          fill={vestBody}
          stroke={accent}
          strokeWidth="2.2"
        />
        {/* Chest Plates */}
        <rect x="49" y="28" width="42" height="18" rx="3" fill="#0f172a" stroke={accent} strokeWidth="1.5" />
        <rect x="53" y="50" width="15" height="18" rx="2" fill="#0f172a" stroke="#64748b" strokeWidth="1.2" />
        <rect x="72" y="50" width="15" height="18" rx="2" fill="#0f172a" stroke="#64748b" strokeWidth="1.2" />
        <circle cx="70" cy="37" r="4" fill={accent} />
      </svg>
    );
  }

  if (gear.slot === 'drone') {
    return (
      <svg viewBox="0 0 140 90" className={className} aria-hidden="true">
        {/* Rotor arms */}
        <line x1="28" y1="26" x2="112" y2="62" stroke="#64748b" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="112" y1="26" x2="28" y2="62" stroke="#64748b" strokeWidth="3.5" strokeLinecap="round" />
        {/* Rotors */}
        <ellipse cx="28" cy="24" rx="15" ry="4" fill={accent} fillOpacity="0.35" stroke={accent} strokeWidth="1.4" />
        <ellipse cx="112" cy="24" rx="15" ry="4" fill={accent} fillOpacity="0.35" stroke={accent} strokeWidth="1.4" />
        <ellipse cx="28" cy="64" rx="15" ry="4" fill={accent} fillOpacity="0.35" stroke={accent} strokeWidth="1.4" />
        <ellipse cx="112" cy="64" rx="15" ry="4" fill={accent} fillOpacity="0.35" stroke={accent} strokeWidth="1.4" />
        {/* Central Chassis */}
        <polygon points="56,30 84,30 92,45 84,60 56,60 48,45" fill="#0f172a" stroke={accent} strokeWidth="2.2" />
        <circle cx="70" cy="45" r="7" fill={accent} />
        <circle cx="70" cy="45" r="3" fill="#ffffff" />
      </svg>
    );
  }

  if (gear.slot === 'pendant') {
    return (
      <svg viewBox="0 0 140 90" className={className} aria-hidden="true">
        {/* Necklace Chain */}
        <path d="M46,10 Q70,38 94,10" fill="none" stroke="#cbd5e1" strokeWidth="2.5" strokeDasharray="3 2" />
        <circle cx="70" cy="27" r="3.5" fill="#e2e8f0" />
        {/* Outer Medallion / Relic Frame */}
        <polygon
          points="70,29 90,46 82,74 58,74 50,46"
          fill="#0f172a"
          stroke={accent}
          strokeWidth="2.5"
        />
        {/* Inner Gem / Fang */}
        <polygon points="70,36 80,50 70,68 60,50" fill={accent} fillOpacity="0.85" stroke="#f8fafc" strokeWidth="1" />
        <circle cx="67" cy="48" r="2.5" fill="#ffffff" opacity="0.7" />
      </svg>
    );
  }

  // Flying Bag / Jetpack
  const hasWings = gear.hasJetpack;
  return (
    <svg viewBox="0 0 140 90" className={className} aria-hidden="true">
      {hasWings && (
        <>
          <path d="M48,32 L14,18 L22,42 L48,46 Z" fill="#1e293b" stroke={accent} strokeWidth="1.8" />
          <path d="M92,32 L126,18 L118,42 L92,46 Z" fill="#1e293b" stroke={accent} strokeWidth="1.8" />
        </>
      )}
      {/* Backpack Main Shell */}
      <rect x="46" y="18" width="48" height="48" rx="9" fill="#0f172a" stroke={accent} strokeWidth="2.3" />
      <rect x="54" y="28" width="32" height="14" rx="3" fill="#1e293b" stroke="#64748b" strokeWidth="1.2" />
      <circle cx="70" cy="52" r="5" fill={accent} />
      {/* Thruster Nozzles & Exhaust */}
      {hasWings && (
        <>
          <rect x="50" y="66" width="12" height="8" rx="2" fill="#334155" stroke={accent} strokeWidth="1.2" />
          <rect x="78" y="66" width="12" height="8" rx="2" fill="#334155" stroke={accent} strokeWidth="1.2" />
          <polygon points="51,74 56,86 61,74" fill={accent} />
          <polygon points="79,74 84,86 89,74" fill={accent} />
        </>
      )}
    </svg>
  );
};

