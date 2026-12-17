import React from 'react';
import { RarityTier, ResourceItem } from '../types/game';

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

const SvgDefs: React.FC<{ prefix: string }> = ({ prefix }) => (
  <defs>
    <linearGradient id={`${prefix}-st`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#94a3b8" />
      <stop offset="45%" stopColor="#334155" />
      <stop offset="100%" stopColor="#0f172a" />
    </linearGradient>
    <linearGradient id={`${prefix}-dk`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#475569" />
      <stop offset="100%" stopColor="#111827" />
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
  </defs>
);

export const WeaponArtwork: React.FC<{ id: string; className?: string; uid?: string }> = ({
  id,
  className = 'w-full h-full',
  uid = 'wpn',
}) => {
  const p = `${uid}-${id}`;
  const st = `url(#${p}-st)`;
  const dk = `url(#${p}-dk)`;
  const wd = `url(#${p}-wd)`;
  const gd = `url(#${p}-gd)`;
  const rd = `url(#${p}-rd)`;
  const cy = `url(#${p}-cy)`;

  return (
    <svg viewBox="0 0 180 90" className={className} aria-hidden="true">
      <SvgDefs prefix={p} />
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
      {id === 'ammo_box' && (
        <>
          <rect x="36" y="22" width="108" height="54" rx="4" fill="#365314" stroke="#84cc16" strokeWidth="1.5" />
          <rect x="32" y="16" width="116" height="12" rx="3" fill="#4d7c0f" stroke="#a3e635" strokeWidth="1" />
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
      {id === 'repair_kit' && (
        <>
          <rect x="35" y="26" width="110" height="50" rx="5" fill={st} stroke="#94a3b8" strokeWidth="1.5" />
          <path d="M68,26 L68,14 L112,14 L112,26" fill="none" stroke="#f97316" strokeWidth="5" />
          <rect x="35" y="42" width="110" height="6" fill="#ea580c" />
          <circle cx="90" cy="52" r="14" fill="#0f172a" stroke="#facc15" strokeWidth="2" />
          <path d="M84,52 L88,56 L97,46" fill="none" stroke="#4ade80" strokeWidth="3" />
        </>
      )}
      {id === 'mondragon' && (
        <>
          <path d="M12,56 L50,42 L118,40 L118,48 L52,55 L16,74 Z" fill={wd} />
          <rect x="118" y="39" width="52" height="5" fill={st} />
          <rect x="64" y="36" width="44" height="8" rx="2" fill={dk} />
          <rect x="78" y="47" width="14" height="10" rx="2" fill="#334155" />
          <circle cx="62" cy="54" r="6" fill="none" stroke="#1e293b" strokeWidth="2" />
        </>
      )}
      {id === 'm870' && (
        <>
          <path d="M12,56 L48,40 L54,48 L20,72 Z" fill={wd} />
          <rect x="48" y="35" width="42" height="15" rx="2" fill={dk} />
          <rect x="90" y="36" width="76" height="5" fill={st} />
          <rect x="90" y="43" width="60" height="4" fill="#475569" />
          <rect x="98" y="42" width="34" height="9" rx="2" fill={wd} stroke="#451a03" />
        </>
      )}
      {id === 'uzi' && (
        <>
          <path d="M22,38 L52,38 L52,44 L26,56 Z" fill="none" stroke="#64748b" strokeWidth="4" />
          <rect x="52" y="30" width="68" height="18" rx="3" fill={dk} stroke="#64748b" />
          <rect x="120" y="35" width="38" height="6" fill={st} />
          <rect x="76" y="48" width="14" height="22" rx="2" transform="rotate(8 76 48)" fill="#1e293b" />
          <rect x="78" y="68" width="10" height="16" fill="#0f172a" stroke="#475569" />
        </>
      )}
      {id === 'ump9' && (
        <>
          <path d="M16,35 L48,34 L48,48 L16,56 Z" fill="#1e293b" stroke="#475569" />
          <rect x="48" y="32" width="76" height="17" rx="2" fill={dk} />
          <rect x="58" y="28" width="58" height="4" fill="#64748b" />
          <rect x="74" y="21" width="16" height="7" rx="1" fill="#0f172a" stroke="#38bdf8" />
          <rect x="124" y="36" width="38" height="6" fill={st} />
          <rect x="88" y="49" width="12" height="32" rx="1" transform="rotate(6 88 49)" fill="#111827" stroke="#475569" />
          <path d="M58,49 L52,68 L64,68 L68,49 Z" fill="#0f172a" />
        </>
      )}
      {id === 'thompson' && (
        <>
          <path d="M10,50 L46,38 L46,50 L14,68 Z" fill={wd} />
          <rect x="46" y="33" width="64" height="14" rx="2" fill={dk} />
          <rect x="110" y="35" width="54" height="5" fill={st} />
          <circle cx="88" cy="59" r="18" fill="#1e293b" stroke="#94a3b8" strokeWidth="2" />
          <circle cx="88" cy="59" r="8" fill="#0f172a" stroke="#475569" />
          <path d="M52,47 L46,66 L58,66 L62,47 Z" fill={wd} />
          <rect x="116" y="40" width="10" height="18" rx="2" fill={wd} />
        </>
      )}
      {id === 'mp5' && (
        <>
          <path d="M16,38 L48,38 L48,46 L16,46 Z" fill="#334155" />
          <rect x="48" y="32" width="74" height="15" rx="2" fill={dk} />
          <rect x="122" y="35" width="40" height="6" fill={st} />
          <rect x="92" y="34" width="30" height="12" rx="3" fill="#0f172a" />
          <path d="M84,47 Q88,68 98,79 L109,75 Q100,64 96,47 Z" fill="#111827" stroke="#64748b" />
          <path d="M56,47 L50,67 L62,67 L66,47 Z" fill="#0f172a" />
        </>
      )}
      {id === 'm416' && (
        <>
          <path d="M12,35 L42,35 L42,50 L12,56 Z" fill="#1e293b" stroke="#475569" />
          <rect x="42" y="34" width="76" height="15" rx="2" fill={dk} />
          <rect x="64" y="23" width="22" height="9" rx="2" fill="#0f172a" stroke="#38bdf8" />
          <rect x="86" y="33" width="44" height="13" fill="#334155" stroke="#64748b" />
          <rect x="130" y="37" width="40" height="4" fill={st} />
          <path d="M74,49 Q78,66 86,77 L98,74 Q91,63 88,49 Z" fill="#1e293b" stroke="#64748b" />
          <path d="M50,49 L44,68 L56,68 L60,49 Z" fill="#0f172a" />
          <rect x="106" y="46" width="9" height="14" rx="2" fill="#0f172a" />
        </>
      )}
      {id === 'tavor' && (
        <>
          <path d="M22,34 L126,32 L134,48 L88,52 L54,52 L22,58 Z" fill="#3f6212" stroke="#84cc16" strokeWidth="1" />
          <rect x="128" y="37" width="38" height="5" fill={st} />
          <rect x="74" y="22" width="24" height="9" rx="2" fill="#0f172a" stroke="#a3e635" />
          <path d="M36,54 L34,76 L46,76 L48,54 Z" fill="#1e293b" />
          <path d="M76,52 L72,72 L84,72 L88,52 Z" fill="#1e293b" />
        </>
      )}
      {id === 'ksg' && (
        <>
          <path d="M18,34 L128,32 L132,50 L20,58 Z" fill={gd} stroke="#fef08a" strokeWidth="1.2" />
          <rect x="130" y="35" width="34" height="6" fill="#0f172a" />
          <rect x="130" y="43" width="28" height="5" fill="#1e293b" />
          <rect x="64" y="23" width="26" height="8" rx="1" fill="#0f172a" stroke="#facc15" />
          <path d="M76,50 L72,70 L84,70 L88,50 Z" fill="#0f172a" />
          <rect x="102" y="50" width="24" height="10" rx="2" fill="#0f172a" />
        </>
      )}
      {id === 'lss' && (
        <>
          <path d="M12,54 L46,38 L52,48 L20,70 Z" fill="#1e293b" />
          <rect x="46" y="34" width="52" height="16" rx="2" fill={rd} stroke="#fca5a5" />
          <rect x="98" y="34" width="66" height="6" fill={st} />
          <rect x="98" y="42" width="54" height="5" fill="#7f1d1d" />
          <rect x="106" y="41" width="34" height="10" rx="2" fill="#0f172a" stroke="#ef4444" />
          <rect x="62" y="25" width="18" height="8" fill="#0f172a" stroke="#f87171" />
        </>
      )}
      {id === 'm24' && (
        <>
          <path d="M10,56 L48,40 L124,38 L124,46 L52,52 L16,72 Z" fill="#365314" stroke="#65a30d" />
          <rect x="124" y="37" width="48" height="4" fill={st} />
          <rect x="58" y="22" width="54" height="9" rx="3" fill="#0f172a" stroke="#94a3b8" />
          <circle cx="58" cy="26.5" r="5" fill="#38bdf8" />
          <circle cx="112" cy="26.5" r="6" fill="#38bdf8" />
          <path d="M126,46 L116,66 M126,46 L138,66" stroke="#64748b" strokeWidth="3" />
        </>
      )}
      {id === 'steyr' && (
        <>
          <path d="M8,52 L44,38 L126,36 L126,47 L52,52 L14,68 Z" fill="#1e3a8a" stroke="#60a5fa" />
          <rect x="126" y="36" width="44" height="5" fill={st} />
          <rect x="166" y="34" width="10" height="9" rx="1" fill="#475569" />
          <rect x="54" y="19" width="62" height="11" rx="3" fill="#0f172a" stroke="#38bdf8" />
          <rect x="78" y="47" width="18" height="16" rx="2" fill="#0f172a" stroke="#60a5fa" />
          <path d="M128,47 L116,70 M128,47 L142,70" stroke="#94a3b8" strokeWidth="3" />
        </>
      )}
      {id === 'donar' && (
        <>
          <path d="M14,42 L48,34 L126,32 L126,54 L48,54 L14,62 Z" fill={dk} stroke="#22d3ee" strokeWidth="1.5" />
          <rect x="126" y="33" width="44" height="6" fill={cy} />
          <rect x="126" y="43" width="44" height="6" fill={cy} />
          <g fill="#67e8f9">
            {[132, 144, 156].map((x) => (
              <rect key={x} x={x} y="31" width="5" height="20" rx="1" />
            ))}
          </g>
          <circle cx="84" cy="43" r="8" fill="#06b6d4" stroke="#cffafe" strokeWidth="2" />
          <rect x="72" y="54" width="32" height="18" rx="3" fill="#0f172a" stroke="#22d3ee" />
        </>
      )}
      {id === 'shadowfly' && (
        <>
          <g transform="translate(-8,-6) rotate(-8 90 45)">
            <rect x="54" y="24" width="64" height="14" rx="2" fill="#1e1b4b" stroke="#c084fc" strokeWidth="1.5" />
            <path d="M56,38 L48,64 L64,64 L70,38 Z" fill="#0f172a" stroke="#a855f7" />
            <rect x="92" y="27" width="20" height="4" fill="#e879f9" />
          </g>
          <g transform="translate(20,10) rotate(8 90 45)">
            <rect x="54" y="24" width="64" height="14" rx="2" fill="#312e81" stroke="#e879f9" strokeWidth="1.5" />
            <path d="M56,38 L48,64 L64,64 L70,38 Z" fill="#0f172a" stroke="#c084fc" />
            <rect x="92" y="27" width="20" height="4" fill="#f0abfc" />
          </g>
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

  if (res.cat === 'wood') {
    return (
      <svg viewBox="0 0 120 80" className={className} aria-hidden="true">
        <ellipse cx="32" cy="44" rx="14" ry="20" fill="#5c3a21" stroke={c} strokeWidth="2" />
        <path d="M32,24 L86,20 C96,20 100,60 86,60 L32,64 Z" fill={c} stroke="#451a03" strokeWidth="1.5" />
        <ellipse cx="86" cy="40" rx="10" ry="20" fill="#fde68a" stroke="#78350f" strokeWidth="2" />
        <ellipse cx="86" cy="40" rx="5" ry="11" fill="none" stroke="#b45309" strokeWidth="1.5" />
        <path d="M44,32 L72,30 M40,50 L74,48" stroke="#451a03" strokeWidth="2" opacity="0.5" />
      </svg>
    );
  }
  if (res.cat === 'mining') {
    return (
      <svg viewBox="0 0 120 80" className={className} aria-hidden="true">
        <polygon points="24,62 36,24 68,14 96,34 88,66 44,70" fill="#334155" stroke="#64748b" strokeWidth="2" />
        <polygon points="48,22 68,14 78,34 52,38" fill={c} opacity="0.9" />
        <polygon points="62,40 84,32 92,52 68,58" fill={c} stroke="#fff" strokeOpacity="0.5" strokeWidth="1" />
        <polygon points="34,42 54,38 50,58 30,56" fill={c} opacity="0.75" />
      </svg>
    );
  }
  if (res.cat === 'hemp') {
    return (
      <svg viewBox="0 0 120 80" className={className} aria-hidden="true">
        <path d="M60,70 L60,26" stroke="#15803d" strokeWidth="4" strokeLinecap="round" />
        <path d="M60,44 C40,22 22,26 24,38 C32,46 48,46 60,44 Z" fill={c} stroke="#14532d" strokeWidth="1.5" />
        <path d="M60,44 C80,22 98,26 96,38 C88,46 72,46 60,44 Z" fill={c} stroke="#14532d" strokeWidth="1.5" />
        <path d="M60,34 C50,12 70,12 60,34 Z" fill={c} stroke="#14532d" strokeWidth="1.5" />
        <path d="M60,56 C44,50 32,56 36,64 C46,66 54,62 60,56 Z" fill="#4ade80" />
      </svg>
    );
  }
  if (res.cat === 'creature') {
    return (
      <svg viewBox="0 0 120 80" className={className} aria-hidden="true">
        <circle cx="60" cy="40" r="24" fill="#1e293b" stroke={c} strokeWidth="2" />
        <path d="M40,56 L76,24 C84,18 90,26 82,34 L48,62 C40,66 36,60 40,56 Z" fill={c} stroke="#0f172a" strokeWidth="1.5" />
        <circle cx="42" cy="54" r="6" fill={c} />
        <circle cx="78" cy="26" r="6" fill={c} />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 80" className={className} aria-hidden="true">
      <rect x="26" y="20" width="68" height="42" rx="6" fill="#1e293b" stroke={c} strokeWidth="2.5" />
      <polygon points="44,30 76,30 84,41 76,52 44,52 36,41" fill={c} opacity="0.9" stroke="#f8fafc" strokeWidth="1" />
      <circle cx="60" cy="41" r="7" fill="#0f172a" stroke="#f8fafc" strokeWidth="1.5" />
    </svg>
  );
};
